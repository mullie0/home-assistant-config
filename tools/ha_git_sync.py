#!/usr/bin/env python3
"""Casa Mucho: copy what was changed in the Home Assistant screens into GitHub.

Runs inside Home Assistant (shell_command.git_sync, nightly and on demand).

1. Export: copies the UI-stored config from /config/.storage (dashboards, helpers,
   areas, floors, labels, energy settings, helper-type integrations) into
   /config/ui-snapshot/ as readable JSON. Anything that looks like a password or
   token is replaced by "**redacted**". Files that hold credentials (auth, cloud,
   most integrations) are never read.
2. Commit: commits ui-snapshot/ plus the files the HA editors write
   (automations.yaml, scripts.yaml, scenes.yaml, blueprints/) in /config's own
   git repo, so the Git pull app keeps working on a clean folder.
3. Push: pushes that commit to the branch "from-ha" on GitHub. A GitHub Action
   merges it into main when it merges cleanly, and opens a pull request when it
   does not. Nothing on main is ever overwritten from here.

Needs one line in /config/secrets.yaml:
    github_sync_token: github_pat_...   (fine-grained, this repo only, Contents: read and write)

It never pulls: new changes from GitHub still only arrive when the Git pull app runs.
Exit code 0 = nothing to do or pushed; 1 = something failed (message on stdout).
"""

import json
import os
import re
import subprocess
import sys

CONFIG = "/config"
STORAGE = os.path.join(CONFIG, ".storage")
SNAPSHOT = os.path.join(CONFIG, "ui-snapshot")
REPO_URL = "github.com/mullie0/home-assistant-config.git"
PUSH_BRANCH = "from-ha"

# .storage files that are safe to copy (exact names, plus every dashboard file).
STORAGE_FILES = [
    "lovelace",               # default Overview dashboard (only if it was edited)
    "lovelace_dashboards",    # list of dashboards (title, icon, url)
    "lovelace_resources",     # custom cards and other frontend resources
    "input_boolean",
    "input_button",
    "input_datetime",
    "input_number",
    "input_select",
    "input_text",
    "counter",
    "timer",
    "schedule",
    "person",
    "zone",
    "core.area_registry",
    "core.floor_registry",
    "core.label_registry",
    "core.category_registry",
    "energy",
]
DASHBOARD_PREFIX = "lovelace."  # lovelace.casa_mucho, lovelace.casa_tablet, ...

# Helpers made under Settings > Helpers that are really "integrations" (template
# sensors, groups, utility meters...). Only these entries are copied out of
# core.config_entries; the rest of that file holds API keys and is never copied.
HELPER_DOMAINS = {
    "template", "group", "utility_meter", "derivative", "integration",
    "min_max", "threshold", "statistics", "trend", "filter", "switch_as_x",
    "tod", "history_stats", "random", "combine", "mold_indicator",
    "generic_thermostat", "generic_hygrostat", "change_type",
}

# Paths in /config that the HA editors write and that belong in git.
COMMIT_PATHS = ["ui-snapshot", "automations.yaml", "scripts.yaml", "scenes.yaml", "blueprints"]

SECRET_KEY = re.compile(
    r"(pass(word)?|secret|token|api[_-]?key|apikey|auth|credential|private[_-]?key|webhook_id|(^|_)pin)$",
    re.IGNORECASE,
)
URL_USERINFO = re.compile(r"(://)[^/@\s:]+:[^/@\s]+@")
TOKEN_IN_TEXT = re.compile(r"(github_pat_|ghp_|eyJ)[A-Za-z0-9_\-.]{20,}")
REDACTED = "**redacted**"


def redact(value, key=""):
    if isinstance(value, dict):
        return {k: redact(v, k) for k, v in value.items()}
    if isinstance(value, list):
        return [redact(v, key) for v in value]
    if isinstance(value, str):
        if key and SECRET_KEY.search(key) and value:
            return REDACTED
        value = URL_USERINFO.sub(r"\1" + REDACTED + "@", value)
        return TOKEN_IN_TEXT.sub(REDACTED, value)
    return value


