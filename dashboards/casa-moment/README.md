# Casa new ("The right moment")

One page that changes with the time of day: morning (05:00), day (10:00), evening (17:00), night (22:30).
It sits next to the existing dashboards and replaces nothing.

- `casa-moment.js`: the whole page, one custom card. Rooms, doors, speakers and calendars are listed at the top.
- In Home Assistant: dashboard `casa-moment` (title "Casa new"), one panel view with `type: custom:casa-moment`,
  plus an inline dashboard resource that holds this file (resource id `cdb584c8da7745e3b3d6513c1e873448`).
- Update: edit this file, then put the same content in that resource (`ha_config_set_dashboard_resource`, check that the hash matches `sha256sum`).
- Remove: delete the dashboard and that resource. Nothing else depends on it.

Uses the existing scripts `light_toggle_warm`, `house_all_off`, `wtw_silence` and `wtw_silence_cancel`.

When the person looking at the page is not at home (their `person.*` state), it shows the away view instead.
If somebody else is home, the good night / close up slide is not offered. If nobody is, it lists what is still on or open.

Guest mode uses the helper `input_datetime.casa_guest_until` (made in the UI): guest mode is on while that time is in the future,
so it always ends by itself. While on, "a guest" counts as somebody at home. Only this page reads it; no automation does yet.

Added 30 Dec 2026 (not installed until Olivier says yes):

- **Container**: from 16:00 the day before a pickup, a banner in the colour of the container until somebody taps "It's outside".
  Uses `input_datetime.bins_outside_for`, the same helper, names, colours and start hour as the kitchen tablet, so one tick clears both.
- **Tonight** (evening): car, dishwasher and doors in one card. Tap a line to read why. "Charge now instead" only shows if
  `script.car_charge_now` exists; that script still has to be made (it should fire the `CAR_CHARGE_NOW` answer of the car automation).
- **Doorbell**: for 90 seconds after a ring the front door picture is on top of every tab. Talk opens Casa Phone's doorbell page.
- **Cameras**: the camera icon at the top. Pictures refresh every 2 seconds, only while they are on screen.
