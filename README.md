# Casa Mucho: Home Assistant config

Private repo. The repository root mirrors Home Assistant's `/config` folder, so the
**Git pull** app can keep `/config` in sync with `main`.

- `docs/`: notes, inventories and plans (ignored by Home Assistant).
- `appdaemon/apps/`: AppDaemon apps (AppDaemon's `app_dir` will point here).
- Never committed: `secrets.yaml`, `.storage/`, the database, logs, backups (see `.gitignore`).

Workflow: Claude proposes a change, Olivier OKs it, Claude commits to a branch and
merges to `main`, the Git pull app pulls and reloads. Every change has a diff and
can be reverted.

See `docs/bootstrap.md` for the one-time setup.
