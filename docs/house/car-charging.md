# Car charging

Checked against live Home Assistant (HA) on 31 December 2026. The full rules are in the comments
at the top of `packages/ev_charge_smart.yaml` and `packages/ev_load_balancing.yaml`.

The car is a Tesla Model 3, "Blue Thunder", on a Tesla Wall Connector (Gen 3). The house has a
main breaker of 3 × 25 A.

## When it charges

`automation.car_charge_in_the_cheapest_period`:
1. Plugged in: the car starts by itself, so it is stopped at once.
2. The cheapest unbroken period is planned that starts within 12 hours and is long enough to
   reach the car's own charge limit.
3. "Cheap" is an average at or below `input_number.blue_thunder_max_charge_price`: 0.27 EUR/kWh,
   the **full** price with tax.
4. Nothing cheap: a phone message asks what to do. "Charge now" in Casa new does the same as
   the answer (`script.car_charge_now`).

`input_select.car_charging_status` shows what it is doing. Switching
`input_boolean.blue_thunder_smart_charging_enabled` off leaves the car alone until it is
unplugged or plugged in.

## How fast

`automation.car_charging_speed_follows_the_house` aims at 23 A at most on the busiest phase, and
pauses the car when a phase stays above 25 A. Without meter readings it uses 6 A.
`automation.car_stop_when_a_phase_stays_overloaded` is the last resort.

## Is it really charging?

Use `binary_sensor.car_is_charging`. It combines the Wall Connector (local, 30 seconds), the
house meter and the car. The car's own data can be 10 minutes old. A plugged-in car that warms up
uses 1.5 kW without charging: `binary_sensor.car_heats_without_charging`.
`automation.car_charging_watchdog` warns when something doesn't match.

If HA is down, nothing stops the car.

## Measured

About 0.73 kWh per battery percent, at 7 to 11 kW. First full night (30 to 31 December): 11 to
80%, 49.5 kWh, EUR 11.07, as estimated. The pause and the overload stop have not been needed yet.

Two Tesla integrations run side by side: `tesla_fleet` (official) and `tesla_custom`. Many car
entities therefore exist twice. Check which one an automation uses before removing either.
