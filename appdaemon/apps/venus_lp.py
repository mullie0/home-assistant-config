"""
Venus E battery price-arbitrage optimizer (AppDaemon).

Solves the day-ahead arbitrage problem as a linear program (scipy / HiGHS)
on a receding horizon and publishes the full per-slot schedule to
`sensor.venus_lp_plan`. The schedule lives in the entity attributes; the
state is the action for the *current* slot ("charge" / "discharge" / "idle").

The existing `sensor.venus_action` template brain reads the current slot from
this entity when `input_select.venus_strategy` == "Optimal (LP)", so the LP
flows through the single existing actuator automation. No second actuator.

Design notes / invariants (kept identical to the threshold & heuristic modes
so all three strategies are comparable):
  - 15-minute slots, h = 0.25 h
  - charge efficiency 0.95 (battery gains 0.95 * grid draw)
  - discharge efficiency 1.0 (grid receives the full battery drop)
  - usable capacity 5.12 kWh
  - charge limited by input_number.venus_charge_power (W), default 2500
  - discharge limited by input_number.venus_discharge_power (W), default 800
    (the Marstek app's Grid Power Configuration cap; HA cannot raise it)

Tunable knobs (read live from HA each solve):
  - input_number.venus_throughput_penalty  (EUR/kWh)  degradation / anti-cycling
  - input_number.venus_terminal_value      (EUR/kWh)  value of energy left at horizon end
  - input_number.venus_reserve_soc         (%)        SoC floor (clamped to live SoC)

Requires (in the AppDaemon venv):  pip install scipy numpy
"""

import math
from datetime import datetime, timezone

import numpy as np
from scipy.optimize import linprog
from scipy.sparse import csr_matrix

import appdaemon.plugins.hass.hassapi as hass


