# Zigbee: plan for a new network on the ZigStar (plan only, nothing changed)

> **Dated report.** The move is **done** (24 to 29 December 2026), with Zigbee2MQTT. The ZigStar turned out to be the "LAN Gateway" model without power over Ethernet. For now, see [lights-and-zigbee.md](../house/lights-and-zigbee.md).

Written 21 December 2026, after the Zigbee check
([zigbee-device-map.md](zigbee-device-map.md) has the device map this plan relies on).

## Why consider it

The Yellow's network (channel 25) receives ~5 messages per second it can't decrypt, ~65% of the
Yellow's direct messages fail, 8 dead devices are still registered, and two TH01 thermometers
won't rejoin. The source of the undecryptable messages is still unknown.

## Recommendation

1. **First, the two cheap tests** (15 minutes): batteries out of boxed Zigbee devices, then power
   off the three old SONOFF minis, while the decryption counter is watched. If one of them is the
   source, removing it plus deleting the dead devices may be enough, with no migration.
2. **If the network stays bad: migrate gradually to Zigbee2MQTT on the ZigStar**, on a different
   channel, room by room, using the device map. Keep ZHA on the Yellow running for the rooms not
   yet moved.
3. A full rebuild in one evening (on the Yellow or the ZigStar) is the fallback, not the plan.

## Why Zigbee2MQTT (Z2M) for this, not ZHA

- **Home Assistant allows only one ZHA network.** A gradual move needs two networks side by side,
  so the new one must run in Z2M (the Mosquitto broker it needs is already installed).
- ZHA on the ZigStar is only possible as an all-at-once move: either restoring the Yellow's backup
  onto the ZigStar (keeps every pairing, but also keeps the network ID and key, so probably the
  problem too), or starting a fresh ZHA network and re-pairing all ~70 devices in one go.
- Z2M extras that help here: a network map, per-device diagnostics, and Touchlink factory reset
  of bulbs from the coordinator.
- Cost: different entity names (rename needed, see below), device triggers in automations must be
  redone, one more app to maintain.

## The coordinator: ZigStar Olizig (CC2652P)

Olivier's stick is most likely a ZigStar **Olizig** (photo 21 Dec): TI CC2652P radio (+20 dBm),
ESP32 for the LAN side, PoE (802.3af) or USB-C power, external antenna. ZigStar retired it (the
successor is the UZG-01), but it is still supported by both Z2M and ZHA.

Before use:
1. **Coordinator firmware:** flash the current Koenkk Z-Stack coordinator build for the CC2652P
   (the `CC1352P2_CC2652P_other` variant) from github.com/Koenkk/Z-Stack-firmware. It is probably
   years old now. Flash it over USB with the ZigStar multi-tool or `cc2538-bsl`.
2. **LAN/ESP32 firmware:** update the ZigStar LAN firmware too, set a fixed IP and pick LAN mode
   (PoE if a PoE port or injector is at hand, otherwise USB-C power + Ethernet).
3. **Wipe the old network on it** (erase NVRAM while flashing). Then it can't carry an old copy of
   any network, which also rules it out as the source of the junk messages.
4. Don't run it at the full +20 dBm: most bulbs transmit far weaker, so a very loud coordinator
   hears less than it shouts. Start around +5 to +10 dBm.
5. In Z2M, connect with `tcp://<ip>:6638` and adapter `zstack`.

## The new network

- **Channel:** not 25 (the Yellow keeps it during the move). The Yellow's energy scan shows 24 as
  the next quietest (15% busy); 19 (21%) is the backup. Check after the first room that older
  devices join fine on it.
- **Fresh network key and network ID**, so nothing from the old network can talk to it.
- **Placement:** attic during the migration, technical closet afterwards (on Ethernet, 1-2 m away
  from the Yellow and the Wi-Fi router).

## Order of moving (Olivier's choice: attic first, top-down)

Start with the ZigStar in the **attic** and migrate floor by floor downwards, so each newly paired
device always has a chain of already-migrated routers back to the coordinator. In each room, do
the routers (mains-powered bulbs and plugs) first, then the battery devices and switches.

1. Attic (attic switch, anything else up there).
2. First floor: landing, bedrooms (master, Lili, Isa), bathroom + toilet.
3. Ground floor: hallway, kitchen, living and dining, office.
4. Technical closet (plugs, closet light, heating switch).
5. Outside (garden, deck, garage).
6. Delete what's left in ZHA (dead devices), then decide on the Yellow's radio.

**Moving the coordinator later is fine.** The network is identified by its ID and key, not by
where the coordinator sits. After the move to the technical closet, mains devices find new routes
by themselves within minutes. A battery sensor that lost contact may need a button press (or
battery out and in) to reconnect, with no re-pairing. Do the move once everything has migrated, so
the mesh is complete. Keep the ZigStar at least 1-2 m from the Yellow while both are running.

Per device:
1. Factory-reset it while Z2M has pairing open (Hue bulbs: Touchlink reset from Z2M when the bulb
   is within about 1 m of the ZigStar, or with a Hue dimmer held close; IKEA: 6x power cycle;
   RDM001/RDM004: reset per Hue instructions).
2. In Z2M, set the friendly name to the old name from the map (matched by IEEE address).
3. In HA, delete the old ZHA device, then rename the new entities to the old entity IDs from the
   map. Automations, dashboards and helpers that use entity IDs keep working.
4. Re-point anything the map marks *(device id)* (mostly the wall switch automations), ideally to
   event/entity triggers so a future move needs no edits.
5. Re-create the Zigbee group (same members) in Z2M when the last bulb of that group has moved.

Rough effort: an evening per room or two, about 5-6 evenings in total.

## What happens to the Yellow's radio

During the move it keeps running ZHA for the rooms not yet moved. Afterwards, the options are:
leave it idle as a spare, or flash it for Thread so it can serve future Matter-over-Thread
devices. No decision needed now.

## Things to decide before starting

- Do the two cheap tests first? (recommended)
- Z2M on the ZigStar, gradual (recommended), or a one-evening rebuild?
- Confirm it's the Olizig (the board says "ZigStar Olizig" next to the Ethernet port) and whether a PoE port is available.
