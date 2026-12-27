#!/usr/bin/env python3
"""Builds the new "Casa" dashboard (one dashboard for phone and desktop).

Native Home Assistant cards only, apart from the price chart (apexcharts) and
the cameras. Output: dashboards/casa_next.json

  python3 dashboards/build_casa_next.py [export-of-the-live-casa-phone.json]

The Cameras and Olivier views are copied from the current Casa Phone dashboard
(the nightly snapshot, unless a fresher export is given), so they stay the same.
"""
import copy
import json
import sys
from pathlib import Path

HERE = Path(__file__).parent
SNAPSHOT = HERE.parent / "ui-snapshot" / "lovelace.casa_phone.json"
BASE = "/casa-next"


# ---------- small helpers ----------
def tmpl(text):
    return {"condition": "template", "value_template": "{{ " + text + " }}"}


def is_state(entity, state):
    return {"condition": "state", "entity": entity, "state": state}


def run(script, confirm=None):
    action = {"action": "perform-action", "perform_action": "script.turn_on",
              "target": {"entity_id": script}}
    if confirm:
        action["confirmation"] = {"text": confirm}
    return action


def go(path):
    return {"action": "navigate", "navigation_path": path}


def heading(text, icon=None, badges=None, style="title", visibility=None):
    card = {"type": "heading", "heading": text, "heading_style": style}
    if icon:
        card["icon"] = icon
    if badges:
        card["badges"] = badges
    if visibility:
        card["visibility"] = visibility
    return card


def temp_badge(entity):
    # Hidden while the sensor is offline instead of showing "unavailable".
    return {"type": "entity", "entity": entity, "show_icon": False, "show_state": True,
            "visibility": [{"condition": "state", "entity": entity,
                            "state_not": ["unavailable", "unknown"]}]}


def tile(entity, name, cols=12, icon=None, color=None, visibility=None, **extra):
    card = {"type": "tile", "entity": entity, "name": name,
            "grid_options": {"columns": cols}}
    if icon:
        card["icon"] = icon
    if color:
        card["color"] = color
    if visibility:
        card["visibility"] = visibility
    card.update(extra)
    return card


def dimmer(entity, name, icon=None):
    """Light with an inline brightness slider. Icon toggles, name opens colours."""
    return tile(entity, name, icon=icon, features=[{"type": "light-brightness"}],
                features_position="inline")


def light(entity, name, cols=6, icon=None, visibility=None):
    return tile(entity, name, cols, icon, visibility=visibility)


def shortcut(label, icon, action, cols=6, color=None):
    card = {"type": "shortcut", "label": label, "icon": icon, "tap_action": action,
            "grid_options": {"columns": cols, "rows": 1}}
    if color:
        card["color"] = color
    return card


def section(*cards, **extra):
    return {"type": "grid", "cards": list(cards), **extra}


NOBODY_HOME = "not is_state('person.olivier','home') and not is_state('person.carla','home')"
NIGHT = "(now().hour * 60 + now().minute >= 1350 or now().hour < 6)"
BIN_DAYS = ("(as_datetime(state_attr('calendar.afvalbeheer_gad','start_time')).date() - now().date()).days")

