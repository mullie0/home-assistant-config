# 2026-12-21 — Home Assistant health review

Read-only review done on 2026-12-21. Nothing in Home Assistant was changed.

## System
- Home Assistant OS 18.5 on Home Assistant Yellow, Core 2026.12.2 (2026.12.3 available).
- Backups: OK.

## Findings
1. **HA is reachable from the internet.** 91.92.47.6 probed `/api/config` and `.env` paths on 2026-12-19.
   Suggestion: close the router port forward (Nabu Casa and Tailscale already give remote access) and enable `ip_ban`.
2. **Six integrations waiting for a restart since 2026-12-14:** Spook, Marstek, Marstek Modbus, Tesla, Network Scanner, Dahua.
3. **Toilet and kitchen Zigbee lights often don't respond:** about 380 failures since 2026-12-11. Under investigation.
4. **Both `marstek` and `marstek_modbus` are installed;** 165 Modbus transaction ID warnings.
5. **Office floor-heating ESPHome board offline** since 2026-12-11.
6. **Lili and bathroom thermometers dead** (batteries or device).
7. **Stale notifications:** solar watchdog, living room thermometer.
8. **`sensor.house_power_usage` lacks float defaults** in its template (163 errors).
9. **`dhw_replan_day` fires about every 15 seconds.**
10. **Broken references:** "Doorbell ringed" calls the missing `notify.lg_webos_tv` action; two disco scripts reference a deleted device.
11. **Clean-up:** 16 orphaned battery/EV `input_number` helpers, 116 stale entities, and `sensor.merged_power_price` attributes too big for the recorder.
12. **Pending updates:** ESPHome, Tailscale, WTW firmware, frontend cards, Spook.

## Status
Updated 2026-12-31:

| Finding | Status |
| --- | --- |
| 1 Internet | Olivier checked the router on 22 Dec: no open ports, no port forward. The new router (29 Dec) has none either |
| 2 Restart | Done |
| 3 Lights not responding | Solved by new lights (23 Dec) and the move to Zigbee2MQTT (24 to 29 Dec) |
| 4 Marstek twice | `marstek` is disabled, still installed. `marstek_modbus` is the live one |
| 5 Office board | Removed and not used |
| 6 Thermometers | Both work again |
| 7 Notifications | Not checked again |
| 8 House power | Fixed 30 Dec (pull request 26) |
| 9 `dhw_replan_day` | Not checked again |
| 10 Broken references | Fixed 22 Dec |
| 11 Clean-up | Partly done |
| 12 Updates | Done; only Home Assistant OS 19 waits |
