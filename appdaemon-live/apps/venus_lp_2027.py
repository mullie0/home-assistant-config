"""
Venus LP 2027 -- self-consumption-first battery planner (AppDaemon, SHADOW MODE).

Why: from 1 Jan 2027 Dutch net metering (saldering) ends. An exported kWh then earns
only the feed-in price (~EPEX), while an imported kWh still costs EPEX + markup + VAT
+ energy tax. The current VenusLP values charge and discharge at ONE all-in price, so
it happily discharges 2.5 kW into the grid in the evening. In 2027 that loses money.

What this app does
- Solves an LP every 15 min over all known quarter-hours with TWO price vectors:
  import price and export (feed-in) price, plus a forecast of the house's net load
  (true house use minus solar; the battery's own flow is taken out).
- Decision per slot: grid import, grid export, battery charge, battery discharge.
  Balance:  import - export = net_load + charge - discharge
- By default the battery may only discharge up to the forecast net load
  ("cover the house"), never into the grid. A helper can allow export for rare spikes.
- Keeps the thermal limit of the live LP (reads alpha/beta/ambient/efficiencies from
  the live app's published sensors, so calibration is not duplicated).
- Publishes sensor.venus_lp_plan_2027. It does NOT touch the battery. The live
  automation keeps acting on sensor.venus_lp_plan until we switch over.
- Also prices the live plan under the same 2027 rules, so the dashboard shows
  EUR/day for "today's strategy" vs "2027 strategy" before go-live.

Net-load forecast
- Every minute it samples house_power_entity and solar_power_entity and keeps a
  rolling per-quarter-hour history (28 days) in a JSON file next to this app.
- Forecast for a future slot = median of the same quarter-hour on the same day type
  (weekday / weekend) over the stored days; falls back to all days, then to the
  last 24 h mean while history is short.

Actions in the published plan (for the later actuator)
- charge     -> RS485 force charge at power_w (as now)
- cover      -> release to the Marstek's own anti-feed mode (follows the meter)
- hold       -> RS485 standby (keep energy for later)
- export     -> RS485 force discharge at power_w (only if export allowed)
"""
import json
import os
import statistics
from datetime import datetime, timedelta, timezone

import numpy as np
from scipy.optimize import linprog
from scipy.sparse import csr_matrix

import appdaemon.plugins.hass.hassapi as hass

H = 0.25  # hours per slot


