"""
Merged future-price sensor (AppDaemon).

Publishes `sensor.merged_power_price` in the EPEX-spot format:
  - state      = current slot's TOTAL price (EUR/kWh, incl. energy tax + VAT)
  - attr.data  = list of 15-min blocks {start_time, end_time, price_per_kwh, source}

EPEX (sensor.epex_spot_data_total_price) is the PRIMARY source -- higher
precision and already tax/VAT-inclusive. Nord Pool (sensor.nord_pool_nl_prices)
FILLS IN any future slots EPEX is missing (typically tomorrow, before the EPEX
day-ahead auction clears).

Nord Pool's `data` is the RAW spot price in EUR/MWh with NO tax/VAT, so every
Nord-Pool-filled slot is converted to the EPEX total basis with an affine fit
    total = A * spot + B
learned by least squares from the slots where BOTH sources overlap *today*.
This tracks whatever tax/VAT/surcharge configuration the EPEX integration uses
-- nothing about Dutch tax rates is hard-coded, and it re-fits every run.

Point any automation that needs future prices at `sensor.merged_power_price`.

Requires (already present for venus_lp):  numpy
"""

import json
import os
from datetime import datetime, timezone

import numpy as np

import appdaemon.plugins.hass.hassapi as hass


class VenusPriceMerge(hass.Hass):
    def initialize(self):
        a = self.args
        self.epex = a.get("epex_entity", "sensor.epex_spot_data_total_price")
        self.nordpool = a.get("nordpool_entity", "sensor.nord_pool_nl_prices")
        self.out_entity = a.get("out_entity", "sensor.merged_power_price")
        interval = int(a.get("interval", 300))
        # Affine total = A*spot + B (Nord Pool spot -> EPEX tax/VAT-inclusive total).
        # Defaults are a previously-fitted NL relationship INCLUDING energy tax + VAT,
        # so that even with zero EPEX overlap (e.g. an EPEX/ENTSO-E outage) the
        # Nord-Pool-filled slots still carry tax rather than reading ~0.14/kWh low.
        # A live overlap fit overrides this, and the last good fit is cached to disk.
        self._fit_path = a.get(
            "fit_cache_path",
            os.path.join(os.path.dirname(os.path.abspath(__file__)), "venus_price_fit.json"))
        # Fallback affine built from the actual NL tax components (update yearly):
        #   total = (spot + energy_tax) * (1 + vat) + supplier_markup_incl_vat
        #         = (1+vat)*spot + [(1+vat)*energy_tax + markup]
        # 2025/26 NL: energiebelasting 0.1108/kWh (excl VAT, <10 MWh tier),
        # VAT 21%, inkoopvergoeding 0.0339/kWh (incl VAT). -> A=1.21, B~=0.168.
        self.vat = float(a.get("vat_rate", 0.21))
        self.energy_tax = float(a.get("energy_tax_per_kwh", 0.1108))          # excl VAT
        self.supplier_markup = float(a.get("supplier_markup_incl_vat", 0.0339))  # incl VAT
        default_a = 1.0 + self.vat
        default_b = (1.0 + self.vat) * self.energy_tax + self.supplier_markup
        self.last_fit = (float(a.get("fallback_a", default_a)),
                         float(a.get("fallback_b", default_b)))
        self._load_fit()          # a persisted live fit beats the static default

        self.listen_state(self.on_src, self.epex, attribute="all")
        self.listen_state(self.on_src, self.nordpool, attribute="all")
        self.run_every(self.on_timer, "now+5", interval)
        self.log("VenusPriceMerge initialized (epex=%s nordpool=%s out=%s fit=%.4f*spot+%.4f)",
                 self.epex, self.nordpool, self.out_entity, self.last_fit[0], self.last_fit[1])

    def _load_fit(self):
        """Load the last good affine fit from disk so outages keep the real tax factor."""
        try:
            with open(self._fit_path) as f:
                d = json.load(f)
            a_fit, b_fit = float(d["a"]), float(d["b"])
            if 0.5 <= a_fit <= 3.0 and -1.0 <= b_fit <= 1.0:
                self.last_fit = (a_fit, b_fit)
                self.log("loaded cached price fit: total=%.4f*spot+%.4f", a_fit, b_fit)
        except (FileNotFoundError, KeyError, ValueError, TypeError, OSError):
            pass

    def _save_fit(self):
        """Persist the current good fit so a restart during an outage keeps tax intact."""
        try:
            with open(self._fit_path, "w") as f:
                json.dump({"a": self.last_fit[0], "b": self.last_fit[1],
                           "saved_at": datetime.now(timezone.utc).isoformat()}, f)
        except OSError as ex:
            self.log("could not save price fit: %s", ex, level="WARNING")

    def on_src(self, entity, attribute, old, new, kwargs):
        self.build("source-update")

    def on_timer(self, kwargs):
        self.build("timer")

    @staticmethod
    def _utc(s):
        """Parse an ISO timestamp (any offset) to a UTC-normalised datetime."""
        return datetime.fromisoformat(s).astimezone(timezone.utc)

    def build(self, reason):
        try:
            edata = self.get_state(self.epex, attribute="data") or []
            ndata = self.get_state(self.nordpool, attribute="data") or []

            # EPEX -> {utc_instant: item}  (keep native strings + precision)
            emap = {}
            for x in edata:
                try:
                    emap[self._utc(x["start_time"])] = {
                        "start_time": x["start_time"],
                        "end_time": x["end_time"],
                        "price_per_kwh": float(x["price_per_kwh"]),
                    }
                except (KeyError, ValueError, TypeError):
                    continue

            # Nord Pool -> {utc_instant: (start, end, spot_eur_per_kwh)}
            nmap = {}
            for x in ndata:
                try:
                    nmap[self._utc(x["start"])] = (
                        x["start"], x["end"], float(x["price"]) / 1000.0,
                    )
                except (KeyError, ValueError, TypeError):
                    continue

            # ---- affine fit total = A*spot + B over overlapping instants ----
            spots, totals = [], []
            for t, item in emap.items():
                if t in nmap:
                    spots.append(nmap[t][2])
                    totals.append(item["price_per_kwh"])
            a_fit, b_fit = self.last_fit
            if len(spots) >= 6 and (max(spots) - min(spots)) > 1e-4:
                coeffs = np.polyfit(np.array(spots), np.array(totals), 1)
                a_fit, b_fit = float(coeffs[0]), float(coeffs[1])
                self.last_fit = (a_fit, b_fit)
                self._save_fit()          # remember the real tax factor across restarts

            # ---- merge over the union of instants (chronological) ----
            merged, filled = [], 0
            for t in sorted(set(emap) | set(nmap)):
                if t in emap:
                    it = dict(emap[t])
                    it["source"] = "epex"
                else:
                    s, e, spot = nmap[t]
                    it = {
                        "start_time": s,
                        "end_time": e,
                        "price_per_kwh": round(a_fit * spot + b_fit, 5),
                        "source": "nordpool",
                    }
                    filled += 1
                merged.append(it)

            if not merged:
                self.log("price-merge: no data from either source [%s]",
                         reason, level="WARNING")
                return

            # ---- current-slot price for the entity state ----
            now = datetime.now(timezone.utc)
            cur = next(
                (it["price_per_kwh"] for it in merged
                 if self._utc(it["start_time"]) <= now < self._utc(it["end_time"])),
                merged[0]["price_per_kwh"],
            )

            self.set_state(self.out_entity, state=round(cur, 5), attributes={
                "data": merged,
                "unit_of_measurement": "EUR/kWh",
                "state_class": "measurement",
                "friendly_name": "Merged power price (EPEX + Nord Pool)",
                "icon": "mdi:transmission-tower",
                "epex_slots": len(emap),
                "nordpool_filled": filled,
                "fit_a": round(a_fit, 5),
                "fit_b": round(b_fit, 5),
                "fit_points": len(spots),
                "horizon_slots": len(merged),
                "solved_at": now.isoformat(),
            })
            self.log(
                "price-merge [%s]: %d slots (%d EPEX + %d Nord-Pool-filled); "
                "fit total=%.4f*spot+%.4f from %d pts; now=%.4f EUR/kWh",
                reason, len(merged), len(emap), filled, a_fit, b_fit,
                len(spots), cur,
            )
        except Exception as ex:  # noqa: BLE001 - never let a build crash the app
            self.log("price-merge failed [%s]: %s", reason, ex, level="ERROR")