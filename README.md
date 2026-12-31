# Casa Mucho: Home Assistant config

Private repo. The repository root mirrors Home Assistant's `/config` folder, so the
**Git pull** app can keep `/config` in sync with `main`.

**Start with [CLAUDE.md](CLAUDE.md)**, for people and AI alike. It links to one page per subject.

- `docs/house/`: how the house works now. `docs/notes/`: changelog and dated reports.
  Home Assistant ignores both.
- `packages/`, `automations.yaml`, `scripts.yaml`, `templates.yaml`: the live automations.
- `appdaemon-live/apps/`: the live battery planner. `appdaemon/` is an old copy.
- `dashboards/`: source of the self-made dashboards. `esphome/`: own ESP32 boards.
- `homelab/`: Docker apps on the servers.
- `ui-snapshot/`: read-only copy of what is set up in the HA screens (dashboards,
  helpers, areas, energy settings), written by Home Assistant every night. Edit those
  things in HA, not here; changes to these files are overwritten.
- `tools/ha_git_sync.py` + `packages/git_sync.yaml`: the nightly job that writes
  `ui-snapshot/` and pushes UI edits (automations, scripts, scenes too) to the branch
  `from-ha`; `.github/workflows/merge-from-ha.yml` merges that into `main`.
- `docs/energy-2027/`: background and bill details of the 2027 prices; the live code is in
  `templates.yaml` and `appdaemon-live/`.
- Never committed: `secrets.yaml`, `.storage/`, the database, logs, backups (see `.gitignore`).

How a change goes live: [docs/house/system-and-changes.md](docs/house/system-and-changes.md).
`docs/bootstrap.md` is the one-time setup, needed only for a rebuild.
