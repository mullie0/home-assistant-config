# Zigbee device map (for a network rebuild or migration)

Read from Home Assistant (ZHA on the Yellow) on 21 December 2026 around 20:30. Nothing was changed.

**Why this exists:** every Zigbee device has a fixed hardware address (the IEEE address, like a MAC address). It stays the same when a device joins a new network. So after a rebuild, each new device can be matched to its row here by IEEE address, and given back its old name, area and entity IDs.

A machine-readable copy with every entity (including diagnostic and config entities) is in [zigbee-device-map.json](zigbee-device-map.json).

## How to use it after a re-pair

1. Find the new device's IEEE address (device page, Zigbee info).
2. Look it up below. Give the device its old name and area.
3. Delete the old (dead) device first, then rename each new entity to the old entity ID listed here, so automations, dashboards and helpers keep working.
4. Anything under **Used by** marked *(device id)* points at the device itself, not its entities. Those automations or scripts must be re-pointed by hand, because a re-paired device gets a new device ID.
5. Re-create the Zigbee groups at the bottom with the same members.

**82 devices** (including the coordinator). 72 online at the time of reading. Thermo Lili New was removed from ZHA tonight (20:13); its row comes from the read taken just before.

## Bathroom

| Name | IEEE address | Model | Role | Status | Main entity IDs | Zigbee groups | Used by |
|---|---|---|---|---|---|---|---|
| Light.Bathroom.Ceiling1 | `00:17:88:01:0d:9a:7f:f5` | Philips 929003055901_03 | Router | online | light.light_bathroom_ceiling1_light<br>sensor.light_bathroom_ceiling1_power<br>sensor.light_bathroom_ceiling1_energy | Lights.Bathroom (id 5) | - |
| Light.Bathroom.Ceiling2 | `00:17:88:01:0d:4f:66:25` | Philips 929003055901_02 | Router | online | light.light_bathroom_ceiling2_light | Lights.Bathroom (id 5) | - |
| Light.Bathroom.Ceiling3 | `00:17:88:01:0d:9a:7d:50` | Philips 929003055901_01 | Router | online | light.light_bathroom_ceiling3_light | Lights.Bathroom (id 5) | - |
| Light.Bathroom.Ceiling4 | `00:17:88:01:0d:e1:13:42` | Philips 929003055801 | Router | online | light.light_bathroom_ceiling4_light | Lights.Bathroom (id 5) | - |
| Motion Bathroom | `00:17:88:01:0b:ce:3e:7c` | Signify Netherlands B.V. SML003 | EndDevice | online | sensor.motion_bathroom_illuminance<br>binary_sensor.motion_bathroom_occupancy<br>binary_sensor.motion_bathroom_opening<br>sensor.motion_bathroom_temperature | - | automation: Bathroom turn light off<br>automation: bathroom light on<br>*(device id)* in automations.yaml |
| Switch.Bathroom | `00:17:88:01:0d:9f:49:d7` | Signify Netherlands B.V. RDM001 | EndDevice | online | only battery/diagnostic entities | - | automation: Light.Bathroom<br>*(device id)* in automations.yaml |
| Thermometer.bathroom | `00:12:4b:00:24:5c:fc:76` | eWeLink TH01 | EndDevice | offline since 2026-12-21 | sensor.thermometer_bathroom_humidity<br>sensor.thermometer_bathroom_temperature<br>sensor.bathroom_thermometer_bathroom_bathroom_humidity_24h_median | - | automation: Cooling – auto start/stop (cheap price + warm house)<br>automation: Heating watchdog – alerts<br>automation: WTW – humidity step control<br>dashboard: casa_phone<br>dashboard: casa_tablet<br>dashboard: climate_monitor<br>dashboard: dashboard_new<br>dashboard: heating_tech<br>helper: Bathroom humidity 24h median<br>helper: Bathroom humidity elevated<br>helper: Bathroom shower detected<br>script: cooling_start<br>yaml: climates.yaml |

## Bedroom Isa

| Name | IEEE address | Model | Role | Status | Main entity IDs | Zigbee groups | Used by |
|---|---|---|---|---|---|---|---|
| IKEA of Sweden JETSTROM 3030 ceiling | `0c:ae:5f:ff:fe:a2:88:38` | IKEA of Sweden JETSTROM 3030 ceiling | Router | online | light.ikea_of_sweden_jetstrom_3030_ceiling_light | - | dashboard: casa_phone<br>dashboard: casa_tablet |
| Thermometer.Bedroom3 | `00:15:8d:00:07:e4:8e:b0` | LUMI lumi.weather | EndDevice | online | sensor.thermometer_bedroom3_humidity<br>sensor.thermometer_bedroom3_pressure<br>sensor.thermometer_bedroom3_temperature | - | automation: Cooling – auto start/stop (cheap price + warm house)<br>automation: Heating watchdog – alerts<br>dashboard: casa_phone<br>dashboard: casa_tablet<br>dashboard: climate_monitor<br>dashboard: heating_tech<br>script: cooling_start<br>yaml: climates.yaml |