# ---------- Home: needs attention (whole block disappears when all is fine) ----------
attention = [
    *[tile(f"lock.{door}", label, color="red", icon="mdi:lock-open-alert",
           visibility=[is_state(f"lock.{door}", "unlocked"), tmpl(f"({NOBODY_HOME}) or {NIGHT}")],
           features=[{"type": "lock-commands"}], features_position="inline")
      for door, label in (("frontdoor", "Front door"), ("backdoor", "Back door"))],
    tile("light.all_living_lights", "Lights still on", color="amber",
         icon="mdi:lightbulb-alert",
         visibility=[is_state("light.all_living_lights", "on"), tmpl(NOBODY_HOME)],
         features=[{"type": "toggle"}], features_position="inline"),
    tile("calendar.afvalbeheer_gad", "Put the bin out", color="green", icon="mdi:trash-can",
         state_content=["message", "start_time"],
         visibility=[tmpl("state_attr('calendar.afvalbeheer_gad','start_time') is not none and "
                          f"(({BIN_DAYS} == 1 and now().hour >= 16) or ({BIN_DAYS} == 0 and now().hour < 9))")]),
    tile("sensor.blue_thunder_battery", "Car is low and not plugged in", color="red",
         icon="mdi:car-electric",
         visibility=[tmpl("is_state('device_tracker.blue_thunder_location_tracker','home') and "
                          "is_state('binary_sensor.blue_thunder_charger','off') and "
                          "states('sensor.blue_thunder_battery')|float(100) < 40 and now().hour >= 17")]),
    tile("sensor.dishwasher_operation_state", "Dishwasher is done", color="green",
         icon="mdi:dishwasher", visibility=[is_state("sensor.dishwasher_operation_state", "finished")]),
    tile("sensor.frontdoor_battery", "Front door lock needs batteries", color="orange",
         icon="mdi:battery-alert",
         visibility=[{"condition": "numeric_state", "entity": "sensor.frontdoor_battery", "below": 25}]),
    tile("sensor.backdoor_battery", "Back door lock needs batteries", color="orange",
         icon="mdi:battery-alert",
         visibility=[{"condition": "numeric_state", "entity": "sensor.backdoor_battery", "below": 25}]),
    tile("sensor.heat_pump_v2_error_code", "Heat pump reports an error", color="red",
         icon="mdi:heat-pump",
         visibility=[tmpl("states('sensor.heat_pump_v2_error_code')|float(0) != 0")]),
]

# ---------- Home: living area ----------
living = section(
    heading("Living area", "mdi:sofa", [temp_badge("sensor.thermometer_living_temperature")]),
    dimmer("light.lights_living_ceiling_helper", "Living"),
    dimmer("light.lights_kitchen_ceiling_helper", "Kitchen"),
    dimmer("light.silicon_labs_ezsp_lights_dinning_ceiling", "Dining"),
    light("light.dining_table_light", "Dining table"),
    light("light.signify_netherlands_b_v_lcl006_light", "Pantry"),
    shortcut("Evening", "mdi:weather-sunset", {"action": "perform-action",
             "perform_action": "scene.turn_on", "target": {"entity_id": "scene.lights_evening"}}, color="amber"),
    shortcut("Everything off", "mdi:power",
             run("script.house_all_off", "Turn off all lights and pause the music?"), color="red"),
)

# ---------- Home: lights still on elsewhere ----------
ELSEWHERE = [
    ("light.lights_hallway", "Hall"), ("light.lights_overloop", "Landing"),
    ("light.philips_929003045001_01_light", "Toilet"),
    ("light.lights_bathroom_ceiling_helper", "Bathroom"),
    ("light.master_bedroom_spots", "Bedroom"), ("light.light_lili_light", "Lili"),
    ("light.lsc_party_string_light_rgbic_cct", "Lili bed lights"),
    ("light.ikea_of_sweden_jetstrom_3030_ceiling_light", "Isa"),
    ("light.light_playroom_ceiling_light", "Playroom"),
    ("light.office_desk_lamp", "Office desk"), ("light.office_standing_lamp", "Office lamp"),
    ("light.garden_lights", "Garden"), ("light.outside_decklights_light", "Deck"),
    ("light.light_garage_outside_light", "Garage"),
]
elsewhere = [
    heading("Also on", "mdi:lightbulb-group", style="subtitle",
            visibility=[{"condition": "or", "conditions": [is_state(e, "on") for e, _ in ELSEWHERE]}]),
    *[light(e, n, visibility=[is_state(e, "on")]) for e, n in ELSEWHERE],
]
living["cards"] += elsewhere

# ---------- Home: today ----------
today = section(
    heading("Coming up", "mdi:calendar"),
    {"type": "tile", "entity": "weather.forecast_home", "name": "Weather",
     "state_content": ["state", "temperature"],
     "features": [{"type": "temperature-forecast", "forecast_type": "hourly", "hours_to_show": 12,
                   "show_labels": True}],
     "grid_options": {"columns": 12}},
    # School holidays last for weeks, so they get one line instead of filling every day of the list.
    tile("calendar.school", "School", icon="mdi:school", color="purple", state_content=["message"],
         visibility=[is_state("calendar.school", "on")]),
    tile("calendar.school", "School", icon="mdi:school", color="purple", state_content=["message", "start_time"],
         visibility=[is_state("calendar.school", "off"),
                     tmpl("state_attr('calendar.school','start_time') is not none and "
                          "as_datetime(state_attr('calendar.school','start_time')).date() "
                          "<= now().date() + timedelta(days=7)")]),
    {"type": "calendar", "initial_view": "listWeek",
     "entities": ["calendar.mucho", "calendar.lilian", "calendar.isa", "calendar.gezin",
                  "calendar.thuis", "calendar.afvalbeheer_gad"],
     "grid_options": {"columns": 12, "rows": 6}},
)

