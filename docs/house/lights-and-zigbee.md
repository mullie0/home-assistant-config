# Lights, switches and Zigbee

Checked against live Home Assistant (HA) on 31 December 2026.

## How a light is switched

- **Wall switches** have a battery Hue module (RDM001 or RDM004) behind them. The bulbs always
  have power. A press goes: module → Zigbee2MQTT → MQTT message → automation →
  `script.light_toggle_warm` → light group.
- `script.light_toggle_warm` turns off what is on, and otherwise turns on at the warmest white,
  with a brightness for the time of day: full by day, 35% from 21:00, 15% from 23:00 to 05:00
  (`input_number.evening_brightness`, `night_brightness`, `input_datetime.evening_dimming_start`,
  `night_dimming_start`, `dimming_end`). `input_boolean.evening_dimming` turns this off.
- **"Evening wind-down"** dims lights that are on, over 30 minutes, at those same times.
  **"Morning: raise lights left on at night level"** puts them back at 05:00.
- **All off** is `script.house_all_off`: all lights on the three living floors, twice, and it
  pauses the Sonos speakers. It leaves out the technical floor (the pump) and outside.

## Wall switches

Topic = `zigbee2mqtt/<address>`; the message holds `left_press_release` or `right_press_release`.
The older ZHA triggers next to them in `automations.yaml` do nothing any more.

| Switch | Address | Left button | Right button |
| --- | --- | --- | --- |
| Kitchen + Living | `0x001788010d9f4974` | Kitchen spots + pantry strip | Living room spots |
| Dining | `0x001788010d9f49e0` | Dining table (3 spots) | Dining ceiling (5 spots) |
| Hallway 1 and 2 | `0x001788010e7a69d3`, `0x001788010e7a69d0` | Hallway ceiling | |
| Landing 1 and 2 | `0x001788010d9f466d`, `0x001788010e7a62b0` | Landing | |
| Bathroom | `0x001788010d9f49d7` | Bathroom ceiling | |
| Master bedroom | `0x001788010d9f49d6` | 9 spots | |
| Lili | `0x001788010d9f4df2` | Lili's lamp | |
| Toilet | see `automation.toilet_light_switch` | Toilet light | |
| Attic | `0x001788010e7a62c4` | Nothing: its relay `light.sonoff_01minizb` is broken | |
| Playroom | `0x001788010d9f4664` | Nothing: flat battery, and its automation is off | |

The playroom light has a Hue dimmer (`0x0017880104f0c7d7`, automation "Dimmer playroom").
`Switch.temp` (RDM004) is connected but used by nothing; where it hangs is unknown.

## Motion lights

- **Bathroom**: on with movement. Dims to 5% for a minute after 5 minutes without movement, then
  goes off. Stays on during a shower and while the hot water tank cools fast; waits 30 minutes
  once somebody waved at the dimmed light. A switch press within 5 seconds after movement is
  ignored, because it is a habit press. Details: `packages/bathroom_light.yaml`.
- **Toilet**: on with movement, off after 2 minutes. **Technical closet**: the same.

## Outside

- `light.garden_lights` (front and back together): on 30 minutes after sunset if that is before
  22:00, off at 22:00. The garage light follows. `light.outside_decklights_light` is by hand.
- "Blue Light" turns the living room wall light blue at `input_datetime.blue_light` (18:50) for
  two hours.

## Room groups

One Zigbee group per room, so all bulbs switch together: `light.group_hallway_ceiling`,
`group_kitchen_ceiling` (with the pantry strip), `group_dining_ceiling`,
`group_bathroom_ceiling`, `group_master_bedroom_ceiling`. They are hidden in HA. Dashboards and
automations use the older names, each a helper that contains only that Zigbee group:

`light.silicon_labs_ezsp_lights_hallway`, `light.silicon_labs_ezsp_lights_kitchen_ceiling`,
`light.silicon_labs_ezsp_lights_dinning_ceiling`, `light.lights_bathroom_ceiling_helper`,
`light.master_bedroom_spots`.

Traps:
- A replaced or re-paired bulb must be added to its Zigbee group again
  (`zigbee2mqtt/bridge/request/group/members/add`).
- A bulb that was turned off **on its own** with a fade comes back at 1% when the **group** is
  turned on without a brightness. Always send a brightness.

## The Zigbee network

- **Zigbee2MQTT** (HA app) with a **ZigStar LAN Gateway** as coordinator, at
  `tcp://192.168.1.230:6638`, channel 24, in the technical closet. All working Zigbee devices
  except `Switch.temp` are on it since 29 December 2026.
- **ZHA** on the Home Assistant Yellow's own radio (channel 25) still runs, with only
  `Switch.temp` and dead devices left. Nothing important depends on it.
- **Matter**: the three dining table spots (`light.living_area_dining_spot_1` to `_3`, IKEA) and
  the two living room "wall spot down" lights. The table spots sometimes answer slowly, so never
  let an automation wait for them.
- Match devices by address: [zigbee-device-map.md](../notes/zigbee-device-map.md). Its entity
  IDs are still right for moved devices; its status, group and ZHA columns are from 21 December.

Good to know:
- After a firmware update an RDM001 with two buttons falls back to one. Send
  `{"device_mode": "dual_rocker"}` to `zigbee2mqtt/<address>/set` while somebody presses it.
- A silent mains bulb usually answers again after 10 seconds without power.
- A motion sensor that was reset may need
  `zigbee2mqtt/bridge/request/device/configure {"id": "<address>"}` before it reports.
- Battery levels: every sensor with the label `battery_watch` is checked daily at 09:00. Below
  15%, or silent for a day, puts an item on `todo.home_assistant`.
