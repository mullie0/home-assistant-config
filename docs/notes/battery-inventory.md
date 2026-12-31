# Battery inventory

> **Dated report.** The battery types still hold, the levels don't. Low batteries now appear by themselves on `todo.home_assistant`.

Read from Home Assistant on 21 December 2026 at about 10:25. Nothing was changed.

Battery types are the usual ones for each model; check the device before you buy. **Last report** is when Home Assistant last heard a battery value. Hue wall switch modules report rarely, so a date of 11 Dec (Home Assistant's last restart) is normal for them.

Status: 🔴 10% or less · 🟠 25% or less · 🟡 40% or less · ✅ above 40% · ❌ no reading (device offline)

## Shopping list

- **Replace now:** Motion Bathroom (2× AAA).
- **Recharge:** Frontdoor LOQED lock at 23% (built-in pack).
- **Have spares ready:** Motion Technical Closet (2× AAA, 33%) and switch.master_bedroom (CR2450, 40%).
- **Offline, probably flat:** Thermometer.bathroom, Thermo Lili New and Switch.Living.Kitchen+Living, which need 3× CR2450 between them. Try these first because they're in use. Switch.Playroom, Thermo Garage (CR2450) and Motion TV Corner (2× AAA) have been offline for about a year, so check whether you still use them.
- **Total to buy:** 4× AAA and 4–5× CR2450.

## Home devices (Zigbee sensors, switches, locks)

| Device | Area | Model | Battery type | Level | Status | Last report |
|---|---|---|---|---|---|---|
| Motion Bathroom | Bathroom | Signify SML003 | 2× AAA | 2% | 🔴 replace now | 2026-12-19 11:49 |
| Frontdoor | Outside | LOQED Touch Smart Lock | Built-in rechargeable pack | 23% | 🟠 low | 2026-12-21 07:57 |
| switch.master_bedroom | Master Bedroom | Signify RDM001 | CR2450 | 40% | 🟡 watch | 2026-12-11 19:58 |
| Motion Technical Closet | Technical Closet | Signify SML003 | 2× AAA | 32.5% | 🟡 watch | 2026-12-15 16:33 |
| Switch.Bathroom | Bathroom | Signify RDM001 | CR2450 | 80% | ✅ ok | 2026-12-11 19:58 |
| Thermometer.Bedroom3 | Bedroom Isa | LUMI lumi.weather | CR2032 | 52% | ✅ ok | 2026-12-12 23:59 |
| Switch.Lili_bedroom | Bedroom Lili | Signify RDM001 | CR2450 | 80% | ✅ ok | 2026-12-11 19:58 |
| Hallway switch 1 | Hallway | Signify RDM004 | CR2032 | 100% | ✅ ok | 2026-12-11 19:58 |
| Hallway switch 2 | Hallway | Signify RDM004 | CR2032 | 100% | ✅ ok | 2026-12-11 19:58 |
| switch overloop zolder | Hallway | Signify RDM004 | CR2032 | 100% | ✅ ok | 2026-12-11 19:58 |
| switch overloop2 | Hallway | Signify RDM004 | CR2032 | 100% | ✅ ok | 2026-12-11 19:58 |
| switch.overloop1 | Hallway | Signify RDM001 | CR2450 | 80% | ✅ ok | 2026-12-21 07:16 |
| Backdoor | Living Area | LOQED Touch Smart Lock | Built-in rechargeable pack | 85% | ✅ ok | 2026-12-21 08:55 |
| Door.Backdoor | Living Area | LUMI lumi.magnet.acn001 | CR1632 | 48% | ✅ ok | 2026-12-21 08:54 |
| Switch.Dining | Living Area | Signify RDM001 | CR2450 | 80% | ✅ ok | 2026-12-11 19:58 |
| Switch.temp | Living Area | Signify RDM004 | CR2032 | 100% | ✅ ok | 2026-12-11 19:58 |
| Thermometer.Living | Living Area | eWeLink TH01 | CR2450 | 100% | ✅ ok | 2026-12-19 19:33 |
| thermomètre.bedroom1 | Master Bedroom | eWeLink TH01 | CR2450 | 77% | ✅ ok | 2026-12-12 18:51 |
| Motion.Toilet | Toilet | Signify SML003 | 2× AAA | 100% | ✅ ok | 2026-12-11 19:58 |
| Switch.Toilet | Toilet | Signify RDM001 | CR2450 | 100% | ✅ ok | 2026-12-11 19:58 |
| temperature office | office | LUMI lumi.weather | CR2032 | 55.5% | ✅ ok | 2026-12-20 17:54 |
| Thermometer.bathroom | Bathroom | eWeLink TH01 | CR2450 | — | ❌ no reading | 2026-12-20 14:01 |
| Thermo Lili New | Bedroom Lili | eWeLink TH01 | CR2450 | — | ❌ no reading | 2026-12-15 07:03 |
| Motion TV Corner | Living Area | Philips SML001 | 2× AAA | — | ❌ no reading | 2026-12-11 19:58 |
| Switch.Living.Kitchen+Living | Living Area | Signify RDM001 | CR2450 | — | ❌ no reading | 2026-12-17 21:29 |
| Switch.Playroom | Living Area | Signify RDM001 | CR2450 | — | ❌ no reading | 2026-12-11 19:58 |
| Thermo Garage | Outside | eWeLink TH01 | CR2450 | — | ❌ no reading | 2026-12-11 19:58 |

## Phones, tablets, car and other

Rechargeable devices, listed for completeness. Some phone entries are stale: they haven't reported since 11 Dec and belong to an old phone or watch.

| Device | Model | Level | Status | Last report | Source |
|---|---|---|---|---|---|
| Energy Site (sensor.energy_site_percentage_charged) | Tesla | 0% | 🔴 replace now | 2026-12-21 09:22 | tesla_fleet |
| Olivier’s iPad (sensor.oliviers_ipad_battery_level) | Apple iPad13,16 | 5% | 🔴 replace now | 2026-12-21 08:38 | mobile_app |
| Ollie iPhone (sensor.ollie_iphone_watch_battery) | Apple iPhone14,2 | 1% | 🔴 replace now | 2026-12-11 19:57 | mobile_app |
| Ollie iPhone (sensor.ollie_iphone_battery_level) | Apple iPhone14,2 | 15% | 🟠 low | 2026-12-11 19:57 | mobile_app |
| Toothbrush IO 7AA8 (sensor.io_series_6_7_7aa8_battery) | Oral-B IO Series 6/7 | 40% | 🟡 watch | 2026-12-11 19:58 | bluetooth |
| Toothbrush IO 9B7E (sensor.io_series_6_7_9b7e_battery) | Oral-B IO Series | 34% | 🟡 watch | 2026-12-18 20:11 | bluetooth |
| iPad (3) (sensor.ipad_3_battery_level) | Apple iPad13,16 | 40% | 🟡 watch | 2026-12-11 19:57 | mobile_app |
| Blue Thunder (sensor.blue_thunder_battery) | Tesla Model 3 | 42% | ✅ ok | 2026-12-21 07:57 | tesla_custom |
| Blue Thunder (sensor.blue_thunder_battery_level) | Tesla Model 3 | 44% | ✅ ok | 2026-12-21 09:19 | tesla_fleet |
| Marstek Venus (home battery) (sensor.marstek_venus_modbus_battery_soc) | Marstek Venus | 98.9% | ✅ ok | 2026-12-21 09:22 | marstek_modbus |
| Olivier’s MacBook Pro (sensor.oliviers_macbook_pro_internal_battery_level) | Apple MacBookPro17,1 | 71% | ✅ ok | 2026-12-11 19:57 | mobile_app |
| Ollie iPhone (sensor.ollie_iphone_battery_level_2) | Apple iPhone19,2 | 45% | ✅ ok | 2026-12-21 08:58 | mobile_app |
| Wall tablet 23073RPBFG (sensor.23073rpbfg_battery) | Xiaomi 23073RPBFG | 100% | ✅ ok | 2026-12-21 09:22 | fully_kiosk |
| iPhone Carla (sensor.iphone_de_carla_battery_level) | Apple iPhone17,2 | 90% | ✅ ok | 2026-12-11 19:57 | mobile_app |
| iPhone Carla (sensor.iphone_de_carla_watch_battery) | Apple iPhone17,2 | 75% | ✅ ok | 2026-12-11 19:57 | mobile_app |
| iPhone Carla (sensor.iphone_carla_battery_level) | Apple iPhone17,2 | 95% | ✅ ok | 2026-12-21 09:15 | mobile_app |
| Sonos Move (sensor.sonos_move_battery) | Sonos Move | — | ❌ no reading | 2026-12-15 15:54 | sonos |
