# Zigbee inventory

> **Dated report.** The Zigbee devices moved from ZHA to Zigbee2MQTT between 24 and 29 December 2026. For now, see [lights-and-zigbee.md](../house/lights-and-zigbee.md).

Read from Home Assistant (ZHA on the Home Assistant Yellow) on 21 December 2026 at about 10:20. Nothing was changed.

**82 devices:** 71 online, 11 offline. 55 routers (mains powered, relay messages), 26 end devices (mostly battery), plus the coordinator.

Signal: LQI runs 0–255 (higher is better, under ~100 is weak). RSSI is in dBm (closer to 0 is better, below about −85 is weak). Both are from the last message heard, so treat them as a snapshot.

## Groupings

There are two kinds of light groups in your setup, and they behave differently:

- **Zigbee groups (ZHA)** send one broadcast command that every bulb hears at the same moment, so the lights switch together.
- **Home Assistant light groups (helpers)** send a separate command to each bulb, one after the other. That's why lights in these groups come on one by one, and why a single slow bulb makes the whole command fail.

### Zigbee groups

| Group | Entity | Members |
|---|---|---|
| **Lights.Dinning.Ceiling** (id 2) | `light.silicon_labs_ezsp_lights_dinning_ceiling` | 5: Light.Dinning.Ceiling1, Light.Dinning.Ceiling2, Light.Dinning.Ceiling3, Light.Dinning.Ceiling4, Light.Dinning.Ceiling5 |
| **Lights.Kitchen.Ceiling** (id 3) | `light.silicon_labs_ezsp_lights_kitchen_ceiling` | 7: Light.Kitchen.Ceiling1, Light.Kitchen.Ceiling2, Light.Kitchen.Ceiling3, Light.Kitchen.Ceiling4, Light.Kitchen.Ceiling5, Light.Kitchen.Ceiling6, Light.Kitchen.LightStrip |
| **Lights.Living.Ceiling** (id 4) | `light.silicon_labs_ezsp_lights_living_ceiling` | 2: Light.Living.Ceiling1, Light.Living.Ceiling2 |
| **Lights.Bathroom** (id 5) | `light.silicon_labs_ezsp_lights_bathroom` | 4: Light.Bathroom.Ceiling1, Light.Bathroom.Ceiling2, Light.Bathroom.Ceiling3, Light.Bathroom.Ceiling4 |
| **Lights.Hallway** (id 6) | `light.silicon_labs_ezsp_lights_hallway` | 5: Light.HallwayGround.Ceiling1, Light.HallwayGround.Ceiling2, Light.HallwayGround.Ceiling3, Light.HallwayGround.Ceiling4, Light.HallwayGround.Ceiling5 |
| **Lights.Overloop** (id 7) | `light.silicon_labs_ezsp_lights_overloop` | 2: Light.Overloop.Ceiling2 |
| **Lights.Master_Bedroom** (id 8) | `light.silicon_labs_ezsp_lights_master_bedroom` | 9: light.master_bedroom3, light.master_bedroom4, light.master_bedroom5, light.master_bedroom6, light.masterbedroom1, light.masterbedroom2, light.masterbedroom7, light.masterbedroom8, light.masterbedroom9 |

### Home Assistant light groups

