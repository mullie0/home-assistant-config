# Casa Mucho: battery and prices for 2027 (end of saldering)

> **Installed.** The price sensors are live in `templates.yaml` since 21 December 2026, the planner in
> `appdaemon-live/apps/venus_lp_2027.py`. It takes over the battery by itself on 1 January 2027
> 00:00. The files in this folder are the first drafts: don't install or edit them. How it works now:
> [docs/house/energy.md](../house/energy.md). The tariff facts below are still valid.

Below: the plan as written on 21 December 2026.

## Files
- `energy_prices_2027.yaml`: trigger-based template sensors `sensor.power_price_raw`, `_import`, `_feed_in`, `_export_value`. Uses the existing `price_*` helpers. Dry-run in HA on 21 Dec 13:15: import 0.4207, feed-in 0.2217 EUR/kWh (current EPEX all-in sensor says 0.4137 because it uses 19% VAT).
- `venus_lp_2027.py` + `apps_venus_lp_2027.yaml`: AppDaemon shadow planner. Two price vectors, house net-load forecast, battery may not discharge into the grid unless `input_boolean.venus_battery_export_allowed` is on. Publishes `sensor.venus_lp_plan_2027` with EUR comparison against the live plan under 2027 prices. Tested offline: LP solves, zero battery-to-grid.

## Install order (done, except step 2: that helper was never made, which means "no")
1. Price sensors: add `energy_prices_2027.yaml` under `template:` (package or templates file), reload template entities (no restart).
2. Helper `input_boolean.venus_battery_export_allowed` (default off).
3. Copy the app + apps.yaml block into the AppDaemon add-on config (`/addon_configs/a0d7b954_appdaemon/apps/`). AppDaemon reloads it by itself.
4. Shadow until 31 Dec: watch `saving_vs_live_eur` and `live_battery_to_grid_kwh`.
5. 1 Jan 00:00: planner automation reads `sensor.venus_lp_plan_2027` (charge = force charge, cover = force_mode standby + RS485 off so the Marstek's anti-feed follows the meter, hold = RS485 standby, export = force discharge). Export price entity -> `sensor.power_price_export_value`.
6. Energy dashboard: export compensation -> `sensor.power_price_feed_in` from 1 Jan.

## Tariff facts (from annual bill Oct 2025-Oct 2026 and Nov 2026 statement, all incl. 21% VAT)
- Import per kWh: EPEX x 1.21 + inkoopvergoeding + energy tax. Inkoopvergoeding was 0.03082 over the annual bill, 0.0224 in Nov 2026 (31.74 / 1414 kWh). No percentage markup.
- Energy tax 2026: 0.11085 (zone 3 above 10,000 kWh/yr: 0.08072). 2027: 0.1065.
- Fixed per day: systeembeheerkosten 1.29-1.31, vaste leveringskosten 0.247, tax reduction -1.727. Not part of the per-kWh price.
- Feed-in: paid EPEX incl. VAT (3,313 kWh earned 269.35 in the year) minus a verkoopvergoeding fee of 0.01678/kWh. Under saldering the tax and inkoopvergoeding are refunded on top; from 1 Jan 2027 that refund stops.
- So in 2027: feed-in = EPEX x 1.21 - 0.0168, import = EPEX x 1.21 + 0.0224 + 0.1065. Spread about 14.6 ct/kWh at any EPEX price.
- Old 2023 contract (Mijndomein Energie, same EnergyZero platform) had inkoopkosten 0.02118 incl. VAT.
- Template now has a helper for the feed-in fee: input_number.price_feed_in_fee_incl_vat (0.01678).

## Still open
- Hegg terms: import markup (helper has 3% + 0.0277), is feed-in paid incl. VAT / incl. markup, negative prices passed through?
- Which meter does the Marstek anti-feed follow (EARN-E P1 dongle?) and does anti-feed also charge from solar surplus?
- (Solved) The live planner code is in git, in `appdaemon-live/apps/`.
