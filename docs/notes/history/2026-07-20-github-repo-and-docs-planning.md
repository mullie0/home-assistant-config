# 2026-07-20 — Planning a private Git repo + documentation for Home Assistant

> **Dated report.** Old plan. How it works now: [system-and-changes.md](../../house/system-and-changes.md).

> Conversation date: 2026-07-20. Summary file written 2026-12-21 (the day the
> conversation was resumed to generate this note).

## Goal
Decide whether to create a **private GitHub repo** for the Home Assistant setup,
then plan how to set it up. Scope expanded during the conversation to also cover
**proper documentation** (Obsidian-style interlinked Markdown notes). Because
changes to the setup are increasingly delegated to Claude, the aim is a repo that
acts as a **snapshot-and-changelog + audit trail** of AI-made changes, plus a
navigable knowledge base of the setup.

## Changes to Home Assistant
**None.** No automations, scripts, scenes, dashboards, helpers, integrations, or
devices were created, edited, or removed in this conversation. The only Home
Assistant interaction was a single **read-only** overview call
(`ha_get_overview`). Nothing in HA was modified.

### Observed setup (reference, not changed)
- Home Assistant **2026.7.2**, ~**2,540 entities**, 37 domains, 14 areas.
- **67 automations**, **18 scripts**, 3 scenes, and many helpers
  (input_number/boolean/datetime/select/button).
- Notable custom logic observed:
  - Price-aware **heat-pump / DHW (domestic hot water)** day-night scheduling —
    surfaced via a persistent notification `dhw_plan` with per-15-minute
    electricity price blocks; driven by helpers such as `input_select.DHW Night Mode`,
    `input_select.DHW Day Mode`, `input_datetime.DHW Night Start`,
    `input_datetime.DHW Day Start`, and `input_select.Heating Strategy`.
  - **Marstek Venus** battery via Modbus (e.g. `sensor.marstek_venus_modbus_venus_daily_grid_in/out`).
  - Floor heating targets (`input_number.floor_heating_supply_target`,
    per-room `*_temp_min` / `*_temp_max`).
  - ESPHome devices, HACS, and add-ons including **Studio Code Server** and
    **Terminal & SSH** (so file-based config editing is available on the box).

## Files created or edited
- **Claude project doc — `claude/Goals.md`** (lives in the attached "Home assistant"
  Claude project, NOT on the local filesystem). Captures the purpose, the working
  model (changes delegated to Claude land in HA's `.storage`, not YAML), the
  snapshot-and-changelog repo approach, the Obsidian documentation goal, the
  keep-secrets-out rule, status/next steps, and the localhost login watch-item.
- **This summary file** — `2026-07-20-github-repo-and-docs-planning.md`
  (to be saved under `C:\Projects\home-assistant\notes\history\`).

No Python scripts, dashboard scripts, or config files were created in this
conversation, so there was nothing to copy into
`C:\Projects\home-assistant\dashboards\`.

## Planned work (agreed, not yet executed)
A task list was created for the repo build-out:
1. Create a private GitHub repo (suggested name `home-assistant-config`).
2. Export baseline: all 67 automations, 18 scripts, scenes, and helpers to YAML.
3. Build the Obsidian-style documentation vault (areas, key devices, heat-pump /
   DHW logic, automations, helpers; `[[wikilinks]]` + an index/MOC).
4. Add `.gitignore` (exclude `secrets.yaml`, `.storage`, the database, logs,
   backups), a README, and a CHANGELOG.
5. Commit + push the baseline, then verify no secrets were included.

Design decision: the repo is a **snapshot-and-changelog, not a live YAML mirror**,
because Claude's changes write to HA's `.storage` registry rather than to YAML
files. It **complements** HA's built-in automatic backups (already running), not
replaces them.

## How to run / reapply
- To continue in a fresh Cowork chat, paste the kickoff prompt produced in this
  conversation (also summarised by `claude/Goals.md`). Enable the **GitHub
  Integration** connector in that chat **before** sending the first message.
- Keep secrets out of version control: reference them via HA's `!secret`
  mechanism and exclude `secrets.yaml` in `.gitignore`.

## Problems hit and how they were solved
- **GitHub not reachable in the Cowork session.** GitHub Integration is connected
  at the account level (confirmed via Settings → Connectors screenshot) but did
  not appear in this session's in-chat connector menu, and no `gh` CLI was present
  in the cloud workspace.
  - Cause: the connectors available to a Cowork session are provisioned **at
    session start**; a connector added/enabled afterward isn't bridged into an
    in-progress session, and the in-chat toggle can't add it mid-session.
  - Resolution / options given: (a) start a **fresh** Cowork chat with GitHub
    enabled from the outset, or (b) build the full repo locally and hand over a
    ready-to-push bundle + the two push commands. User chose to connect GitHub
    first; a paste-ready kickoff summary was provided for a new chat.
- **This note couldn't be saved to the local path on first attempt** — the device
  bridge reported the computer as not connected; summary delivered via the chat
  instead, to be placed at the target path once the computer is online.

## Open items / parked ideas
- Private GitHub repo: **not yet created**.
- Baseline YAML export of automations/scripts/scenes/helpers: **not done**.
- Obsidian documentation vault: **not built**.
- GitHub connector: needs to be active in the session that does the work (fresh
  chat recommended).
- **Watch-item:** persistent HA notification `http-login` — "Login attempt failed"
  from **localhost (127.0.0.1)** on **2026-07-19**. Likely a stale add-on token;
  check whether it recurs.
- Project description / custom instructions in claude.ai were **not** editable from
  the session (only the `Goals.md` project doc was written).
