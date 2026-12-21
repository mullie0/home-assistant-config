# Casa Mucho: Home Assistant config

Private repo. The repository root mirrors Home Assistant's `/config` folder, so the
**Git pull** app can keep `/config` in sync with `main`.

- `docs/`: notes, inventories and plans (ignored by Home Assistant).
- `ui-snapshot/`: read-only copy of what is set up in the HA screens (dashboards,
  helpers, areas, energy settings), written by Home Assistant every night. Edit those
  things in HA, not here; changes to these files are overwritten.
- `tools/ha_git_sync.py` + `packages/git_sync.yaml`: the nightly job that writes
  `ui-snapshot/` and pushes UI edits (automations, scripts, scenes too) to the branch
  `from-ha`; `.github/workflows/merge-from-ha.yml` merges that into `main`.
- `docs/energy-2027/`: 2027 price sensors and battery planner (staged here until installed).
- Never committed: `secrets.yaml`, `.storage/`, the database, logs, backups (see `.gitignore`).

Workflow: Claude proposes a change, Olivier OKs it, Claude commits to a branch and
merges to `main`, the Git pull app pulls and reloads. Every change has a diff and
can be reverted.

See `docs/bootstrap.md` for the one-time setup.
