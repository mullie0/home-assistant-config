# Electricity prices, solar and the home battery

Checked against live Home Assistant (HA) on 31 December 2026, the evening before net metering
("saldering") ends.

## What changes on 1 January 2027

Until 31 December 2026 a kWh sent to the grid earns the full price. From 1 January it earns only
the market price, about 14.6 ct less than buying one costs. So the battery must cover the house
and not sell to the grid. `input_datetime.price_saldering_end` (2027-01-01 00:00) switches
everything by itself; moving that date postpones or undoes it.

| | Before | From that moment |
| --- | --- | --- |
| Writes `sensor.venus_lp_plan` | `venus_lp` | `venus_lp_2027` |
| Attribute `strategy` | "Optimal (LP)" | "Optimal 2027 (LP)" |
| The old planner writes | (the live plan) | `sensor.venus_lp_plan_legacy`, for comparison |
| `sensor.power_price_export_value` | equals the import price | equals the feed-in price |

**To see which one is active, read the attribute `strategy`.** At the time of writing the switch
had not happened yet.

## Prices

Supplier Hegg, a dynamic contract with a price per quarter of an hour. Always EUR/kWh.

| Sensor | Meaning |
| --- | --- |
| `sensor.power_price_import` | What a kWh costs, with tax, VAT and supplier fee. **Use this one** |
| `sensor.power_price_feed_in` | What a kWh to the grid earns without net metering |
| `sensor.power_price_export_value` | What it earns now (see above) |
| `sensor.merged_power_price` | Older merged price (EPEX, filled with Nord Pool). Still used by the heating strategy and the old battery planner |

Each has the known quarter-hours in the attribute `data`. Import = EPEX × 1.21 + fee 0.0224 +
energy tax (0.1065 in 2027). Feed-in = EPEX × 1.21 − 0.0168. The parts are helpers called
`price_*`; the code is in `templates.yaml`. Update the energy tax helper every January.

## Meters

- `sensor.net_power` (kW): the smart meter; negative means sending to the grid. The meter is read
  twice: by cable (`sensor.electricity_meter_*`, the main one) and by an EARN-E dongle.
- `sensor.total_solar` (W) is "unknown" at night, because the inverters sleep. That is normal.
- `sensor.house_power_usage` (W) counts unknown solar as 0.
  It is grid plus solar, so it also counts a charging battery as use and misses what the battery
  delivers. For the house alone, correct it with the battery's AC power.

## Solar

Four Hoymiles inverters, read by an OpenDTU: "Roof Bottom" and "Roof Top" (4 panels each, on the
south roof of the house), "Inverter 1" (2 panels) and "Inverter 2" (4 panels) on the garage.
There, inverter 1 ch2 and inverter 2 ch3 and ch4 face east; the other three face west.
"V1 turn solar panels off" switches all four off when `sensor.epex_spot_data_total_price` goes
below 0, and on again above 0.

## Battery

Marstek Venus E 3.0, 5.12 kWh, in the washing room, controlled over Modbus (`marstek_modbus`).

1. The planner is AppDaemon code in `appdaemon-live/apps/`. **That folder is live**: AppDaemon
   reads it from HA's config folder. `appdaemon/apps/` is an old copy that nothing uses.
2. It publishes `sensor.venus_lp_plan`. `sensor.venus_action` picks the action of the current
   quarter-hour, or "disabled" when `input_boolean.venus_auto_planner` is off.
   Keep `input_select.venus_strategy` on "Optimal (LP)": otherwise the battery ignores the planned
   power and uses the fixed `input_number.venus_charge_power` / `venus_discharge_power`.
3. "Venus Battery Price Planner" sends the action to the battery every 15 minutes.
4. From 2027, "Venus cover follower (2027)" trims the discharge every 20 seconds to what the
   house uses, so nothing goes to the grid.
5. Watchdogs: "Venus LP solver watchdog", "Venus actuation watchdog" (reloads the Modbus
   connection when the battery doesn't listen; it did so on 31 December at 15:38) and "Price data
   watchdog".

By hand: `script.venus_manual_override`, and back with `script.venus_clear_overrides`.
A command stays in force until the next one; it does not expire.
In the week of 22 to 28 December the 2027 plan was about EUR 0.08 a day better than the old plan
under 2027 rules. Selling battery power to the grid is off: the helper for it,
`input_boolean.venus_battery_export_allowed`, does not exist, and the code reads that as "no".

More: [energy-2027/README.md](../energy-2027/README.md) (bill details).
