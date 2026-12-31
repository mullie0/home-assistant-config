# One-time setup: put the current /config into this repo

> Done on 21 December 2026. Only needed for a rebuild. **Don't run it on the live system.**

Run once in Home Assistant's **Terminal & SSH** app. It needs a GitHub token with
write access to this repo only (fine-grained token, "Contents: read and write").
It only adds the repo's docs/, appdaemon/apps/, README.md and .gitignore to /config
(none of these are loaded by HA), then pushes /config to GitHub.

```sh
cd /config
git init -b main 2>/dev/null || true
git remote add origin https://github.com/mullie0/home-assistant-config.git 2>/dev/null || true
git fetch origin main
git reset --soft origin/main         # keep files on disk, adopt the repo's history
git checkout origin/main -- .gitignore   # first, so secrets and databases stay out
git add -A                           # .gitignore keeps secrets, .storage, db, logs out
git status --short | head -50        # check: no secrets.yaml, no .storage
git -c user.name="Olivier" -c user.email="noreply@example.invalid" commit -m "Initial snapshot of /config"
git push https://<TOKEN>@github.com/mullie0/home-assistant-config.git main
```

Then install the **Git pull** app (official add-on store) with:
- repository: https://github.com/mullie0/home-assistant-config.git
- auto_restart: false, restart_ignore: [docs], deployment_user / deployment_password: GitHub user + the same token
- repeat: active false (pull on demand; we press Start after each merge)