## Bedroom Lili

| Name | IEEE address | Model | Role | Status | Main entity IDs | Zigbee groups | Used by |
|---|---|---|---|---|---|---|---|
| Light.Lili | `8c:65:a3:ff:fe:de:e1:46` | IKEA of Sweden TRADFRI bulb E27 CWS globe 806lm | Router | online | light.light_lili_light | - | automation: Light.Lili<br>dashboard: casa_mucho<br>dashboard: casa_phone<br>dashboard: casa_tablet<br>scene: New Scene |
| Switch.Lili_bedroom | `00:17:88:01:0d:9f:4d:f2` | Signify Netherlands B.V. RDM001 | EndDevice | online | only battery/diagnostic entities | - | automation: Light.Lili<br>*(device id)* in automations.yaml |
| Thermo Lili New | `00:12:4b:00:24:5c:ea:54` | eWeLink TH01 | EndDevice | removed 21 Dec | button.thermo_lili_new_identify<br>sensor.thermo_lili_new_temperature<br>sensor.thermo_lili_new_humidity<br>sensor.thermo_lili_new_battery | - | automation: Cooling – auto start/stop (cheap price + warm house)<br>automation: Frost guard – force Heating when house too cold<br>automation: Heating watchdog – alerts<br>dashboard: casa_phone<br>dashboard: casa_tablet<br>dashboard: climate_monitor<br>dashboard: dashboard_new<br>dashboard: heating_tech<br>script: cooling_start<br>yaml: climates.yaml |

## Hallway

| Name | IEEE address | Model | Role | Status | Main entity IDs | Zigbee groups | Used by |
|---|---|---|---|---|---|---|---|
| Hallway switch 1 | `00:17:88:01:0e:7a:69:d3` | Signify Netherlands B.V. RDM004 | EndDevice | online | only battery/diagnostic entities | - | automation: Lights Hallway<br>*(device id)* in automations.yaml |
| Hallway switch 2 | `00:17:88:01:0e:7a:69:d0` | Signify Netherlands B.V. RDM004 | EndDevice | online | only battery/diagnostic entities | - | automation: Lights Hallway<br>*(device id)* in automations.yaml |
| Light.HallwayGround.Ceiling1 | `00:17:88:01:0d:99:5e:6c` | Philips 929003045001_02 | Router | online | light.light_hallwayground_ceiling1_light_4<br>sensor.light_hallwayground_ceiling1_light_power<br>sensor.light_hallwayground_ceiling1_light_energy | Lights.Hallway (id 6) | - |
| Light.HallwayGround.Ceiling2 | `00:17:88:01:0d:4e:d9:33` | Philips 929003045001_03 | Router | online | light.light_hallwayground_ceiling2_light_5<br>sensor.light_hallwayground_ceiling2_light_power<br>sensor.light_hallwayground_ceiling2_light_energy | Lights.Hallway (id 6) | - |
| Light.HallwayGround.Ceiling3 | `00:17:88:01:0d:99:5e:61` | Philips 929003045001_01 | Router | online | light.light_hallwayground_ceiling3_light_5<br>sensor.light_hallwayground_ceiling3_light_power<br>sensor.light_hallwayground_ceiling3_light_energy | Lights.Hallway (id 6) | - |
| Light.HallwayGround.Ceiling4 | `00:17:88:01:0d:4e:db:54` | Philips 929003045001_02 | Router | online | light.light_hallwayground_ceiling4_light_5<br>sensor.light_hallwayground_ceiling4_light_power<br>sensor.light_hallwayground_ceiling4_light_energy | Lights.Hallway (id 6) | - |
| Light.HallwayGround.Ceiling5 | `00:17:88:01:0d:4e:d6:87` | Philips 929003045001_01 | Router | online | light.light_hallwayground_ceiling5_light_4<br>sensor.light_hallwayground_ceiling5_light_power<br>sensor.light_hallwayground_ceiling5_light_energy | Lights.Hallway (id 6) | - |
| Light.Overloop.Ceiling2 | `00:17:88:01:0d:56:ee:43` | Philips 929003045001_02 | Router | online | light.light_overloop_ceiling2_light_6<br>sensor.light_overloop_ceiling2_light_power_2<br>sensor.light_overloop_ceiling2_light_energy_2 | Lights.Overloop (id 7) | - |
| Light.Overloop.Ceiling2 | `00:17:88:01:0d:9a:77:48` | Philips 929003045001_03 | Router | online | light.light_overloop_ceiling2_light_4<br>sensor.light_overloop_ceiling2_light_power<br>sensor.light_overloop_ceiling2_light_energy | Lights.Overloop (id 7) | - |
| SONOFF 01MINIZB | `00:12:4b:00:24:be:b5:41` | SONOFF 01MINIZB | Router | offline since 2026-02-05 | light.sonoff_01minizb<br>sensor.sonoff_01minizb_device_power<br>sensor.sonoff_01minizb_device_energy | - | automation: switch zolder<br>*(device id)* in automations.yaml |
| switch overloop zolder | `00:17:88:01:0e:7a:62:c4` | Signify Netherlands B.V. RDM004 | EndDevice | online | only battery/diagnostic entities | - | automation: switch zolder<br>*(device id)* in automations.yaml |
| switch overloop2 | `00:17:88:01:0e:7a:62:b0` | Signify Netherlands B.V. RDM004 | EndDevice | online | only battery/diagnostic entities | - | automation: lights overloop<br>*(device id)* in automations.yaml |
| switch.overloop1 | `00:17:88:01:0d:9f:46:6d` | Signify Netherlands B.V. RDM001 | EndDevice | online | only battery/diagnostic entities | - | automation: lights overloop<br>*(device id)* in automations.yaml |

