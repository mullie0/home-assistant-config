# Battery planner (AppDaemon)

**This folder is live.** AppDaemon reads it from `/homeassistant/appdaemon-live/apps` and reloads an
app when its file changes. A change here goes through a pull request and the Git pull app, see
[system-and-changes.md](../../docs/house/system-and-changes.md). How the battery behaves:
[energy.md](../../docs/house/energy.md).

| File | What it does |
| --- | --- |
| `venus_lp.py` | Planner for net metering. Writes `sensor.venus_lp_plan` until the handover, then `sensor.venus_lp_plan_legacy`. Also measures the battery's efficiency and warming every night at 03:30 |
| `venus_lp_2027.py` | Planner for separate import and feed-in prices. Writes `sensor.venus_lp_plan` from the handover, `sensor.venus_lp_plan_2027` before it |
| `venus_price_merge.py` | Joins EPEX and Nord Pool prices into `sensor.merged_power_price` |
| `apps.yaml` | Settings of the three. Comments that call the 2027 planner a "shadow" that never controls the battery describe the time before the handover |

- **Handover:** `input_datetime.price_saldering_end` (2027-01-01 00:00). A later date brings the old
  planner back until then.
- **From plan to battery:** plan → `sensor.venus_action` → "Venus Battery Price Planner", which also
  uses the planned power per quarter-hour (`power_w`) → battery. "Venus cover follower (2027)" trims
  the discharge to the use of the house.
- **Every year:** `energy_tax_per_kwh` for the price merge (a fallback, used only without EPEX prices).
- **Python packages:** `scipy` and `numpy`, set in the configuration of the AppDaemon app.
- **Data written while running** goes to the app's own `/config`, not to this folder.
- **Tuning:** `input_number.venus_throughput_penalty` (higher = fewer cycles),
  `venus_terminal_value` (worth of energy left at the end), `venus_reserve_soc`, `venus_temp_max`,
  `venus_gentle_power_penalty`.
