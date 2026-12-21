# Venus LP optimizer — AppDaemon deployment

The HA side is **already wired** (done from this session):

- `input_select.venus_strategy` now has a third option: **"Optimal (LP)"**
- `sensor.venus_action` (the single actuator brain) has a new branch: when the
  strategy is "Optimal (LP)" it reads the current slot's action from
  `sensor.venus_lp_plan`. Until the app publishes that entity it safely returns
  `idle` — switching to LP mode before deploying the app will *not* break anything.
- Two tuning knobs created and added to the dashboard's "Strategy tuning" panel:
  `input_number.venus_throughput_penalty`, `input_number.venus_terminal_value`
- The dashboard chart now reads the published LP plan when LP mode is active.

All that's left is to land two files on AppDaemon and install scipy.

## 1. Copy the files (HA AppDaemon add-on)

Apps live in the add-on's apps directory. On current HA OS that's:

```
/addon_configs/<appdaemon-slug>/apps/
```

(older installs: `/config/appdaemon/apps/`). The `<appdaemon-slug>` looks like
`a0d7b954_appdaemon`. Use the **Samba** or **SSH/Terminal** add-on, or the File
editor, to place:

```
.../apps/venus_lp.py
```

and merge the `venus_lp:` block from `apps.yaml` into your existing
`.../apps/apps.yaml`.

## 2. Install scipy + numpy in the AppDaemon venv

With the add-on, add the Python packages in the **AppDaemon add-on
Configuration** tab (not a manual pip). Set:

```yaml
python_packages:
  - scipy
  - numpy
```

Save → the add-on installs them into its own venv on (re)start. (If you run a
standalone install instead, `pip install scipy numpy` in that venv.)

## 3. Confirm the HASS plugin connection

The app talks to HA through AppDaemon's HASS plugin, configured once in
`appdaemon.yaml` (the add-on usually pre-fills this when run as a HA add-on via
the Supervisor token, so you may not need a manual token at all):

```yaml
appdaemon:
  plugins:
    HASS:
      type: hass
      # ha_url: http://supervisor/core      # add-on default; auto for add-on
      # token: !secret appdaemon_token       # only needed for standalone
```

No URL/token belongs in `apps.yaml`.

## 4. Restart AppDaemon

Restart the add-on. Watch the log (AppDaemon add-on → Log). On success you'll see:

```
VenusLP initialized (price=... interval=900s)
LP solved [timer]: now=charge margin=EUR1.xx cycles=2.xx slots=NNN soc0=XX%
```

The app re-solves on every new EPEX price publication **and** every 15 minutes
from live SoC (receding horizon).

## 5. Go live

Set the **Strategy** selector to **"Optimal (LP)"**. The existing actuator
automation (`automation.venus_battery_price_planner`) immediately starts driving
the battery from the LP's current-slot action. Flip back to "Optimal" or
"Heuristic" anytime to A/B.

## Tuning knobs

- **Throughput penalty (€/kWh)** — discourages cycling. Raise it until the wear
  isn't worth the thin micro-arbitrage. Start ~0.01–0.03 and watch cycles/day.
- **Terminal value (€/kWh)** — value of energy left in the battery at the end of
  the horizon. Prevents the rolling window from self-emptying at the edge. A
  sensible starting point is roughly the median forward price; 0 means "sell
  everything by horizon end".

## Important limitation (worth a follow-up)

`sensor.venus_lp_plan` publishes a per-slot **power** (`power_w`) for every slot,
but the current actuator automation still applies the *fixed*
`input_number.venus_charge_power` / `venus_discharge_power`. So in this round LP
captures the optimal **timing** but not per-slot **power modulation** (the last
few % of the LP's edge). To unlock modulation, the actuator's `charge`/`discharge`
branches need to read `state_attr('sensor.venus_lp_plan','plan')[idx].power_w`
instead of the fixed helper. Happy to wire that next — it's a small change to one
automation, kept on the single execution path.

## Files

- `venus_lp.py` — the AppDaemon app (LP solver + publisher)
- `apps.yaml` — the `venus_lp:` app registration block