## Living Area

| Name | IEEE address | Model | Role | Status | Main entity IDs | Zigbee groups | Used by |
|---|---|---|---|---|---|---|---|
| Airquality | `70:c5:9c:ff:fe:6d:26:08` | IKEA of Sweden VINDSTYRKA | Router | offline since 2026-12-16 | sensor.airquality_humidity<br>sensor.airquality_pm2_5<br>sensor.airquality_temperature<br>sensor.airquality_voc_index | - | - |
| Door.Backdoor | `54:ef:44:10:00:29:2c:ca` | LUMI lumi.magnet.acn001 | EndDevice | online | binary_sensor.door_backdoor_ias_zone | - | - |
| Light.Dinning.Ceiling1 | `00:17:88:01:0d:53:2c:b0` | Philips 929003045001_03 | Router | online | light.light_dinning_ceiling1_light_5<br>sensor.light_dinning_ceiling1_light_power<br>sensor.light_dinning_ceiling1_light_energy | Lights.Dinning.Ceiling (id 2) | energy dashboard<br>script: dramatic_flash_disco<br>script: white_light_disco<br>*(device id)* in scripts.yaml |
| Light.Dinning.Ceiling2 | `00:17:88:01:0d:53:2c:c4` | Philips 929003045001_02 | Router | online | light.light_dinning_ceiling2_light_4<br>sensor.light_dinning_ceiling2_light_power<br>sensor.light_dinning_ceiling2_light_energy | Lights.Dinning.Ceiling (id 2) | script: dramatic_flash_disco<br>script: white_light_disco<br>*(device id)* in scripts.yaml |
| Light.Dinning.Ceiling3 | `00:17:88:01:0d:4c:e6:a7` | Philips 929003045001_01 | Router | online | light.light_dinning_ceiling3_light_4<br>sensor.light_dinning_ceiling3_light_power<br>sensor.light_dinning_ceiling3_light_energy | Lights.Dinning.Ceiling (id 2) | script: dramatic_flash_disco<br>script: white_light_disco<br>*(device id)* in scripts.yaml |
| Light.Dinning.Ceiling4 | `00:17:88:01:0d:97:13:1a` | Philips 929003045001_03 | Router | online | light.light_dinning_ceiling4_light_4<br>sensor.light_dinning_ceiling4_light_power<br>sensor.light_dinning_ceiling4_light_energy | Lights.Dinning.Ceiling (id 2) | script: dramatic_flash_disco<br>script: white_light_disco<br>*(device id)* in scripts.yaml |
| Light.Dinning.Ceiling5 | `00:17:88:01:0d:4b:d9:0f` | Philips 929003045001_01 | Router | online | light.light_dinning_ceiling5_light_5<br>sensor.light_dinning_ceiling5_light_power<br>sensor.light_dinning_ceiling5_light_energy | Lights.Dinning.Ceiling (id 2) | script: dramatic_flash_disco<br>script: white_light_disco<br>*(device id)* in scripts.yaml |
| Light.Kitchen.Ceiling1 | `00:17:88:01:0d:56:ee:74` | Philips 929003045001_01 | Router | online | light.philips_929003045001_01_light_2<br>sensor.light_kitchen_ceiling1_power<br>sensor.light_kitchen_ceiling1_energy | Lights.Kitchen.Ceiling (id 3) | automation: 🪩 Disco Mode — Living Room<br>script: dramatic_flash_disco<br>script: white_light_disco<br>*(device id)* in scripts.yaml |
| Light.Kitchen.Ceiling2 | `00:17:88:01:0b:50:28:8e` | Philips 929003045001_02 | Router | online | light.philips_929003045001_02_light<br>sensor.light_kitchen_ceiling2_power<br>sensor.light_kitchen_ceiling2_energy | Lights.Kitchen.Ceiling (id 3) | automation: 🪩 Disco Mode — Living Room<br>script: dramatic_flash_disco<br>script: white_light_disco<br>*(device id)* in scripts.yaml |
| Light.Kitchen.Ceiling3 | `00:17:88:01:0b:53:30:f9` | Philips 929003045001_01 | Router | online | light.philips_929003045001_01_light_3<br>sensor.light_kitchen_ceiling3_power<br>sensor.light_kitchen_ceiling3_energy | Lights.Kitchen.Ceiling (id 3) | automation: 🪩 Disco Mode — Living Room<br>script: dramatic_flash_disco<br>script: white_light_disco<br>*(device id)* in scripts.yaml |
| Light.Kitchen.Ceiling4 | `00:17:88:01:0d:4e:d6:b1` | Philips 929003045001_03 | Router | online | light.philips_929003045001_03_light<br>sensor.light_kitchen_ceiling4_power<br>sensor.light_kitchen_ceiling4_energy | Lights.Kitchen.Ceiling (id 3) | automation: 🪩 Disco Mode — Living Room<br>script: dramatic_flash_disco<br>script: white_light_disco<br>*(device id)* in scripts.yaml |
| Light.Kitchen.Ceiling5 | `00:17:88:01:0d:4b:df:1e` | Philips 929003045001_02 | Router | online | light.philips_929003045001_02_light_3<br>sensor.light_kitchen_ceiling5_power<br>sensor.light_kitchen_ceiling5_energy | Lights.Kitchen.Ceiling (id 3) | automation: 🪩 Disco Mode — Living Room<br>script: dramatic_flash_disco<br>script: white_light_disco<br>*(device id)* in scripts.yaml |
| Light.Kitchen.Ceiling6 | `00:17:88:01:0b:50:48:88` | Philips 929003045001_03 | Router | online | light.philips_929003045001_03_light_2<br>sensor.light_kitchen_ceiling6_power<br>sensor.light_kitchen_ceiling6_energy | Lights.Kitchen.Ceiling (id 3) | automation: 🪩 Disco Mode — Living Room<br>script: dramatic_flash_disco<br>script: white_light_disco<br>*(device id)* in scripts.yaml |
| Light.Kitchen.LightStrip | `00:17:88:01:0d:0b:bf:f4` | Signify Netherlands B.V. LCL006 | Router | online | light.signify_netherlands_b_v_lcl006_light<br>sensor.light_kitchen_lightstrip_power<br>sensor.light_kitchen_lightstrip_energy | Lights.Kitchen.Ceiling (id 3) | automation: Switch.Kitchen<br>automation: 🪩 Disco Mode — Living Room<br>dashboard: casa_mucho<br>dashboard: casa_phone<br>dashboard: casa_tablet<br>helper: All Living Lights<br>scene: Lights Evening<br>scene: Living Cleaning<br>*(device id)* in automations.yaml |
| Light.Living.Ceiling1 | `00:17:88:01:0d:4e:d9:c2` | Philips 929003045001_02 | Router | online | light.philips_929003045001_02_light_2<br>sensor.light_living_ceiling1_power<br>sensor.light_living_ceiling1_energy | Lights.Living.Ceiling (id 4) | energy dashboard<br>script: dramatic_flash_disco<br>script: white_light_disco<br>*(device id)* in scripts.yaml |
| Light.Living.Ceiling2 | `00:17:88:01:0d:4e:da:23` | Philips 929003045001_03 | Router | online | light.philips_929003045001_03_light_3<br>sensor.light_living_ceiling2_power<br>sensor.light_living_ceiling2_energy | Lights.Living.Ceiling (id 4) | energy dashboard<br>script: dramatic_flash_disco<br>script: white_light_disco<br>*(device id)* in scripts.yaml |
| Light.Living.Wall1up | `00:17:88:01:08:53:97:eb` | Signify Netherlands B.V. LCG002 | Router | online | light.light_living_wall1up_light<br>sensor.light_living_wall1up_light_power<br>sensor.light_living_wall1up_light_energy | - | automation: Blue Light<br>automation: 🪩 Disco Mode — Living Room<br>dashboard: casa_mucho<br>dashboard: casa_phone<br>dashboard: casa_tablet<br>helper: All Living Lights<br>helper: Holiday Presence Lights<br>scene: Lights Evening<br>scene: Living Cleaning<br>script: dramatic_flash_disco<br>script: white_light_disco<br>*(device id)* in scripts.yaml |
| Light.Playroom.Ceiling | `00:17:88:01:0b:bf:75:12` | Signify Netherlands B.V. LCA008 | Router | online | light.light_playroom_ceiling_light<br>sensor.light_playroom_ceiling_light_power<br>sensor.light_playroom_ceiling_light_energy | - | automation: Light playroom<br>automation: 🪩 Disco Mode — Living Room<br>dashboard: casa_mucho<br>dashboard: casa_phone<br>dashboard: casa_tablet<br>helper: All Living Lights<br>helper: Holiday Presence Lights<br>scene: Living Cleaning<br>script: dramatic_flash_disco<br>script: white_light_disco<br>*(device id)* in scripts.yaml |
| Motion TV Corner | `00:17:88:01:02:01:90:36` | Philips SML001 | EndDevice | offline since 2025-10-27 | sensor.motion_tv_corner_illuminance<br>binary_sensor.motion_tv_corner_motion<br>binary_sensor.motion_tv_corner_occupancy<br>sensor.motion_tv_corner_temperature | - | dashboard: casa_mucho |
| Switch.Dining | `00:17:88:01:0d:9f:49:e0` | Signify Netherlands B.V. RDM001 | EndDevice | online | only battery/diagnostic entities | - | automation: Dining.Spots<br>automation: Dining.Table<br>*(device id)* in automations.yaml |
| Switch.Living.Kitchen+Living | `00:17:88:01:0d:9f:49:74` | Signify Netherlands B.V. RDM001 | EndDevice | offline since 2026-12-17 | only battery/diagnostic entities | - | automation: Lights kitchen<br>automation: Switch.Kitchen<br>automation: Switch.Living<br>*(device id)* in automations.yaml |
| Switch.Playroom | `00:17:88:01:0d:9f:46:64` | Signify Netherlands B.V. RDM001 | EndDevice | offline since 2025-12-28 | only battery/diagnostic entities | - | automation: Light playroom<br>*(device id)* in automations.yaml |
| Switch.temp | `00:17:88:01:0e:26:64:09` | Signify Netherlands B.V. RDM004 | EndDevice | online | only battery/diagnostic entities | - | - |
| Thermometer.Living | `00:12:4b:00:24:cd:fe:74` | eWeLink TH01 | EndDevice | online | sensor.thermometer_living_humidity<br>sensor.thermometer_living_temperature | - | automation: Cooling – auto start/stop (cheap price + warm house)<br>automation: Frost guard – force Heating when house too cold<br>automation: Heating watchdog – alerts<br>dashboard: casa_phone<br>dashboard: casa_tablet<br>dashboard: climate_monitor<br>dashboard: dashboard_new<br>dashboard: heating_tech<br>script: cooling_start<br>yaml: climates.yaml |
| Wall light 2 | `00:17:88:01:0d:98:c3:d3` | Philips LTG002 | Router | online | light.wall_light_2_light<br>sensor.wall_light_2_light_power<br>sensor.wall_light_2_light_energy | - | automation: 🪩 Disco Mode — Living Room<br>dashboard: casa_phone<br>dashboard: casa_tablet<br>helper: All Living Lights<br>scene: Living Cleaning<br>script: dramatic_flash_disco<br>script: white_light_disco<br>*(device id)* in scripts.yaml |
| plug.quooker | `54:ef:44:10:00:8b:2d:f3` | LUMI lumi.plug.maeu01 | Router | online | binary_sensor.plug_quooker_consumer_connected<br>sensor.plug_quooker_power<br>sensor.plug_quooker_summation_delivered<br>sensor.plug_quooker_voltage<br>switch.plug_quooker_switch<br>sensor.plug_quooker_total_power | - | dashboard: casa_phone<br>dashboard: casa_tablet<br>dashboard: holiday_mode<br>energy dashboard<br>script: holiday_mode_end<br>script: holiday_mode_start |

