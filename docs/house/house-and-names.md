# The house and its confusing names

Checked against live Home Assistant (HA) on 31 December 2026.

## Building

End house of a row of three, with a garage at the back of the garden, on the driveway side.
Ground floor, first floor, attic. The garden looks almost south (about 8 degrees to the east).

| Floor | Rooms | HA areas |
| --- | --- | --- |
| Ground floor | Street side: hallway and living room. Middle: toilet, stairs, technical closet, kitchen with island. Garden side: dining room and play corner. | `hallway`, `living_area` (living + kitchen + dining + playroom in one area), `toilet`, `technical_closet` |
| First floor | Street side: bathroom, master bedroom. Garden side: Isa's room, Lili's room (the larger one). Landing ("overloop"). | `bathroom`, `bedroom`, `bedroom3`, `bedroom_lili`; the landing is in `hallway` |
| Attic | Olivier's office (small, garden side), washing room (street side), a large room on the driveway side used now and then for guests. | `office`, `washing_room`; the large room has no area |
| Outside | Front and back garden, driveway, garage. Heat pump on the driveway wall. | `outside` |

HA floors: `ground_floor`, `bedrooms` (first floor), `attic` and `technical_stuff` (technical
closet and heat pump). "All off" works on the first three only.

## People and accounts

`person.olivier` and `person.carla` are the residents that automations count for "home" and
"away". `person.tablet` (kitchen tablet) and `person.mqttuser` are service accounts.

## Names that mislead

| Entity | What it really is |
| --- | --- |
| `light.zigbeeswitch_light` / `switch.zigbeeswitch` | Water pump of the floor heating |
| `switch.stepper_test_switch_4` / `_6` / `_7` / `_8` | Heating valves: bathroom / Isa / Lili / master bedroom |
| `climate.bedroom1` / `bedroom2` / `bedroom3` | Master bedroom / Lili / Isa |
| `climate.ground_floor_2` | The real ground floor thermostat. There is no `climate.ground_floor` |
| area `bedroom` | Master bedroom. Area `bedroom_2` only holds settings of the bathroom Sonos |
| `switch.shelly_pc` ("Heater bathroom") | The electric towel heater |
| `automation.new_automation` | "bathroom light on" |
| `light.philips_929003045001_01_light` | Toilet ceiling light |
| `light.philips_929003045001_01_light_2`, `_02_light`, `_01_light_3`, `_03_light`, `_02_light_3`, `_03_light_2` | Kitchen ceiling 1, 2, 3, 4, 5, 6 |
| `light.philips_929003045001_02_light_2`, `_03_light_3` | Living room ceiling 1 and 2 |
| `light.signify_netherlands_b_v_lcl006_light` | Pantry light strip in the kitchen |
| `light.kajplats_gu10_ws_575lm`, `_2` | "Wall spot down" 1 and 2 (living room) |
| `light.silicon_labs_ezsp_lights_*` | Room groups. The name comes from the old Zigbee network |
| `sensor.spare_hue_dimmer_*` | The dimmer of the playroom |
| anything ending in `_zha_old` | Leftover of the old Zigbee network, unavailable. Ignore |
| `sensor.marstek_venus_*` in area Technical Closet | The battery really hangs in the washing room (attic) |
| `automation.deterministic_heating_strategy_15m_nord_pool_total_price_no_llm` | The heating price strategy. It uses the merged EPEX + Nord Pool price |
| `automation.ev_load_balancing_*` | Removed leftovers, unavailable. Replaced by `packages/ev_load_balancing.yaml` |

Sonos speakers (their IDs do not match the rooms):

| Room | Use this one |
| --- | --- |
| Living room (Arc soundbar) | `media_player.sonos_living` |
| Kitchen | `media_player.kitchen` |
| Bathroom | `media_player.bedroom` |
| Master bedroom | `media_player.dining_room` |
| Playroom (portable Move) | `media_player.sonos_move` |

The same speakers appear again as `media_player.living_room`, `kitchen_2`, `bathroom` and so on.
Those come from other integrations (Sonos Cloud, Music Assistant).

## Plans and scans

Floor plans, scans and the furniture list are private and are **not** in this repository. They
are in the Claude project files, folder `home-assistant/floor-plan/`; `house.json` there is the
measured plan of all floors and the garden, in metres.
