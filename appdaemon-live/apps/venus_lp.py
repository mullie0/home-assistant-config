"""
Venus E battery price-arbitrage optimizer with a thermal-state model (AppDaemon).

Solves the day-ahead arbitrage problem as a linear program (scipy / HiGHS) on a
receding horizon and publishes the full per-slot schedule to `sensor.venus_lp_plan`
(state = current-slot action; the schedule lives in the attributes).

`sensor.venus_action` reads the current slot from this entity when the strategy is
"Optimal (LP)", so the LP flows through the single existing actuator automation.

Hardware model (15-min slots, h = 0.25 h):
  - usable capacity 5.12 kWh
  - PER-GEAR charge AND discharge efficiency. NOTE (2026-08-04, measured AC-vs-DC
    power on steady plateaus): the inverter's conversion efficiency PEAKS at the
    mid gear and holds roughly flat at full power (charge 94.7/96.0/95.9%,
    discharge 91.7/92.5/92.1%) -- fixed switching/standby losses dominate at low
    power; I^2R only matters at the very top. The gentle-gear anchors are
    auto-recalibrated daily from the energy counters; faster gears carry a small
    measured PREMIUM (eff_gear_offsets) until they accrue enough throughput to be
    fitted from data directly.
  - charge  limited by input_number.venus_charge_power (W)
  - discharge limited by input_number.venus_discharge_power (W)

THERMAL-STATE MODEL
  The optimizer simulates battery temperature over the whole horizon and keeps it
  under a ceiling, so it manages heat the way you'd want by hand: run slow during
  flat-price stretches to stay cool, deliberately ease off to bank thermal headroom
  before a price spike, then burst -- all emergent, no hand-tuned penalty.

  Per-slot temperature recurrence (linear, so it stays an LP):
      T_k = (1-beta)*T_{k-1} + beta*T_ambient + heat_k
  where heat_k is a CONVEX (piecewise-linear) function of throughput so that fast
  power is disproportionately hot (the real I^2R physics, ~power^2), which makes the
  optimizer prefer smooth/slow power instead of bang-bang bursts:
      heat_k = a1*(slow tranche) + a2*(fast tranche),  a2 > a1
  Constraint  T_k <= T_max  (soft, via a heavily-penalised slack so the solve never
  goes infeasible when the battery is already hot -- it just idles to cool).

  Coefficients are calibrated from recorder history (heat per kWh, cooling rate,
  ambient) and set as apps.yaml args; T_max is the live user knob. Because we re-solve
  every ~15 min from the MEASURED temperature, the linear approximation self-corrects.

  (Heat stays convex per gear even though EFFICIENCY does not: resistive heating
  genuinely grows ~power^2, while the efficiency curve is dominated by the
  inverter's fixed losses at the bottom end. The two are separate knobs.)

Tunable knobs (read live from HA each solve):
  - input_number.venus_charge_power / venus_discharge_power  (W)   power ceilings
  - input_number.venus_reserve_soc       (%)        SoC floor (clamped to live SoC)
  - input_number.venus_throughput_penalty (EUR/kWh) degradation / anti-cycling
  - input_number.venus_terminal_value     (EUR/kWh) value of energy left at horizon end
  - input_number.venus_temp_max           (deg C)   temperature ceiling the plan respects

Thermal coefficients (apps.yaml args; defaults fitted from ~2 days of data):
  heat_slow_c_per_kwh=1.0, heat_fast_c_per_kwh=3.2, slow_power_w=1000,
  cool_beta_per_slot=0.04, ambient_c=32.0, temp_slack_penalty=80.0

Requires (in the AppDaemon venv):  pip install scipy numpy
"""

from datetime import datetime, timezone

import numpy as np
from scipy.optimize import linprog
from scipy.sparse import csr_matrix

import appdaemon.plugins.hass.hassapi as hass