## Master Bedroom

| Name | IEEE address | Model | Role | Status | Main entity IDs | Zigbee groups | Used by |
|---|---|---|---|---|---|---|---|
| light.master_bedroom3 | `00:17:88:01:04:c3:40:28` | Signify Netherlands B.V. LTW013 | Router | online | light.light_master_bedroom3_light_3<br>sensor.light_master_bedroom3_power<br>sensor.light_master_bedroom3_energy | Lights.Master_Bedroom (id 8) | - |
| light.master_bedroom4 | `00:17:88:01:04:e9:d4:d2` | Signify Netherlands B.V. LTW013 | Router | online | light.light_master_bedroom4_light<br>sensor.light_master_bedroom4_light_power<br>sensor.light_master_bedroom4_light_energy | Lights.Master_Bedroom (id 8) | - |
| light.master_bedroom5 | `00:17:88:01:04:e9:d4:cc` | Signify Netherlands B.V. LTW013 | Router | online | light.light_master_bedroom5_light_2<br>sensor.light_master_bedroom5_light_power<br>sensor.light_master_bedroom5_light_energy | Lights.Master_Bedroom (id 8) | - |
| light.master_bedroom6 | `00:17:88:01:04:c3:42:89` | Signify Netherlands B.V. LTW013 | Router | online | light.light_master_bedroom6_light_3<br>sensor.light_master_bedroom6_light_power<br>sensor.light_master_bedroom6_light_energy | Lights.Master_Bedroom (id 8) | - |
| light.masterbedroom1 | `00:17:88:01:04:c3:40:27` | Signify Netherlands B.V. LTW013 | Router | online | light.light_masterbedroom1_light | Lights.Master_Bedroom (id 8) | - |
| light.masterbedroom2 | `00:17:88:01:04:c3:41:42` | Signify Netherlands B.V. LTW013 | Router | online | light.light_masterbedroom2_light_2<br>sensor.light_masterbedroom2_power<br>sensor.light_masterbedroom2_energy | Lights.Master_Bedroom (id 8) | - |
| light.masterbedroom7 | `00:17:88:01:0d:4c:d1:0a` | Philips LTG002 | Router | online | light.light_masterbedroom7_light<br>sensor.light_masterbedroom7_light_power<br>sensor.light_masterbedroom7_light_energy | Lights.Master_Bedroom (id 8) | - |
| light.masterbedroom8 | `00:17:88:01:0d:98:bc:01` | Philips LTG002 | Router | online | light.light_masterbedroom8_light_2<br>sensor.light_masterbedroom8_light_power<br>sensor.light_masterbedroom8_light_energy | Lights.Master_Bedroom (id 8) | - |
| light.masterbedroom9 | `00:17:88:01:0d:4c:d0:bb` | Philips LTG002 | Router | online | light.light_masterbedroom9_light_3<br>sensor.light_masterbedroom9_light_power<br>sensor.light_masterbedroom9_light_energy | Lights.Master_Bedroom (id 8) | - |
| switch.master_bedroom | `00:17:88:01:0d:9f:49:d6` | Signify Netherlands B.V. RDM001 | EndDevice | online | only battery/diagnostic entities | - | automation: Lights Master Bedroom<br>*(device id)* in automations.yaml |
| thermomètre.bedroom1 | `00:12:4b:00:23:b4:81:c8` | eWeLink TH01 | EndDevice | online | sensor.thermometre_bedroom1_humidity<br>sensor.thermometre_bedroom1_temperature | - | automation: Cooling – auto start/stop (cheap price + warm house)<br>automation: Heating watchdog – alerts<br>dashboard: casa_phone<br>dashboard: casa_tablet<br>dashboard: climate_monitor<br>dashboard: heating_tech<br>script: cooling_start<br>yaml: climates.yaml |

