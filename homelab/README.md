# Homelab: Docker apps

One folder per set of apps. Home Assistant ignores this folder.

**Merging a change here does nothing yet.** It takes effect once Portainer is connected to
this repository. Until then these files are the agreed target.

| Folder | Runs in | Apps |
| --- | --- | --- |
| `media-stack` | fileserver, CT 108 on nuc2, 192.168.1.89 | gluetun (VPN), qBittorrent, Prowlarr, Sonarr, Radarr, Bazarr, Jellyfin, Seerr |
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
  `/opt/media/.env` on the fileserver. `FRIGATE_RTSP_PASSWORD` is an environment variable
  in Portainer.

## Not included

Running on 27 Dec 2026, but not part of the target until Olivier decides:
Ollama, Glances, and the speech apps mozillatts, tts-webui and coqui-tts.
Portainer itself is installed by hand and updated by hand.

## Media stack: a clean install

The settings start empty in `/opt/media`. The old apps, their settings in
`/opt/media-stack` and their 44 GB of downloads on CT 100 stay as they are.

- **Folders:** qBittorrent saves to `/data/torrents`, unfinished downloads to
  `/data/torrents/incomplete`. The library folders are under `/data/media`. Sonarr and
  Radarr see both as `/data`, so a download is linked into the library and takes its space
  only once.
- **qBittorrent before its first start:** its defaults point to `/downloads`, which does not
  exist here. In `qBittorrent.conf`, set the two save paths, and set `LocalHostAuth=false`
  under `[WebUI]`. Without that line it refuses the open port that the VPN hands it (403).
- **Seerr's folder** must belong to user 1000. **Jellyfin's** folders must belong to `PUID`.
- **Backups:** the video disk (`mp1` on CT 108) is marked to be included in Proxmox backups.
  Turn that off first, or each backup holds every video.

Checked on 31 Dec 2026 with empty folders: all apps start on these versions, linking works,
and qBittorrent accepts the port. Not checked: the VPN itself and video conversion on nuc2.
