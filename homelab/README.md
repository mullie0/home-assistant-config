# Homelab: Docker apps

One folder per set of apps. Home Assistant ignores this folder.

**Merging a change here does nothing yet.** It takes effect once Portainer is connected to
this repository. Until then these files are the agreed target.

| Folder | Runs in | Apps |
| --- | --- | --- |
| `media-stack` | fileserver, CT 108 on nuc2, 192.168.1.89 | gluetun (VPN), qBittorrent, Prowlarr, Sonarr, Radarr, Jellyfin, Jellyseerr |
| `frigate` | docker, CT 100 on nuc, 192.168.1.63 | Frigate |
| `musicassistant` | docker, CT 100 on nuc, 192.168.1.63 | Music Assistant |

The videos and downloads are on the fileserver's own disk, `/srv/storage`, next to the
media apps.

## Rules

- Every image has a fixed version. An update is a pull request that changes that version;
  going back is reverting it.
- An app that upgraded its own database may not start on the older version. Restore its
  data folder from the backup as well.
- No passwords here. `OPENVPN_USER`, `OPENVPN_PASSWORD`, `PUID`, `PGID` and `TZ` are in
  `/opt/media-stack/.env` on the fileserver. `FRIGATE_RTSP_PASSWORD` is an environment
  variable in Portainer.

## Not included

Running on 27 Dec 2026, but not part of the target until Olivier decides:
Ollama, Glances, and the speech apps mozillatts, tts-webui and coqui-tts.
Portainer itself is installed by hand and updated by hand.

## Linking instead of copying downloads

qBittorrent, Sonarr and Radarr all see the storage folder as `/data`. To use it, set the
download folder to `/data/torrents` in qBittorrent, and the library folders to
`/data/media/tv` in Sonarr and `/data/media/movies` in Radarr. The old paths keep working.