## Outside

| Name | IEEE address | Model | Role | Status | Main entity IDs | Zigbee groups | Used by |
|---|---|---|---|---|---|---|---|
| Back Garden (dead, Feb 2026) | `00:12:4b:00:24:c2:e8:ec` | SONOFF 01MINIZB | Router | offline since 2026-02-05 | light.back_garden_light_old | - | - |
| Front garden | `00:12:4b:00:24:c2:e3:24` | SONOFF 01MINIZB | Router | offline since 2026-02-05 | light.front_garden_light<br>sensor.front_garden_light_device_power<br>sensor.front_garden_light_device_energy | - | - |
| Garden lights | `00:12:4b:00:24:c3:34:72` | SONOFF 01MINIZB | Router | online | sensor.back_garden_light_device_power<br>sensor.back_garden_light_device_energy<br>light.garden_lights | - | automation: Garage light follows garden lights<br>automation: Garden lights – schedule<br>dashboard: casa_mucho<br>dashboard: casa_phone<br>dashboard: casa_tablet |
| Light.Garage.Outside | `00:17:88:01:10:54:01:ed` | Signify Netherlands B.V. LCT007 | Router | online | light.light_garage_outside_light<br>sensor.light_garage_outside_light_power<br>sensor.light_garage_outside_light_energy | - | automation: Garage light follows garden lights<br>dashboard: casa_phone<br>dashboard: casa_tablet |
| Outside.decklights | `00:12:4b:00:24:c0:3d:68` | SONOFF 01MINIZB | Router | online | light.outside_decklights_light<br>sensor.outside_decklights_light_device_power<br>sensor.outside_decklights_light_device_energy | - | dashboard: casa_phone<br>dashboard: casa_tablet |
| Thermo Garage | `00:12:4b:00:24:6c:6f:1b` | eWeLink TH01 | EndDevice | offline since 2025-08-14 | sensor.thermo_garage_humidity<br>sensor.thermo_garage_temperature | - | - |

