# How the house is used: baseline (14 to 21 Dec 2026)

> **Dated report.** True for that week. Later weeks are in [usage/](usage/).

Read only. Nothing in Home Assistant was changed.

**Window:** Sun 14 Dec 16:08 to Sun 21 Dec 16:08 (local time). The request was 30 days, but
Home Assistant only keeps **7 days** of history (`recorder: purge_keep_days: 7` in
`configuration.yaml`). Older runs can only be seen as "last time this ran", which is used below
for the unused automations and scripts.

**Sources:** automation logbook (every wall-switch press runs an automation, so presses can be
counted), light logbook with the cause of each change (automation, a person in the app, or the
device itself), motion and presence history, and the `last_triggered` of every automation,
script and scene. Failed Zigbee commands are kept apart in their own section, so they don't
count as behaviour.

## The short version

1. **Wall switches are how this house is run.** 170 presses in 7 days (about 24 a day). The
   app is only used where a switch fails or doesn't exist.
2. **The living area is the weak spot.** All app light use was in the living, kitchen and dining
   area. When the Kitchen+Living switch went offline on 17 Dec, people switched to the app for a
   day and a half and then gave up: the living lights have been on since 19 Dec 07:53.
3. **"Everything off" at bedtime is a real routine.** Carla used the app's all-off button on
   14, 17 and 18 Dec (20:24 to 23:03). On 18 Dec it was followed by 7 on/off taps in one minute
   on the living and dining lights.
4. **The bathroom switch fights the motion sensor.** Motion turns the light on, then the
   switch press (from habit) toggles it off again, and a second press turns it back on. Seen at
   02:47 and 07:01 on 18 Dec and 19:13 on 17 Dec.
5. **Many automations and scripts are never used.** 27 of 77 automations and 26 of 33 scripts
   did not run in the last 30 days. About half of those automations are fine to sit idle (holiday
   mode, watchdogs, frost guard); the rest are leftovers, some over a year old.

## Wall switch presses (7 days)

| Switch | Presses | Repeats within 5 s | Notes |
|---|---|---|---|
| Master bedroom | 32 | 0 | Busiest switch. Peaks 07:15–08:40 and 19:00–21:30 |
| Lili | 29 | 2 | Includes daytime use (09:50–14:40 on the weekend) |
| Hallway (2 switches) | 26 | 1 | |
| Landing (2 switches) | 26 | 4 | Most repeat presses. The landing group holds 2 entities for one bulb (see light reconciliation) |
| Bathroom | 23 | 3 | 7 presses between 01:00 and 06:00. See "Corrections" |
| Kitchen + Living (2 buttons) | 16 | 2 | Last press 17 Dec 16:26, offline since |
| Dining (2 buttons) | 16 | 3 | 16 Dec 07:59: 7 presses in 8 s |
| Attic ("zolder") | 2 | 1 | Pressed twice on 17 Dec 08:16; its automation targets a SONOFF that has been dead for 319 days, so nothing happened |
| Toilet | ? | ? | No automation listens to it, so presses can't be counted |
| **Total** | **170** | **16** | |

A burst of presses on one switch (16 times this week) usually means the first press didn't do
what the person expected: a toggle that went the wrong way, or a light that didn't react.

## App and dashboard use

All app light commands in the 7 days were in the living, kitchen and dining area. None were seen
for bedrooms, hallway, landing or bathroom (those rooms were checked over the 48 hours of the
light reconciliation; the living area over the full 7 days).

| When | Who | What |
|---|---|---|
| 14 Dec 23:03 | Carla | All-off button |
| 15 Dec 14:22 | Carla | Living + kitchen back **on** 16 s after the wall switch turned them off |
| 15 Dec 21:34, 21:48, 23:50 | Olivier | Living, kitchen, dining on/off |
| 17 Dec 20:24 | Carla | All-off button, then living on/off |
| 18 Dec 07:29–07:32 | Carla | Morning: living, kitchen, dining, pantry on (switch was dead) |
| 18 Dec 19:11 | Carla | Dining table on |
| 18 Dec 22:13 | Carla | All-off button, then **7 on/off taps** on living and dining in 60 s |
| 19 Dec 00:35, 07:53 | Olivier | Kitchen on at night; morning living, dining, pantry on |
| 19 Dec 07:53 → now | nobody | No more commands. The living lights have stayed on (~55 h) |

Before the switch failed (14–17 Dec) there were 5 app sessions in 3 days. After it failed there
were 6 in a day and a half, then none.

## Routines that could become automations

