# Heating optimisation with coasting: performance review

> **Dated report.** Lili's thermometer works again. The suggestions still wait for a decision. For now, see [climate.md](../house/climate.md).

Date: 21 Dec 2026. Read only, nothing changed in Home Assistant.
Period: 13 Oct to 21 Dec 2026 (price statistics only go back to 12 Oct).

## Verdict

It works. Comfort held almost all of the time, the heat pump has nearly stopped running in the evening peak, and the cost per kWh is about 6% under the time-average price. The savings are modest because the logic is relative (quartiles of the next 6 hours), not absolute. Biggest issues: Lili's room sensor has been dead since 15 Dec, "preheat" runs at the most expensive prices, and coast/preheat flap every 30 minutes in the evening.

## How it works (automation "Deterministic – heating strategy")

Every 15 min, from `sensor.merged_power_price` (15-min prices), next 6 hours:
- now in top 25% of window → **coast**: zones -1 °C, water 26 °C
- now in bottom 25% → **cheap_heat**: zones +0.5 (ground floor +1), water 32 °C
- top-25% block within 2 h → **preheat**: same as cheap_heat
- otherwise **hold**: zones at default (18 °C, ground floor 19 °C), water 30 °C
- 06:00–09:00 forced hold; 30 min hysteresis between coast and preheat/cheap.

## Numbers

**Energy and cost** (heat pump meter incl. hot water; price = EnergyZero all-in hourly)

| Week from | kWh | Outdoor °C | Cost € | Paid €/kWh | Avg price €/kWh | Saving |
|---|---|---|---|---|---|---|
| 12 Oct | 34 | 14.4 | 9 | 0.275 | 0.336 | 18% |
| 19 Oct | 80 | 11.4 | 19 | 0.235 | 0.272 | 14% |
| 26 Oct | 78 | 11.9 | 25 | 0.326 | 0.392 | 17% |
| 2 Nov | 119 | 8.5 | 45 | 0.381 | 0.417 | 9% |
| 9 Nov | 144 | 7.0 | 54 | 0.378 | 0.413 | 9% |
| 16 Nov | 140 | 7.8 | 45 | 0.318 | 0.343 | 7% |
| 23 Nov | 308 | 1.7 | 116 | 0.378 | 0.402 | 6% |
| 30 Nov | 151 | 8.0 | 67 | 0.445 | 0.486 | 8% |
| 7 Dec | 145 | 7.8 | 44 | 0.349 | 0.375 | 7% |
| 14 Dec | 129 | 9.5 | 36 | 0.281 | 0.307 | 9% |
| **Total** | **1,345** | | **€467** | **0.352** | **0.375** | **~6% (~€30)** |

"Saving" = paid price vs a flat time-average price. It shrinks as it gets colder because there is less freedom to shift.

**Load shifting since 1 Nov** (average kWh per hour of day): 17:00–21:00 only 0.02–0.16 kWh/h (peak price ~0.47), versus 2.0–2.8 kWh/h at 03:00–05:00 and 1.9 kWh/h at 12:00–13:00. The shift itself is working well.

**How often coasting ran.** Home Assistant only keeps 7 days of mode history. Last 7 days (actual): coast 37%, cheap_heat 28%, hold 27%, preheat 9%, 112 switches (~16 a day). Rebuilt from hourly prices for Oct–Dec (87% match with the actual week): coast ~38% of hours in every month, about 136 coast periods in total. Coast hours used only ~12% of the heat pump energy.

| Mode (rebuilt, Nov) | Share of hours | kWh | Avg price €/kWh |
|---|---|---|---|
| cheap_heat | 31% | 432 | 0.367 |
| hold | 22% | 170 | 0.388 |
| coast | 38% | 116 | 0.407 |
| preheat | 9% | 33 | **0.445** |

**Comfort since 1 Nov** (hours where the hourly minimum fell below target)

| Room (default) | Mean | 5th percentile | Hours < default −1 | Hours > default +2 |
|---|---|---|---|---|
| Living / ground floor (19) | 19.7 | 18.2 | 50 | 35 |
| Master bedroom (18) | 18.8 | 17.9 | 4 | 89 |
| Lili (18) | 18.7 | 17.6 | 15 | 20 |
| Isa (18) | 19.2 | 18.2 | 0 | 115 |
| Bathroom (18) | 19.0 | 17.9 | 11 | 123 |

