# Zigbee network check, 21 Dec 2026 ~20:10 (read only)

> **Dated report.** This is about the old ZHA network, which is no longer used.

Source: ZHA diagnostics, bellows ezsp counters in the log, zha/devices. Nothing changed.

## Radio basics (fine)
- Channel 25, PAN 0x413D (16701), TX power 8 dBm, EmberZNet 7.5.1 on the Yellow (MGM210P).
- Energy scan: channel 25 = 7.7% busy, the quietest channel. Wi-Fi interference is not the problem.

## Findings
1. **~5 undecryptable packets per second.** NWK_DECRYPTION_FAILURE went 54,040 -> 54,139 in 20 s (~54k total). Frames carry our network ID but a key the Yellow can't read. Usual causes: another coordinator/stick formed from the same network backup, or devices stuck on an old network key. Open question to Olivier: any other Zigbee stick/coordinator still powered (old NUC, SkyConnect, Sonoff dongle)?
2. **Unicast delivery poor:** APS unicast 2,383 OK vs 4,426 failed; JOIN_INDICATION = 0.
3. **Light.Overloop.Ceiling2 (0x72C6, ieee 00:17:88:01:0d:9a:77:48)** repeats IEEE_addr_req + OTA Match_Desc every ~15 s; the Yellow's replies fail with "route discovery underway". Two bulbs share this name (other one 0x4EE3, ...:56:ee:43).
4. **Dead devices still in the network:** Airquality VINDSTYRKA router (since 16 Dec), 3 SONOFF 01MINIZB routers (Feb 2026), Switch.Living.Kitchen+Living (17 Dec), Switch.Playroom, Motion TV Corner, Thermo Garage.
5. **Bulbs with a 1-entry neighbour table:** Light.Toilet.Ceiling, Light.Kitchen.Ceiling1, Light.Bathroom.Ceiling2 (same bulbs that fail commands).
6. **Stale child entries:** Thermometer.bathroom still listed as child of Bathroom.Ceiling3; Thermo Lili New still child of Kitchen.Ceiling4 and Ceiling5.

## Thermometers (eWeLink TH01)
- Thermometer.bathroom (0x1579): last heard 21 Dec 12:17 local; unavailable 18:17 (6 h rule).
- Thermo Lili New (0x64A9): last heard 15 Dec 02:01 local.
- Pairing 20:00-20:06 with permit 254 s: no join seen.
- Suggested: pair next to the Yellow with "Add device via this device" on the Home Assistant Yellow, so it joins the coordinator directly, not a Hue bulb.
