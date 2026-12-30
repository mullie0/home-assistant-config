# Changelog

Short log of changes to Home Assistant and to these notes. Newest first.

- 2026-12-30: Car charging is now one automation, `Car – charge in the cheapest period` in `packages/ev_charge_smart.yaml` (replaces the three "Blue Thunder" ones: smart charging control, force on plug-in, re-arm on disconnect). It stops the car right after plugging in, using the Wall Connector's own reading, because Home Assistant's view of the car can be 10 minutes old (30 Dec: charged 5 min at 09:40). It plans the cheapest unbroken period that starts within 12 hours and asks on the phone when none is at or below `input_number.blue_thunder_max_charge_price`. The two load balancing automations are unchanged.
- 2026-12-30: Bathroom light: ignores the wall switch for 5 s after movement turned it on; dims to 5 % for a minute before going off; stays on in the first 15 min of a detected shower and while the hot water tank cools fast (new helper `sensor.hot_water_tank_change_10_min`), and up to 30 min without movement after someone waved at the dimmed light (new `timer.bathroom_someone_inside` in `packages/bathroom_light.yaml`); normal wait 3 -> 5 min. Replayed on 26-30 Dec: about 40 times dark with someone inside becomes about 7 short dims.
- 2026-12-28: Dishwasher cheap start: the machine refused `home_connect.start_selected_program` while waiting on a delayed start; now changes `number.dishwasher_start_in_relative` instead.
- 2026-12-27: New `packages/dishwasher_cheap_start.yaml`: a delayed start of the dishwasher moves to the cheapest stretch of the night (from 23:00, done by `input_datetime.dishwasher_ready_by`), over the whole programme.
- 2026-12-27: Disco Mode no longer waits for the three IKEA table spots (Matter): they run in the new `script.disco_table_spots` and skip a beat when slow. In a live run they froze all disco lights, once for about 15 s; Zigbee2MQTT itself logged no errors with three firmware updates running alongside. New automation "Family board: disco screen" keeps the kitchen tablet's screen on during the disco.
- 2026-12-23: Dining ceiling now has five Hue White and Color GU10 lights (LCG006). They took over the names and entity IDs `light.light_dinning_ceiling1_light_5` to `..5_light_5`, Zigbee group 2 and the energy sensors. Two old dining lights moved to the toilet and Kitchen.Ceiling1; the other three and the two faulty lights were removed. New automation `toilet_light_switch`. Disco Mode now includes the five dining ceiling lights (at most one change per 1.5 s). zigbee-device-map updated.
- 2026-12-21: Added 2026-12-21-zigbee-network-check.md (read-only Zigbee check), zigbee-device-map.md/.json (every Zigbee device by IEEE address with entity IDs, groups and what uses them, for a rebuild) and 2026-12-21-zigbee-migration-plan.md (plan for a new network on the ZigStar; nothing changed).
- 2026-12-21: Nightly GitHub sync (packages/git_sync.yaml, tools/ha_git_sync.py): readable copy of UI-made config in ui-snapshot/, UI edits pushed to branch from-ha and merged by a GitHub Action.
- 2026-12-21: Added notes/2026-12-21-light-reconciliation.md (48 h reconciliation of lights vs wall switches, motion sensors and app commands; read-only).
- 2026-12-21: Kitchen Spots helper now points at the Zigbee kitchen group `light.silicon_labs_ezsp_lights_kitchen_ceiling` (was six individual bulbs; now also includes the kitchen light strip).
- 2026-12-21: Added battery-inventory.md (battery levels, types and shopping list; read-only).
- 2026-12-21: Added zigbee-inventory.md (82 devices, 11 offline; Zigbee groups vs Home Assistant light groups; read-only).
- 2026-12-21: Added 2026-12-21-health-review.md (12 findings from a read-only health review).
- 2026-12-21: Added 2026-12-21-lean-setup-review.md and 2026-12-21-heating-coasting-review.md (read-only reviews).
- 2026-12-21: Added history/2026-07-20-github-repo-and-docs-planning.md (summary of the July 2026 planning chat).
- 2026-12-21: AppDaemon apps served from git (appdaemon-live/apps); runtime JSON moved to add-on folder; added 2027 shadow planner venus_lp_2027 (no battery control).
- 2026-12-22: venus_lp_2027 comparison credits end-of-horizon SoC (fair vs live plan).
- 2026-12-22: venus_lp_2027 publishes 4 small EUR sensors (sensor.venus_lp_2027_*) with long-term statistics for the comparison.
- 2026-12-28 (branch battery-2027-takeover): 2027 planner takes over sensor.venus_lp_plan at input_datetime.price_saldering_end; old LP -> sensor.venus_lp_plan_legacy; cover follower automation trims discharge to house load; shadow export price -> power_price_export_value.