## Technical Closet

| Name | IEEE address | Model | Role | Status | Main entity IDs | Zigbee groups | Used by |
|---|---|---|---|---|---|---|---|
| Ground floor heating switch | `54:ef:44:10:00:8b:2d:bd` | LUMI lumi.plug.maeu01 | Router | online | binary_sensor.ground_floor_heating_switch_consumer_connected<br>sensor.ground_floor_heating_switch_power<br>sensor.ground_floor_heating_switch_summation_delivered<br>switch.ground_floor_heating_switch_switch<br>sensor.ground_floor_heating_switch_voltage<br>sensor.ground_floor_heating_switch_total_power | - | automation: Control heat pump from heating switches<br>automation: HP Mode Manager<br>automation: Heating watchdog – alerts<br>dashboard: casa_mucho<br>dashboard: climate_monitor<br>dashboard: heating_tech<br>yaml: climates.yaml |
| Home Assistant Yellow | `f0:82:c0:ff:fe:68:d0:f4` | Nabu Casa Home Assistant Yellow | Coordinator | online | only battery/diagnostic entities | Default Lightlink Group (id 0), Default Lightlink Group (id 0) | - |
| Light.closet | `28:76:81:ff:fe:51:72:90` | IKEA of Sweden STOFTMOLN ceiling/wall lamp WW24 | Router | online | light.light_closet_light | - | automation: Turn Light Closet off<br>automation: closet turn lights on |
| Motion Technical Closet | `00:17:88:01:0b:ce:25:de` | Signify Netherlands B.V. SML003 | EndDevice | online | sensor.motion_technical_closet_illuminance<br>binary_sensor.motion_technical_closet_occupancy<br>binary_sensor.motion_technical_closet_opening<br>sensor.motion_technical_closet_temperature | - | automation: Turn Light Closet off<br>automation: closet turn lights on<br>*(device id)* in automations.yaml |
| Netwerk Plug | `54:ef:44:10:00:8b:6b:fd` | LUMI lumi.plug.maeu01 | Router | online | switch.netwerk_plug_switch<br>binary_sensor.netwerk_plug_consumer_connected<br>sensor.netwerk_plug_power<br>sensor.netwerk_plug_summation_delivered<br>sensor.netwerk_plug_voltage<br>sensor.netwerk_plug_total_power | - | energy dashboard |
| Plug.WTW | `54:ef:44:10:00:8b:38:2e` | LUMI lumi.plug.maeu01 | Router | online | switch.plug_wtw_switch<br>binary_sensor.plug_wtw_consumer_connected<br>sensor.plug_wtw_power<br>sensor.plug_wtw_summation_delivered<br>sensor.plug_wtw_voltage<br>sensor.plug_wtw_total_power | - | energy dashboard |
| zigbeeswitch | `a4:c1:38:46:e3:46:0a:39` | _TZ3000_txpirhfq TS0011 | EndDevice | online | light.zigbeeswitch_light | - | automation: Control heat pump from heating switches<br>automation: Heating watchdog – alerts<br>dashboard: casa_mucho<br>dashboard: casa_phone<br>dashboard: casa_tablet<br>dashboard: climate_monitor<br>dashboard: heating_tech<br>script: cooling_start<br>script: house_all_off<br>*(device id)* in scripts.yaml |

