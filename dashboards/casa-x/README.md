# Casa X

The house as a live 3D model: dashboard `/casa-x`, one panel view with `custom:casa-x`, plus one inline dashboard resource.

- Real: lights (tap a room), solar, grid, battery, car, internet traffic, room temperatures, weather, sun position, every state change as a spark.
- Ground and first floor follow Olivier's scans of 30 Dec 2026 (rooms, stairs, large furniture). The garden faces south, so the sun moves over the garden side.
- The garage stands at the back of the garden on the east side; the car stands at the street end of the old driveway on that same side (Olivier, 30 Dec 2026).
- Solar: 8 panels on the south side of the house roof (rows "roof bottom" and "roof top"), 6 on the garage in the garden. There, inverter 1 ch2 and inverter 2 ch3 and ch4 face east, inverter 1 ch1 and inverter 2 ch1 and ch2 face west (from the power curves of 14-20 June 2026). Every panel glows with its own power.
- The terrace with table and parasol, the west and front hedges and the front path are drawn roughly after the garden and doorbell cameras (30 Dec, in the dark); sizes are guesses.
- Weather: `weather.forecast_home` (state, cloud cover, wind) drives clouds, rain, snow, fog, thunder and swaying trees. The sun stands where it really is and casts shadows; indoors it only shines through the windows. Add `?weather=snowy` (or any other Home Assistant weather state) to the address to try one. A slow screen first gets fewer pixels, then no shadows.
- Yellow and orange is power, blue is internet. Both come in from the street under the ground.
- The battery stands next to the house while the house is closed, and at its real spot in the washing room (attic) when it is open or side by side. The garage light is on the outside wall and shines into the garden.
- Kitchen board: its Casa X button opens `/casa-x/home?from=board`. Then the back arrow, or three minutes without a touch, loads the board again (`toBoard()`).
- Sonos: each speaker stands in its room (living room Arc, kitchen, bathroom, bedroom, and the Move in the playroom, per Olivier 30 Dec); the exact spot is a guess. While one plays it sends out rings and shows the album cover. The room card pauses, plays and changes the volume.
- The heat pump stands outside on the driveway (east) wall between the windows (Olivier, 30 Dec). Power = `sensor.hp_power_total`, the three phases of the Shelly 3EM added up; its fan turns with that power. Tap it for what it is doing and today's use.
- Made up: the attic, small furniture, where power and internet enter, and the order of the panels within a row.
- "Floors side by side" lays ground floor, first floor, attic and outside next to each other (two rows on a phone), street at the top as in the floor plans; every room name is a button. Outside is drawn at 62% so it fits.
- "Relive the last 24 hours" reads recorder history (lights) and 5-minute statistics (power).
- "Light show" saves the lights in `scene.casa_x_before_show`, changes one light group every 1.6 s, then puts them back.
- three.js 0.170.0 comes from jsDelivr (unpkg as fallback) and is checked against a fixed hash.
- Update: edit `casa-x.js`, put the same content in the resource, compare its hash with `sha256sum`.
- Remove: delete the dashboard and the resource.
- Add `?debug=1` to the address to see frame rate and drawn colours in words: the kitchen tablet's own screenshots leave the 3D part black. Measured there on 27 Dec 2026: 48 fps.
- Internet: purple is download, pink is upload. Source: port 5 (the internet port) of the UniFi router, `sensor.ucg_ultra_port_5_rx` and `_tx`. These need the bandwidth sensor option (`allow_bandwidth_sensors`) of the UniFi integration; the two sensors were switched on by hand, all others stay off.
