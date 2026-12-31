# What is broken, waiting or undecided

State on 31 December 2026, 18:00. Remove a line when it is done, and put it in the
[changelog](../notes/changelog.md). Household jobs live in HA, in `todo.home_assistant`; this page
does not repeat all of them.

## Watch

- **1 January 2027:** check that `sensor.venus_lp_plan` has `strategy` "Optimal 2027 (LP)" and that
  the battery doesn't feed into the grid. See [energy.md](energy.md).
- **First Hegg invoice of 2027:** compare with `sensor.power_price_import` and
  `sensor.power_price_feed_in`. The 2027 fees are estimates from 2026 invoices.
- **Cloud backup** is close to its size limit. The editor is out of the backup and 12 busy
  sensors no longer keep history (pull request 27); check that the size drops.
- **Front door lock** battery at 15%: charge it.

## Broken

| What | Detail |
| --- | --- |
| Hot water disinfection | The Sunday run of the heat pump starts but doesn't get hot enough. See [climate.md](climate.md) |
| Three SONOFF 01MINIZB relays | Attic light, and two in the garden/hallway, silent since 5 February 2026. The attic switch does nothing until its relay is replaced |
| Batteries flat | Playroom wall switch, TV corner motion sensor, garage thermometer |
| ESP32 boards offline | Music tag reader (.35), particle sensor (.7), the old office floor heating board (removed) |
| "Holiday Mode - End" | Switches `automation.wtw_humidity_step_control` on, though it is normally off. Switch it off after a holiday |
| "Party UIT" script | Doesn't restore the Sonos groups |
| Old fallback tax | `venus_price_merge` uses the 2026 energy tax, only when EPEX prices are missing |

## Waiting for Olivier

- Leaner setup: which overlapping helpers and integrations to merge
  ([review](../notes/2026-12-21-lean-setup-review.md)).
- Heating: the suggestions in the [coasting review](../notes/2026-12-21-heating-coasting-review.md).
- Car charging: a calmer version that changes the speed less often (about 140 times in one night).
- Home Assistant OS 19 came out on 30 December. Advice: wait until mid-January, then install it with a
  fresh backup while somebody is home. Skip Core 2027.1 while it is beta.
- New address range for the house network: proposed, not agreed.
- Casa new: replace the old dashboards or not.
- Casa X: its code is on a branch, not on `main`. See [dashboards.md](dashboards.md).

## Parked: don't start or ask again

- Room presence sensing (draft pull request 13), until the end of January 2027.
- Proxmox check and backups of the servers; Olivier picks this up himself in January.
- Which phase the circuits of the dead SONOFF relays are on.

## Later clean-up

- Stop AdGuard after moving the last devices that use it for DNS; delete the OPNsense machine about
  a month after 29 December.
- Remove the ZHA triggers in `automations.yaml` and entities with `_zha_old` in their name.
- Remove two unavailable leftovers: the old "EV Load Balancing" automations.