## Toilet

| Name | IEEE address | Model | Role | Status | Main entity IDs | Zigbee groups | Used by |
|---|---|---|---|---|---|---|---|
| Light.Toilet.Ceiling | `00:17:88:01:0d:56:34:3a` | Philips 929003045001_01 | Router | online | light.philips_929003045001_01_light<br>sensor.light_toilet_ceiling_energy<br>sensor.light_toilet_ceiling_power | - | automation: toilet turn off<br>automation: toilet.light.on<br>automation: 🪩 Disco Mode — Living Room<br>dashboard: casa_phone<br>dashboard: casa_tablet |
| Motion.Toilet | `00:17:88:01:0b:cd:98:3c` | Signify Netherlands B.V. SML003 | EndDevice | online | sensor.motion_toilet_illuminance<br>binary_sensor.motion_toilet_occupancy<br>binary_sensor.motion_toilet_opening<br>sensor.motion_toilet_temperature | - | automation: toilet turn off<br>automation: toilet.light.on<br>*(device id)* in automations.yaml |
| Switch.Toilet | `00:17:88:01:0d:9f:4d:ed` | Signify Netherlands B.V. RDM001 | EndDevice | online | only battery/diagnostic entities | - | - |

## office

| Name | IEEE address | Model | Role | Status | Main entity IDs | Zigbee groups | Used by |
|---|---|---|---|---|---|---|---|
| Office Desk Lamp | `00:17:88:01:00:ba:43:93` | Philips LCT001 | Router | online | light.office_desk_lamp | - | dashboard: casa_mucho<br>dashboard: casa_phone<br>dashboard: casa_tablet<br>scene: Office Call<br>scene: Office Off<br>scene: Office Work |
| Standing Lamp | `8c:65:a3:ff:fe:de:50:63` | IKEA of Sweden TRADFRI bulb E27 CWS globe 806lm | Router | online | light.office_standing_lamp | - | dashboard: casa_mucho<br>dashboard: casa_phone<br>dashboard: casa_tablet<br>scene: Office Call<br>scene: Office Off<br>scene: Office Work |
| plug.office_olivier | `54:ef:44:10:00:8b:65:f7` | LUMI lumi.plug.maeu01 | Router | online | binary_sensor.plug_office_olivier_consumer_connected<br>sensor.plug_office_olivier_power<br>sensor.plug_office_olivier_summation_delivered<br>switch.plug_office_olivier_switch<br>sensor.plug_office_olivier_voltage<br>sensor.plug_office_olivier_apparent_power<br>sensor.plug_office_olivier_current<br>sensor.plug_office_olivier_ac_frequency<br>sensor.plug_office_olivier_power_factor<br>sensor.plug_office_olivier_instantaneous_demand<br>sensor.plug_office_olivier_total_power | - | dashboard: casa_mucho<br>dashboard: casa_phone<br>dashboard: casa_tablet<br>dashboard: gaming_pc<br>energy dashboard |
| temperature office | `00:15:8d:00:07:e4:87:ba` | LUMI lumi.weather | EndDevice | online | sensor.temperature_office_humidity<br>sensor.temperature_office_pressure<br>sensor.temperature_office_temperature | - | dashboard: casa_phone<br>dashboard: casa_tablet |

## Zigbee groups