| Helper | Contains | Fast (Zigbee group inside)? |
|---|---|---|
| **Kitchen Spots** | `light.lights_kitchen_ceiling_helper`: 6 individual bulbs: Kitchen.Ceiling1 to Ceiling6 | ❌ No. It bypasses the Zigbee group *Lights.Kitchen.Ceiling*, so it sends 6 separate commands. |
| **Living Spots** | `light.lights_living_ceiling_helper`: Zigbee group Lights.Living.Ceiling + 2 IKEA KAJPLATS GU10s (not in ZHA) | ⚠️ Partly. The two IKEA spots get separate commands. |
| **Dining Spots** | `light.lights_dining_ceiling`: Zigbee group Lights.Dinning.Ceiling | ✅ Yes |
| **Lights.Bathroom.Ceiling.Helper** | `light.lights_bathroom_ceiling_helper`: Zigbee group Lights.Bathroom | ✅ Yes |
| **master_bedroom_spots** | `light.master_bedroom_spots`: Zigbee group Lights.Master_Bedroom | ✅ Yes |
| **Lights Hallway** | `light.lights_hallway`: Zigbee group Lights.Hallway | ✅ Yes |
| **lights.overloop** | `light.lights_overloop`: Zigbee group Lights.Overloop | ✅ Yes |
| **Dining Table Light** | `light.dining_table_light`: Dining Spot 1–3 (not in ZHA) | — Separate commands (not Zigbee) |
| **All Living Lights** | `light.all_living_lights`: Dining group, Dining Spots, Kitchen Spots, Living Spots, Playroom ceiling, Kitchen LightStrip, Living Wall1up, Wall light 2, Dining Table Light | ⚠️ Mixed. About 15 separate commands, including the 6 kitchen bulbs one by one. |
| **Holiday Presence Lights** | `light.holiday_presence_lights`: Living Spots, Dining Table, Kitchen Spots, Wall1up, Playroom, Bathroom helper, Master bedroom spots | ⚠️ Mixed |

**Main fix:** point *Kitchen Spots* at the Zigbee group `light.silicon_labs_ezsp_lights_kitchen_ceiling` instead of the six bulbs. That Zigbee group also contains the Kitchen LightStrip, so you'd either remove the strip from the Zigbee group or accept that it switches along with the spots. Your other groups already work this way.

Bulbs not in any Zigbee group: Light.Toilet.Ceiling, Light.Living.Wall1up, Light.Playroom.Ceiling, the IKEA JETSTROM panel, the garden and outside lights, and the office lamps.

## Needs attention

| Device | Area | Issue | LQI / RSSI | Battery | Last seen |
|---|---|---|---|---|---|
| Thermometer.bathroom | Bathroom | 🔴 offline | 64 / -95 | n/a | 25 h ago |
| Thermo Lili New | Bedroom Lili | 🔴 offline | 208 / -59 | n/a | 6 d ago |
| SONOFF 01MINIZB | Hallway | 🔴 offline | — / — | — | 319 d ago |
| Airquality | Living Area | 🔴 offline | 248 / -49 | — | 5 d ago |
| Motion TV Corner | Living Area | 🔴 offline | — / — | n/a | 420 d ago |
| Switch.Living.Kitchen+Living | Living Area | 🔴 offline | 140 / -76 | n/a | 4 d ago |
| Switch.Playroom | Living Area | 🔴 offline | — / — | n/a | 357 d ago |
| Back Garden (dead, Feb 2026) | Outside | 🔴 offline | — / — | — | 319 d ago |
| Front garden | Outside | 🔴 offline | — / — | — | 319 d ago |
| Thermo Garage | Outside | 🔴 offline | — / — | n/a | 494 d ago |
| Light.closet | Technical Closet | 🔴 offline | 136 / -77 | — | 22 h ago |
| Light.Bathroom.Ceiling3 | Bathroom | 🟠 weak link | 88 / -89 | — | 0 h ago |
| Light.Bathroom.Ceiling4 | Bathroom | 🟠 weak link | 76 / -92 | — | 0 h ago |
| Motion Bathroom | Bathroom | 🔋 low battery | 156 / -72 | 2% | 0 h ago |
| switch overloop zolder | Hallway | 🟠 weak link | 84 / -90 | 100% | 0 h ago |
| Light.Dinning.Ceiling2 | Living Area | 🟠 weak link | 96 / -87 | — | 0 h ago |
| Light.Dinning.Ceiling3 | Living Area | 🟠 weak link | 80 / -91 | — | 0 h ago |
| plug.quooker | Living Area | 🟠 weak link | 88 / -89 | — | 0 h ago |
| Thermometer.Living | Living Area | 🟠 weak link | 96 / -87 | 100% | 1 h ago |
| Garden lights | Outside | 🟠 weak link | 76 / -92 | — | 0 h ago |
| Outside.decklights | Outside | 🟠 weak link | 76 / -92 | — | 0 h ago |