# ---------- cheapest time to run something (looks 24 hours ahead) ----------
CHEAPEST = """{% set ns = namespace(f=[], best=none, at=none) -%}
{% for x in state_attr('sensor.merged_power_price','data') or [] -%}
{% if as_datetime(x.end_time) > now() %}{% set ns.f = ns.f + [x] %}{% endif -%}
{% endfor -%}
{% for i in range([[ns.f|length - 7, 96]|min, 0]|max) -%}
{% set a = ns.f[i:i+8]|map(attribute='price_per_kwh')|average -%}
{% if ns.best is none or a < ns.best - 0.0005 %}{% set ns.best = a %}{% set ns.at = i %}{% endif -%}
{% endfor -%}
{% if ns.at is none -%}
No prices available right now.
{%- else -%}
{% set nu = ns.f[:8]|map(attribute='price_per_kwh')|average -%}
{% set s = as_local(as_datetime(ns.f[ns.at].start_time)) -%}
{% set e = as_local(as_datetime(ns.f[ns.at + 7].end_time)) -%}
{% if ns.at == 0 or nu - ns.best < 0.01 -%}
**Now is a good time** to start the dishwasher or washing machine (€{{ '%.2f'|format(nu) }} per kWh).
{%- else -%}
**Cheapest 2 hours: {{ 'tomorrow ' if s.date() > now().date() }}{{ s.strftime('%H:%M') }} to {{ e.strftime('%H:%M') }}**, €{{ '%.2f'|format(ns.best) }} per kWh. Starting now costs €{{ '%.2f'|format(nu) }}.
{%- endif %}
{%- endif %}"""
cheapest = {"type": "markdown", "content": CHEAPEST, "grid_options": {"columns": 12, "rows": "auto"},
            "entity_id": ["sensor.merged_power_price"]}

running = section(
    heading("Power and appliances", "mdi:lightning-bolt",
            [{"type": "button", "text": "More", "icon": "mdi:chevron-right", "tap_action": go(f"{BASE}/energy")}]),
    cheapest,
    tile("sensor.dishwasher_remaining_program_time", "Dishwasher ready", 12, "mdi:dishwasher", "blue",
         [is_state("sensor.dishwasher_operation_state", "run")]),
    tile("sensor.dishwasher_operation_state", "Dishwasher starts later", 12, "mdi:dishwasher", "orange",
         [is_state("sensor.dishwasher_operation_state", "delayedstart")]),
    tile("timer.towel_heater_timer", "Towel heater off in", 12, "mdi:radiator", "orange",
         [{"condition": "state", "entity": "timer.towel_heater_timer", "state_not": "idle"}]),
    tile("sensor.marstek_venus_modbus_battery_soc", "Home battery", 6, "mdi:home-battery", "green"),
    tile("sensor.blue_thunder_battery", "Car", 6, "mdi:car-electric", "blue"),
)

# ---------- Home: music ----------
def speaker(entity, name):
    return tile(entity, name, state_content=["state", "media_title"], features=[
        {"type": "media-player-playback"}, {"type": "media-player-volume-slider"}])


running["cards"] += [
    heading("Music", "mdi:music"),
    speaker("media_player.sonos_living", "Living"),
    speaker("media_player.kitchen", "Kitchen"),
    shortcut("Play together", "mdi:speaker-multiple", run("script.sonos_living_all_together")),
    shortcut("Separate", "mdi:speaker-off", run("script.sonos_living_separate")),
]

home = {
    "title": "Home", "path": "home", "icon": "mdi:home", "type": "sections", "max_columns": 3,
    "dense_section_placement": True,
    "badges": [
        {"type": "entity", "entity": "person.olivier", "show_entity_picture": True, "show_name": True},
        {"type": "entity", "entity": "person.carla", "show_entity_picture": True, "show_name": True},
        {"type": "entity", "entity": "lock.frontdoor", "name": "Front", "show_name": True, "color": "state"},
        {"type": "entity", "entity": "lock.backdoor", "name": "Back", "show_name": True, "color": "state"},
        {"type": "shortcut", "text": "Doorbell", "icon": "mdi:doorbell-video", "tap_action": go(f"{BASE}/cameras")},
    ],
    "sections": [section(*attention, column_span=3), living, today, running],
}