def write_json(name, data):
    path = os.path.join(SNAPSHOT, name + ".json")
    text = json.dumps(redact(data), indent=2, ensure_ascii=False, sort_keys=False) + "\n"
    old = None
    if os.path.exists(path):
        with open(path, encoding="utf-8") as fh:
            old = fh.read()
    if old != text:
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(text)


def load(name):
    with open(os.path.join(STORAGE, name), encoding="utf-8") as fh:
        doc = json.load(fh)
    # Drop the storage wrapper's bookkeeping, keep what a person cares about.
    return {"key": doc.get("key"), "version": doc.get("version"), "data": doc.get("data")}


def export():
    os.makedirs(SNAPSHOT, exist_ok=True)
    names = [n for n in STORAGE_FILES if os.path.isfile(os.path.join(STORAGE, n))]
    names += sorted(n for n in os.listdir(STORAGE)
                    if n.startswith(DASHBOARD_PREFIX) and "." not in n[len(DASHBOARD_PREFIX):])
    wanted = set()
    for name in names:
        write_json(name, load(name))
        wanted.add(name + ".json")

    entries_path = os.path.join(STORAGE, "core.config_entries")
    if os.path.isfile(entries_path):
        doc = load("core.config_entries")
        entries = (doc.get("data") or {}).get("entries", [])
        keep = [
            {k: e.get(k) for k in ("domain", "title", "entry_id", "options", "data", "disabled_by")}
            for e in entries if e.get("domain") in HELPER_DOMAINS
        ]
        keep.sort(key=lambda e: (e["domain"], e["title"] or ""))
        write_json("helpers_from_integrations", {"entries": keep})
        wanted.add("helpers_from_integrations.json")

    # Remove snapshot files whose source is gone (e.g. a deleted dashboard).
    for fname in os.listdir(SNAPSHOT):
        if fname.endswith(".json") and fname not in wanted:
            os.remove(os.path.join(SNAPSHOT, fname))


def read_token():
    with open(os.path.join(CONFIG, "secrets.yaml"), encoding="utf-8") as fh:
        for line in fh:
            m = re.match(r"\s*github_sync_token\s*:\s*['\"]?([^'\"\s#]+)", line)
            if m:
                return m.group(1)
    return None


def git(*args, token=None, check=True):
    res = subprocess.run(["git", "-C", CONFIG, *args], capture_output=True, text=True, timeout=90)
    out = (res.stdout + res.stderr).strip()
    if token:
        out = out.replace(token, REDACTED)
    if check and res.returncode != 0:
        raise RuntimeError("git %s failed: %s" % (args[0], out[-400:]))
    return out


def main():
    export()

    token = read_token()
    if not token:
        print("No github_sync_token in secrets.yaml: snapshot written, nothing pushed.")
        return 1

    git("config", "user.name", "Home Assistant (Casa Mucho)")
    git("config", "user.email", "home-assistant@casa-mucho.invalid")

    paths = [p for p in COMMIT_PATHS if os.path.exists(os.path.join(CONFIG, p))]
    git("add", "-A", "--", *paths)
    staged = git("diff", "--cached", "--name-only")
    if staged:
        files = staged.splitlines()
        summary = ", ".join(files[:6]) + (" and %d more" % (len(files) - 6) if len(files) > 6 else "")
        git("commit", "-m", "Changes made in Home Assistant: " + summary)

    url = "https://x-access-token:%s@%s" % (token, REPO_URL)
    git("push", "--force", url, "HEAD:refs/heads/" + PUSH_BRANCH, token=token)
    print("Pushed to %s. %s" % (PUSH_BRANCH, "Changed: " + staged.replace("\n", ", ") if staged else "No new changes."))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:  # report, never crash HA
        print("git sync failed: %s" % exc)
        sys.exit(1)