| Group (id) | Entity ID | Members | Used by |
|---|---|---|---|
| Lights.Dinning.Ceiling (0x0002) | light.silicon_labs_ezsp_lights_dinning_ceiling | Light.Dinning.Ceiling1 (`00:17:88:01:0d:53:2c:b0`), Light.Dinning.Ceiling2 (`00:17:88:01:0d:53:2c:c4`), Light.Dinning.Ceiling3 (`00:17:88:01:0d:4c:e6:a7`), Light.Dinning.Ceiling4 (`00:17:88:01:0d:97:13:1a`), Light.Dinning.Ceiling5 (`00:17:88:01:0d:4b:d9:0f`) | automations.yaml<br>scenes.yaml<br>ui-snapshot/helpers_from_integrations.json<br>ui-snapshot/lovelace.casa_phone.json<br>ui-snapshot/lovelace.casa_tablet.json |
| Lights.Kitchen.Ceiling (0x0003) | light.silicon_labs_ezsp_lights_kitchen_ceiling | Light.Kitchen.Ceiling1 (`00:17:88:01:0d:56:ee:74`), Light.Kitchen.Ceiling2 (`00:17:88:01:0b:50:28:8e`), Light.Kitchen.Ceiling3 (`00:17:88:01:0b:53:30:f9`), Light.Kitchen.Ceiling4 (`00:17:88:01:0d:4e:d6:b1`), Light.Kitchen.Ceiling6 (`00:17:88:01:0b:50:48:88`), Light.Kitchen.Ceiling5 (`00:17:88:01:0d:4b:df:1e`), Light.Kitchen.LightStrip (`00:17:88:01:0d:0b:bf:f4`) | automations.yaml<br>scenes.yaml<br>scripts.yaml<br>ui-snapshot/helpers_from_integrations.json |
| Lights.Living.Ceiling (0x0004) | light.silicon_labs_ezsp_lights_living_ceiling | Light.Living.Ceiling1 (`00:17:88:01:0d:4e:d9:c2`), Light.Living.Ceiling2 (`00:17:88:01:0d:4e:da:23`) | automations.yaml<br>scenes.yaml<br>scripts.yaml<br>ui-snapshot/helpers_from_integrations.json |
| Lights.Bathroom (0x0005) | light.silicon_labs_ezsp_lights_bathroom | Light.Bathroom.Ceiling2 (`00:17:88:01:0d:4f:66:25`), Light.Bathroom.Ceiling1 (`00:17:88:01:0d:9a:7f:f5`), Light.Bathroom.Ceiling3 (`00:17:88:01:0d:9a:7d:50`), Light.Bathroom.Ceiling4 (`00:17:88:01:0d:e1:13:42`) | scripts.yaml<br>ui-snapshot/helpers_from_integrations.json |
| Lights.Hallway (0x0006) | light.silicon_labs_ezsp_lights_hallway | Light.HallwayGround.Ceiling1 (`00:17:88:01:0d:99:5e:6c`), Light.HallwayGround.Ceiling2 (`00:17:88:01:0d:4e:d9:33`), Light.HallwayGround.Ceiling3 (`00:17:88:01:0d:99:5e:61`), Light.HallwayGround.Ceiling4 (`00:17:88:01:0d:4e:db:54`), Light.HallwayGround.Ceiling5 (`00:17:88:01:0d:4e:d6:87`) | automations.yaml<br>scripts.yaml<br>ui-snapshot/helpers_from_integrations.json |
| Lights.Overloop (0x0007) | light.silicon_labs_ezsp_lights_overloop | Light.Overloop.Ceiling2 (`00:17:88:01:0d:56:ee:43`), Light.Overloop.Ceiling2 (`00:17:88:01:0d:9a:77:48`) | scripts.yaml<br>ui-snapshot/helpers_from_integrations.json<br>ui-snapshot/lovelace.casa_mucho.json<br>ui-snapshot/lovelace.casa_phone.json<br>ui-snapshot/lovelace.casa_tablet.json |
| Lights.Master_Bedroom (0x0008) | light.silicon_labs_ezsp_lights_master_bedroom | light.master_bedroom3 (`00:17:88:01:04:c3:40:28`), light.master_bedroom4 (`00:17:88:01:04:e9:d4:d2`), light.masterbedroom1 (`00:17:88:01:04:c3:40:27`), light.masterbedroom2 (`00:17:88:01:04:c3:41:42`), light.master_bedroom6 (`00:17:88:01:04:c3:42:89`), light.master_bedroom5 (`00:17:88:01:04:e9:d4:cc`), light.masterbedroom7 (`00:17:88:01:0d:4c:d1:0a`), light.masterbedroom8 (`00:17:88:01:0d:98:bc:01`), light.masterbedroom9 (`00:17:88:01:0d:4c:d0:bb`) | scripts.yaml<br>ui-snapshot/helpers_from_integrations.json |

Note: two different bulbs are both called **Light.Overloop.Ceiling2** (`00:17:88:01:0d:56:ee:43` and `00:17:88:01:0d:9a:77:48`). Give one of them a new name when it is re-paired.