# ---------- Rooms ----------
def room(name, icon, temp, *cards):
    return [heading(name, icon, [temp_badge(temp)] if temp else None), *cards]


def column(*room_cards):
    return section(*[card for cards in room_cards for card in cards])


rooms = {
    "title": "Rooms", "path": "rooms", "icon": "mdi:floor-plan", "type": "sections", "max_columns": 3,
    "dense_section_placement": True,
    "sections": [
        column(
            room("Living area", "mdi:sofa", "sensor.thermometer_living_temperature",
                 dimmer("light.lights_living_ceiling_helper", "Living"),
                 dimmer("light.lights_kitchen_ceiling_helper", "Kitchen"),
                 dimmer("light.silicon_labs_ezsp_lights_dinning_ceiling", "Dining"),
                 dimmer("light.dining_table_light", "Dining table"),
                 light("light.kajplats_gu10_ws_575lm", "Wall spot 1"),
                 light("light.kajplats_gu10_ws_575lm_2", "Wall spot 2"),
                 light("light.light_living_wall1up_light", "Wall lights"),
                 light("light.wall_light_2_light", "Wall light 2"),
                 light("light.signify_netherlands_b_v_lcl006_light", "Pantry"),
                 light("light.light_playroom_ceiling_light", "Playroom"),
                 tile("switch.plug_quooker_switch", "Quooker", 6, "mdi:kettle-steam"),
                 tile("input_boolean.tv_bedtime_lock", "TV bedtime lock", 6, "mdi:television-off"))),
        column(
            room("Bedroom", "mdi:bed-king-outline", "sensor.thermometre_bedroom1_temperature",
                 dimmer("light.master_bedroom_spots", "Lights")),
            room("Lili", "mdi:bed-outline", None,
                 dimmer("light.light_lili_light", "Lights"),
                 light("light.lsc_party_string_light_rgbic_cct", "Bed lights", 12)),
            room("Isa", "mdi:bed-single-outline", "sensor.thermometer_bedroom3_temperature",
                 dimmer("light.ikea_of_sweden_jetstrom_3030_ceiling_light", "Lights")),
            room("Bathroom", "mdi:shower-head", "sensor.thermometer_bathroom_temperature",
                 dimmer("light.lights_bathroom_ceiling_helper", "Lights"),
                 tile("switch.shelly_pc", "Towel heater", 12, "mdi:radiator"))),
        column(
            room("Hall and landing", "mdi:stairs", None,
                 light("light.lights_hallway", "Hall"), light("light.lights_overloop", "Landing"),
                 light("light.philips_929003045001_01_light", "Toilet")),
            room("Office", "mdi:desk", "sensor.temperature_office_temperature",
                 light("light.office_desk_lamp", "Desk lamp"), light("light.office_standing_lamp", "Standing lamp"),
                 tile("switch.plug_office_olivier_switch", "Desk power", 6, "mdi:power-socket-eu"),
                 tile("switch.shelly1pm_e8db84d2d790", "3D printer", 6, "mdi:printer-3d")),
            room("Outside", "mdi:flower-outline", "sensor.heat_pump_v2_outside_temperature",
                 light("light.garden_lights", "Garden"), light("light.outside_decklights_light", "Deck"),
                 light("light.light_garage_outside_light", "Garage"))),
    ],
}

# ---------- Heating ----------
def thermostat(entity, name):
    return tile(entity, name, state_content=["hvac_action", "current_temperature"],
                features=[{"type": "target-temperature"}], features_position="inline")


HEATPUMP = """{% set m = states('input_select.heating_strategy') -%}
{% if is_state('binary_sensor.heat_pump_v2_dhw_heating','on') -%}
**Heating the hot water** right now.
{%- elif is_state('select.heat_pump_v2_operation_mode','Cooling') -%}
**Cooling** the house.
{%- elif is_state('input_select.hvac_season','Off') -%}
**Off** for the season.
{%- elif m == 'coast' -%}
**Pausing** while power is expensive. The floor keeps the house warm.
{%- elif m == 'cheap_heat' -%}
**Heating while power is cheap.**
{%- elif m == 'preheat' -%}
**Warming up early**, before power gets expensive.
{%- else -%}
**Heating normally.**
{%- endif %}"""