class VenusLP(hass.Hass):
    # ---- fixed hardware model ------------------------------------------------
    CAP = 5.12          # usable kWh
    EFF_C = 0.95        # charge efficiency (loss modeled on charge side only)
    H = 0.25            # slot length in hours
    ACT_THRESH = 0.002  # kWh below which a slot counts as idle (noise floor)

    def initialize(self):
        a = self.args
        self.price_entity = a.get("price_entity", "sensor.epex_spot_data_total_price")
        self.soc_entity = a.get("soc_entity", "sensor.venus_e_3_0_battery_level")
        self.plan_entity = a.get("plan_entity", "sensor.venus_lp_plan")

        # helpers for the live-tunable parameters (entity, default)
        self.e_charge_w = a.get("charge_power_entity", "input_number.venus_charge_power")
        self.e_discharge_w = a.get("discharge_power_entity", "input_number.venus_discharge_power")
        self.e_reserve = a.get("reserve_soc_entity", "input_number.venus_reserve_soc")
        self.e_throughput = a.get("throughput_penalty_entity", "input_number.venus_throughput_penalty")
        self.e_terminal = a.get("terminal_value_entity", "input_number.venus_terminal_value")

        interval = int(a.get("interval", 900))  # receding-horizon re-solve cadence (s)

        # Re-solve on every new price publication ...
        self.listen_state(self.on_price, self.price_entity, attribute="all")
        # ... and every `interval` seconds from live SoC.
        self.run_every(self.on_timer, "now+5", interval)

        self.log(
            "VenusLP initialized (price=%s soc=%s plan=%s interval=%ss)",
            self.price_entity, self.soc_entity, self.plan_entity, interval,
        )

    # ---- triggers ------------------------------------------------------------
    def on_price(self, entity, attribute, old, new, kwargs):
        self.solve_and_publish("price-update")

    def on_timer(self, kwargs):
        self.solve_and_publish("timer")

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

    # ---- the LP --------------------------------------------------------------
    def solve_lp(self, prices, soc0, c_max, d_max, floor,
                 throughput_penalty=0.0, terminal_value=0.0):
        """
        Variables x = [c_0..c_{N-1}, d_0..d_{N-1}]
          c_i = grid draw (kWh) in slot i,  0 <= c_i <= c_max
          d_i = battery delivery (kWh) in slot i, 0 <= d_i <= d_max
        SoC after slot k:  S_k = soc0 + sum_{i<=k}(EFF_C*c_i - d_i),  floor <= S_k <= CAP
        Maximize  sum p_i*(d_i - c_i)  - penalty*sum(c_i+d_i)  + terminal_value*S_N
        (linprog minimizes, so we negate.)
        """
        p = np.asarray(prices, float)
        N = len(p)
        L = np.tril(np.ones((N, N)))
        A_S = np.hstack([L * self.EFF_C, -L])          # rows give S_k - soc0
        A_ub = np.vstack([A_S, -A_S])
        b_ub = np.concatenate([
            np.full(N, self.CAP - soc0),               # S_k <= CAP
            np.full(N, soc0 - floor),                  # S_k >= floor
        ])
        # terminal valuation of S_N: dS_N/dc_i = EFF_C, dS_N/dd_i = -1
        term_c = terminal_value * (self.EFF_C * np.ones(N))
        term_d = terminal_value * (-np.ones(N))
        cobj = np.concatenate([
            p + throughput_penalty - term_c,           # c coefficients
            -p + throughput_penalty - term_d,          # d coefficients
        ])
        bounds = [(0, c_max)] * N + [(0, d_max)] * N
        res = linprog(cobj, A_ub=csr_matrix(A_ub), b_ub=b_ub,
                      bounds=bounds, method="highs")
        if not res.success:
            return None
        c, d = res.x[:N], res.x[N:]
        soc = soc0 + np.cumsum(self.EFF_C * c - d)
        margin = float(p @ (d - c))
        return c, d, soc, margin

    # ---- main ----------------------------------------------------------------
    def solve_and_publish(self, reason):
        try:
            anchor, prices, starts = self.get_future_slots()
            soc_pct = self.num(self.soc_entity, 50.0)
            soc0 = soc_pct / 100.0 * self.CAP

            if anchor is None or len(prices) < 4:
                self.set_state(self.plan_entity, state="idle", attributes={
                    "friendly_name": "Venus LP plan",
                    "icon": "mdi:robot-outline",
                    "plan": [], "anchor": None, "slot_minutes": 15,
                    "note": "not enough future price data",
                    "solved_at": datetime.now(timezone.utc).isoformat(),
                })
                self.log("LP: insufficient price data (%s slots) [%s]", len(prices), reason)
                return

            charge_w = self.num(self.e_charge_w, 2500.0)
            discharge_w = self.num(self.e_discharge_w, 800.0)
            reserve = self.num(self.e_reserve, 10.0) / 100.0
            penalty = self.num(self.e_throughput, 0.0)
            terminal = self.num(self.e_terminal, 0.0)

            c_max = charge_w / 1000.0 * self.H
            d_max = discharge_w / 1000.0 * self.H
            # respect the reserve floor, but never make the LP infeasible if the
            # battery is already below it.
            floor = min(reserve * self.CAP, soc0)

            out = self.solve_lp(prices, soc0, c_max, d_max, floor, penalty, terminal)
            if out is None:
                self.log("LP: solver did not converge [%s]", reason, level="WARNING")
                return
            c, d, soc, margin = out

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
                })

            current = plan[0]["action"]
            self.set_state(self.plan_entity, state=current, attributes={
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
                "strategy": "Optimal (LP)",
                "solved_at": datetime.now(timezone.utc).isoformat(),
                "trigger": reason,
            })
            self.log(
                "LP solved [%s]: now=%s margin=EUR%.3f cycles=%.2f slots=%d soc0=%.0f%%",
                reason, current, margin, cycles_out / self.CAP, len(plan), soc_pct,
            )
        except Exception as ex:  # noqa: BLE001 - never let a solve crash the app
            self.log("LP solve failed [%s]: %s", reason, ex, level="ERROR")