Also: the **IKEA JETSTROM 3030 ceiling panel** (`0c:ae:5f:ff:fe:a2:88:38`) logged a network address conflict on 20 Dec. It's the main suspect for the toilet and kitchen lights that don't respond.

## All devices (by area)

| Device | Model | Area | Type | Status | LQI | RSSI | Battery | Last seen | Zigbee group | IEEE |
|---|---|---|---|---|---|---|---|---|---|---|
| Light.Bathroom.Ceiling1 | Philips 929003055901_03 | Bathroom | Router | ✅ online | 124 | -80 | — | 0 h ago | **Lights.Bathroom** | `00:17:88:01:0d:9a:7f:f5` |
| Light.Bathroom.Ceiling2 | Philips 929003055901_02 | Bathroom | Router | ✅ online | 156 | -72 | — | 0 h ago | **Lights.Bathroom** | `00:17:88:01:0d:4f:66:25` |
| Light.Bathroom.Ceiling3 | Philips 929003055901_01 | Bathroom | Router | ✅ online | 88 | -89 | — | 0 h ago | **Lights.Bathroom** | `00:17:88:01:0d:9a:7d:50` |
| Light.Bathroom.Ceiling4 | Philips 929003055801 | Bathroom | Router | ✅ online | 76 | -92 | — | 0 h ago | **Lights.Bathroom** | `00:17:88:01:0d:e1:13:42` |
| Motion Bathroom | Signify Netherlands B.V. SML003 | Bathroom | EndDevice | ✅ online | 156 | -72 | 2% | 0 h ago |  | `00:17:88:01:0b:ce:3e:7c` |
| Switch.Bathroom | Signify Netherlands B.V. RDM001 | Bathroom | EndDevice | ✅ online | 156 | -72 | 80% | 0 h ago |  | `00:17:88:01:0d:9f:49:d7` |
| Thermometer.bathroom | eWeLink TH01 | Bathroom | EndDevice | ❌ offline | 64 | -95 | n/a | 25 h ago |  | `00:12:4b:00:24:5c:fc:76` |
| IKEA of Sweden JETSTROM 3030 ceiling | IKEA of Sweden JETSTROM 3030 ceiling | Bedroom Isa | Router | ✅ online | 156 | -72 | — | 0 h ago |  | `0c:ae:5f:ff:fe:a2:88:38` |
| Thermometer.Bedroom3 | LUMI lumi.weather | Bedroom Isa | EndDevice | ✅ online | 140 | -76 | 52% | 1 h ago |  | `00:15:8d:00:07:e4:8e:b0` |
| Light.Lili | IKEA of Sweden TRADFRI bulb E27 CWS globe 806lm | Bedroom Lili | Router | ✅ online | 132 | -78 | — | 0 h ago |  | `8c:65:a3:ff:fe:de:e1:46` |
| Switch.Lili_bedroom | Signify Netherlands B.V. RDM001 | Bedroom Lili | EndDevice | ✅ online | 156 | -72 | 80% | 0 h ago |  | `00:17:88:01:0d:9f:4d:f2` |
| Thermo Lili New | eWeLink TH01 | Bedroom Lili | EndDevice | ❌ offline | 208 | -59 | n/a | 6 d ago |  | `00:12:4b:00:24:5c:ea:54` |
| Hallway switch 1 | Signify Netherlands B.V. RDM004 | Hallway | EndDevice | ✅ online | 220 | -56 | 100% | 0 h ago |  | `00:17:88:01:0e:7a:69:d3` |
| Hallway switch 2 | Signify Netherlands B.V. RDM004 | Hallway | EndDevice | ✅ online | 152 | -73 | 100% | 1 h ago |  | `00:17:88:01:0e:7a:69:d0` |
| Light.HallwayGround.Ceiling1 | Philips 929003045001_02 | Hallway | Router | ✅ online | 196 | -62 | — | 0 h ago | **Lights.Hallway** | `00:17:88:01:0d:99:5e:6c` |
| Light.HallwayGround.Ceiling2 | Philips 929003045001_03 | Hallway | Router | ✅ online | 232 | -53 | — | 0 h ago | **Lights.Hallway** | `00:17:88:01:0d:4e:d9:33` |
| Light.HallwayGround.Ceiling3 | Philips 929003045001_01 | Hallway | Router | ✅ online | 232 | -53 | — | 0 h ago | **Lights.Hallway** | `00:17:88:01:0d:99:5e:61` |
| Light.HallwayGround.Ceiling4 | Philips 929003045001_02 | Hallway | Router | ✅ online | 212 | -58 | — | 0 h ago | **Lights.Hallway** | `00:17:88:01:0d:4e:db:54` |
| Light.HallwayGround.Ceiling5 | Philips 929003045001_01 | Hallway | Router | ✅ online | 156 | -72 | — | 0 h ago | **Lights.Hallway** | `00:17:88:01:0d:4e:d6:87` |
| Light.Overloop.Ceiling2 | Philips 929003045001_02 | Hallway | Router | ✅ online | 116 | -82 | — | 0 h ago | **Lights.Overloop** | `00:17:88:01:0d:56:ee:43` |
| Light.Overloop.Ceiling2 | Philips 929003045001_03 | Hallway | Router | ✅ online | 124 | -80 | — | 0 h ago | **Lights.Overloop** | `00:17:88:01:0d:9a:77:48` |
| SONOFF 01MINIZB | SONOFF 01MINIZB | Hallway | Router | ❌ offline | — | — | — | 319 d ago |  | `00:12:4b:00:24:be:b5:41` |
| switch overloop zolder | Signify Netherlands B.V. RDM004 | Hallway | EndDevice | ✅ online | 84 | -90 | 100% | 0 h ago |  | `00:17:88:01:0e:7a:62:c4` |
| switch overloop2 | Signify Netherlands B.V. RDM004 | Hallway | EndDevice | ✅ online | 104 | -85 | 100% | 1 h ago |  | `00:17:88:01:0e:7a:62:b0` |
| switch.overloop1 | Signify Netherlands B.V. RDM001 | Hallway | EndDevice | ✅ online | 104 | -85 | 80% | 1 h ago |  | `00:17:88:01:0d:9f:46:6d` |
| Airquality | IKEA of Sweden VINDSTYRKA | Living Area | Router | ❌ offline | 248 | -49 | — | 5 d ago |  | `70:c5:9c:ff:fe:6d:26:08` |
| Door.Backdoor | LUMI lumi.magnet.acn001 | Living Area | EndDevice | ✅ online | 116 | -82 | 48% | 0 h ago |  | `54:ef:44:10:00:29:2c:ca` |
| Light.Dinning.Ceiling1 | Philips 929003045001_03 | Living Area | Router | ✅ online | 156 | -72 | — | 0 h ago | **Lights.Dinning.Ceiling** | `00:17:88:01:0d:53:2c:b0` |
| Light.Dinning.Ceiling2 | Philips 929003045001_02 | Living Area | Router | ✅ online | 96 | -87 | — | 0 h ago | **Lights.Dinning.Ceiling** | `00:17:88:01:0d:53:2c:c4` |
| Light.Dinning.Ceiling3 | Philips 929003045001_01 | Living Area | Router | ✅ online | 80 | -91 | — | 0 h ago | **Lights.Dinning.Ceiling** | `00:17:88:01:0d:4c:e6:a7` |
| Light.Dinning.Ceiling4 | Philips 929003045001_03 | Living Area | Router | ✅ online | 120 | -81 | — | 0 h ago | **Lights.Dinning.Ceiling** | `00:17:88:01:0d:97:13:1a` |
| Light.Dinning.Ceiling5 | Philips 929003045001_01 | Living Area | Router | ✅ online | 156 | -72 | — | 0 h ago | **Lights.Dinning.Ceiling** | `00:17:88:01:0d:4b:d9:0f` |
| Light.Kitchen.Ceiling1 | Philips 929003045001_01 | Living Area | Router | ✅ online | 144 | -75 | — | 0 h ago | **Lights.Kitchen.Ceiling** | `00:17:88:01:0d:56:ee:74` |
| Light.Kitchen.Ceiling2 | Philips 929003045001_02 | Living Area | Router | ✅ online | 140 | -76 | — | 0 h ago | **Lights.Kitchen.Ceiling** | `00:17:88:01:0b:50:28:8e` |
| Light.Kitchen.Ceiling3 | Philips 929003045001_01 | Living Area | Router | ✅ online | 148 | -74 | — | 0 h ago | **Lights.Kitchen.Ceiling** | `00:17:88:01:0b:53:30:f9` |
| Light.Kitchen.Ceiling4 | Philips 929003045001_03 | Living Area | Router | ✅ online | 156 | -72 | — | 0 h ago | **Lights.Kitchen.Ceiling** | `00:17:88:01:0d:4e:d6:b1` |
| Light.Kitchen.Ceiling5 | Philips 929003045001_02 | Living Area | Router | ✅ online | 164 | -70 | — | 0 h ago | **Lights.Kitchen.Ceiling** | `00:17:88:01:0d:4b:df:1e` |
| Light.Kitchen.Ceiling6 | Philips 929003045001_03 | Living Area | Router | ✅ online | 144 | -75 | — | 0 h ago | **Lights.Kitchen.Ceiling** | `00:17:88:01:0b:50:48:88` |
| Light.Kitchen.LightStrip | Signify Netherlands B.V. LCL006 | Living Area | Router | ✅ online | 112 | -83 | — | 0 h ago | **Lights.Kitchen.Ceiling** | `00:17:88:01:0d:0b:bf:f4` |
| Light.Living.Ceiling1 | Philips 929003045001_02 | Living Area | Router | ✅ online | 200 | -61 | — | 0 h ago | **Lights.Living.Ceiling** | `00:17:88:01:0d:4e:d9:c2` |
| Light.Living.Ceiling2 | Philips 929003045001_03 | Living Area | Router | ✅ online | 196 | -62 | — | 0 h ago | **Lights.Living.Ceiling** | `00:17:88:01:0d:4e:da:23` |
| Light.Living.Wall1up | Signify Netherlands B.V. LCG002 | Living Area | Router | ✅ online | 116 | -82 | — | 0 h ago |  | `00:17:88:01:08:53:97:eb` |
| Light.Playroom.Ceiling | Signify Netherlands B.V. LCA008 | Living Area | Router | ✅ online | 100 | -86 | — | 0 h ago |  | `00:17:88:01:0b:bf:75:12` |
| Motion TV Corner | Philips SML001 | Living Area | EndDevice | ❌ offline | — | — | n/a | 420 d ago |  | `00:17:88:01:02:01:90:36` |
| plug.quooker | LUMI lumi.plug.maeu01 | Living Area | Router | ✅ online | 88 | -89 | — | 0 h ago |  | `54:ef:44:10:00:8b:2d:f3` |
| Switch.Dining | Signify Netherlands B.V. RDM001 | Living Area | EndDevice | ✅ online | 108 | -84 | 80% | 0 h ago |  | `00:17:88:01:0d:9f:49:e0` |
| Switch.Living.Kitchen+Living | Signify Netherlands B.V. RDM001 | Living Area | EndDevice | ❌ offline | 140 | -76 | n/a | 4 d ago |  | `00:17:88:01:0d:9f:49:74` |
| Switch.Playroom | Signify Netherlands B.V. RDM001 | Living Area | EndDevice | ❌ offline | — | — | n/a | 357 d ago |  | `00:17:88:01:0d:9f:46:64` |
| Switch.temp | Signify Netherlands B.V. RDM004 | Living Area | EndDevice | ✅ online | 120 | -81 | 100% | 0 h ago |  | `00:17:88:01:0e:26:64:09` |
| Thermometer.Living | eWeLink TH01 | Living Area | EndDevice | ✅ online | 96 | -87 | 100% | 1 h ago |  | `00:12:4b:00:24:cd:fe:74` |
| Wall light 2 | Philips LTG002 | Living Area | Router | ✅ online | 140 | -76 | — | 0 h ago |  | `00:17:88:01:0d:98:c3:d3` |
| light.master_bedroom3 | Signify Netherlands B.V. LTW013 | Master Bedroom | Router | ✅ online | 132 | -78 | — | 0 h ago | **Lights.Master_Bedroom** | `00:17:88:01:04:c3:40:28` |
| light.master_bedroom4 | Signify Netherlands B.V. LTW013 | Master Bedroom | Router | ✅ online | 128 | -79 | — | 1 h ago | **Lights.Master_Bedroom** | `00:17:88:01:04:e9:d4:d2` |
| light.master_bedroom5 | Signify Netherlands B.V. LTW013 | Master Bedroom | Router | ✅ online | 136 | -77 | — | 0 h ago | **Lights.Master_Bedroom** | `00:17:88:01:04:e9:d4:cc` |
| light.master_bedroom6 | Signify Netherlands B.V. LTW013 | Master Bedroom | Router | ✅ online | 124 | -80 | — | 0 h ago | **Lights.Master_Bedroom** | `00:17:88:01:04:c3:42:89` |
| light.masterbedroom1 | Signify Netherlands B.V. LTW013 | Master Bedroom | Router | ✅ online | 116 | -82 | — | 0 h ago | **Lights.Master_Bedroom** | `00:17:88:01:04:c3:40:27` |
| light.masterbedroom2 | Signify Netherlands B.V. LTW013 | Master Bedroom | Router | ✅ online | 120 | -81 | — | 0 h ago | **Lights.Master_Bedroom** | `00:17:88:01:04:c3:41:42` |
| light.masterbedroom7 | Philips LTG002 | Master Bedroom | Router | ✅ online | 132 | -78 | — | 0 h ago | **Lights.Master_Bedroom** | `00:17:88:01:0d:4c:d1:0a` |
| light.masterbedroom8 | Philips LTG002 | Master Bedroom | Router | ✅ online | 140 | -76 | — | 0 h ago | **Lights.Master_Bedroom** | `00:17:88:01:0d:98:bc:01` |
| light.masterbedroom9 | Philips LTG002 | Master Bedroom | Router | ✅ online | 124 | -80 | — | 0 h ago | **Lights.Master_Bedroom** | `00:17:88:01:0d:4c:d0:bb` |
| switch.master_bedroom | Signify Netherlands B.V. RDM001 | Master Bedroom | EndDevice | ✅ online | 128 | -79 | 40% | 1 h ago |  | `00:17:88:01:0d:9f:49:d6` |
| thermomètre.bedroom1 | eWeLink TH01 | Master Bedroom | EndDevice | ✅ online | 136 | -77 | 77% | 0 h ago |  | `00:12:4b:00:23:b4:81:c8` |
| Back Garden (dead, Feb 2026) | SONOFF 01MINIZB | Outside | Router | ❌ offline | — | — | — | 319 d ago |  | `00:12:4b:00:24:c2:e8:ec` |
| Front garden | SONOFF 01MINIZB | Outside | Router | ❌ offline | — | — | — | 319 d ago |  | `00:12:4b:00:24:c2:e3:24` |
| Garden lights | SONOFF 01MINIZB | Outside | Router | ✅ online | 76 | -92 | — | 0 h ago |  | `00:12:4b:00:24:c3:34:72` |
| Light.Garage.Outside | Signify Netherlands B.V. LCT007 | Outside | Router | ✅ online | 156 | -72 | — | 0 h ago |  | `00:17:88:01:10:54:01:ed` |
| Outside.decklights | SONOFF 01MINIZB | Outside | Router | ✅ online | 76 | -92 | — | 0 h ago |  | `00:12:4b:00:24:c0:3d:68` |
| Thermo Garage | eWeLink TH01 | Outside | EndDevice | ❌ offline | — | — | n/a | 494 d ago |  | `00:12:4b:00:24:6c:6f:1b` |
| Ground floor heating switch | LUMI lumi.plug.maeu01 | Technical Closet | Router | ✅ online | 124 | -80 | — | 0 h ago |  | `54:ef:44:10:00:8b:2d:bd` |
| Home Assistant Yellow | Nabu Casa Home Assistant Yellow | Technical Closet | Coordinator | ✅ online | 255 | 0 | — | 3 h ago |  | `f0:82:c0:ff:fe:68:d0:f4` |
| Light.closet | IKEA of Sweden STOFTMOLN ceiling/wall lamp WW24 | Technical Closet | Router | ❌ offline | 136 | -77 | — | 22 h ago |  | `28:76:81:ff:fe:51:72:90` |
| Motion Technical Closet | Signify Netherlands B.V. SML003 | Technical Closet | EndDevice | ✅ online | 152 | -73 | 32.5% | 0 h ago |  | `00:17:88:01:0b:ce:25:de` |
| Netwerk Plug | LUMI lumi.plug.maeu01 | Technical Closet | Router | ✅ online | 244 | -50 | — | 0 h ago |  | `54:ef:44:10:00:8b:6b:fd` |
| Plug.WTW | LUMI lumi.plug.maeu01 | Technical Closet | Router | ✅ online | 124 | -80 | — | 0 h ago |  | `54:ef:44:10:00:8b:38:2e` |
| zigbeeswitch | _TZ3000_txpirhfq TS0011 | Technical Closet | EndDevice | ✅ online | 248 | -49 | — | 0 h ago |  | `a4:c1:38:46:e3:46:0a:39` |
| Light.Toilet.Ceiling | Philips 929003045001_01 | Toilet | Router | ✅ online | 176 | -67 | — | 0 h ago |  | `00:17:88:01:0d:56:34:3a` |
| Motion.Toilet | Signify Netherlands B.V. SML003 | Toilet | EndDevice | ✅ online | 248 | -49 | 100% | 0 h ago |  | `00:17:88:01:0b:cd:98:3c` |
| Switch.Toilet | Signify Netherlands B.V. RDM001 | Toilet | EndDevice | ✅ online | 244 | -50 | 100% | 1 h ago |  | `00:17:88:01:0d:9f:4d:ed` |
| Office Desk Lamp | Philips LCT001 | office | Router | ✅ online | 156 | -72 | — | 0 h ago |  | `00:17:88:01:00:ba:43:93` |
| plug.office_olivier | LUMI lumi.plug.maeu01 | office | Router | ✅ online | 104 | -85 | — | 0 h ago |  | `54:ef:44:10:00:8b:65:f7` |
| Standing Lamp | IKEA of Sweden TRADFRI bulb E27 CWS globe 806lm | office | Router | ✅ online | 124 | -80 | — | 0 h ago |  | `8c:65:a3:ff:fe:de:50:63` |
| temperature office | LUMI lumi.weather | office | EndDevice | ✅ online | 124 | -80 | 55.5% | 0 h ago |  | `00:15:8d:00:07:e4:87:ba` |