| Routine seen | How often | Suggestion |
|---|---|---|
| All-off from the app at bedtime (20:24–23:03) | 3 of 7 evenings | Put "House: all off" on a wall switch long-press (hallway or living), so it doesn't need a phone |
| Morning living + kitchen + pantry on (06:40–07:53, weekdays) | 4 of 5 weekdays (switch or app) | One press for the whole morning set, or turn them on with the first movement downstairs if it's dark. There is no motion sensor in the living area today |
| Living lights left on overnight and when away | every night since 19 Dec | The "away" warning ran 18 times (each time someone left or came home). Add a nightly check at 01:00 that turns off the ground floor if nobody is downstairs |

## Settings people keep correcting

1. **Bathroom motion versus the bathroom switch.** The switch *toggles*. When motion has just
   turned the light on, a press turns it off, so people press twice. Fix: make the switch turn
   the light **on** (or brighter) if motion switched it on in the last ~10 s, and only toggle
   otherwise. At night (7 presses 01:00–06:00) motion could also turn on a dim, warm light.
2. **Kitchen + Living switch toggles a partly-on group.** On 15 Dec a press turned the living and
   kitchen lights *off* when someone wanted them on, and Carla turned them back on in the app 16 s
   later. When some lights in a group are on, a toggle turns them all off. Fix: on means on.
   Decide per button whether a press should be "on unless everything is already on".
3. **Toilet.** 265 motion detections, but the light fails nearly every time (see below). People
   can't correct it because the toilet switch does nothing in Home Assistant.

## Unused buttons, automations and scripts

**Leftover automations (not run in 30 days, not a watchdog or holiday mode):** Light playroom (off, Nov 2025), Play Music
Tag (Oct 2025), TV Test (Mar 2025), Turn tv off (Apr 2025), Write Card (May 2025), Wake up (off,
Jun 2026), Dryer started / finished (Jun 2026, the dryer plug is offline), Dishwasher time
picker (May 2026), TV bedtime lock (Jun 2026), Disco mode (14 Nov), Doorbell reply from
notification (Oct), Away: turn everything off from notification (never), Jungle party tablet
button (never), Cooling auto (off, Aug), WTW humidity step control (Oct). Idle by design: holiday
mode (5), frost guard, Blue Thunder plug-in / re-arm, ROI watchdogs.

**Scripts not run in 30 days:** 26 of 33, including the Sonos group scripts (Oct), the NEWPC
scripts (never), Venus manual override / release (never), disco scripts (Jul 2025), test
scripts. **Scenes:** Office call / work / off (Oct–Nov), Living cleaning (29 Nov), Lights
evening (Oct), "New Scene" (2024), "Test1" (never).

**Buttons:** the attic switch (does nothing), the toilet switch (not used by anything), the
input buttons "review HA logs" (Aug 2025) and "cooling toggle" (Jun).

These are candidates for the lean-setup clean-up, after your OK.

## Motion and presence (for context)

| Sensor | Detections in 7 days | Notes |
|---|---|---|
| Bathroom | 531 | Lights follow motion well (see light reconciliation) |
| Toilet | 265 | Light command fails almost every time |
| Technical closet | 45 | None since 19 Dec, when the closet light went unavailable |
| Front door camera, person | 167 | |
| Doorbell button | 7 rings | |

## Failures (kept apart from behaviour)

- Toilet bulb: ~90 "device did not respond" in 48 h. Replacement planned.
- Kitchen.Ceiling1 times out on dimming.
- Dining spots switch themselves back on 1–3 minutes after an "off" (14 Dec 23:06, 15 Dec 21:51
  and 23:51). This looks like the Zigbee group reporting back, not a person.
- Kitchen + Living switch offline since 17 Dec (probably a flat CR2450 battery).

## Measuring this again

Because only 7 days are kept, a monthly look-back can't see the whole month. Two options:

- **Weekly run (recommended):** every Monday morning, take the same measurements for the past
  7 days and add one row per week to `docs/notes/usage/weekly-metrics.csv`, with a short monthly
  summary. No change to Home Assistant.
- **Monthly run:** keep history for 35 days instead of 7 (one line in `configuration.yaml`, the
  database grows roughly 5×), then run once a month.

Fixed metrics, the same every run:

1. Wall-switch presses, per switch
2. Repeat presses within 5 s (frustration signal)
3. App and dashboard light commands, per person and per room
4. Corrections: an opposite command within 2 minutes of an automation or motion change
5. All-off button uses (and from where: app or switch)
6. Hours the ground-floor lights stay on overnight (01:00–06:00) or with nobody home
7. Motion detections per room, and how often the light actually followed
8. Failed light commands per bulb (reliability, kept apart)
9. Automations, scripts and scenes not run in 30 days
10. Switches and sensors offline
