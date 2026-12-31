# Routines and appliances

Checked against live Home Assistant (HA) on 31 December 2026. Every automation has a description
in HA; this page gives the overview.

| What | How it works | Where |
| --- | --- | --- |
| **Towel heater** (bathroom, `switch.shelly_pc`, 1.24 kW) | Warm at 07:30 on work and school days, 09:00 on days off, if the run costs at most EUR 0.35. Switched on by hand, it goes off by itself after 30 to 60 minutes | `packages/towel_heater.yaml` |
| **Dishwasher** (Siemens, Home Connect) | A delayed start in the evening moves to the cheapest stretch of the night, ready by 07:00 | `packages/dishwasher_cheap_start.yaml` |
| **Doorbell** (Dahua) | On a ring: phone message with a picture, and a message on the kitchen and bedroom Sonos over the music | "Doorbell ringed" |
| **Bins** | `calendar.afvalbeheer_gad`. From 16:00 the day before, Casa new and the kitchen tablet show a banner until somebody taps that it is outside (`input_datetime.bins_outside_for`) | dashboards |
| **Away** | 10 minutes after the last resident leaves: a phone message if lights, music or TV are still on, with a button to switch it all off | "Away: ..." |
| **Guest mode** | On while `input_datetime.casa_guest_until` is in the future, so it ends by itself. It silences the away message | Casa new |
| **Holiday mode** | `input_boolean.holiday_mode`: heating season Off, hot water, Quooker and towel heater off, less ventilation, lamps that imitate presence, house warm again before the return | "Holiday Mode ..." |
| **Disco** | `input_boolean.disco_mode`: coloured lights in the living area and a disco look on the kitchen tablet. Stops after an hour and restores the lights | "Disco Mode" |
| **TV bedtime lock** | `input_boolean.tv_bedtime_lock` keeps the TV off until `input_datetime.tv_lock_until` | "TV Bedtime Lock ..." |
| **School morning** | Keeps the kitchen tablet's screen on during school mornings | "Family board: ..." |
| **Household jobs** | `todo.home_assistant` is Olivier's list for the house. Flat batteries are added and ticked off by themselves | "Maintenance: ..." |

Good to know:
- **Towel heater on but 0 W?** Press the heater's own button first. It had switched itself off from
  6 to 31 December while the Shelly was on.
- **Dishwasher:** while it waits for a delayed start it refuses a new start command. Change
  `number.dishwasher_start_in_relative` instead.
- **Doorbell:** it allows one audio connection at a time, so chime sounds and talking compete.
  The chimes and "Doorbell reply from notification" are off for that reason.
- **Locks:** `lock.frontdoor` and `lock.backdoor` (LOQED) lock at 23:30 by a schedule in the
  Scheduler integration, not by an automation in this repository.
- **NEWPC scripts** wake Olivier's PC and start local AI models there; none has been used so far.
- **Jungle party** (scripts and dashboard) is kept for a next party. Switching it off does not
  restore the Sonos groups properly.
- Leftovers without a use: "TV Test", "Write Card", "Wake up" (off), `script.test_talk`,
  `script.coqui_say`, `scene.test1`, `scene.new_scene`.