class VenusLP2027(hass.Hass):

    def initialize(self):
        a = self.args
        self.import_entity = a.get("import_price_entity", "sensor.power_price_import")
        # Shadow mode: use the real feed-in price now, to see 2027 behaviour in December.
        # After go-live switch to sensor.power_price_export_value (= import price before
        # the saldering end date, feed-in after it).
        self.export_entity = a.get("export_price_entity", "sensor.power_price_feed_in")
        self.soc_entity = a.get("soc_entity", "sensor.marstek_venus_modbus_battery_soc")
        self.temp_entity = a.get("temp_entity", "sensor.marstek_venus_modbus_internal_temperature")
        self.cap_entity = a.get("capacity_entity", "sensor.marstek_venus_modbus_battery_total_energy")
        self.house_entity = a.get("house_power_entity", "sensor.house_power_usage")
        self.solar_entity = a.get("solar_power_entity", "sensor.total_solar")
        # sensor.house_power_usage = grid + solar, so the battery is hidden in it.
        # Marstek AC power is +discharge / -charge; adding it back gives the true house load.
        self.batt_ac_entity = a.get("battery_ac_power_entity", "sensor.marstek_venus_modbus_ac_power")
        self.live_plan_entity = a.get("live_plan_entity", "sensor.venus_lp_plan")
        self.plan_entity = a.get("plan_entity", "sensor.venus_lp_plan_2027")
        # Go-live: from the time in takeover_entity this app also publishes the plan
        # the battery automation acts on (actuator_plan_entity), in the live LP's format,
        # and reads the old LP (still calibrating) from legacy_plan_entity.
        self.takeover_entity = a.get("takeover_entity")
        self.actuator_plan_entity = a.get("actuator_plan_entity", "sensor.venus_lp_plan")
        self.legacy_plan_entity = a.get("legacy_plan_entity", "sensor.venus_lp_plan_legacy")

        self.e_charge_w = a.get("charge_power_entity", "input_number.venus_charge_power")
        self.e_discharge_w = a.get("discharge_power_entity", "input_number.venus_discharge_power")
        self.e_reserve = a.get("reserve_soc_entity", "input_number.venus_reserve_soc")
        self.e_throughput = a.get("throughput_penalty_entity", "input_number.venus_throughput_penalty")
        self.e_temp_max = a.get("temp_max_entity", "input_number.venus_temp_max")
        self.e_export_ok = a.get("export_allowed_entity", "input_boolean.venus_battery_export_allowed")

        self.history_days = int(a.get("history_days", 28))
        self.act_thresh = float(a.get("action_threshold_kwh", 0.02))
        self.slack_pen = 10.0
        # Runtime data lives outside the git-tracked app folder (store_path),
        # so Git pull never sees local changes.
        self.store = a.get("store_path", os.path.join(
            os.path.dirname(os.path.abspath(__file__)), "venus_lp_2027_load.json"))
        self.load_hist = self._load_store()   # {"YYYY-MM-DDTHH:MM": mean_net_kw}
        self.acc = {"slot": None, "sum": 0.0, "n": 0}

        self.run_every(self.sample, "now+5", 60)
        self.run_every(self.solve, "now+30", int(a.get("interval", 300)))
        self.listen_state(self.on_price, self.import_entity, attribute="data")
        self.listen_state(self.on_price, self.export_entity, attribute="data")
        self.log("VenusLP2027 shadow planner started (import=%s export=%s, %d load slots stored)",
                 self.import_entity, self.export_entity, len(self.load_hist))

    # ---------------------------------------------------------------- helpers
    def num(self, entity, default):
        try:
            return float(self.get_state(entity))
        except (TypeError, ValueError):
            return float(default)

    def attr_num(self, entity, attr, default):
        try:
            return float(self.get_state(entity, attribute=attr))
        except (TypeError, ValueError):
            return float(default)

    @staticmethod
    def slot_key(dt):
        dt = dt.astimezone()
        return dt.replace(minute=dt.minute - dt.minute % 15, second=0,
                          microsecond=0).strftime("%Y-%m-%dT%H:%M")

    def _load_store(self):
        try:
            with open(self.store) as f:
                return json.load(f)
        except (OSError, ValueError):
            return {}

    def _save_store(self):
        cutoff = (datetime.now() - timedelta(days=self.history_days)).strftime("%Y-%m-%dT%H:%M")
        self.load_hist = {k: v for k, v in self.load_hist.items() if k >= cutoff}
        tmp = self.store + ".tmp"
        with open(tmp, "w") as f:
            json.dump(self.load_hist, f)
        os.replace(tmp, self.store)

    # ---------------------------------------------------------- load sampling
    def sample(self, kwargs):
        house = self.num(self.house_entity, float("nan"))
        solar = self.num(self.solar_entity, 0.0)
        batt_ac = self.num(self.batt_ac_entity, 0.0)
        if house != house:  # NaN: house sensor unavailable
            return
        key = self.slot_key(datetime.now(timezone.utc))
        if self.acc["slot"] not in (None, key) and self.acc["n"] >= 5:
            self.load_hist[self.acc["slot"]] = round(self.acc["sum"] / self.acc["n"], 3)
            try:
                self._save_store()
            except OSError as ex:
                self.log("could not save load history: %s", ex, level="WARNING")
        if self.acc["slot"] != key:
            self.acc = {"slot": key, "sum": 0.0, "n": 0}
        self.acc["sum"] += (house + batt_ac - solar) / 1000.0   # kW, battery excluded
        self.acc["n"] += 1

    def forecast_net_load(self, starts):
        """kWh per slot: median of same quarter-hour, same day type."""
        by_qh = {}
        for k, v in self.load_hist.items():
            d = datetime.strptime(k, "%Y-%m-%dT%H:%M")
            wk = d.weekday() >= 5
            by_qh.setdefault((d.hour, d.minute, wk), []).append(v)
            by_qh.setdefault((d.hour, d.minute, None), []).append(v)
        recent = list(self.load_hist.values())[-96:]
        flat = statistics.mean(recent) if recent else 0.6   # kW fallback
        out = []
        for s in starts:
            d = datetime.fromisoformat(s).astimezone()
            vals = by_qh.get((d.hour, d.minute, d.weekday() >= 5)) or \
                by_qh.get((d.hour, d.minute, None))
            kw = statistics.median(vals) if vals and len(vals) >= 3 else flat
            out.append(kw * H)
        return np.asarray(out, float)

    # ------------------------------------------------------------------ prices
    def _series(self, entity):
        data = self.get_state(entity, attribute="data") or []
        now = datetime.now(timezone.utc)
        out = {}
        for e in data:
            try:
                if datetime.fromisoformat(e["end_time"]) > now:
                    out[e["start_time"]] = float(e["price_per_kwh"])
            except (KeyError, ValueError, TypeError):
                continue
        return out

    def get_slots(self):
        imp = self._series(self.import_entity)
        exp = self._series(self.export_entity)
        starts = sorted((s for s in imp if s in exp), key=lambda s: datetime.fromisoformat(s))
        return starts, np.array([imp[s] for s in starts]), np.array([exp[s] for s in starts])

    # ---------------------------------------------------------------------- LP
    def solve_lp(self, pi, pe, L, soc0, cap, floor, cmax, dmax, ceff, deff,
                 alpha, beta, t_amb, t_now, t_max, tp, export_ok):
        """
        x = [c, d, imp, exp, slack]  (each N, kWh per slot except slack in C)
        min  sum pi*imp - pe*exp + tp*(c+d) - tv*S_N + pen*slack
        s.t. imp - exp - c + d = L                    (energy balance)
             floor <= soc0 + cumsum(ceff*c - d/deff) <= cap
             T_k <= t_max + slack_k                   (thermal, as live LP)
             d <= max(L,0)  unless export allowed     (no battery-to-grid)
             exp <= max(-L,0) + d                     (only surplus or battery exports)
        Terminal value tv = median import price * deff: energy left over is worth
        what it will save later, so the LP does not dump it at the horizon end.
        """
        N = len(pi)
        Lt = np.tril(np.ones((N, N)))
        Z, I = np.zeros((N, N)), np.eye(N)
        idx = np.arange(N)
        diff = idx[:, None] - idx[None, :]
        Wm = np.where(diff >= 0, (1.0 - beta) ** diff, 0.0)
        decay = (1.0 - beta) ** (idx + 1)

        A_eq = csr_matrix(np.hstack([-I, I, I, -I, Z]))
        b_eq = L

        A_soc = np.hstack([ceff * Lt, -(1.0 / deff) * Lt, Z, Z, Z])
        A_temp = np.hstack([alpha * Wm, alpha * Wm, Z, Z, -I])
        A_exp = np.hstack([Z, -I, Z, I, Z])            # exp - d <= max(-L,0)
        A_ub = np.vstack([A_soc, -A_soc, A_temp, A_exp])
        b_ub = np.concatenate([
            np.full(N, cap - soc0),
            np.full(N, soc0 - floor),
            t_max - decay * t_now - t_amb * (1.0 - decay),
            np.maximum(-L, 0.0),
        ])

        tv = float(np.median(pi)) * deff
        c_obj = np.concatenate([
            tp - tv * ceff * np.ones(N),
            tp + tv / deff * np.ones(N),
            pi, -pe,
            np.full(N, self.slack_pen),
        ])
        d_cap = [dmax] * N if export_ok else [min(dmax, max(0.0, l)) for l in L]
        bounds = ([(0, cmax)] * N + [(0, dc) for dc in d_cap] +
                  [(0, None)] * N + [(0, None)] * N + [(0, None)] * N)
        res = linprog(c_obj, A_ub=csr_matrix(A_ub), b_ub=b_ub, A_eq=A_eq, b_eq=b_eq,
                      bounds=bounds, method="highs")
        if not res.success:
            return None
        x = res.x
        c, d = x[:N], x[N:2 * N]
        imp, exp = x[2 * N:3 * N], x[3 * N:4 * N]
        soc = soc0 + np.cumsum(ceff * c - d / deff)
        temp = decay * t_now + t_amb * (1.0 - decay) + Wm @ (alpha * (c + d))
        return c, d, imp, exp, soc, temp

    @staticmethod
    def grid_cost(pi, pe, L, c, d):
        g = L + c - d
        return float(np.sum(np.maximum(g, 0) * pi - np.maximum(-g, 0) * pe))

    def live_plan_vectors(self, starts):
        """Live LP plan as (c, d) kWh per slot, aligned to our starts."""
        plan = self.get_state(self.source_plan_entity(), attribute="plan") or []
        by = {p.get("start"): p for p in plan}
        c, d = np.zeros(len(starts)), np.zeros(len(starts))
        for i, s in enumerate(starts):
            p = by.get(s)
            if not p:
                continue
            w = float(p.get("power_w", 0) or 0)
            if p.get("action") == "charge":
                c[i] = abs(w) / 1000.0 * H
            elif p.get("action") == "discharge":
                d[i] = abs(w) / 1000.0 * H
        return c, d

    def takeover_active(self):
        if not self.takeover_entity:
            return False
        try:
            when = datetime.fromisoformat(str(self.get_state(self.takeover_entity))).astimezone()
        except (TypeError, ValueError):
            return False
        return datetime.now().astimezone() >= when

    def source_plan_entity(self):
        """Where the old LP publishes: its own entity before go-live, legacy after."""
        return self.legacy_plan_entity if self.takeover_active() else self.live_plan_entity

    def publish_actuator_plan(self, plan, starts, cost_none, cost_2027):
        """Publish our plan as sensor.venus_lp_plan in the live LP's format, so the
        existing automation, watchdogs and dashboards keep working unchanged.
        charge -> charge, cover/export -> discharge, hold -> idle. The planned
        discharge for 'cover' is a forecast; the cover follower automation trims
        it to the real house load so the battery does not feed the grid."""
        amap = {"charge": "charge", "cover": "discharge", "export": "discharge", "hold": "idle"}
        out = []
        for p in plan:
            a = amap.get(p["action"], "idle")
            w = p["power_w"] if a != "idle" else 0
            out.append({"start": p["start"], "action": a, "power_w": w,
                        "action_2027": p["action"], "price": p["import_price"],
                        "export_price": p["export_price"], "soc_pct": p["soc_pct"],
                        "temp_c": p["temp_c"]})
        # Keep the old LP's calibration attributes (dashboards read them).
        legacy = self.get_state(self.legacy_plan_entity, attribute="all") or {}
        attrs = dict(legacy.get("attributes") or {})
        attrs.update({
            "friendly_name": "Venus LP plan",
            "icon": "mdi:robot-outline",
            "plan": out,
            "anchor": starts[0],
            "slot_minutes": 15,
            "horizon_slots": len(out),
            "margin_eur": round(cost_none - cost_2027, 3),
            "strategy": "Optimal 2027 (LP)",
            "source": self.plan_entity,
            "solved_at": datetime.now(timezone.utc).isoformat(),
            "trigger": "venus_lp_2027",
        })
        self.set_state(self.actuator_plan_entity, state=out[0]["action"], attributes=attrs)

    # -------------------------------------------------------------------- main
    def on_price(self, entity, attribute, old, new, kwargs):
        self.run_in(self.solve, 5)

    def solve(self, kwargs=None):
        try:
            starts, pi, pe = self.get_slots()
            if len(starts) < 8:
                self._publish_idle("not enough future price data (%d slots)" % len(starts))
                return
            cap = self.num(self.cap_entity, 5.12)
            soc_pct = self.num(self.soc_entity, 50.0)
            soc0 = soc_pct / 100.0 * cap
            floor = min(self.num(self.e_reserve, 12.0) / 100.0 * cap, soc0)
            cmax = self.num(self.e_charge_w, 2500.0) / 1000.0 * H
            dmax = self.num(self.e_discharge_w, 2500.0) / 1000.0 * H
            lp = self.source_plan_entity()
            ceff = self.attr_num(lp, "charge_eff", 0.88)
            deff = self.attr_num(lp, "discharge_eff", 0.906)
            alpha = self.attr_num(lp, "heat_alpha", 3.9)
            beta = self.attr_num(lp, "cool_beta", 0.07)
            t_amb = self.attr_num(lp, "ambient_c", 25.0)
            t_now = self.num(self.temp_entity, t_amb)
            t_max = self.num(self.e_temp_max, 44.0)
            tp = self.num(self.e_throughput, 0.01)
            export_ok = self.get_state(self.e_export_ok) == "on"

            L = self.forecast_net_load(starts)
            out = self.solve_lp(pi, pe, L, soc0, cap, floor, cmax, dmax, ceff, deff,
                                alpha, beta, t_amb, t_now, t_max, tp, export_ok)
            if out is None:
                self.log("LP2027: solver did not converge", level="WARNING")
                return
            c, d, imp, exp, soc, temp = out

            plan = []
            for i, s in enumerate(starts):
                if c[i] > self.act_thresh:
                    action, w = "charge", -int(round(c[i] / H * 1000))
                elif d[i] > self.act_thresh:
                    batt_export = max(0.0, d[i] - max(L[i], 0.0))
                    action = "export" if batt_export > self.act_thresh else "cover"
                    w = int(round(d[i] / H * 1000))
                else:
                    action, w = "hold", 0
                plan.append({
                    "start": s, "action": action, "power_w": w,
                    "import_price": round(float(pi[i]), 4),
                    "export_price": round(float(pe[i]), 4),
                    "net_load_w": int(round(L[i] / H * 1000)),
                    "soc_pct": round(float(soc[i]) / cap * 100.0, 1),
                    "temp_c": round(float(temp[i]), 1),
                })

            # Same horizon, same 2027 prices, three strategies. Grid cost alone
            # ignores what is left in the battery at the horizon end, so each
            # strategy is credited for its end SoC (vs soc0) at the same value
            # the LP uses: tv = median import price * discharge eff.
            tv = float(np.median(pi)) * deff
            zero = np.zeros(len(starts))
            lc, ld = self.live_plan_vectors(starts)
            end_2027 = float(soc[-1])
            end_live = float(np.clip(soc0 + np.sum(ceff * lc - ld / deff), 0.0, cap))
            grid_none = self.grid_cost(pi, pe, L, zero, zero)
            grid_2027 = self.grid_cost(pi, pe, L, c, d)
            grid_live = self.grid_cost(pi, pe, L, lc, ld)
            cost_none = grid_none
            cost_2027 = grid_2027 - tv * (end_2027 - soc0)
            cost_live = grid_live - tv * (end_live - soc0)
            batt_to_grid_live = float(np.sum(np.maximum(ld - np.maximum(L, 0), 0)))

            self.set_state(self.plan_entity, state=plan[0]["action"], attributes={
                "friendly_name": "Venus LP plan 2027 (shadow)",
                "icon": "mdi:home-battery-outline",
                "plan": plan,
                "anchor": starts[0],
                "slot_minutes": 15,
                "horizon_slots": len(plan),
                "export_allowed": export_ok,
                "export_price_entity": self.export_entity,
                "grid_cost_2027_plan_eur": round(grid_2027, 2),
                "grid_cost_live_plan_eur": round(grid_live, 2),
                "end_soc_2027_pct": round(end_2027 / cap * 100.0, 1),
                "end_soc_live_pct": round(end_live / cap * 100.0, 1),
                "stored_value_eur_per_kwh": round(tv, 4),
                "cost_no_battery_eur": round(cost_none, 2),
                "cost_2027_plan_eur": round(cost_2027, 2),
                "cost_live_plan_eur": round(cost_live, 2),
                "saving_vs_live_eur": round(cost_live - cost_2027, 2),
                "live_battery_to_grid_kwh": round(batt_to_grid_live, 2),
                "forecast_days_stored": len({k[:10] for k in self.load_hist}),
                "note": ("ACTIVE: drives sensor.venus_lp_plan" if self.takeover_active() else "shadow mode: does not control the battery"),
                "solved_at": datetime.now(timezone.utc).isoformat(),
            })
            # Small numeric sensors with state_class, so the recorder keeps
            # long-term statistics (hourly mean, never purged). The plan sensor
            # itself is too big to keep and is purged after 7 days.
            for key, val, name in (
                ("cost_no_battery", cost_none, "LP2027 compare: battery idle"),
                ("cost_live_plan", cost_live, "LP2027 compare: live plan"),
                ("cost_2027_plan", cost_2027, "LP2027 compare: 2027 plan"),
                ("saving_vs_live", cost_live - cost_2027, "LP2027 compare: saving vs live"),
            ):
                self.set_state("sensor.venus_lp_2027_" + key, state=round(val, 3), attributes={
                    "friendly_name": name, "unit_of_measurement": "EUR",
                    "state_class": "measurement", "icon": "mdi:scale-balance",
                    "horizon_slots": len(plan),
                })
            live = self.takeover_active()
            if live:
                self.publish_actuator_plan(plan, starts, cost_none, cost_2027)
            self.log("LP2027 %s: now=%s slots=%d cost none/live/2027 = %.2f/%.2f/%.2f EUR (end-SoC adjusted)",
                     "ACTIVE" if live else "shadow", plan[0]["action"], len(plan), cost_none, cost_live, cost_2027)
        except Exception as ex:  # noqa: BLE001
            self.log("LP2027 solve failed: %s", ex, level="ERROR")

    def _publish_idle(self, note):
        self.set_state(self.plan_entity, state="hold", attributes={
            "friendly_name": "Venus LP plan 2027 (shadow)", "plan": [], "note": note,
            "solved_at": datetime.now(timezone.utc).isoformat()})