heating = {
    "title": "Heating", "path": "heating", "icon": "mdi:thermometer", "type": "sections", "max_columns": 3,
    "sections": [
        section(heading("Rooms", "mdi:home-thermometer-outline"),
                thermostat("climate.ground_floor_2", "Living area"),
                thermostat("climate.bathroom", "Bathroom"),
                thermostat("climate.bedroom1", "Bedroom"),
                thermostat("climate.bedroom2", "Lili"),
                thermostat("climate.bedroom3", "Isa")),
        section(heading("What it's doing", "mdi:heat-pump"),
                {"type": "markdown", "content": HEATPUMP, "grid_options": {"columns": 12, "rows": "auto"}},
                tile("sensor.heat_pump_v2_dhw_temperature", "Hot water", 6, "mdi:water-boiler", "orange"),
                tile("sensor.heat_pump_v2_outside_temperature", "Outside", 6, "mdi:thermometer", "blue"),
                heading("Ventilation", "mdi:fan", style="subtitle"),
                shortcut("Quiet for now", "mdi:fan-off", run("script.wtw_silence")),
                shortcut("Back to normal", "mdi:fan", run("script.wtw_silence_cancel")),
                heading("Technical", "mdi:cog", style="subtitle"),
                shortcut("Heat pump details", "mdi:chart-line", go("/climate-monitor/overview"), 12)),
    ],
}

# ---------- Energy ----------
energy = {
    "title": "Energy", "path": "energy", "icon": "mdi:lightning-bolt", "type": "sections", "max_columns": 3,
    "sections": [
        section(heading("Power price", "mdi:currency-eur"),
                {**cheapest, "grid_options": {"columns": "full", "rows": "auto"}}, {
            "type": "custom:apexcharts-card", "graph_span": "48h", "span": {"start": "day"},
            "header": {"show": False}, "now": {"show": True, "label": "Now"},
            "apex_config": {"chart": {"height": 220}, "legend": {"show": False}},
            "yaxis": [{"min": 0, "decimals": 2}],
            "series": [{"entity": "sensor.merged_power_price", "name": "Price", "type": "column",
                        "float_precision": 3, "extend_to": False,
                        "data_generator": "return (entity.attributes.data || []).map((e) => "
                                          "[new Date(e.start_time).getTime(), e.price_per_kwh]);"}],
            "grid_options": {"columns": "full", "rows": "auto"}}, column_span=2),
        section(heading("Right now", "mdi:home-lightning-bolt"),
                tile("sensor.house_power_usage", "House uses", 6, "mdi:home-lightning-bolt", "blue"),
                tile("sensor.total_solar", "Solar gives", 6, "mdi:solar-power-variant", "amber"),
                tile("sensor.marstek_venus_modbus_battery_soc", "Home battery", 12, "mdi:home-battery", "green",
                     features=[{"type": "bar-gauge", "min": 0, "max": 100}]),
                tile("sensor.blue_thunder_battery", "Car", 12, "mdi:car-electric", "blue",
                     features=[{"type": "bar-gauge", "min": 0, "max": 100}]),
                tile("binary_sensor.blue_thunder_charger", "Cable", 6, "mdi:ev-plug-type2"),
                tile("input_boolean.blue_thunder_smart_charging_enabled", "Smart charging", 6, "mdi:brain"),
                shortcut("Battery details", "mdi:battery-charging", go("/venus-battery")),
                shortcut("Energy history", "mdi:chart-bar", go("/energy"))),
    ],
}


# ---------- views kept as they are today ----------
def kept_views():
    data = json.loads(Path(sys.argv[1]).read_text() if len(sys.argv) > 1 else SNAPSHOT.read_text())
    config = data.get("data", data).get("config", data.get("config"))
    views = {v["path"]: copy.deepcopy(v) for v in config["views"]}
    out = []
    for path in ("cameras", "olivier"):
        view = views[path]
        view.pop("theme", None)
        out.append(view)
    return out


if __name__ == "__main__":
    config = {"views": [home, rooms, heating, energy, *kept_views()]}
    (HERE / "casa_next.json").write_text(json.dumps(config, indent=1, ensure_ascii=False) + "\n")
    print("views:", [v["title"] for v in config["views"]])
