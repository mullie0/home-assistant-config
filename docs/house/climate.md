# Heating, cooling, hot water and ventilation

Checked against live Home Assistant (HA) on 31 December 2026.

## Hardware

- **Heat pump** (LG, outside on the driveway wall): floor heating, cooling and hot tap water.
  HA talks to it through an ESP32 board, `esphome/heat-pump-v2.yaml`, at 192.168.1.210.
  Its power use is `sensor.hp_power_total` (W, a Shelly 3EM meter). About 9 W is standby.
- **Valves first floor**: ESP32 board "Stepper test", 192.168.1.211, switches 4 (bathroom),
  6 (Isa), 7 (Lili), 8 (master bedroom). The relays go off when the board restarts, until HA
  sets them again.
- **Ground floor**: `switch.ground_floor_heating_switch_switch` (a smart plug).
- **Water pump** of the floor heating: `light.zigbeeswitch_light` (a relay, not a light).
- **Ventilation (WTW)**: Brink Flair 400, through an ESP32 board on network cable,
  `esphome/wtw.yaml`, 192.168.1.53.

## Heating

`input_select.hvac_season` (Heating / Cooling / Off) is the main switch.

1. **HP Mode Manager** (every 5 minutes) sets the heat pump and the thermostats for the season.
2. **Heating strategy** (`automation.deterministic_heating_strategy_15m_...`, every 15 minutes)
   looks at `sensor.merged_power_price` for the next 6 hours and picks a mode, shown in
   `input_select.heating_strategy`:

   | Mode | When | Rooms | Water |
   | --- | --- | --- | --- |
   | hold | otherwise, and always 06:00 to 09:00 | 18 °C, ground floor 19 °C | 30 °C |
   | cheap_heat | now in the cheapest quarter | +0.5, ground floor +1 | 32 °C |
   | preheat | expensive within 2 hours | same as cheap_heat | 32 °C |
   | coast | now in the dearest quarter | -1 | 26 °C |

   So a thermostat change by hand is overwritten within 15 minutes.
3. **The thermostats** (`climates.yaml`) open the valves; "Control heat pump from heating
   switches" turns the pump and the heat pump on when any valve is open.
4. **Safety**: "Frost guard" (house below 10 °C while the season is Off) and "Heating watchdog"
   (warns only).

`input_boolean.heating_party_override` keeps the ground floor at 20 °C and stops at 23:59.

Measured 13 October to 21 December: 1,345 kWh, about 6% cheaper than the average price
([review](../notes/2026-12-21-heating-coasting-review.md); its suggestions are still undecided).

## Cooling

`automation.cooling_auto_start_stop`: from 24 °C indoors, in the 3 cheapest hours, with the water
kept above the dew point. It is off in the heating season; that is normal. Olivier wants cooling
only when it is needed and cheap.

## Hot water

- "DHW – plan" picks the cheapest stretch in the night (00:00 to 06:00) and by day (10:00 to
  16:00). "DHW – run control" heats at those times, for 60 minutes, to
  `input_number.dhw_temperature_max` (58 °C) or `_comfort` (47 °C). `packages/dwh_smart.yaml`
  (the file name has a typo) holds the helpers and the "replan if the shower was late" rule.
- The heat pump runs its own legionella programme on Sunday afternoon. On 20 December it ran
  without heating the tank. Open item. `input_datetime.last_disinfection` is not kept up to
  date: ignore it.

## Ventilation

- `sensor.wtw_target_flow` decides, "WTW – flow controller" writes it every 5 minutes. In order:
  silence, shower 275 m³/h, damp air 230, night 120 (rising from 03:00 to 06:30), day 195.
  Day and night: `input_number.wtw_day_flow` and `wtw_night_flow`.
- "Damp" is relative to the bathroom's own 24-hour median humidity, because that room always
  reads high.
- `script.wtw_silence` gives 15 quiet minutes. Night mode starts when all indoor lights have been
  off for 5 minutes after 21:00.
- `binary_sensor.technical_closet_wtw_wtw_modbus_online` off means that the readings are frozen
  and HA can't control the unit. That happened often from 21 to 26 December; cause not found.
- `automation.wtw_humidity_step_control` and `holiday_mode_wtw_bursts` are the old way and are
  off on purpose. The script "Holiday Mode - End" turns the first one on again: turn it off
  after a holiday until that is fixed.
- HA is in charge, never the panel on the unit. Quiet at night matters.
