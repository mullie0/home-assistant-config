# Lights vs switches, motion sensors and app: 48-hour reconciliation

> **Dated report.** From before the new dining lights and the move to Zigbee2MQTT, which solved most of the failures.

**Window:** Fri 19 Dec 10:27 to Sun 21 Dec 10:27 (local time). Read-only: nothing in Home Assistant was changed.

**Sources:** Home Assistant logbook (state changes with their cause), the action-call log (every `light.*` and `script.*` call with who or what sent it), the automation logbook, recorder history, and the Core error log ("device did not respond").

## Verdict

- **Wall switches work well.** 41 presses across the master bedroom, Lili, hallway, landing, bathroom and dining switches. Every press reached Home Assistant, and the lights switched in **under 0.4 s**. Out of about 250 bulb commands, 2 bulbs failed to follow.
- **Bathroom motion works well.** 68 on/off runs. All 4 spots switched within 0.5 s, but a single bulb turned itself back on after an "off" 4 times.
- **The toilet light basically never works.** It had 93 motion runs. Nearly every command failed with *"device did not respond"*. Home Assistant saw the bulb change only 6 times in 48 h, and none of those matched a command.
- **No commands came from the app in 48 h.** Every light command in the log came from an automation. If someone tapped a light in the app and nothing happened, the tap never reached Home Assistant.
- **The living area has had no working off switch for days.** The Kitchen+Living wall switch is offline and nothing was sent from the app. Since 19 Dec the kitchen spot, pantry strip, playroom and wall spots show **on, day and night, for about 50 h**.

## Per trigger

| Trigger | Runs | Result | Speed (command → last bulb) |
|---|---|---|---|
| Master bedroom switch → 9 spots (Zigbee group) | 9 presses | ✅ 9/9 bulbs every time. ⚠️ masterbedroom8 turned itself back on 26 s after the "off" at 19 Dec 23:55 and stayed on until the next press at 00:50 | 0.2–0.4 s |
| Lili switch → Light.Lili | 10 presses | ✅ all | 0.1–0.4 s |
| Hallway switches (2) → 5 ceiling spots | 10 presses | ✅ 9 fully. ⚠️ Ceiling5 did not follow an "off" (19 Dec 10:48), and it went off by itself at 20 Dec 12:41 while the other 4 stayed on | ≤0.2 s |
| Landing switches (2) → landing light | 7 presses | ✅ all | <0.1 s |
| Bathroom switch → 4 spots | 3 presses | ✅ all | 0.1 s |
| Dining switch (2 buttons) → dining spots / dining table | 1 + 1 | ✅ all | 0.2–0.35 s |
| **Kitchen+Living switch** → kitchen group / living spots | 0 | 🔴 offline for 4 days, so no presses arrive | — |
| Attic switch ("switch zolder") | 0 | ⚠️ its automation toggles *SONOFF 01MINIZB*, which has been offline for 319 days. Even if pressed, it would do nothing | — |
| Toilet switch (*Switch.Toilet*) | — | ⚠️ no automation uses it. Unless it is bound directly to the bulb in Zigbee, pressing it does nothing in Home Assistant | — |
| Bathroom motion → on / off after 3 min | 32 on, 36 off | ✅ all 4 spots. ⚠️ A bulb turned itself back on after "off": Ceiling1 (20 Dec 00:30), Ceiling4 twice (20 Dec 14:20 and 14:35), and once more on 20 Dec 09:09. Ceiling3 dropped off the network for 1 min (21 Dec 04:21) | ≤0.5 s |
| **Toilet motion** → on / off after 2 min | 64 on, 29 off | 🔴 ~90 "device did not respond" errors. The state changed only 6 times (on 19 Dec 19:40, 20 Dec 13:24 and 15:44, none after a command; off 3 times about 17 s after an "off") | — |
| Technical closet motion → closet light | 0 | ℹ️ no motion recorded. The light came on by itself at 19 Dec 10:40 when its power came back, and has been unavailable since 20 Dec 14:45. The switch cuts its power, so this is expected | — |
| Garden lights schedule (sunset on, 22:00 off) + garage light follows | 4 + 4 | ✅ all | <0.5 s |
| Blue Light (living wall light 18:50 → 20:51) | 2 | ✅ | 0.35 s |
| Evening wind-down (21:00 / 23:00 dimming) | 4 | 🔴 every run logged "device did not respond" in both batches (living area batch and hallway batch). The other lights did dim | — |
| Morning raise (05:00) | 2 | 🔴 21 Dec: **Kitchen.Ceiling1** did not respond (15 s timeout). The pantry, playroom and wall spots did | — |
| App / dashboard / voice | **0** | ℹ️ no user-initiated light command in 48 h | — |

## Changes with no trigger

| When | What | Note |
|---|---|---|
| 19 Dec 21:40:04 | **Garden lights → off and Outside.decklights → on**, at the same instant, with no command | Both have identical signal readings, so they are probably the same 2-channel module. **The decklights are still on now (~37 h).** The 22:00 schedule then found the garden lights already off |
| 19 Dec 07:53 onward | Pantry strip, playroom, wall spot down 1 + 2 **on continuously**. Kitchen.Ceiling1 on since 19 Dec 00:35 | No off command possible: the wall switch is offline and nothing came from the app. Kitchen spots 2–6 have been off since 17/18 Dec, so the kitchen group shows "on" because of 1 bulb. Worth a look in person: are they really on, or is Home Assistant's state stale? |
| 19 Dec 23:56, 20 Dec 00:30 / 14:20 / 14:35 | A single bulb turns back on after a group "off" (masterbedroom8, bathroom Ceiling1, bathroom Ceiling4 twice) | That bulb missed the group "off" broadcast and really stayed on. Bathroom Ceiling3 and Ceiling4 have the weakest signal in that room |
| 20 Dec 12:41 | Hallway Ceiling5 off on its own | The other 4 stayed on |
| 20 Dec 16:06:39 | **IKEA JETSTROM panel** unavailable, then back 1 s later | Consistent with the network address conflict found earlier |
| 21 Dec 09:19:55 | Toilet → off, 16 s after a failed "off" | Delayed report, same pattern as before |

## What this means

1. **Toilet bulb:** the replacement you planned is the fix. If the new bulb also fails, look at the JETSTROM panel or the toilet's position in the mesh.
2. **Kitchen.Ceiling1** is the kitchen bulb that times out (05:00 raise, and probably the evening dimming errors too). Replace it along with the toilet bulb, or at least watch it.
3. **Kitchen+Living switch:** most likely a dead battery (Hue wall modules take a CR2450). Until it's back, the kitchen and living lights can only be switched off from the app.
4. **Decklights** have been on since Friday night with no command. Check the garden/deck module.
5. **Tidy-ups** (only with your OK): remove or repoint the attic switch automation (its target has been dead for 319 days), decide what the toilet wall switch should do, and look at the landing group, which holds two entities for one bulb (Ceiling2).
6. Bulbs that turn back on after a group "off" (bathroom 4, masterbedroom8) point to weak links, not broken bulbs. The planned mesh fix (JETSTROM) should help.

## Method notes

- A press or motion counts as OK when every bulb that needed to change (one not already in the target state) changed within 60 s.
- Brightness-only commands (dimming, morning raise) don't show in the logbook. They were checked through the error log and the bulbs' attribute updates instead.
- Holiday presence simulation ran every ~5 min (240 runs) but sent no light commands, because holiday mode is off.
- The logbook export missed 1 of 674 entries (a bathroom bulb "off" at 21 Dec 08:17:50). The last ~2 hours were checked by hand.
