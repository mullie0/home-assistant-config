# Dashboards and the kitchen tablet

Checked against live Home Assistant (HA) on 31 December 2026.

| Name | Address | For | Made in |
| --- | --- | --- | --- |
| **Casa new** | `/casa-moment` | Phones. One page that changes with the time of day. Newest; on trial next to the old ones | `dashboards/casa-moment/`, see its [README](../../dashboards/casa-moment/README.md) |
| **Casa** | `/casa-tablet` | Everything, large screens | HA screens |
| **Casa Phone** | `/casa-phone` | Everything, phone. Hidden from the sidebar, but doorbell messages open it: **don't delete** | HA screens |
| **Casa X** | `/casa-x` | The house as a live 3D model, for tablet and phone | git branch `claude/project-thread-9226us`, folder `dashboards/casa-x/` (not on `main` yet) |
| **Casa X Pro** | `/casa-x-pro` | The same for a strong PC or MacBook | same folder |
| Climate, Venus Battery, Homelab | `/climate-monitor`, `/venus-battery`, `/home-lab` | Details | HA screens |
| Casa Mucho, WTW, Heating, Energy ROI, Holiday, Gaming PC, Jungle Party | | Older or rarely used, hidden from the sidebar. Casa links to some pages of Casa Mucho | HA screens |

## How they are stored

- Dashboards made in the HA screens: read them in `ui-snapshot/lovelace.<name>.json`, change them
  in HA.
- **Casa new, Casa X and Casa X Pro** are JavaScript cards. The live copy is an "inline dashboard
  resource" in HA. Change the file in git, put the same content in the resource, and compare its
  hash with `sha256sum`. Merging alone does not update them. The resource IDs are in the READMEs.
- `dashboards/build_casa_next.py` and `casa_next.json` are a proposal that was never installed.

## Kitchen tablet ("family board")

The wall tablet in the kitchen (Xiaomi, entity names with `23073rpbfg`) shows its own web app, not
an HA dashboard. The code is in another repository, `mullie0/casa_mucho`, folder `familyboard/`;
read `CLAUDE.md` and `familyboard/NOTES.md` there.

- Installing needs Olivier's MacBook: `./deploy-familyboard.sh --no-build`. Then press
  `button.23073rpbfg_clear_browser_cache` and `button.23073rpbfg_load_start_url`.
- `image.23073rpbfg_screenshot` shows what is on the screen (3D parts come out black; blank when
  the screen is off). `camera.23073rpbfg` is the **camera of the tablet** and films the kitchen:
  don't use it.
- It is read much more than touched: about 175 looks and 7 touches a day.

## What Olivier wants from a dashboard

Nobody should need it unless something is off. Fast, simple enough for the whole family, details
one tap away, no names cut off, light colours changeable. Show a design first; replace nothing
that works without his yes.
