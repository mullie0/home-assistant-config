# The Home Assistant system and how changes go live

Checked against live Home Assistant (HA) on 31 December 2026.

## System

Home Assistant Yellow, OS 18.5 (19.0 is out), Core 2026.12.4, beta channel. Time zone
Europe/Amsterdam.

| App | Use |
| --- | --- |
| Zigbee2MQTT, Mosquitto | Zigbee devices |
| Matter Server | Matter lamps |
| AppDaemon | Battery planner |
| ESPHome | Own ESP32 boards; their files are in `esphome/` |
| Frigate Proxy, Music Assistant Proxy | Pages of the apps on the server `nuc` |
| Asterisk | Doorbell calls |
| Git pull (stopped; started by hand) | Brings `main` into HA |
| Tailscale, HA MCP Server and its webhook proxy | Access from outside, access for AI |
| InfluxDB (Grafana is stopped) | Long history, 9 GB |
| Studio Code Server, Terminal & SSH | Editing by hand |

`esphome/`: in use are `heat-pump-v2.yaml`, `stepper-test.yaml` (the live valves) and `wtw.yaml`.
`tagreader.yaml` and `esp-pm2-5.yaml` belong to boards that are offline. The others are tests.

## History

HA keeps **7 days** of detail. Older data exists only as hourly statistics, or in InfluxDB. So a
question about last month needs statistics (`sensor.*` with a state class), not the history.
Twelve busy sensors are not kept in HA's history at all: see `recorder: exclude:` in
`configuration.yaml`.

## Backups

Every night, on the HA box and in the Nabu Casa cloud. InfluxDB and Studio Code Server
(the editor) are left out because of their size.
The cloud copy is close to its limit of about 5 GB: "Backup: warn when the nightly
backup went wrong" checks every day at 08:00 and sends a phone message. It can't warn when HA itself
is down.

## Where each kind of setting lives

| Setting | Change it in | Readable copy |
| --- | --- | --- |
| `packages/*.yaml`, `templates.yaml`, `climates.yaml`, `configuration.yaml` | this repository | same file |
| Automations, scripts, scenes | this repository. Edits made in HA also arrive here every night | `automations.yaml`, `scripts.yaml`, `scenes.yaml` |
| Dashboards, helpers, areas, energy settings | the HA screens | `ui-snapshot/` |
| Battery planner | `appdaemon-live/apps/` | same |
| Integrations, passwords | the HA screens, `secrets.yaml` | none, on purpose |

New automations that belong together go in one file in `packages/`, with a comment at the top that
says what they do and why.

## From change to live

1. If the change touches `automations.yaml`, `scripts.yaml` or `scenes.yaml`, first run
   `script.git_sync_now`. It brings edits made in HA to `main` (branch `from-ha`, merged by a
   GitHub Action).
2. Branch, change, changelog line, page in `docs/house/`, pull request.
3. Olivier sees the diff and says yes. Merge.
4. Start the app `core_git_pull`. Wait about a minute for its check of the configuration.
5. Reload what changed (automations, scripts, template entities), or restart HA for a new package
   type or `configuration.yaml`. AppDaemon reloads its apps by itself.
6. Check the result: state of the entity, a trace of the automation, the error log.

To undo: revert the pull request and repeat steps 4 and 5.

The nightly job "GitHub sync (nightly)" runs at 03:15. A failure shows as a notification
"GitHub sync failed" in HA. It only sends; it never pulls.

## Leftover files in the root

`test_package.yaml`, `tweakers1.yaml`, `tweakers2.yaml`, `modbus2.yaml`, `afvalbeheer.yaml` and
`packages/home_services_ping.yaml` are not loaded by `configuration.yaml` or are empty. Don't take
them as the current setup.
