# Homelab: Docker apps on nuc

The apps that run in the `docker` container (CT 100, 192.168.1.63), one folder per
Portainer stack. Home Assistant ignores this folder.

**Merging a change here does nothing yet.** It takes effect once each stack in Portainer
is connected to this repository. Until then these files are the agreed target.

| Folder | Apps |
| --- | --- |
| `media-stack` | gluetun (VPN), qBittorrent, Prowlarr, Sonarr, Radarr, Jellyfin, Jellyseerr |
| `frigate` | Frigate |
| `musicassistant` | Music Assistant |

## Rules

- Every image has a fixed version. An update is a pull request that changes that version;
  going back is reverting it.
- An app that upgraded its own database may not start on the older version. Restore its
  data folder from the backup as well.
- No passwords here. They are environment variables in Portainer: `OPENVPN_USER`,
  `OPENVPN_PASSWORD`, `PUID`, `PGID`, `TZ` (media-stack) and `FRIGATE_RTSP_PASSWORD`
  (frigate).

## Not included

Running on 27 Dec 2026, but not part of the target until Olivier decides:
Ollama, Glances, and the speech apps mozillatts, tts-webui and coqui-tts.
Portainer itself is installed by hand and updated by hand.

## Linking instead of copying downloads

qBittorrent, Sonarr and Radarr all see the storage folder as `/data`. To use it, set the
download folder to `/data/torrents` in qBittorrent, and the library folders to
`/data/media/tv` in Sonarr and `/data/media/movies` in Radarr. The old paths keep working.
