# Casa Mucho: read this first

This is the Home Assistant (HA) setup of Olivier's house, "Casa Mucho", in the Netherlands.
The repository root is HA's `/config` folder. This page tells any AI (or person) how things
fit together and what not to break. Checked against the running system on 31 December 2026.

## Where to look

| Question | File |
| --- | --- |
| Rooms, floors, who is who, **confusing names** | [docs/house/house-and-names.md](docs/house/house-and-names.md) |
| Lights, wall switches, motion sensors, Zigbee | [docs/house/lights-and-zigbee.md](docs/house/lights-and-zigbee.md) |
| Heating, cooling, hot water, ventilation | [docs/house/climate.md](docs/house/climate.md) |
| Electricity prices, solar, home battery | [docs/house/energy.md](docs/house/energy.md) |
| Car charging | [docs/house/car-charging.md](docs/house/car-charging.md) |
| Towel heater, dishwasher, doorbell, bins, away, disco, holiday | [docs/house/routines-and-appliances.md](docs/house/routines-and-appliances.md) |
| Dashboards and the kitchen tablet | [docs/house/dashboards.md](docs/house/dashboards.md) |
| Router, Wi-Fi, addresses, the two NUCs | [docs/house/network-and-servers.md](docs/house/network-and-servers.md) |
| The HA system itself, apps, backups, how changes go live | [docs/house/system-and-changes.md](docs/house/system-and-changes.md) |
| What is broken, waiting or undecided | [docs/house/open-items.md](docs/house/open-items.md) |
| What changed and when | [docs/notes/changelog.md](docs/notes/changelog.md) |

`docs/house/` describes **now**. `docs/notes/` holds dated reports: true on their date, often
fixed since. When they disagree, `docs/house/` wins. When the docs and live HA disagree, live
HA wins: fix the doc.

## Rules

1. **Ask Olivier before changing anything in the live house.** Reading is always fine.
2. **GitHub is the master.** YAML and AppDaemon code change on a branch, Olivier sees the
   diff and says yes, it is merged to `main`, then the Git pull app brings it into HA.
   Merging alone changes nothing in the house. Steps: [system-and-changes.md](docs/house/system-and-changes.md).
3. **Things made in the HA screens** (dashboards, helpers, areas) are changed in HA, not here.
   `ui-snapshot/` is a nightly, read-only copy; edits there are overwritten.
4. **Never commit** `secrets.yaml`, `.storage/`, keys, passwords, the Zigbee network key, the
   home address, or photos and scans of the inside of the house.
5. After a change, add a line to the changelog and correct the page in `docs/house/`
   **in the same pull request**.
6. Keep explanations to Olivier short and in plain words.

## Easy to break

- `light.zigbeeswitch_light` is **not a light**. It is the floor heating water pump. Leave it
  out of every "all lights" action. `script.house_all_off` already does.
- `switch.stepper_test_switch_4`, `_6`, `_7`, `_8` ("Stepper test") are the **live** heating
  valves of the first floor, not a test.
- `automation.switch_kitchen` is disabled on purpose. `automation.lights_kitchen` reacts to the
  same button; with both on, one press switches the kitchen twice.
- `sensor.venus_lp_plan` steers the battery. Another planner writes it from 1 January 2027
  00:00. See [energy.md](docs/house/energy.md).
- Never turn on "Local coordinator" or "Overwrite the network in the radio" on the ZigStar:
  it can wipe the Zigbee network.
- Don't run the old `build_casa.py` dashboard generator: it overwrites edits made in HA.
- Don't start the virtual machine OPNsense (VM 106) or the offline server `pve` (.122): they
  clash with the current network.
- Entity IDs were kept when devices were replaced or moved, so many no longer match their name
  or hardware. Look the entity up; don't trust its ID.

## Words used in names

WTW = heat recovery ventilation unit. HP = heat pump. DHW = hot tap water. Venus = the home
battery (Marstek Venus). LP = the battery planner (linear programme). Blue Thunder = the
Tesla. Overloop = first floor landing. Zolder = attic. Saldering = Dutch net metering, which
ends on 1 January 2027. Hegg = the electricity supplier. GAD = the waste collector.
NEWPC / NewPC = Olivier's desktop PC. Family board = the page on the kitchen tablet.
