# Network and servers

State on 31 December 2026, from the UniFi data and Olivier's own checks. HA can't see the inside
of the servers, so their part is from 27 to 28 December.

## Network

Internet: Delta fibre, 1 Gbit → Nokia box (192.168.99.254, passes everything on, Wi-Fi off) →
**UniFi Cloud Gateway Ultra** (router since 29 December, 192.168.1.254) → the house.

- House network 192.168.1.0/24. The router hands out .120 to .200; fixed devices are outside that.
- Wi-Fi: three TP-Link Deco X20 in access point mode (living room, bedroom, garden). The garden
  one has no cable.
- Switches: main Netgear GS308EPP (gives power to the doorbell, back camera and HA) and three
  UniFi Flex Minis (living room, washing room, office).
- What is plugged in where: [picture](https://claude.ai/artifact/QdApsNDpavi5cf6qvuf89a),
  [text](https://claude.ai/artifact/UsQ76DgsC5xLeCAycg1uxE) (Olivier's own Claude pages).
- **No open ports.** Access from outside goes through Nabu Casa and Tailscale only. Olivier does
  not want port forwarding, DMZ or UPnP.

| Address | What |
| --- | --- |
| .10 | Home Assistant Yellow |
| .53 | Ventilation board (ESP32) |
| .60, .88 | Servers `nuc` and `nuc2` (Proxmox) |
| .63 | Docker on `nuc`: Frigate, Music Assistant, Portainer |
| .89 | File server on `nuc2` (container 108) |
| .110, .111 | AdGuard, old DNS. A few devices still use it; change those before removing it |
| .122 | Third server `pve`, off. Don't start it: the address is in use |
| .201 | Shelly of the towel heater |
| .210, .211 | Heat pump board, valve board |
| .230 | ZigStar (Zigbee) |

## Servers

| Runs on | What | Why it matters |
| --- | --- | --- |
| `nuc` | Docker (container 100): Frigate, Music Assistant and other apps | Cameras and music stop without it |
| `nuc` | OPNsense (VM 106), the old router | Stopped on purpose, spare for about a month. **Don't start it**: it would hand out addresses too |
| `nuc2` | File server (container 108) with videos and downloads | **Never delete or overwrite the files** |

- Heating, lights and the battery run on the Yellow and don't need the servers.
- `nuc` crashed on 27 December and did not come back by itself. Setting its BIOS to start after a
  power cut is on the to-do list.
- **There are no backups of these machines yet.** Olivier will look at Proxmox himself in January.
- Films and series: moving the old apps from `nuc` to the file server was broken off on 27
  December. A clean install on the file server is being prepared instead (pull request 28).
  Check where the apps run before you touch them.
- The agreed Docker setup is in [homelab/](../../homelab/README.md).