Typical evening coast (last week): living room drops 0.5–1.4 °C from 16:00 to 01:00 and never went below 18.9 °C; by 06:00 it is back at ~20 °C. Nobody would notice that.

Nearly all cold hours come from two incidents, not from coasting:
- **13–14 Nov:** the heat pump barely ran for about 30 hours (compressor mostly off, 0.1 kWh/h). Living room went down to 16.4 °C, Lili 16.4, bathroom 16.3, until it restarted at full power on 14 Nov at 08:00. This was in the ESP32 / IP trouble period before the fixed IPs of 22 Nov. Frost guard never fired (its threshold was not reached).
- **22 Nov 03:00–09:00:** heat pump data gone (ESP32 outage) during the cold snap; living room 16.8 °C at 09:00.

## Problems found

1. **Lili's room sensor is dead since 15 Dec.** `sensor.thermo_lili_new_temperature` is unavailable and `climate.bedroom2` has shown exactly 18.5 °C and "idle" for 6 days. That zone is controlled on a frozen value. Probably a flat battery.
2. **Preheat buys at the highest prices.** "Expensive within 2 h" fires *inside* the evening peak whenever one block dips just below the top quartile. Preheat hours average €0.445/kWh, the most of any mode.
3. **Coast ↔ preheat flapping.** Each evening (e.g. 14 Dec 15:45–23:45) the mode switches every 30 minutes, exactly the hysteresis time. Each flip moves the water target 26 ↔ 32 °C and the zones by 1.5–2 °C.
4. **Relative thresholds only.** "Cheap" means "cheapest quarter of the next 6 hours", so cheap_heat can run at €0.41 at midday, and coast runs ~38% of the time even on flat days (spread of only €0.10), where it saves next to nothing. On spiky days (1–3 Dec, peaks up to €1.20) it can't do more than −1 °C.
5. **Overheating in bedrooms and bathroom.** Isa, the master bedroom and the bathroom sit above 20 °C for 90–120 hours since November. cheap_heat raises everything, including rooms that are already warm.
6. **Monitoring gaps.**
   - The mode history is lost after 7 days; `sensor.heating_strategy_mode_code` has no state_class, so no long-term statistics.
   - `sensor.merged_power_price` has no statistics from about 14:00 to 01:00 every day (probably because its 'data' attribute gets too big once tomorrow's prices arrive). The automation itself is not affected.
   - The Dynamic Energy Cost sensors for the heat pump don't count (daily, monthly and yearly stay at 0; "manual" is frozen at €372.52).

## Suggestions (not done, for you to decide)

1. Replace Lili's sensor battery. Add "room sensor unavailable > 1 h" to the heating watchdog, and have the zone fall back to hold.
2. Only preheat *before* the peak: require "now is not in the top half of the window", or the next expensive block to start ≥ 30 min after now.
3. Raise the coast ↔ preheat hysteresis to 60–90 min, or let coast end only when the expensive block is over.
4. Add absolute guards: coast only when the price is ≥ €0.05 above the 24 h median, and cheap_heat only when it's below the 24 h median. Use a 12–24 h window instead of 6 h, so coast can run longer and deeper on spiky days (e.g. −1.5 °C when the spread is > €0.30).
5. Make the offsets per room: no cheap_heat boost for rooms already more than 1 °C above their default (Isa, bathroom).
6. Weather compensation for the 30 °C base water temperature (open since the Oct review). In the 23 Nov cold snap the house needed 308 kWh/week and coasting had little room.
7. Keep the history: add `state_class: measurement` to the mode code sensor, or add `history_stats` sensors for "coast hours today". Fix or remove the dead Dynamic Energy Cost sensors.

Method notes: hourly long-term statistics for room temperatures, heat pump energy (`sensor.heat_pump_engergy_used`, includes hot water), outdoor temperature and `sensor.energyzero_today_energy_all_in_current_price`. Modes before 14 Dec were rebuilt from hourly prices with the automation's rules (15-minute detail lost).