class VenusLP(hass.Hass):
    # ---- fixed hardware model ------------------------------------------------
    CAP = 5.12          # usable kWh
    H = 0.25            # slot length in hours
    ACT_THRESH = 0.002  # kWh below which a slot counts as idle (noise floor)

    def initialize(self):
        a = self.args
        self.price_entity = a.get("price_entity", "sensor.epex_spot_data_total_price")
        self.soc_entity = a.get("soc_entity", "sensor.marstek_venus_modbus_battery_soc")
        self.plan_entity = a.get("plan_entity", "sensor.venus_lp_plan")
        # 2027 handover: from the time in takeover_entity (end of saldering) this app
        # keeps solving and calibrating, but publishes to legacy_plan_entity so the
        # 2027 planner can own plan_entity. Leave takeover_entity unset to never yield.
        self.legacy_plan_entity = a.get("legacy_plan_entity", "sensor.venus_lp_plan_legacy")
        self.takeover_entity = a.get("takeover_entity")

        # live-tunable parameter entities
        self.e_charge_w = a.get("charge_power_entity", "input_number.venus_charge_power")
        self.e_discharge_w = a.get("discharge_power_entity", "input_number.venus_discharge_power")
        self.e_reserve = a.get("reserve_soc_entity", "input_number.venus_reserve_soc")
        self.e_throughput = a.get("throughput_penalty_entity", "input_number.venus_throughput_penalty")
        self.e_terminal = a.get("terminal_value_entity", "input_number.venus_terminal_value")
        self.e_temp = a.get("temp_entity", "sensor.marstek_venus_modbus_internal_temperature")
        self.e_temp_max = a.get("temp_max_entity", "input_number.venus_temp_max")
        self.e_gentle = a.get("gentle_penalty_entity", "input_number.venus_gentle_power_penalty")

        # thermal-model coefficients. The heat magnitude (alpha, C/kWh), cooling
        # rate and ambient are auto-recalibrated daily from recorder history; the
        # convex shape is a fixed set of power "gears" -- per-gear heat factors.
        self.heat_alpha = float(a.get("heat_c_per_kwh", 2.0))       # avg C/kWh
        # power gears: split points (W) and per-gear heat factors (a_t = factor*alpha,
        # ascending = convex). Boundaries sit BETWEEN the actuator's workhorse
        # setpoints (~797 W and ~1495 W plateaus) so a setpoint never straddles a
        # gear line: gear1 0-900 W, gear2 900-1600 W, gear3 1600-max.
        self.level1_w = float(a.get("level1_w", 900.0))
        self.level2_w = float(a.get("level2_w", 1600.0))
        self.heat_factors = [float(x) for x in
                             str(a.get("heat_factors", "0.4,1.0,1.75")).split(",")]
        self.cool_beta = float(a.get("cool_beta_per_slot", 0.04))   # cooling fraction/slot
        self.t_amb = float(a.get("ambient_c", 32.0))                # ambient deg C
        self.slack_pen = float(a.get("temp_slack_penalty", 80.0))   # EUR per deg C overshoot
        self._apply_heat()

        # per-gear charge AND discharge efficiency. The gentle-gear anchors
        # (ceff_slow / deff_slow) auto-recalibrate separately from the energy counters.
        # The per-gear PRIOR shape is MEASURED, not assumed (2026-08-04, AC-vs-DC
        # power on steady plateaus): conversion efficiency peaks at the mid gear
        # (+0.8..0.9 pp vs slow) and holds ~flat at full (+0.4..0.5 pp vs slow),
        # because fixed inverter losses dominate at low power.
        self.ceff_slow = float(a.get("charge_eff", 0.96))
        self.deff_slow = float(a.get("discharge_eff", 0.96))
        self.eff_offsets = [float(x) for x in
                            str(a.get("eff_gear_offsets", "0.0,0.008,0.004")).split(",")]
        self._apply_eff()
        # per-gear efficiency is FITTED from history where enough throughput exists;
        # gears below calib_gear_min_kwh fall back to the anchor+offset assumption.
        self.calib_gear_prior_kwh = float(a.get("calib_gear_prior_kwh", 6.0))
        self.calib_gear_min_kwh = float(a.get("calib_gear_min_kwh", 5.0))
        # sanity band for the per-gear fit, relative to the calibrated slow anchor:
        # a fitted gear may be at most this much WORSE / BETTER than the anchor.
        self.gear_band_lo = float(a.get("gear_band_lo", 0.05))   # anchor - 5 pp
        self.gear_band_hi = float(a.get("gear_band_hi", 0.02))   # anchor + 2 pp
        self.eff_c_backed = [False, False, False]   # which charge gears are data-fitted
        self.eff_d_backed = [False, False, False]
        # AC-side cumulative counters. These MUST be metered on the grid side of the
        # inverter (not DC cell-side), otherwise ceff/deff fit to ~1.0 and mean nothing.
        # Sanity check: over a long window, out/in should land near the round-trip
        # efficiency (~0.86 here). If it sits above ~0.97 the counters are DC-side.
        self.e_grid_in = a.get("grid_in_entity",
                               "sensor.marstek_venus_modbus_total_charging_energy")
        self.e_grid_out = a.get("grid_out_entity",
                                "sensor.marstek_venus_modbus_total_discharging_energy")

        # auto-recalibration settings
        self.e_power = a.get("power_entity", "sensor.marstek_venus_modbus_battery_power")
        self.calib_days = int(a.get("calib_days", 10))
        self.calib_smoothing = float(a.get("calib_smoothing", 0.5))  # 0..1 blend per run
        self.calib_r2 = None
        self.calib_n = 0
        self.calib_at = None
        self._scale_cache = {}

        # Fail LOUDLY if a configured entity doesn't exist. Silent misconfiguration
        # here is invisible: the fit just reads an empty series, counts too few
        # active hours, and skips forever while the anchors sit at their priors.
        self._check_entities()

        interval = int(a.get("interval", 900))  # receding-horizon re-solve cadence (s)

        # Re-solve on every new price publication, every `interval` seconds, and
        # immediately whenever a live-tunable setting changes.
        self.listen_state(self.on_price, self.price_entity, attribute="all")
        self.run_every(self.on_timer, "now+5", interval)
        for ent in (self.e_charge_w, self.e_discharge_w, self.e_reserve,
                    self.e_throughput, self.e_terminal, self.e_temp_max,
                    self.e_gentle):
            self.listen_state(self.on_setting, ent)

        # auto-recalibrate the thermal model: shortly after startup and daily.
        if bool(self.args.get("calib_enabled", True)):
            self.run_in(self.recalibrate, 90)
            self.run_daily(self.recalibrate, "03:30:00")

        self.log(
            "VenusLP initialized (price=%s soc=%s plan=%s interval=%ss; "
            "heat-gears=%s beta=%.3f Tamb=%.0f ceff-gears=%s deff-gears=%s)",
            self.price_entity, self.soc_entity, self.plan_entity, interval,
            [round(x, 2) for x in self.heat_a], self.cool_beta, self.t_amb,
            [round(x, 3) for x in self.ceff_gears],
            [round(x, 3) for x in self.deff_gears],
        )

    # ---- triggers ------------------------------------------------------------
    def on_price(self, entity, attribute, old, new, kwargs):
        self.solve_and_publish("price-update")

    def on_timer(self, kwargs):
        self.solve_and_publish("timer")

    def on_setting(self, entity, attribute, old, new, kwargs):
        self.solve_and_publish("setting-change")

    # ---- thermal-model auto-recalibration ------------------------------------
    def _apply_heat(self):
        """Per-gear heat coefficients = factor * heat_alpha (convex: factors ascend)."""
        self.heat_a = [f * self.heat_alpha for f in self.heat_factors]

    def _apply_eff(self):
        """Per-gear charge/discharge efficiency = anchor + measured gear offset.

        Offsets are the MEASURED conversion-curve shape (mid gear is the sweet
        spot), not a monotonic I^2R assumption.
        """
        self.ceff_gears = [max(0.70, min(0.99, self.ceff_slow + o)) for o in self.eff_offsets]
        self.deff_gears = [max(0.70, min(0.99, self.deff_slow + o)) for o in self.eff_offsets]

    def _check_entities(self):
        """Warn loudly about configured entities that don't resolve.

        Every entity this app reads is listed here. A dead entity_id (e.g. after an
        integration migration renames things) otherwise degrades silently.
        """
        checks = {
            "price_entity": self.price_entity, "soc_entity": self.soc_entity,
            "temp_entity": self.e_temp, "power_entity": self.e_power,
            "grid_in_entity": self.e_grid_in, "grid_out_entity": self.e_grid_out,
            "charge_power_entity": self.e_charge_w,
            "discharge_power_entity": self.e_discharge_w,
            "reserve_soc_entity": self.e_reserve,
            "throughput_penalty_entity": self.e_throughput,
            "terminal_value_entity": self.e_terminal,
            "temp_max_entity": self.e_temp_max, "gentle_penalty_entity": self.e_gentle,
        }
        dead = [f"{k}={v}" for k, v in checks.items()
                if self.get_state(v) in (None, "unknown", "unavailable")]
        if dead:
            self.log("CONFIG ERROR: %d configured entity/entities do not resolve -> %s. "
                     "Calibration and/or solving will silently degrade until fixed.",
                     len(dead), ", ".join(dead), level="ERROR")
        else:
            self.log("entity check: all %d configured entities resolve", len(checks))

    def _energy_scale(self, entity):
        """Multiplier converting `entity`'s native energy unit to kWh.

        Read from unit_of_measurement rather than assumed, so swapping a Wh counter
        for a kWh one (as the Modbus migration did) can't silently rescale the fit
        by 1000x. Unknown units fall back to 1.0 with a warning.
        """
        if entity in self._scale_cache:
            return self._scale_cache[entity]
        unit = (self.get_state(entity, attribute="unit_of_measurement") or "").strip()
        scale = {"kWh": 1.0, "Wh": 0.001, "MWh": 1000.0}.get(unit)
        if scale is None:
            self.log("energy scale: %s has unrecognized unit %r, assuming kWh",
                     entity, unit, level="WARNING")
            scale = 1.0
        self._scale_cache[entity] = scale
        return scale

    def _hourly_delta(self, entity):
        """Per-hour non-negative increment of a cumulative counter -> {hour: delta}.

        Each increment is attributed to the hour of the LATER sample, carrying the
        last known value across hour boundaries. The previous first/last-within-hour
        approach silently dropped any increment that spanned an hour boundary, which
        matters because these counters only emit a state when the value CHANGES:
        a flat hour records nothing at all, so the first sample of an active hour is
        already mid-rise and 'last - first' undercounts it.
        """
        out = {}
        prev = None
        for tsec, v in self._series(entity):
            h = int(tsec // 3600)
            out.setdefault(h, 0.0)
            if prev is not None and v >= prev:      # ignore counter resets
                out[h] += v - prev
            prev = v
        return out

    def _hourly_change(self, entity):
        """Per-hour signed change of a level entity (e.g. SoC) -> {hour: delta}.

        Same boundary-carry reasoning as _hourly_delta: SoC is also recorded only on
        change, so the hour's true change starts from the previous hour's last value.
        """
        out = {}
        prev = None
        for tsec, v in self._series(entity):
            h = int(tsec // 3600)
            out.setdefault(h, 0.0)
            if prev is not None:
                out[h] += v - prev
            prev = v
        return out

    def _hourly_gear_energy(self):
        """Per-hour, per-gear charge/discharge energy (kWh) from the battery-power series.

        Trapezoidal integration of |power| between consecutive samples; each interval
        is bucketed into a gear by |power| vs level1_w/level2_w and signed by power
        (neg = charge, pos = discharge). Gaps > 15 min and sign-flip intervals are
        skipped. Returns {hour: {'c': [g0,g1,g2], 'd': [g0,g1,g2]}}.
        """
        ser = self._series(self.e_power)
        out = {}
        for (t0, p0), (t1, p1) in zip(ser, ser[1:]):
            dt = t1 - t0
            if dt <= 0 or dt > 900:                 # skip gaps > 15 min
                continue
            if p0 * p1 < 0:                          # skip charge<->discharge transitions
                continue
            mag = abs(p0)
            if mag < 1.0:                            # idle
                continue
            e_kwh = 0.5 * (abs(p0) + abs(p1)) / 1000.0 * (dt / 3600.0)
            g = 0 if mag <= self.level1_w else (1 if mag <= self.level2_w else 2)
            h = int(t0 // 3600)
            rec = out.setdefault(h, {"c": [0.0, 0.0, 0.0], "d": [0.0, 0.0, 0.0]})
            rec["c" if p0 < 0 else "d"][g] += e_kwh
        return out

    def _series(self, entity):
        """Parsed [(epoch_seconds, value), ...] from recorder history, chronological.

        Robust to AppDaemon's get_history returning a flat list, a list-per-entity,
        or a dict keyed by entity_id, and to timestamps being datetime or ISO strings.
        """
        try:
            hist = self.get_history(entity_id=entity, days=self.calib_days)
        except Exception as ex:  # noqa: BLE001
            self.log("recalibrate: get_history(%s) failed: %s", entity, ex, level="WARNING")
            return []
        if not hist:
            return []
        if isinstance(hist, dict):
            vals = list(hist.values())
            series = vals[0] if (vals and isinstance(vals[0], (list, tuple))) else vals
        elif isinstance(hist, (list, tuple)):
            series = hist[0] if (hist and isinstance(hist[0], (list, tuple))) else hist
        else:
            return []
        out = []
        for it in series:
            if not isinstance(it, dict):
                continue
            try:
                v = float(it.get("state"))
            except (ValueError, TypeError):
                continue
            ts = it.get("last_changed") or it.get("last_updated")
            if isinstance(ts, str):
                try:
                    ts = datetime.fromisoformat(ts)
                except ValueError:
                    continue
            if not isinstance(ts, datetime):
                continue
            out.append((ts.timestamp(), v))
        out.sort(key=lambda r: r[0])
        return out

    def _hourly(self, entity, abs_vals=False):
        """Hourly mean of an entity's recorder history -> {hour_epoch: value}."""
        acc = {}
        for tsec, v in self._series(entity):
            if abs_vals:
                v = abs(v)
            h = int(tsec // 3600)
            s, n = acc.get(h, (0.0, 0))
            acc[h] = (s + v, n + 1)
        return {h: s / n for h, (s, n) in acc.items() if n > 0}

    def _first_last(self, entity):
        """First and last recorded values over the calibration window."""
        s = self._series(entity)
        return (s[0][1], s[-1][1]) if s else (None, None)

    def recalibrate(self, kwargs=None):
        """Daily re-fit entry point.

        The thermal model and the efficiency anchors are fitted INDEPENDENTLY. They
        share nothing but the recorder window, so a bail-out in one (too few samples,
        degenerate or out-of-range fit) must never prevent the other from running.
        """
        s = max(0.0, min(1.0, self.calib_smoothing))
        self._recalibrate_thermal(s)
        self._recalibrate_efficiency(s)
        self.solve_and_publish("recalibrate")

    def _recalibrate_thermal(self, smoothing):
        """Re-fit alpha (heat), beta (cooling) and ambient from history; blend in."""
        try:
            temp_h = self._hourly(self.e_temp)
            pow_h = self._hourly(self.e_power, abs_vals=True)
            self.log("recalibrate: temp_hours=%d power_hours=%d (window=%dd)",
                     len(temp_h), len(pow_h), self.calib_days)
            hours = sorted(set(temp_h) & set(pow_h))
            X, y = [], []
            for h in hours:
                if (h - 1) in temp_h:
                    tprev = temp_h[h - 1]
                    X.append([tprev, pow_h[h], 1.0])
                    y.append(temp_h[h] - tprev)
            if len(y) < 24:
                self.log("recalibrate: only %d samples, skipping", len(y), level="WARNING")
                return
            X = np.asarray(X)
            y = np.asarray(y)
            coef, *_ = np.linalg.lstsq(X, y, rcond=None)
            a, b, c = float(coef[0]), float(coef[1]), float(coef[2])
            beta_h, gamma_h = -a, b
            if beta_h <= 1e-3 or gamma_h <= 0:
                self.log("recalibrate: degenerate fit (beta=%.3f gamma=%.5f), skipping",
                         beta_h, gamma_h, level="WARNING")
                return
            alpha = gamma_h * 1000.0          # C per kWh throughput
            beta_slot = beta_h * 0.25         # cooling fraction per 15-min slot
            t_amb = c / beta_h
            pred = X @ coef
            denom = ((y - y.mean()) ** 2).sum()
            r2 = 1.0 - ((y - pred) ** 2).sum() / denom if denom > 1e-9 else 0.0
            if not (0.3 <= alpha <= 6.0 and 0.005 <= beta_slot <= 0.2 and 10.0 <= t_amb <= 40.0):
                self.log("recalibrate: out-of-range fit (alpha=%.2f beta=%.3f Tamb=%.1f R2=%.2f), "
                         "keeping current", alpha, beta_slot, t_amb, r2, level="WARNING")
                return
            s = smoothing
            self.heat_alpha = (1 - s) * self.heat_alpha + s * alpha
            self.cool_beta = (1 - s) * self.cool_beta + s * beta_slot
            self.t_amb = (1 - s) * self.t_amb + s * t_amb
            self._apply_heat()
            self.calib_r2 = round(r2, 2)
            self.calib_n = len(y)
            self.calib_at = datetime.now(timezone.utc).isoformat()
            self.log("recalibrated thermal model (n=%d R2=%.2f -> blended): "
                     "alpha=%.2f C/kWh, beta=%.3f/slot, Tamb=%.1fC (gears=%s)",
                     len(y), r2, self.heat_alpha, self.cool_beta, self.t_amb,
                     [round(x, 2) for x in self.heat_a])
        except Exception as ex:  # noqa: BLE001 - never let calibration crash the app
            self.log("recalibrate thermal failed: %s", ex, level="ERROR")

    def _recalibrate_efficiency(self, smoothing):
        """Separate charge & discharge efficiency from the per-hour energy balance.

        Each hour:  dStored_h = ceff * gridin_h  -  (1/deff) * gridout_h
        Least-squares over the active hours gives [ceff, 1/deff], which separates the
        two sides (charge-heavy hours pin ceff, discharge-heavy hours pin deff).
        The gentle-gear anchors track them; faster gears keep their measured offset
        until they have enough throughput to be fitted directly.
        """
        try:
            gin = self._hourly_delta(self.e_grid_in)     # imported per hour, native unit
            gout = self._hourly_delta(self.e_grid_out)   # exported per hour, native unit
            dsoc = self._hourly_change(self.soc_entity)  # %SoC change per hour
            s_in = self._energy_scale(self.e_grid_in)    # -> kWh
            s_out = self._energy_scale(self.e_grid_out)
            # UNION, not intersection. The counters only emit on change, so an hour
            # spent purely charging has no discharge-counter row at all (and vice
            # versa). Intersecting demanded both counters move in the SAME hour --
            # which for a battery that charges overnight and discharges at peak is
            # only ever the one transition hour. That is why this fit reported
            # "only 1 active hours" and skipped every night. A counter with no row
            # in an hour moved by zero, which is data, not absence of data.
            hours = sorted((set(gin) | set(gout)) & set(dsoc))
            X, y = [], []
            for h in hours:
                gin_k = gin.get(h, 0.0) * s_in
                gout_k = gout.get(h, 0.0) * s_out
                if gin_k + gout_k < 0.05:                # skip near-idle hours
                    continue
                X.append([gin_k, -gout_k])
                y.append(dsoc[h] / 100.0 * self.CAP)
            if len(y) < 12:
                self.log("recalibrate eff: only %d active hours, skipping",
                         len(y), level="WARNING")
                return
            coef, *_ = np.linalg.lstsq(np.asarray(X), np.asarray(y), rcond=None)
            ceff, inv_deff = float(coef[0]), float(coef[1])
            if inv_deff <= 0.5:
                self.log("recalibrate eff: bad discharge coef %.3f, skipping",
                         inv_deff, level="WARNING")
                return
            deff = 1.0 / inv_deff
            if not (0.70 <= ceff <= 1.0 and 0.70 <= deff <= 1.0):
                self.log("recalibrate eff: out of range (ceff=%.3f deff=%.3f), keeping",
                         ceff, deff, level="WARNING")
                return
            self.ceff_slow = (1 - smoothing) * self.ceff_slow + smoothing * ceff
            self.deff_slow = (1 - smoothing) * self.deff_slow + smoothing * deff
            self._apply_eff()                    # seed gears from the anchor+offset prior
            self._recalibrate_gear_efficiency()  # then refine mid/full from data
            self.log("recalibrated efficiency (n=%d): charge=%.3f discharge=%.3f "
                     "round-trip=%.3f; ceff_gears=%s%s deff_gears=%s%s",
                     len(y), self.ceff_slow, self.deff_slow,
                     self.ceff_slow * self.deff_slow,
                     [round(x, 3) for x in self.ceff_gears], self.eff_c_backed,
                     [round(x, 3) for x in self.deff_gears], self.eff_d_backed)
        except Exception as ex:  # noqa: BLE001
            self.log("recalibrate eff failed: %s", ex, level="ERROR")

    def _recalibrate_gear_efficiency(self):
        """Fit PER-GEAR efficiency from history (ridge-regularized to the anchor prior).

        Each hour's metered import/export is split across the power gears it actually
        ran in (from the battery-power integral), then the energy balance
            dStored_h = sum_g ceff_g*gc_g  -  sum_g (1/deff_g)*gd_g
        is least-squares fit with Tikhonov regularization toward the anchor+offset prior
        (strength calib_gear_prior_kwh). A gear with little throughput stays at its prior;
        one with plenty of throughput is driven by its own data. gear-0 stays tied to the
        calibrated slow anchor; faster gears are kept within a SANITY BAND around the
        anchor rather than forced monotonic -- the measured conversion curve peaks at
        the mid gear (fixed inverter losses dominate at low power), so a faster gear
        genuinely can beat a slower one.
        """
        try:
            gearE = self._hourly_gear_energy()
            gin = self._hourly_delta(self.e_grid_in)
            gout = self._hourly_delta(self.e_grid_out)
            dsoc = self._hourly_change(self.soc_entity)
            s_in = self._energy_scale(self.e_grid_in)    # -> kWh
            s_out = self._energy_scale(self.e_grid_out)
            # union of the two counters, same reasoning as _recalibrate_efficiency
            hours = sorted(set(gearE) & (set(gin) | set(gout)) & set(dsoc))
            rows, y = [], []
            Cg = np.zeros(3)
            Dg = np.zeros(3)
            for h in hours:
                gin_k = gin.get(h, 0.0) * s_in
                gout_k = gout.get(h, 0.0) * s_out
                if gin_k + gout_k < 0.05:
                    continue
                ec = gearE[h]["c"]
                ed = gearE[h]["d"]
                sec, sed = sum(ec), sum(ed)
                # ambiguous: meter moved energy the power series can't attribute to a gear
                if (gin_k > 0.05 and sec < 1e-6) or (gout_k > 0.05 and sed < 1e-6):
                    continue
                gc = [ec[g] / sec * gin_k if sec > 1e-6 else 0.0 for g in range(3)]
                gd = [ed[g] / sed * gout_k if sed > 1e-6 else 0.0 for g in range(3)]
                rows.append(gc + [-gd[0], -gd[1], -gd[2]])
                y.append(dsoc[h] / 100.0 * self.CAP)
                Cg += gc
                Dg += gd
            if len(y) < 8:
                self.log("gear-eff: only %d usable hours, keeping offset assumption",
                         len(y))
                return
            A = np.asarray(rows)
            yv = np.asarray(y)
            prior = np.array([self.ceff_gears[0], self.ceff_gears[1], self.ceff_gears[2],
                              1.0 / self.deff_gears[0], 1.0 / self.deff_gears[1],
                              1.0 / self.deff_gears[2]])
            lam = self.calib_gear_prior_kwh ** 2
            theta = np.linalg.solve(A.T @ A + lam * np.eye(6), A.T @ yv + lam * prior)
            ceff_fit, dinv_fit = theta[0:3], theta[3:6]
            self.ceff_gears[0] = self.ceff_slow          # headline stays the calibrated anchor
            self.deff_gears[0] = self.deff_slow
            self.eff_c_backed[0] = bool(Cg[0] >= self.calib_gear_min_kwh)
            self.eff_d_backed[0] = bool(Dg[0] >= self.calib_gear_min_kwh)
            for g in (1, 2):
                self.ceff_gears[g] = max(0.70, min(0.99, ceff_fit[g]))
                if dinv_fit[g] > 0.5:
                    self.deff_gears[g] = max(0.70, min(0.99, 1.0 / dinv_fit[g]))
                self.eff_c_backed[g] = bool(Cg[g] >= self.calib_gear_min_kwh)
                self.eff_d_backed[g] = bool(Dg[g] >= self.calib_gear_min_kwh)
            # Sanity band, NOT monotonicity: the inverter's conversion curve peaks
            # at mid load (measured 94.7/96.0/95.9% charge, 91.7/92.5/92.1%
            # discharge, AC-vs-DC power on steady plateaus), so faster gears CAN
            # legitimately beat slow. Just keep fits within a plausible distance
            # of the calibrated anchor so a thin/noisy fit can't run away.
            for g in (1, 2):
                self.ceff_gears[g] = float(np.clip(
                    self.ceff_gears[g],
                    self.ceff_gears[0] - self.gear_band_lo,
                    self.ceff_gears[0] + self.gear_band_hi))
                self.deff_gears[g] = float(np.clip(
                    self.deff_gears[g],
                    self.deff_gears[0] - self.gear_band_lo,
                    self.deff_gears[0] + self.gear_band_hi))
            self.log("gear-eff fit (n=%d): C_kWh=%s D_kWh=%s (min=%.0f)",
                     len(y), [round(float(x), 1) for x in Cg],
                     [round(float(x), 1) for x in Dg], self.calib_gear_min_kwh)
        except Exception as ex:  # noqa: BLE001
            self.log("gear-eff fit failed: %s", ex, level="ERROR")

    # ---- helpers -------------------------------------------------------------
    def num(self, entity, default):
        try:
            return float(self.get_state(entity))
        except (TypeError, ValueError):
            return float(default)

    def get_future_slots(self):
        """Return (anchor_iso, prices, starts) for slots whose end is in the future."""
        data = self.get_state(self.price_entity, attribute="data") or []
        now = datetime.now(timezone.utc)
        prices, starts = [], []
        for e in data:
            try:
                end = datetime.fromisoformat(e["end_time"])
                if end > now:
                    prices.append(float(e["price_per_kwh"]))
                    starts.append(e["start_time"])
            except (KeyError, ValueError, TypeError):
                continue
        anchor = starts[0] if starts else None
        return anchor, prices, starts

    # ---- the thermal-state LP ------------------------------------------------
    def solve_lp(self, prices, soc0, caps_c, caps_d, heat_a, ceff_gears, deff_gears,
                 gentles, floor, t_now, t_max, throughput_penalty=0.0, terminal_value=0.0):
        """
        Power is split into G ascending "gears". Per slot, charge c_i = sum_g c_i^g
        and discharge d_i = sum_g d_i^g, each gear g capped at caps_c[g]/caps_d[g],
        carrying heat coefficient heat_a[g] (ascending = convex) and an objective
        premium gentles[g] (ascending) so the optimizer uses the lowest gear that
        gets the job done and only steps up when price/time/heat-headroom justify.

        Variables x = [c^0..c^{G-1}, d^0..d^{G-1}, s] (each block length N).
        SoC : S_k = soc0 + sum_{i<=k}(sum_g ceff_g*c_i^g - sum_g d_i^g/deff_g),
              floor <= S_k <= CAP
        Heat: heat_i = sum_g heat_a[g]*(c_i^g + d_i^g)
        Temp: T_k = (1-b)^{k+1} T_now + Tamb(1-(1-b)^{k+1}) + sum_{i<=k}(1-b)^{k-i} heat_i
              constrained T_k <= T_max + s_k  (slack heavily penalised)
        Maximize sum p_i(d_i-c_i) - tp*sum(c_i+d_i) + tv*S_N
                 - sum_g gentles[g]*(c^g+d^g) - slack_pen*sum(s_i)
        """
        p = np.asarray(prices, float)
        N = len(p)
        beta, t_amb = self.cool_beta, self.t_amb
        G = len(heat_a)
        L = np.tril(np.ones((N, N)))
        Z = np.zeros((N, N))
        I = np.eye(N)
        idx = np.arange(N)
        diff = idx[:, None] - idx[None, :]
        Wm = np.where(diff >= 0, (1.0 - beta) ** diff, 0.0)

        # SoC: +ceff_g per charge gear, -1/deff_g per discharge gear, 0 for slack
        A_soc = np.hstack([ceff_gears[g] * L for g in range(G)] +
                          [-(1.0 / deff_gears[g]) * L for g in range(G)] + [Z])
        # Temp: heat_a[g] per gear (charge and discharge), -I for slack
        A_temp = np.hstack([heat_a[g] * Wm for g in range(G)] +
                           [heat_a[g] * Wm for g in range(G)] + [-I])
        A_ub = np.vstack([A_soc, -A_soc, A_temp])

        decay = (1.0 - beta) ** (idx + 1)
        b_temp = t_max - decay * t_now - t_amb * (1.0 - decay)
        b_ub = np.concatenate([
            np.full(N, self.CAP - soc0),     # S_k <= CAP
            np.full(N, soc0 - floor),        # S_k >= floor
            b_temp,                          # T_k <= T_max (+ slack)
        ])

        base_c = p + throughput_penalty
        base_d = -p + throughput_penalty
        # terminal value of stored energy depends on the gear efficiency:
        #   dS_N/dc^g = ceff_g ;  dS_N/dd^g = -1/deff_g
        cobj = np.concatenate(
            [base_c - terminal_value * ceff_gears[g] + gentles[g] for g in range(G)] +
            [base_d + terminal_value / deff_gears[g] + gentles[g] for g in range(G)] +
            [np.full(N, self.slack_pen)]
        )
        bounds = []
        for g in range(G):
            bounds += [(0, max(0.0, caps_c[g]))] * N
        for g in range(G):
            bounds += [(0, max(0.0, caps_d[g]))] * N
        bounds += [(0, None)] * N

        res = linprog(cobj, A_ub=csr_matrix(A_ub), b_ub=b_ub,
                      bounds=bounds, method="highs")
        if not res.success:
            return None
        x = res.x
        c = np.zeros(N)
        d = np.zeros(N)
        heat = np.zeros(N)
        batt_gain = np.zeros(N)
        batt_drop = np.zeros(N)
        for g in range(G):
            cg = x[g * N:(g + 1) * N]
            c += cg
            heat += heat_a[g] * cg
            batt_gain += ceff_gears[g] * cg        # energy stored (after charge losses)
        for g in range(G):
            dg = x[(G + g) * N:(G + g + 1) * N]
            d += dg
            heat += heat_a[g] * dg
            batt_drop += dg / deff_gears[g]         # battery drop per kWh delivered to grid
        soc = soc0 + np.cumsum(batt_gain - batt_drop)
        temp = decay * t_now + t_amb * (1.0 - decay) + (Wm @ heat)
        margin = float(p @ (d - c))
        return c, d, soc, temp, margin

    def _takeover_active(self):
        """True once now >= the datetime in takeover_entity (input_datetime)."""
        if not self.takeover_entity:
            return False
        raw = self.get_state(self.takeover_entity)
        try:
            when = datetime.fromisoformat(str(raw)).astimezone()
        except (TypeError, ValueError):
            return False
        return datetime.now().astimezone() >= when

    def _out_entity(self):
        return self.legacy_plan_entity if self._takeover_active() else self.plan_entity

    # ---- main ----------------------------------------------------------------
    def solve_and_publish(self, reason):
        try:
            anchor, prices, starts = self.get_future_slots()
            soc_pct = self.num(self.soc_entity, 50.0)
            soc0 = soc_pct / 100.0 * self.CAP

            if anchor is None or len(prices) < 4:
                self.set_state(self._out_entity(), state="idle", attributes={
                    "friendly_name": "Venus LP plan",
                    "icon": "mdi:robot-outline",
                    "plan": [], "anchor": None, "slot_minutes": 15,
                    "note": "not enough future price data",
                    "solved_at": datetime.now(timezone.utc).isoformat(),
                })
                self.log("LP: insufficient price data (%s slots) [%s]", len(prices), reason)
                return

            charge_w = self.num(self.e_charge_w, 2500.0)
            discharge_w = self.num(self.e_discharge_w, 2500.0)
            reserve = self.num(self.e_reserve, 10.0) / 100.0
            penalty = self.num(self.e_throughput, 0.0)
            terminal = self.num(self.e_terminal, 0.0)
            t_now = self.num(self.e_temp, self.t_amb)
            t_max = self.num(self.e_temp_max, 44.0)
            gentle = self.num(self.e_gentle, 0.0)

            c_max = charge_w / 1000.0 * self.H
            d_max = discharge_w / 1000.0 * self.H
            # gear boundaries (kWh/slot): 0..level1, level1..level2, level2..max
            b1 = self.level1_w / 1000.0 * self.H
            b2 = self.level2_w / 1000.0 * self.H
            caps_c = [min(b1, c_max), max(0.0, min(b2, c_max) - b1), max(0.0, c_max - b2)]
            caps_d = [min(b1, d_max), max(0.0, min(b2, d_max) - b1), max(0.0, d_max - b2)]
            heat_a = self.heat_a
            # gentle premium ascends per gear: gear1 free, gear2 +gentle, gear3 +2*gentle
            gentles = [gentle * g for g in range(len(heat_a))]
            # respect the reserve floor, but never make the LP infeasible if the
            # battery is already below it.
            floor = min(reserve * self.CAP, soc0)

            out = self.solve_lp(prices, soc0, caps_c, caps_d, heat_a, self.ceff_gears,
                                self.deff_gears, gentles, floor, t_now, t_max,
                                penalty, terminal)
            if out is None:
                self.log("LP: solver did not converge [%s]", reason, level="WARNING")
                return
            c, d, soc, temp, margin = out

            plan = []
            cycles_out = 0.0
            for i in range(len(prices)):
                if c[i] > self.ACT_THRESH:
                    action, power = "charge", -int(round(c[i] / self.H * 1000))
                elif d[i] > self.ACT_THRESH:
                    action, power = "discharge", int(round(d[i] / self.H * 1000))
                    cycles_out += d[i]
                else:
                    action, power = "idle", 0
                plan.append({
                    "start": starts[i],
                    "action": action,
                    "power_w": power,                       # signed: -charge / +discharge
                    "price": round(prices[i], 4),
                    "soc_pct": round(float(soc[i]) / self.CAP * 100.0, 1),
                    "temp_c": round(float(temp[i]), 1),     # predicted battery temp
                })

            peak_temp = round(float(temp.max()), 1)
            current = plan[0]["action"]
            self.set_state(self._out_entity(), state=current, attributes={
                "friendly_name": "Venus LP plan",
                "icon": "mdi:robot-outline",
                "plan": plan,
                "anchor": anchor,
                "slot_minutes": 15,
                "horizon_slots": len(plan),
                "margin_eur": round(margin, 3),
                "cycles": round(cycles_out / self.CAP, 2),
                "soc0_pct": round(soc_pct, 1),
                "throughput_penalty": penalty,
                "terminal_value": terminal,
                "battery_temp": t_now,
                "temp_max": t_max,
                "predicted_peak_temp": peak_temp,
                "heat_alpha": round(self.heat_alpha, 3),
                "cool_beta": round(self.cool_beta, 4),
                "ambient_c": round(self.t_amb, 1),
                "charge_eff": round(self.ceff_slow, 3),
                "discharge_eff": round(self.deff_slow, 3),
                "round_trip_eff": round(self.ceff_slow * self.deff_slow, 3),
                "ceff_gears": [round(x, 3) for x in self.ceff_gears],
                "deff_gears": [round(x, 3) for x in self.deff_gears],
                "ceff_gears_measured": list(self.eff_c_backed),
                "deff_gears_measured": list(self.eff_d_backed),
                "calib_r2": self.calib_r2,
                "calib_n": self.calib_n,
                "calib_at": self.calib_at,
                "strategy": "Optimal (LP)",
                "solved_at": datetime.now(timezone.utc).isoformat(),
                "trigger": reason,
            })
            self.log(
                "LP solved [%s]: now=%s margin=EUR%.3f cycles=%.2f slots=%d "
                "soc0=%.0f%% temp=%.0fC->peak%.0fC (max%.0f)",
                reason, current, margin, cycles_out / self.CAP, len(plan),
                soc_pct, t_now, peak_temp, t_max,
            )
        except Exception as ex:  # noqa: BLE001 - never let a solve crash the app
            self.log("LP solve failed [%s]: %s", reason, ex, level="ERROR")