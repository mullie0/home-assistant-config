// Casa X: the house as a live 3D model (Dec 2026). Loaded as an inline dashboard resource.
// Source of truth: dashboards/casa-x/ in home-assistant-config. Ground and first floor follow the scans of 30 Dec 2026; the attic, garden and battery place are made up.
const THREE_URLS = ['https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js', 'https://unpkg.com/three@0.170.0/build/three.module.min.js'];
const THREE_SRI = 'sha384-IDC7sAMAIMB/TZ6dgKKPPAKZ2bXXXP8+FBMBC8cU319eBhKITx+PaalhfDkDNH28';
const LAT = 52.28, LON = 5.17, DAY = 864e5, REPLAY_S = 45;

// f: floor (3 = outside). p: outline in plan metres (x right, y towards the garden, as in floor-plan/*.json); m: the main rectangle of an odd shape.
// The scene is the plan turned half a turn, so the street is in front (+z). b: x0, z0, x1, z1 in the scene, for what isn't scanned.
// l: lights, t: temperature source, a: areas whose signals light up here
const ROOMS = {
  living: { n: 'Living room', f: 0, p: [[-.75, -6.2], [3.05, -6.2], [3.05, -1.3], [-.75, -1.3]], l: ['light.lights_living_ceiling_helper', 'light.light_living_wall1up_light', 'light.wall_light_2_light'], t: 'sensor.thermometer_living_temperature', a: ['living_area'] },
  dining: { n: 'Dining', f: 0, p: [[-3.08, 2.95], [3.76, 2.95], [3.76, 5.75], [-3.08, 5.75]], l: ['light.silicon_labs_ezsp_lights_dinning_ceiling', 'light.dining_table_light'] },
  kitchen: { n: 'Kitchen', f: 0, p: [[-.77, -1.3], [3.05, -1.3], [3.05, 2.95], [-.77, 2.95]], l: ['light.lights_kitchen_ceiling_helper'] },
  play: { n: 'Playroom', f: 0, p: [[-3.08, .4], [-.9, .4], [-.9, 2.95], [-3.08, 2.95]], l: ['light.light_playroom_ceiling_light'] },
  hall: { n: 'Hall', f: 0, p: [[-3, -6.2], [-.9, -6.2], [-.9, -1.3], [-3, -1.3]], m: [-1.95, -6.2, -.9, -1.3], at: [-1.95, -5.45], l: ['light.lights_hallway'], a: ['hallway'] },
  toilet: { n: 'Toilet', f: 0, p: [[-3, -4.36], [-2.05, -4.36], [-2.05, -3.38], [-3, -3.38]], l: ['light.philips_929003045001_01_light'], a: ['toilet'] },
  closet: { n: 'Technical closet', f: 0, p: [[-3, -1.2], [-1, -1.2], [-1, .28], [-3, .28]], l: ['light.light_closet_light'], t: 'sensor.motion_technical_closet_temperature', a: ['technical_closet'] },
  bed: { n: 'Bedroom', f: 1, p: [[-.75, -5.95], [2.97, -5.95], [2.97, -1.7], [0, -1.7], [0, -2], [-.72, -2.4], [-.8, -2.4], [-.8, -3.28], [-.4, -3.28], [-.4, -5.25], [-.75, -5.25]], m: [-.4, -5.95, 2.97, -1.7], l: ['light.master_bedroom_spots'], t: 'climate.bedroom1', a: ['bedroom', 'bedroom_2'] },
  bath: { n: 'Bathroom', f: 1, p: [[-2.97, -5.95], [-.87, -5.95], [-.87, -5.17], [-.5, -5.17], [-.5, -3.38], [-2.97, -3.38]], l: ['light.lights_bathroom_ceiling_helper'], t: 'climate.bathroom', a: ['bathroom'] },
  lili: { n: 'Lili', f: 1, p: [[-.7, -1.5], [.1, -1.57], [2.97, -1.57], [2.95, 2.7], [.05, 2.66], [.05, -.55], [-.7, -.55]], m: [.05, -1.57, 2.95, 2.7], l: ['light.light_lili_light'], t: 'climate.bedroom2', a: ['bedroom_lili'] },
  landing: { n: 'Landing', f: 1, p: [[-2, -3.25], [-.8, -3.25], [-.8, -1.5], [-.7, -1.5], [-.7, -.58], [-2, -.58]], l: ['light.lights_overloop'] },
  isa: { n: 'Isa', f: 1, p: [[-2.97, -.48], [-.05, -.48], [-.05, 2.66], [-2.97, 2.66]], l: ['light.ikea_of_sweden_jetstrom_3030_ceiling_light'], t: 'climate.bedroom3', a: ['bedroom3'] },
  office: { n: 'Office', f: 2, p: [[-3, -.48], [-.2, -.48], [-.2, 1.62], [-3, 1.62]], l: ['light.office_desk_lamp', 'light.office_standing_lamp'], t: 'sensor.temperature_office_temperature', a: ['office'] },
  big: { n: 'Attic', f: 2, p: [[.05, -4.79], [2.05, -4.79], [2.05, -4.3], [2.68, -4.3], [2.68, 1.3], [2.05, 1.3], [2.05, 1.77], [-.1, 1.77], [-.1, -1.57], [.05, -1.57]], m: [.05, -4.3, 2.68, 1.3], l: [] },
  top: { n: 'Attic landing', f: 2, p: [[-2.05, -1.52], [-.2, -1.52], [-.2, -.56], [-2.05, -.56]], l: [] },
  tech: { n: 'Washing room', f: 2, p: [[-3, -4.95], [-.03, -4.95], [-.03, -1.62], [-3, -1.62]], l: [], t: 'sensor.heat_pump_v2_technical_room_temperature', a: ['heatpump', 'washing_room'] },
  deck: { n: 'Terrace', f: 3, out: 1, b: [-3.7, -9.6, 3, -6], l: ['light.outside_decklights_light'] },
  garden: { n: 'Garden', f: 3, out: 1, b: [-3.5, -21.2, 2.9, -9.6], l: ['light.garden_lights'], a: ['outside'] },
  garage: { n: 'Garage', f: 3, out: 1, b: [-7.4, -21, -3.6, -14], l: ['light.light_garage_outside_light'], a: ['car'] },
};
for (const r of Object.values(ROOMS)) if (r.p) { const x = r.p.map(q => q[0]), y = r.p.map(q => q[1]), m = r.m || [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; r.b = [-m[2], -m[3], -m[0], -m[1]]; }
// inner walls in plan metres, per room that lights them: x0, y0, x1, y1. Gaps are doors
const WALLS = {
  living: [[-.83, -6.2, -.83, -2.27]], kitchen: [[-.86, -1.35, -.86, 2.95], [2.6, 2.95, 3.05, 2.95]], hall: [[-2.07, -2.4, -2.07, -1.3], [-2.84, -6.2, -2.84, -5.25, .32]],
  toilet: [[-3, -4.43, -1.95, -4.43], [-3, -3.31, -1.95, -3.31], [-2, -3.56, -2, -3.31]], closet: [[-3, -1.25, -1.94, -1.25], [-3, .34, -.9, .34]],
  bath: [[-.81, -5.95, -.81, -5.2], [-.87, -5.21, -.4, -5.21], [-.45, -5.2, -.45, -3.3], [-3, -3.31, -1.84, -3.31], [-1.12, -3.31, -.45, -3.31]],
  bed: [[0, -1.63, 3, -1.63]], isa: [[-3, -.53, -1.82, -.53], [-.94, -.53, 0, -.53]], lili: [[0, -.55, 0, 2.7]],
  office: [[-3, -.52, -1.75, -.52], [-.88, -.52, -.13, -.52]], tech: [[-3, -1.57, -1.8, -1.57], [-.95, -1.57, .01, -1.57], [.01, -4.95, .01, -1.57]], big: [[-.15, -.6, -.15, 1.77], [-.15, -1.57, -.15, -1.45]],
};
// windows in plan metres: floor, x0, y0, x1, y1, for a door its height (else 0), then bottom and top. From the construction drawings and the scans. casa-x-pro.js uses the order: 1 garden door, 5 living room street window, 6 front door
const WINDOWS = [[0, -3, 5.85, -.32, 5.85, 0, 1.03, 2.15], [0, -.08, 5.85, .84, 5.85], [0, 3.14, -5.35, 3.14, -4, 0, .8, 2.2], [0, 3.14, .8, 3.14, 2.2, 0, .8, 2.2], [0, -1.55, -6.3, -.95, -6.3, 0, .52, 2.12], [0, -.35, -6.3, 2.8, -6.3, 0, .52, 2.12], [0, -2.6, -6.3, -1.62, -6.3, 2.1],
  [1, -1.7, -6.3, -.92, -6.3, 0, .85, 2.25], [1, -.75, -6.3, 1.76, -6.3, 0, .85, 2.25], [1, 3.14, -5.2, 3.14, -4.22, 2.2], [1, -2.92, 2.8, -1.23, 2.8], [1, .12, 2.8, 1.81, 2.8], [0, 1.1, 5.85, 3.7, 5.85, 0, .03, 2.15]];
// Sonos per room: entity, spot in plan metres (x, y, height it stands on), size (x, y, height). The names of these entities in Home Assistant don't match their rooms. The exact spots are a guess
const SONOS = { living: ['media_player.sonos_living', -.5, -4.3, .42, .13, 1.15, .1], kitchen: ['media_player.kitchen', 1.6, -.8, .96, .2, .2, .32], play: ['media_player.sonos_move', -2.85, 1.3, 1.05, .22, .22, .4], bath: ['media_player.bedroom', -.65, -4.6, .9, .2, .2, .32], bed: ['media_player.dining_room', -.2, -3.35, .5, .2, .2, .32] };
// side by side: name, bounds in plan metres (x0, y0, x1, y1) and scale of each floor. Laid out like the floor plans: street at the top
const TILES = [['Ground floor', -3.14, -6.3, 4.4, 5.85, 1], ['First floor', -3.14, -6.3, 3.14, 2.8, 1], ['Attic', -3.05, -6.2, 3.05, 2.75, 1], ['Outside', -3.4, 6, 7.6, 21.4, .52]];
const P = { solar: 'sensor.total_solar', net: 'sensor.net_power', bat: 'sensor.marstek_venus_modbus_battery_power', soc: 'sensor.marstek_venus_modbus_battery_soc', car: 'sensor.tesla_wall_connector_total_power', carsoc: 'sensor.blue_thunder_battery', hp: 'sensor.hp_power_total', dhw: 'sensor.hp_power_dhw_heating', cool: 'sensor.hp_power_cooling', down: 'sensor.ucg_ultra_port_5_rx', up: 'sensor.ucg_ultra_port_5_tx',
  top: 'sensor.roof_top_power', bottom: 'sensor.roof_bottom_power', inv1: 'sensor.inverter_1_power', inv2: 'sensor.inverter_2_power' }; // down and up: internet port of the router, Mbit/s
// every solar panel by its inverter input. Rows on the house roof: bottom, top. On the garage: pairs of one facing east and one facing west,
// told apart by their power in June 2026 (morning or afternoon). The order of the rows and within a row is a guess
const CH = (n, c) => Array.from({ length: c }, (_, i) => `sensor.${n}_ch${i + 1}_power`), ROOF = [...CH('roof_bottom', 4), ...CH('roof_top', 4)], SHED = ['1_ch2', '1_ch1', '2_ch3', '2_ch1', '2_ch4', '2_ch2'].map(c => `sensor.inverter_${c}_power`);
const SHOW = ['light.lights_living_ceiling_helper', 'light.silicon_labs_ezsp_lights_dinning_ceiling', 'light.dining_table_light', 'light.light_playroom_ceiling_light', 'light.light_living_wall1up_light'];
const SWATCH = { Warm: [255, 170, 87], Red: [255, 30, 20], Orange: [255, 110, 0], Green: [30, 255, 60], Blue: [30, 60, 255], Purple: [160, 30, 255], Pink: [255, 40, 140] };
const LIGHTS = Object.values(ROOMS).flatMap(r => r.l);
const bad = s => !s || ['unavailable', 'unknown'].includes(s.state);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
const hm = d => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const wait = ms => new Promise(r => setTimeout(r, ms));
const watts = w => Math.abs(w) >= 1000 ? (Math.abs(w) / 1000).toFixed(1) + ' kW' : Math.round(Math.abs(w)) + ' W';
const mbit = m => m < 10 ? m.toFixed(1) : String(Math.round(m));

// the weather as numbers from 0 to 1. Open the page with ?weather=snowy (or any other state) to try one
const SKY = 'weather.forecast_home', WX = { 'clear-night': 'Clear', sunny: 'Sunny', partlycloudy: 'Partly cloudy', cloudy: 'Cloudy', fog: 'Fog', rainy: 'Rain', pouring: 'Heavy rain', snowy: 'Snow', 'snowy-rainy': 'Sleet', hail: 'Hail', lightning: 'Thunder', 'lightning-rainy': 'Thunder and rain', windy: 'Windy', 'windy-variant': 'Windy and cloudy', exceptional: 'Extreme weather' };
function skyOf(st) {
  const force = new URLSearchParams(location.search).get('weather'), w = force || st?.state || '', a = st?.attributes || {};
  const rain = { rainy: .5, pouring: 1, 'lightning-rainy': .9, 'snowy-rainy': .35, hail: .6 }[w] || 0, snow = { snowy: 1, 'snowy-rainy': .5 }[w] || 0;
  let cloud = { sunny: 0, 'clear-night': 0, partlycloudy: .45, windy: .35 }[w] ?? (w && !['unavailable', 'unknown'].includes(w) ? 1 : 0); if (!force && a.cloud_coverage != null) cloud = a.cloud_coverage / 100;
  if (rain || snow) cloud = Math.max(cloud, .85);
  const ms = (a.wind_speed || 0) * ({ 'm/s': 3.6, mph: 1.609, kn: 1.852 }[a.wind_speed_unit] || 1), kmh = force?.startsWith('windy') ? Math.max(55, ms) : ms, from = (parseFloat(a.wind_bearing) || 0) * Math.PI / 180;
  return { w, cloud, rain, snow, fog: w === 'fog' ? 1 : rain * .22 + snow * .3, storm: /lightning/.test(w) ? 1 : 0, wx: Math.sin(from) * Math.min(1, kmh / 60), wz: -Math.cos(from) * Math.min(1, kmh / 60), kmh, from: a.wind_bearing, temp: a.temperature };
}
function sunAt(ms) { // elevation and azimuth in radians
  const r = Math.PI / 180, d = ms / DAY - 10957.5, g = (357.529 + .98560028 * d) * r;
  const q = 280.459 + .98564736 * d, l = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * r, e = 23.439 * r;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l));
  const h = (280.46062 + 360.98564737 * d + LON) * r - ra, la = LAT * r;
  return { el: Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(h)), az: Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(la) - Math.tan(dec) * Math.cos(la)) + .139 }; // the garden looks 8 degrees east of south
}
async function loadThree() {
  let err;
  for (const u of THREE_URLS) try {
    const r = await fetch(u, { integrity: THREE_SRI, mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!r.ok) throw new Error(r.status);
    const b = URL.createObjectURL(new Blob([await r.text()], { type: 'text/javascript' }));
    try { return await import(b); } finally { URL.revokeObjectURL(b); }
  } catch (e) { err = e; }
  throw err;
}

const CSS = `
:host{display:block}*{box-sizing:border-box;margin:0;-webkit-tap-highlight-color:transparent}
.app{position:fixed;inset:0;z-index:6;overflow:hidden;background:#070b18;color:#fff7ea;font-family:Figtree,ui-rounded,"SF Pro Rounded",system-ui,Roboto,sans-serif;line-height:1.25;user-select:none;-webkit-user-select:none;touch-action:none}
canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;padding:0}
:focus-visible{outline:3px solid #ffc56b;outline-offset:2px}
.lab{position:absolute;left:0;top:0;pointer-events:none;white-space:nowrap;text-align:center;font-size:14px;text-shadow:0 0 3px #000b,0 1px 8px #000d;will-change:transform;opacity:0;transition:opacity .4s}
.lab b{display:block;font-size:18px;font-weight:650;font-variant-numeric:tabular-nums}.lab.r{font-size:13px;font-weight:600}.lab.r b{display:inline;font-size:13px;font-weight:500;opacity:.8}
.lab.f{font-size:17px;font-weight:650;white-space:nowrap}.side .lab.r{pointer-events:auto;cursor:pointer;white-space:normal;width:min-content;min-width:44px;padding:7px 9px;line-height:1.15;background:#0a1024b0;border-radius:12px;text-shadow:none}.side .lab.r b{display:block}.side .pw{pointer-events:auto;cursor:pointer;white-space:normal;width:min-content;font-size:13px;line-height:1.15;padding:7px 9px;background:#0a1024b0;border-radius:12px;text-shadow:none}.side .pw b{font-size:14px;white-space:nowrap}@media(max-width:600px){.side .lab.r{font-size:11px;padding:5px 6px;min-width:36px}.side .lab.r b{font-size:11px}.lab.f{font-size:14px}.side .pw,.side .pw b{font-size:11px}}.lab.power b{color:#ffd071}.lab.net b{color:#6fe0ff}
.lab.snd{pointer-events:auto;cursor:pointer;display:none;width:60px}.lab.snd.on{display:block}.lab.snd i{display:grid;place-items:center;height:60px;border-radius:12px;background:#3b2a66 center/cover;font:600 28px/1 system-ui;box-shadow:0 4px 18px #000a,0 0 22px #b388ff90;animation:beat 1s ease-in-out infinite}.lab.snd span,.lab.snd b{display:none}@keyframes beat{50%{transform:scale(1.07)}}@media(max-width:600px){.lab.snd{width:44px}.lab.snd i{height:44px;border-radius:9px}}.side .lab.snd{width:38px}.side .lab.snd i{height:38px;border-radius:9px;font-size:20px}@media(prefers-reduced-motion:reduce){.lab.snd i{animation:none}}
.top{position:absolute;left:0;right:0;top:0;padding:calc(16px + env(safe-area-inset-top,0px)) 20px 40px;background:linear-gradient(#0a10248c,#0a102400);display:flex;align-items:flex-start;gap:16px;pointer-events:none;text-shadow:0 1px 10px #0009}
.top button{pointer-events:auto;width:48px;height:48px;border-radius:24px;background:#0a1024a8;display:grid;place-items:center;flex:none}
.clock{font-size:44px;font-weight:650;letter-spacing:-.02em;line-height:1;font-variant-numeric:tabular-nums}.say{font-size:17px;margin-top:6px;max-width:34ch;min-height:1.3em}
.wx{font-size:14px;opacity:.85;margin-top:4px;max-width:36ch}.sig{margin-left:auto;text-align:right;font-size:14px}.sig b{display:block;font-size:24px;font-weight:650;font-variant-numeric:tabular-nums}
.bar{position:absolute;left:0;right:0;bottom:0;padding:0 16px calc(18px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;align-items:center;gap:12px;pointer-events:none}
.btns{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}.btns button,.card button{pointer-events:auto;min-height:52px;padding:0 22px;border-radius:26px;background:#0a1024c7;font-size:17px;font-weight:600}
.btns .on,.card .go{background:#ffc56b;color:#2b1700}
.time{pointer-events:auto;width:min(720px,94vw);display:none}.time.on{display:block}.time input{width:100%;height:36px;accent-color:#ffc56b;touch-action:none}
.card{pointer-events:auto;display:none;background:#0a1024eb;border-radius:26px;padding:18px 20px;width:min(560px,94vw)}.card.on{display:block}
.card h2{font-size:22px;font-weight:650}.card p{font-size:16px;margin:4px 0 14px;opacity:.85}.card .rw{display:flex;gap:10px;flex-wrap:wrap}.card .rw+.rw{margin-top:12px}
.card .rw button{background:#ffffff1f}.card .rw .go{background:#ffc56b}.card .sw{width:48px;min-height:48px;padding:0;border-radius:50%}
.msg{position:absolute;inset:0;display:grid;place-items:center;font-size:20px;text-align:center;padding:30px;transition:opacity .8s;pointer-events:none}
@media(max-width:600px){.clock{font-size:34px}.say{font-size:15px}.btns button{padding:0 16px;font-size:15px;min-height:48px}.lab{font-size:12px}.lab b{font-size:15px}}
`;

class CasaX extends HTMLElement {
  static house = { ROOMS, WINDOWS, SONOS, TILES, P, ROOF, SHED, SKY, skyOf, sunAt }; // casa-x-pro.js draws the same house
  setConfig(c) { this.cfg = c || {}; }
  getCardSize() { return 12; }
  set hass(h) {
    const old = this._h; this._h = h;
    if (old && old.states !== h.states && this.three) this.signals(old.states, h.states);
  }
  connectedCallback() {
    if (!this.shadowRoot) this.build();
    this.alive = true; this.start();
    // opened from the kitchen board: go back to it after three minutes without a touch, also when the 3D part didn't load
    this.board = new URLSearchParams(location.search).get('from') === 'board'; this.used = Date.now();
    if (this.board) { this.idle = setInterval(() => this.rest(), 5000); this.onSee = () => document.hidden || this.rest(); document.addEventListener('visibilitychange', this.onSee); }
  }
  rest() { if (this.alive && Date.now() - this.used > 180000) this.toBoard(); }
  async toBoard() { // this loads a new page, so first let a running light show put the lights back
    this.stopShow = true; while (this.showing) await wait(200);
    location.replace('/local/familyboard/index.html');
  }
  disconnectedCallback() {
    clearInterval(this.idle); document.removeEventListener('visibilitychange', this.onSee);
    this.alive = false; cancelAnimationFrame(this.raf); this.stopShow = true;
    this.ro?.disconnect(); this.three?.renderer.dispose(); this.three?.renderer.forceContextLoss(); this.three = null;
    this.$('canvas')?.remove();
  }
  $(q) { return this.shadowRoot.querySelector(q); }
  build() {
    this.attachShadow({ mode: 'open' }).innerHTML = `<style>${CSS}</style><div class="app"><div class="labs"></div>
<div class="top"><button data-a="exit" aria-label="Back"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><div><div class="clock"></div><div class="say"></div><div class="wx"></div></div><div class="sig"><b>0</b>signals from the house<br>since you opened this</div></div>
<div class="bar"><div class="card"></div><div class="time"><input type="range" min="0" max="1000" value="0" aria-label="Time in the last 24 hours"></div>
<div class="btns"><button data-a="open">Open the house</button><button data-a="side">Floors side by side</button><button data-a="replay">Relive the last 24 hours</button><button data-a="show">Light show</button></div></div><div class="msg">Building your house…</div></div>`;
    const app = this.$('.app');
    app.addEventListener('click', e => { const b = e.composedPath().find(x => x.dataset?.a); if (b) this.act(b.dataset.a, b.dataset.v); });
    app.addEventListener('pointerdown', () => { this.used = Date.now(); }, true);
    const s = this.$('input');
    s.addEventListener('input', () => { this.playing = false; this.T = this.t0 + s.value / 1000 * DAY; });
    s.addEventListener('change', () => { this.playing = true; });
    this.sig = 0; this.e = 0; this.eTo = 0; this.s = 0; this.sTo = 0; this.pan = [0, 0]; this.T = null;
  }
  async start() {
    try { this.T3 ||= await loadThree(); } catch (e) { this.$('.msg').textContent = 'The 3D part could not be loaded. It needs the internet once.'; return; }
    if (!this.alive || this.three) return;
    try { this.scene3(); } catch (e) { console.error(e); this.$('.msg').textContent = 'This screen cannot show 3D.'; return; }
    this.$('.msg').style.opacity = 0;
    this.born = performance.now(); this.last = this.born;
    const loop = t => { if (!this.alive) return; this.raf = requestAnimationFrame(loop); try { this.frame(t); } catch (e) { cancelAnimationFrame(this.raf); const m = this.$('.msg'); m.textContent = 'Casa X ran into an error: ' + e.message; m.style.opacity = 1; throw e; } };
    this.raf = requestAnimationFrame(loop);
  }

  // ---------- state: live, or as it was at time T ----------
  st(id) {
    if (this.T == null) return this._h?.states[id];
    const a = this.hist?.[id]; if (!a?.length) return undefined;
    let lo = 0, hi = a.length - 1;
    if (a[0].t > this.T) return undefined;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; a[m].t <= this.T ? lo = m : hi = m - 1; }
    return a[lo].end < this.T ? undefined : a[lo];
  }
  num(id) {
    const s = this.st(id); if (bad(s)) return null;
    const v = parseFloat(s.state); if (isNaN(v)) return null;
    return this._h.states[id]?.attributes.unit_of_measurement === 'kW' ? v * 1000 : v;
  }
  lightOf(r) {
    let c = [0, 0, 0], n = 0;
    for (const id of r.l) {
      const s = this.st(id); if (s?.state !== 'on') continue;
      const a = s.attributes || {}, k = .35 + .65 * (a.brightness ?? 255) / 255, q = a.rgb_color || [255, 170, 90];
      const sat = (Math.max(...q) - Math.min(...q)) / 255, white = a.color_mode === 'color_temp' || !a.rgb_color ? .3 : .06 * (1 - sat);
      q.forEach((v, i) => c[i] += (v / 255 * (1 - white) + white) * k); n++;
    }
    return n ? c.map(v => v / Math.sqrt(n) * (n > 1 ? .8 : 1)) : c;
  }
  async loadHistory() {
    const now = Date.now(), t0 = now - DAY, ws = m => this._h.callWS(m), o = {};
    const ids = [...LIGHTS, SKY].filter(i => this._h.states[i]), pw = [...Object.values(P), ...ROOF, ...SHED];
    const [h, s] = await Promise.all([
      ws({ type: 'history/history_during_period', start_time: new Date(t0).toISOString(), end_time: new Date(now).toISOString(), entity_ids: ids, minimal_response: false, no_attributes: false, significant_changes_only: false }),
      ws({ type: 'recorder/statistics_during_period', start_time: new Date(t0).toISOString(), statistic_ids: pw, period: '5minute', types: ['mean'] }).catch(() => ({}))]);
    for (const id in h) o[id] = h[id].map(x => ({ t: (x.lc ?? x.lu) * 1000 && (x.lu ?? x.lc) * 1000, state: x.s, attributes: x.a || {} }));
    for (const id in s) o[id] = s[id].filter(x => x.mean != null).map(x => ({ t: +new Date(x.start), end: +new Date(x.start) + 9e5, state: String(x.mean) }));
    const ev = [];
    for (const r of Object.values(ROOMS)) for (const id of r.l) (o[id] || []).forEach((x, i, a) => { if (i && ['on', 'off'].includes(x.state) && ['on', 'off'].includes(a[i - 1].state) && x.state !== a[i - 1].state) ev.push({ t: x.t, r, s: x.state }); });
    this.events = ev.sort((a, b) => a.t - b.t); this.hist = o; this.t0 = t0; this.t1 = now;
  }

  // ---------- building the scene ----------
  scene3() {
    const T = this.T3; T.ColorManagement.enabled = false;
    const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = T.LinearSRGBColorSpace;
    this.$('.app').prepend(renderer.domElement);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .5, 400);
    const G = this.G = { amb: { value: new T.Color() }, sunC: { value: new T.Color() }, sunD: { value: new T.Vector3(0, 1, 0) }, time: { value: 0 }, sMap: { value: null }, sM: { value: new T.Matrix4() }, sOn: { value: 0 }, fogC: { value: new T.Color() }, fogK: { value: 0 }, fogN: { value: 20 }, wet: { value: 0 }, white: { value: 0 }, blow: { value: new T.Vector3() }, gL: { value: new T.Color(0, 0, 0) }, gP: { value: new T.Vector3(-3.5, 1.75, -15.4) } };
    this.three = { renderer, scene, cam, rooms: {}, floors: [], flows: [], sparks: [] };
    const V = `varying vec3 p,n,c,sc;varying float d;attribute vec3 color;uniform mat4 sM;uniform float time,open;uniform vec3 blow;
void main(){p=position;n=normal;c=color;vec4 w=modelMatrix*vec4(position,1.);if(open>1.5){float h=max(0.,p.y-.6);w.xz+=blow.xz*h*(.05+.05*sin(time*(1.6+blow.y*2.)+p.x*.6+p.z*.4));}
sc=(sM*vec4(w.xyz+mat3(modelMatrix)*normal*.07,1.)).xyz;vec4 m=viewMatrix*w;d=-m.z;gl_Position=projectionMatrix*m;}`;
    const F = `varying vec3 p,n,c,sc;varying float d;uniform vec3 amb,sunC,sunD,L,A,B,fogC,gL,gP;uniform float pulse,hi,sOn,fogK,fogN,wet,white,open;uniform highp sampler2D sMap;
float tap(vec2 o){return step(sc.z-.0014,texture2D(sMap,sc.xy+o/2048.).r);}
float lit(){if(sOn<.01||sc.x<0.||sc.y<0.||sc.x>1.||sc.y>1.||sc.z>1.)return 1.;return mix(1.,(tap(vec2(-.7,-.4))+tap(vec2(.4,-.7))+tap(vec2(.7,.4))+tap(vec2(-.4,.7)))*.25,sOn);}
void main(){vec3 N=normalize(n),v=vec3(0);vec3 q=A-p;float s=dot(q,q);v+=L*(.35+.65*max(dot(N,normalize(q)),0.))*5.5/(2.2+s);
q=B-p;s=dot(q,q);v+=L*(.35+.65*max(dot(N,normalize(q)),0.))*5.5/(2.2+s);
v+=amb*(.72+.28*N.y)+sunC*max(dot(N,sunD),0.)*lit()+vec3(1.,.72,.35)*(pulse*.35+hi*.18);
if(open>.5&&p.x>-3.65){vec3 g=gP-p;float s2=dot(g,g);v+=gL*(.12+.88*max(dot(N,normalize(g)),0.))*10./(2.+s2);} // the lamp on the garage wall shines into the garden
vec3 b=c;if(open>.5)b=mix(c*(1.-.3*wet),vec3(1.7,1.78,1.9),white*smoothstep(.25,.7,N.y));
vec3 o=1.-exp(-b*v*1.7);o=mix(o,fogC,(1.-exp(-max(0.,d-fogN)*fogK))*.92);gl_FragColor=vec4(o,1.);}`;
    const mat = u => new T.ShaderMaterial({ vertexShader: V, fragmentShader: F, uniforms: { ...G, L: { value: new T.Color(0, 0, 0) }, A: { value: new T.Vector3(0, -99, 0) }, B: { value: new T.Vector3(0, -99, 0) }, pulse: { value: 0 }, hi: { value: 0 }, open: { value: 0 }, ...u } });
    const solid = parts => { // many small shapes in one mesh, so the tablet draws each room in one go
      const pos = [], nor = [], col = [], c = new T.Color(), m = new T.Matrix4(), nm = new T.Matrix3(), v = new T.Vector3();
      for (const [g, x, y, z, hex, ry = 0, rz = 0] of parts) {
        const q = g.index ? g.toNonIndexed() : g; c.set(hex);
        m.makeRotationFromEuler(new T.Euler(0, ry, rz)).setPosition(x, y, z); nm.getNormalMatrix(m);
        for (let i = 0; i < q.attributes.position.count; i++) {
          v.fromBufferAttribute(q.attributes.position, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
          v.fromBufferAttribute(q.attributes.normal, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      return g;
    };
    const box = (w, h, d, x, y, z, c, ry, rz) => [new T.BoxGeometry(w, h, d), x, y, z, c, ry, rz], cyl = (r, h, x, y, z, c, r2 = r) => [new T.CylinderGeometry(r2, r, h, 14), x, y, z, c], ball = (r, x, y, z, c) => [new T.IcosahedronGeometry(r, 1), x, y, z, c];
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const cx = cv.getContext('2d'), gr = cx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, '#fff'); gr.addColorStop(.18, '#ffffff90'); gr.addColorStop(.5, '#ffffff22'); gr.addColorStop(1, '#fff0'); cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128);
    const glow = this.glow = new T.CanvasTexture(cv);
    const spr = (s, c = '#fff', o = 1) => { const x = new T.Sprite(new T.SpriteMaterial({ map: glow, color: c, opacity: o, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); x.scale.setScalar(s); return x; };

    // sky, stars, sun and moon
    const sky = new T.Mesh(new T.SphereGeometry(180, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, h: { value: new T.Color() }, s: G.sunD }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 a,b,h,s;void main(){vec3 q=normalize(p);float y=clamp(q.y,0.,1.);vec3 c=mix(b,a,pow(y,.55));c+=h*exp(-y*6.)*(.35+.65*pow(max(dot(normalize(vec3(q.x,.0001,q.z)),normalize(vec3(s.x,.0001,s.z)))*.5+.5,0.),3.));gl_FragColor=vec4(c,1.);}' }));
    scene.add(sky);
    const sp = []; for (let i = 0; i < 700; i++) { const a = Math.random() * 6.283, y = Math.random() ** 1.3, r = Math.sqrt(1 - y * y); sp.push(r * Math.cos(a) * 170, y * 170 + 2, r * Math.sin(a) * 170); }
    const stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(sp, 3)), new T.PointsMaterial({ size: 1.7, sizeAttenuation: false, color: '#dfe8ff', transparent: true, depthWrite: false }));
    const sun = spr(46, '#ffd08a'), moon = spr(13, '#cfdcff'); scene.add(stars, sun, moon);

    // land
    const world = new T.Group(); scene.add(world);
    const land = [[new T.CylinderGeometry(21, 19.5, 1.2, 56), 0, -.72, -1, '#5d8a4c'], box(34, .06, 4.4, 0, -.1, 11.3, '#59606c'), box(3, .07, 5.6, -5.5, -.09, 6.4, '#8d8a86'), box(1.4, .07, 2.9, 2.1, -.09, 7.8, '#a39a8c')];
    for (const [x, z, s] of [[-13, -8.5, 1], [-15.5, -1.5, 1], [-12.5, 3.6, .8], [9.5, -10, 1.2], [13.5, -5, 1.4], [13.6, 5.4, .9], [-11.5, -14.5, .9], [6.9, -14.2, 1.1], [-16.5, 3.4, .8]]) land.push(cyl(.16 * s, 1.6 * s, x, .6 * s, z, '#6b4b36'), ball(1.25 * s, x, 2.3 * s, z, '#4f8a55'), ball(.85 * s, x + .6 * s, 3.1 * s, z + .2, '#62a05f'));
    for (let i = -14; i < 15; i += 4) land.push(box(1.5, .07, .16, i, -.06, 11.3, '#d9dce2'));
    const ground = this.three.ground = new T.Group(); world.add(ground); ground.add(new T.Mesh(solid(land), mat({ open: { value: 2 } })));

    // rooms. pb: a box and slab: a flat shape, both in plan metres
    const H = 2.6, floors = [0, 1, 2, 3].map(() => { const g = new T.Group(); world.add(g); return g; });
    const shape = p => new T.Shape(p.map(([x, y]) => new T.Vector2(-x, y))), flat = (p, h) => new T.ExtrudeGeometry(shape(p), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2);
    const slab = (p, h, y, c) => [flat(p, h), 0, y, 0, c], pb = (x, y, w, d, h, c, up = 0) => box(w, h, d, -x - w / 2, up + h / 2, -y - d / 2, c);
    const stairs = c => { // winds up from the hall towards the garden: turn, straight, turn
      const a = [[-2, -3.24], [-2.5, -3.24], [-3, -3.24], [-3, -2.82], [-3, -2.4]], e = [[-3, -1.45], [-3, -1.05], [-3, -.58], [-2.5, -.58], [-2, -.58]], q = [];
      for (let i = 0; i < 4; i++) q.push([[-2, -2.4], a[i], a[i + 1]]);
      for (let i = 0; i < 5; i++) q.push([[-3, -2.4 + i * .19], [-2.08, -2.4 + i * .19], [-2.08, -2.21 + i * .19], [-3, -2.21 + i * .19]]);
      for (let i = 0; i < 4; i++) q.push([[-2, -1.45], e[i], e[i + 1]]);
      return q.map((p, i) => slab(p, .16, .05 + i * .215, c));
    };
    // the children's closets go down like stairs: 180, 120 and 60 cm high, open above the drawers
    const steps = (x, y, c) => [pb(x, y, .57, .59, 1.8, c), pb(x, y + .6, .57, .59, .6, c), pb(x, y + 1.2, .57, .59, .6, c), pb(x, y + .6, .57, .6, .03, '#f5f4f0', 1.2), pb(x, y + 1.17, .57, .03, .6, '#f5f4f0', .6), pb(x + .08, y + .68, .4, .4, .22, '#e9c04c', .6)];
    const furn = {
      living: [pb(-.75, -5.85, .4, 3.1, .42, '#e8e3da'), pb(-.72, -5.05, .07, 1.5, .85, '#15171c', .6), pb(.6, -5.9, 2.3, .8, .44, '#666c74'), pb(2.02, -5.1, .88, .69, .44, '#666c74'), pb(.6, -5.93, 2.3, .13, .66, '#5a6068'), ...[0, 1, 2].map(i => pb(.66 + i * .74, -5.78, .7, .2, .42, '#747b84', .44)), pb(2.58, -3.86, .4, .36, .43, '#f1f0ec')],
      dining: [pb(3.42, 3.75, .33, 1.49, 1.49, '#cfcdc6'), ...[0, 1, 2, 3, 4].map(i => pb(3.36, 3.75 + i * .3625, .1, .04, 1.49, '#f7f6f2')), ...[0, 1, 2, 3, 4].map(i => pb(3.36, 3.75, .1, 1.49, .04, '#f7f6f2', i * .3625)), ...[0, 1].map(i => pb(3.365, 4.15 + i * .725, .04, .325, .325, '#1a1a1d', .765)), pb(3.42, 3.4, .28, .3, .36, '#1a1b1d'), pb(3.12, 3.4, .32, .32, .09, '#26272a'), pb(-2.4, 5.24, 1.985, .42, .94, '#f1efe9'), ...[0, 1, 2, 3, 4, 5].flatMap(i => [.1, .355, .61].map(z => pb(-2.375 + i * .33, 5.21, .28, .04, .215, '#b3a2ec', z))), pb(-3.05, 3.05, .48, .7, .8, '#2f2c2b'), pb(-3.05, 3.03, .5, .74, .04, '#efece4', .8), ...[3.05, 3.6].flatMap(y => [pb(.45, y, .4, .4, .5, '#e4dccf'), pb(1.75, y, .4, .4, .5, '#e4dccf')])],
      kitchen: [...[[-1.29, 1.43, 0, 2.1], [1.32, 1.25, 0, 2.1], [.14, 1.18, 0, .9], [.14, 1.18, 1.96, .14]].map(([y, d, up, h]) => pb(-.77, y, .6, d, h, '#a85f4b', up)), pb(-.77, .14, .16, 1.18, 1.06, '#f3efe6', .9), pb(-.6, .14, .42, 1.18, .03, '#8a8780', .9), pb(-.6, .14, .28, 1.18, .4, '#c9cac8', 1.55), ...[-.46, 1.32].map(y => pb(-.2, y + .01, .05, .58, .58, '#101216', 1.14)), pb(-.77, 2.86, .6, .1, 2.1, '#f1efe9'), ...[.42, .87, 1.33, 1.79].map(z => pb(-.74, 2.57, .5, .29, .04, '#a85f4b', z)), pb(-.77, 2.57, .03, .29, 2.1, '#a85f4b'), pb(.92, -1.1, .64, 3.26, .93, '#cfc6b8'), pb(1.5, -1.1, .39, .62, .93, '#cfc6b8'), pb(1.5, 1.5, .39, .66, .93, '#cfc6b8'), pb(.89, -1.12, 1.04, 3.3, .03, '#a29a90', .93), pb(.97, .44, .52, .75, .01, '#0c0c0e', .96), pb(.97, -.99, .38, .7, .01, '#3a3533', .96), pb(1.425, -.585, .03, .03, .4, '#a5a6a4', .96), pb(1.2, -.585, .25, .03, .03, '#a5a6a4', 1.33), pb(1, 2.18, .6, 1.9, .07, '#b98d5f', .7), pb(1.05, 3.9, .5, .1, .7, '#94703f')],
      play: [...[-2.86, -1.99, -1.12].flatMap(x => [.41, .866].map(y => pb(x, y, .032, .044, 2.26, '#d9b27c'))), ...[.04, .37, .71, 1.11, 1.39, 1.79, 2.2].map(z => pb(-2.83, .41, 1.72, .5, .02, '#d9b27c', z)), // the open pine shelves
        ...[.39, .73, 1.13, 1.41, 1.81, .06].flatMap((z, r) => [0, 1, 2, 3, 4, 5].map(i => pb(-2.81 + (i > 2 ? .87 : 0) + i % 3 * .27, .5, .24, .36, [.24, .28, .17, .26, .3, .24][r] * (.6 + (i * 7 + r * 5) % 4 * .13), ['#d9566b', '#e9c04c', '#5aa6c9', '#efe8da', '#59a869', '#8d7ab8', '#e07a5f'][(i * 3 + r * 5) % 7], z))),
        pb(-3.05, 1.05, .42, .7, 1.05, '#d2a878'), pb(-3.05, 1.78, .34, .72, .92, '#3a3532'), ...[.08, .36, .64].map(z => pb(-2.72, 1.82, .02, .64, .2, '#8f9a8a', z)), ...['#e9c04c', '#d9566b', '#5aa6c9', '#59a869'].map((c, i) => pb(-1.22, 1.1 + i * .38, .28, .34, .42, c)), ball(.2, 2.35, .2, -2.8, '#b9845a')],
      hall: stairs('#c9a77d'), toilet: [pb(-2.95, -4.1, .6, .45, .45, '#f3f5f7')], closet: [pb(-2.95, -.35, .7, .6, 1.7, '#e7ebef'), pb(-1.6, -.25, .5, .5, 1, '#3a4150'), pb(-2.1, -.3, .4, .5, 1.4, '#c4ccd4')],
      bed: [pb(-.33, -5.2, 2.07, 1.92, .52, '#f1f0ec'), pb(-.37, -5.22, .05, 1.96, 1, '#f1f0ec'), pb(.35, -5.22, 1.4, 1.96, .1, '#8f9aa6', .5), pb(-.36, -5.69, .42, .43, .54, '#f1f0ec'), pb(0, -2.32, 2.97, .62, 2.36, '#f1f0ec'), ...[0, 1, 2, 3].map(i => pb(.02 + i * .742, -2.36, .705, .04, 2.28, i < 2 ? '#c3d0d6' : '#e4e8e4', .04))],
      bath: [pb(-2.95, -5.92, 2.05, .75, .58, '#f4f7f9'), pb(-2.97, -4.35, .95, .95, .05, '#9fb6c4', .02), pb(-2.8, -5.05, .55, .45, .45, '#f3f5f7')],
      lili: [pb(1.97, .27, .93, 2.14, .34, '#f4f2ec'), pb(1.99, .32, .88, 2.04, .2, '#ead9ea', .34), pb(1.96, .25, .97, .05, .86, '#f4f2ec'), pb(1.96, 2.38, .97, .05, .86, '#f4f2ec'), pb(2.89, .27, .04, 2.14, .86, '#f4f2ec'), pb(.06, .1, .45, .96, .75, '#f7f5f0'), pb(.06, .12, .03, .92, .72, '#f7f5f0', .75), pb(.08, 1.18, .3, .42, .75, '#f0b8c8'), pb(.12, 2.3, .92, .3, .47, '#f7f5f0'), ...steps(2.41, -1.55, '#b7c0b3'), ball(.22, -.9, .22, -1.6, '#f0d264')],
      isa: [...[-1.06, -.12].flatMap(x => [.56, 2.08, 2.6].map(y => pb(x, y, .05, .05, 1.16, '#dcb983'))), pb(-1.06, .56, .99, 2.09, .12, '#e39a8f', .72), pb(-1.05, .6, .03, 1.5, .4, '#f5f4f0', .7), pb(-.1, .58, .03, 2.05, .4, '#f5f4f0', .7), pb(-1.04, .57, .95, .03, .4, '#f5f4f0', .7), pb(-1.04, 2.6, .95, .03, .4, '#f5f4f0', .7), ...[.23, .45].map(z => pb(-1.05, 2.12, .03, .5, .05, '#dcb983', z)), pb(-.8, -.47, .73, .5, .17, '#f6f5f1', .58), pb(-.8, -.47, .03, .5, .58, '#f6f5f1'), pb(-.1, -.47, .03, .5, .58, '#f6f5f1'), ...steps(-2.97, -.46, '#b7c0b3')],
      landing: [...stairs('#c9a77d'), slab([[-.8, -2.4], [-.72, -2.4], [0, -2], [0, -1.6], [-.8, -1.5]], 1.15, 0, '#e9e2d6')],
      office: [pb(-2.95, -.05, .95, 1.4, .06, '#c9a77d', .7), pb(-2.85, .2, .06, .9, .5, '#1b2130', .85), pb(-1.75, .4, .5, .5, .9, '#4b5568')], big: [pb(.05, -4, .24, 2.4, 1.1, '#e6e0d4')], top: [],
      tech: [cyl(.32, 1.6, .42, .8, 2.9, '#e7ebef'), pb(-.65, -2.45, .62, .83, 1.7, '#d9cdb9'), pb(-1.75, -4.45, .6, .6, .84, '#eceff1'), pb(-1.1, -4.45, .6, .6, .84, '#dfe4e8')],
      deck: [box(2, .07, .9, -.6, .7, -7.4, '#c98f4d'), box(1.7, .64, .06, -.6, .34, -7.4, '#2a2d31'), ...[[-1.3, -8.3, 0], [-.6, -8.35, 0], [.1, -8.3, 0], [-.95, -6.5, Math.PI], [-.2, -6.5, Math.PI], [.8, -7.4, -Math.PI / 2], [-2, -7.4, Math.PI / 2]].flatMap(([x, z, a]) => [box(.5, .06, .5, x, .43, z, '#d9d8d2', a), box(.5, .6, .05, x - Math.sin(a) * .27, .75, z - Math.cos(a) * .27, '#d9d8d2', a)]), cyl(.09, 2.3, 1.7, 1.25, -8.4, '#eceae0'), box(.2, 2, 3, 3.1, 1, -7.4, '#a3806c'), box(.24, .6, 2.8, -3.84, .25, -7.7, '#a3806c')],
      garden: [[2.2, -10.6, .45, '#4f8f55'], [2.2, -14, .7, '#6f7f45'], [.4, -14.9, .4, '#c9c44f'], [2.3, -16.2, .7, '#4f8f55'], [2.3, -18, .6, '#5da061'], [-1.4, -20.4, .55, '#4f8f55'], [-3, -14.4, .4, '#7f8a4e']].map(([x, z, q, c]) => ball(q, x, q * .55, z, c)).concat([cyl(.62, .3, -.55, .02, -12.05, '#a08a7c'), cyl(.46, .32, -.55, .02, -12.05, '#4c3a2c'), cyl(.75, .7, 1.9, .25, -19.6, '#2f6fb0'), cyl(.14, 1.8, 1.3, .8, -14.8, '#6b4b36'), ball(.9, 1.3, 2.2, -14.8, '#9aa05a'), cyl(.13, 1.8, -5.9, .8, -7.75, '#6b4b36'), ball(.9, -5.9, 2.2, -7.75, '#a0714f')]),
      garage: [box(.12, .3, .2, -3.5, 1.75, -15.4, '#22262d'), box(.05, .2, .14, -3.42, 1.72, -15.4, '#fff3d6')],
    };
    for (const [k, r] of Object.entries(ROOMS)) {
      const [x0, z0, x1, z1] = r.b, w = x1 - x0, d = z1 - z0, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, t = .1, wall = r.f === 2 ? .8 : 1.15, wc = '#e9e2d6';
      const parts = [...furn[k]];
      if (k === 'deck') for (let i = 0; i < 84; i++) parts.push(box(w / 14 - .025, .1, .52, x0 + (i % 14 + .5) * w / 14, -.03, z0 + .27 + Math.floor(i / 14) * .533, (i * 7 + (i / 14 | 0)) % 3 ? '#8f8d7d' : '#a19d8b'));
      else if (k === 'garden') parts.push(box(w, .04, d, mx, -.11, mz, '#69994f'), box(.5, 1.8, 12.6, 3.05, .8, -15, '#3f6b3a')); // the hedge on the garden camera
      else if (k === 'garage') parts.push(box(w, .1, d, mx, 0, mz, '#8d929b'), box(.12, 2.3, d, x0, 1.15, mz, wc), box(.12, 2.3, d, x1, 1.15, mz, wc), box(w, 2.3, .12, mx, 1.15, z0, wc), box(w + .3, .14, d + .3, mx, 2.36, mz, '#4d5563'));
      else {
        const c = ['bath', 'toilet'].includes(k) ? '#a9bcc6' : ['tech', 'closet'].includes(k) ? '#a8a9ab' : '#c79f72';
        parts.push(r.p ? slab(r.p, .14, k === 'toilet' ? -.105 : -.12, c) : box(w, .14, d, mx, -.05, mz, c));
        for (const [a, b, e, g, th = t] of WALLS[k] || []) parts.push(box(Math.abs(e - a) || th, wall, Math.abs(g - b) || th, -(a + e) / 2, wall / 2, -(b + g) / 2, wc));
      }
      const u = { A: { value: new T.Vector3(x0 + w * .3, 2.1, z0 + d * .35) }, B: { value: new T.Vector3(x0 + w * .7, 2.1, z0 + d * .65) } };
      if (r.out) u.open = { value: 1 }; const me = new T.Mesh(solid(parts), mat(u)); floors[r.f].add(me);
      const hit = new T.Mesh(new T.BoxGeometry(w, H, d), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); hit.position.set(mx, H / 2, mz); hit.userData.k = k; floors[r.f].add(hit);
      if (k === 'garage') { u.A.value.copy(G.gP.value); u.B.value.copy(G.gP.value); }
      const halos = [u.A, u.B].map(q => { const s = spr(Math.min(w, d) * 1.15 + .8); s.position.copy(q.value); floors[r.f].add(s); return s; });
      this.three.rooms[k] = { me, u: me.material.uniforms, hit, halos, cur: [0, 0, 0], pulse: 0, at: new T.Vector3(mx, 1.4, mz) };
    }

    // glass shell per floor, and the roof with the solar panels
    const line = (g, c, o) => new T.LineSegments(new T.EdgesGeometry(g), new T.LineBasicMaterial({ color: c, transparent: true, opacity: o }));
    const glass = this.glass = new T.MeshBasicMaterial({ color: '#9fc4e6', transparent: true, opacity: .07, depthWrite: false, side: T.DoubleSide });
    this.edge = [];
    const front = [[-3.14, -6.3], [3.14, -6.3]]; // the ground floor sticks out at the garden side
    const shells = [[...front, [3.14, 2.86], [3.85, 2.86], [3.85, 5.85], [-3.14, 5.85]], [...front, [3.14, 2.8], [-3.14, 2.8]]]; shells.forEach((p, i) => { const g = flat(p, H + .2), l = line(g, '#fff0d8', .55); g.translate(0, -.1, 0); l.position.y = -.1; floors[i].add(new T.Mesh(g, glass), l); this.edge.push(l.material); });
    for (const [i, a, b, e, g, h, lo = .85, hi = 2.15] of WINDOWS) { const q = line(new T.PlaneGeometry(Math.hypot(e - a, g - b), h || hi - lo), h ? '#ffc56b' : '#ffffff', .4); q.position.set(-(a + e) / 2, h ? h / 2 : (lo + hi) / 2, -(b + g) / 2); if (a === e) q.rotation.y = Math.PI / 2; floors[i].add(q); this.edge.push(q.material); }
    const roof = this.three.roof = new T.Group(); roof.position.z = 1.75; world.add(roof);
    const rh = 3.3, hd = 4.65, sl = Math.hypot(hd, rh), an = Math.atan2(rh, hd), pr = new T.Shape([[-hd, 0], [hd, 0], [0, rh]].map(q => new T.Vector2(...q)));
    const pg = new T.ExtrudeGeometry(pr, { depth: 6.5, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-3.25, 0, 0);
    const pl = line(pg, '#fff0d8', .6); roof.add(new T.Mesh(pg, glass), pl); this.edge.push(pl.material);
    for (const [x, w, s, f, top, low, wins] of [[.475, 5.05, -1, 3.55, 2.1, .78, [-2.17, -1.5, -.83, 1.32, 1.8, 2.28]], [-1.05, 2, 1, 3.1, 2.3, 1.1, [-.63, 0, .63]]]) { // dormers: the wide one above the garden, the small one above the street
      const b = hd - top / Math.tan(an), g = new T.ExtrudeGeometry(new T.Shape([[f, low], [f, top], [b, top]].map(q => new T.Vector2(...q))), { depth: w, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-w / 2, 0, 0); if (s > 0) g.rotateY(Math.PI); g.translate(x, 0, 0); const l = line(g, '#fff0d8', .6); roof.add(new T.Mesh(g, glass), l); this.edge.push(l.material);
      for (const c of wins) { const q = line(new T.PlaneGeometry(wins.length > 3 && c > 0 ? .42 : .58, .85), '#ffffff', .4); q.position.set(x + c, top - .6, s * (f + .01)); roof.add(q); this.edge.push(q.material); } }
    const pm = new T.ShaderMaterial({ uniforms: G, vertexShader: 'attribute float w;varying vec2 u;varying float x,k;void main(){u=uv;k=w;vec4 p=instanceMatrix*vec4(position,1.);x=p.x;gl_Position=projectionMatrix*modelViewMatrix*p;}', fragmentShader: 'varying vec2 u;varying float x,k;uniform vec3 amb,sunC;uniform float time;void main(){vec2 g=abs(fract(u*vec2(6.,4.))-.5);float l=smoothstep(.44,.5,max(g.x,g.y));float w=pow(.5+.5*sin(x*.9+u.y*2.-time*2.2),8.);vec3 c=vec3(.05,.09,.2)*(1.+amb+sunC)+l*vec3(.16,.22,.34)*(.4+amb.b)+k*(w*vec3(1.,.72,.25)*.85+vec3(.24,.15,.03));gl_FragColor=vec4(c,1.);}' });
    const o = new T.Object3D(), panels = (ids, size, put, to) => { // each panel glows with its own power
      const g = new T.BoxGeometry(...size), w = new T.InstancedBufferAttribute(new Float32Array(ids.length), 1), m = new T.InstancedMesh(g.setAttribute('w', w), pm, ids.length); m.frustumCulled = false;
      ids.forEach((_, n) => { put(n); o.updateMatrix(); m.setMatrixAt(n, o.matrix); }); to.add(m); this.three.panels.push({ ids, w });
    };
    this.three.panels = [];
    panels(ROOF, [1.13, .07, 1.72], n => { const q = n > 3 ? 4.78 : .99; o.position.set(-1.77 + n % 4 * 1.16, q * Math.sin(an) + .1 * Math.cos(an), -(hd - q * Math.cos(an)) - .1 * Math.sin(an)); o.rotation.set(-an, 0, 0); }, roof);
    panels(SHED, [1.13, .07, 1.72], n => { o.position.set(-6.08 + n % 2 * 1.16, 2.66, -15.4 - (n >> 1) * 1.8); o.rotation.set(0, 0, n % 2 ? -.22 : .22); }, floors[3]);

    // heat pump: outside, on the driveway wall between the windows. The fan turns with its power
    const hpAt = [-3.65, .8, 1.6], hpMat = mat(); this.three.hpMat = hpMat; floors[0].add(new T.Mesh(solid([box(.5, 1.4, 1.15, ...hpAt, '#e4e6e8'), box(.55, .1, 1.05, -3.65, .05, 1.6, '#5b6069'), [new T.CylinderGeometry(.47, .47, .04, 28), -3.91, .88, 1.6, '#2a2f38', 0, Math.PI / 2]]), hpMat));
    const fan = this.three.fan = new T.Mesh(solid([box(.04, .84, .15, 0, 0, 0, '#aab2bd'), box(.04, .15, .84, 0, 0, 0, '#aab2bd'), box(.06, .2, .2, 0, 0, 0, '#d5dae0')]), hpMat); fan.position.set(-3.95, .88, 1.6); floors[0].add(fan);
    this.three.hpGlow = spr(3, '#ff7d5c', 0); this.three.hpGlow.position.set(-4, .9, 1.6); floors[0].add(this.three.hpGlow);
    const hh = this.three.hpHit = new T.Mesh(new T.BoxGeometry(1.1, 1.8, 1.8), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hh.position.set(...hpAt); hh.userData.k = 'hp'; floors[0].add(hh);

    // Sonos: a speaker in its room, with rings of sound while it plays
    this.three.sound = {};
    for (const [k, [, x, y, up, w, d, h]] of Object.entries(SONOS)) {
      const g = new T.Group(), dark = k === 'living' || k === 'play'; g.position.set(-x, up, -y); floors[ROOMS[k].f].add(g);
      g.add(new T.Mesh(solid([box(w, h, d, 0, h / 2, 0, dark ? '#23262d' : '#f2f2f0'), box(w * 1.03, h * .8, d * .96, 0, h * .46, 0, dark ? '#343943' : '#cfd2d4'), ...(up > .45 && k !== 'kitchen' && k !== 'play' ? [box(.34, .05, .34, 0, -.03, 0, '#b98d5f')] : [])]), mat()));
      const rings = [0, 1, 2].map(() => { const q = new T.Mesh(new T.RingGeometry(.93, 1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#c79bff', transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); q.position.y = h; g.add(q); return q; });
      const halo = spr(1.6, '#b388ff', .7); halo.position.y = h / 2; g.add(halo); this.three.sound[k] = { rings, halo };
    }

    // battery, car. Power and internet come in from the street under the ground
    const things = new T.Group(); ground.add(things);
    things.add(new T.Mesh(solid([      box(4.6, 1.1, .6, -1.4, .45, 9.9, '#3f6b3a'), box(2.6, 1.1, .6, 4.6, .45, 9.9, '#3f6b3a'), box(1.1, .05, 3.6, 2.1, -.1, 8.1, '#8a8178'), // front hedges and path, as the doorbell sees them
      box(1.8, .5, 4.2, -5.5, .55, 6.6, '#2f6fb7'), box(1.5, .5, 2.2, -5.5, 1.02, 6.5, '#1c2a3d'), box(1.4, .06, 1.6, -5.5, 1.3, 6.5, '#2f6fb7'), ...[-1, 1].flatMap(s => [5.2, 8].map(z => box(.25, .6, .6, -5.5 + s * .85, .3, z, '#14161b')))]), mat({ open: { value: 1 } })));
    const bt = this.three.bat = new T.Mesh(new T.BoxGeometry(.66, 1, .66), new T.MeshBasicMaterial({ color: '#5fe08f', transparent: true, opacity: .85 })); bt.position.y = .1; const cell = this.three.cell = new T.Group(); world.add(cell); cell.add(bt, new T.Mesh(solid([box(.9, .2, .9, 0, 0, 0, '#3c4452'), box(.9, .12, .9, 0, 2.55, 0, '#3c4452')]), mat()));
    const bl = line(new T.BoxGeometry(.8, 2.4, .8), '#c9ffe0', .5); bl.position.y = 1.3; cell.add(bl);
    this.three.batGlow = spr(4, '#4be08a', .5); this.three.batGlow.position.y = 1.3; cell.add(this.three.batGlow);
    for (const [x, w, c] of [[-.9, .5, '#ffa02e'], [2.15, 1.1, '#35d6ff']]) { const q = new T.Mesh(new T.PlaneGeometry(w, 4.6).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .2, depthWrite: false })); q.position.set(x, -.04, 8.5); ground.add(q); }
    this.three.core = spr(3.4, '#ffd9a0', .9); world.add(this.three.core);

    // energy: glowing dots that travel along a curve; number and speed follow the real power
    const N = 70, mk = (key, color) => {
      const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(new Float32Array(N * 3), 3));
      const pts = new T.Points(g, new T.PointsMaterial({ map: glow, size: .85, color, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); pts.frustumCulled = false; world.add(pts);
      const ln = new T.Line(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(new Float32Array(41 * 3), 3)), new T.LineBasicMaterial({ color, transparent: true, opacity: .25, blending: T.AdditiveBlending, depthWrite: false })); ln.frustumCulled = false; world.add(ln);
      this.three.flows.push({ key, pts, ln, w: 0, ph: 0, c: new T.QuadraticBezierCurve3(new T.Vector3(), new T.Vector3(), new T.Vector3()) });
    };
    mk('solar', '#ffc23d'); mk('shed', '#ffc23d'); mk('bat', '#ffd84d'); mk('grid', '#ff9a2e'); mk('car', '#ffc23d'); mk('hp', '#ff7a3c'); mk('down', '#35d6ff'); mk('up', '#4a7dff'); // yellow and orange is power, blue is internet
    for (const q of this.three.flows) if (['grid', 'down', 'up'].includes(q.key)) q.pts.material.depthTest = q.ln.material.depthTest = false; // seen through the ground

    // sparks: every real state change in Home Assistant
    const ng = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(new Float32Array(180 * 3).fill(-999), 3));
    this.three.spk = new T.Points(ng, new T.PointsMaterial({ map: glow, size: .7, color: '#fff3d6', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); this.three.spk.frustumCulled = false; world.add(this.three.spk);

    // what blocks the sun: walls with holes where the windows are, ceilings and the roof. Only the sun's camera sees these
    const cast = (g, to) => { const m = new T.Mesh(g, new T.MeshBasicMaterial()); m.layers.set(1); to.add(m); };
    shells.forEach((p, f) => {
      const parts = [slab(p, .1, 2.68, '#fff')], bit = (hor, at, a, b, y0, y1) => b - a > .01 && y1 - y0 > .01 && parts.push(hor ? box(b - a, y1 - y0, .12, -(a + b) / 2, (y0 + y1) / 2, -at, '#fff') : box(.12, y1 - y0, b - a, -at, (y0 + y1) / 2, -(a + b) / 2, '#fff'));
      p.forEach(([x0, y0], i) => {
        const [x1, y1] = p[(i + 1) % p.length], hor = Math.abs(y1 - y0) < .01, at = hor ? y0 : x0, a = hor ? Math.min(x0, x1) : Math.min(y0, y1), b = hor ? Math.max(x0, x1) : Math.max(y0, y1); let t = a;
        const gaps = WINDOWS.filter(w => w[0] === f && Math.abs((hor ? w[2] : w[1]) - at) < .1 && Math.abs((hor ? w[4] : w[3]) - at) < .1).map(w => [...(hor ? [w[1], w[3]] : [w[2], w[4]]).sort((m, n) => m - n), w[5]]).filter(w => w[0] >= a && w[1] <= b).sort((m, n) => m[0] - n[0]);
        for (const [m, n, door] of gaps) { bit(hor, at, t, m, 0, 2.7); bit(hor, at, m, n, 0, door ? 0 : .85); bit(hor, at, m, n, door || 2.15, 2.7); t = n; }
        bit(hor, at, t, b, 0, 2.7);
      });
      cast(solid(parts), floors[f]);
    });
    cast(pg, roof);
    world.traverse(q => { if (q.isMesh && !q.isInstancedMesh && q.material.uniforms?.open) q.layers.enable(1); });
    const sc = this.three.sunCam = new T.OrthographicCamera(-25, 25, 25, -25, 1, 121); sc.layers.set(1);
    const rt = this.three.shade = new T.WebGLRenderTarget(2048, 2048, { depthTexture: new T.DepthTexture(2048, 2048) }); rt.depthTexture.minFilter = rt.depthTexture.magFilter = T.NearestFilter;
    this.three.flat = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide });

    // clouds: puffs that drift with the wind behind the house. rank: how cloudy it must be before this one shows
    const U = this.three.air = { time: G.time, move: { value: new T.Vector2() }, cover: { value: 0 }, far: { value: 30 }, top: { value: new T.Color() }, low: { value: new T.Color() }, show: { value: 1 }, blow: G.blow, roofY: { value: 5.8 }, col: { value: new T.Color() }, up: { value: new T.Vector3(0, 1, 0) } };
    const cg = new T.IcosahedronGeometry(1, 2), ca = [], cm = new T.InstancedMesh(cg, new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: true,
      vertexShader: 'attribute vec4 ca;uniform vec2 move;uniform float cover,far;varying float a,h;void main(){vec2 q=mod(ca.xz+move+85.,170.)-85.;float r=length(q);float k=smoothstep(ca.w,ca.w+.12,cover)*smoothstep(27.,36.,r)*smoothstep(84.,68.,r);vec4 m=viewMatrix*vec4(vec3(q.x,ca.y,q.y),1.);k*=smoothstep(far+2.,far+16.,-m.z);vec3 l=(instanceMatrix*vec4(position,1.)).xyz*k;h=normal.y*.5+.5;a=k;gl_Position=projectionMatrix*viewMatrix*vec4(vec3(q.x,ca.y,q.y)+l,1.);}',
      fragmentShader: 'uniform vec3 top,low;uniform float show;varying float a,h;void main(){gl_FragColor=vec4(mix(low,top,smoothstep(.15,.85,h)),.94*show*smoothstep(0.,.4,a));}' }), 34 * 6);
    for (let i = 0; i < 34; i++) { const an = i * 2.4, rr = 34 + (i * 37 % 46), x = Math.cos(an) * rr, z = Math.sin(an) * rr, y = 3 + (i * 53 % 13), big = 1 + (i * 29 % 10) / 9;
      for (let j = 0; j < 6; j++) { const t = (j - 2.5) * 1.75 * big; o.position.set(t * Math.cos(an + 1.6), (j % 2) * .7 * big, t * Math.sin(an + 1.6) + Math.sin(j * 9) * .6); o.scale.set(1.9, 1.35, 1.9).multiplyScalar(big * (1.25 - Math.abs(j - 2.5) * .26)); o.rotation.set(0, 0, 0); o.updateMatrix(); cm.setMatrixAt(i * 6 + j, o.matrix); ca.push(x, y, z, i / 34 * .88); } }
    o.scale.setScalar(1); cg.setAttribute('ca', new T.InstancedBufferAttribute(new Float32Array(ca), 4)); cm.frustumCulled = false; scene.add(cm); this.three.clouds = cm;

    // rain, snow and splashes move in the graphics chip. They stay out of the house, the garage and the deck's neighbour
    const DROP = 'uniform float time,roofY,show;uniform vec3 blow;bool inside(vec3 q){return (abs(q.x)<3.3&&q.z>-2.9&&q.z<6.4&&q.y<roofY+3.4-abs(q.z-1.75)*.71)||(q.x>-3.95&&q.x<3.3&&q.z>-6.&&q.z<=-2.9&&q.y<2.9)||(q.x<-3.5&&q.x>-7.5&&q.z<-13.9&&q.z>-21.1&&q.y<2.5);}';
    const cloudOf = (n, two) => { const a = new Float32Array(n * 3 * two), e = new Float32Array(n * two * 2); for (let i = 0; i < n; i++) { const an = Math.random() * 6.283, q = Math.sqrt(Math.random()) * 21, y = Math.random() * 24, z = Math.random(); for (let j = 0; j < two; j++) { a.set([Math.cos(an) * q, y, Math.sin(an) * q - 1], (i * two + j) * 3); e.set([j, z], (i * two + j) * 2); } } return new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(a, 3)).setAttribute('e', new T.BufferAttribute(e, 2)); };
    const wetMat = (v, f) => new T.ShaderMaterial({ uniforms: { ...U, show: { value: 0 } }, transparent: true, depthWrite: false, vertexShader: DROP + v, fragmentShader: f });
    const rain = new T.LineSegments(cloudOf(1300, 2), wetMat('attribute vec2 e;varying float a;void main(){vec3 q=position;q.y=mod(q.y-time*(17.+e.y*5.),24.);q.xz-=blow.xz*(q.y-6.)*.55;a=inside(q)?0.:(1.-e.x)*.8+.1;vec3 t=normalize(vec3(-blow.x*.55,1.,-blow.z*.55));q+=t*e.x*.75;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}', 'uniform vec3 col;uniform float show;varying float a;void main(){gl_FragColor=vec4(col,a*show);}'));
    const splash = new T.Points(cloudOf(420, 1), wetMat('attribute vec2 e;varying float a;void main(){float t=fract(time*1.9+e.y*7.);vec3 q=position;float k=floor(time*1.9+e.y*7.);q.xz+=2.*vec2(sin(k*12.9+e.y*40.),cos(k*7.7+e.y*60.));q.y=.02;if(length(q.xz+vec2(0.,1.))>20.5)q.y=-99.;a=inside(q)?0.:(1.-t)*.5;vec4 m=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;gl_PointSize=(60.+260.*t)/-m.z;}', 'uniform vec3 col;uniform float show;varying float a;void main(){float r=length(gl_PointCoord-.5);float k=smoothstep(.5,.42,r)*smoothstep(.26,.4,r);gl_FragColor=vec4(col,a*k*show);}'));
    const snow = new T.Points(cloudOf(1500, 1), wetMat('attribute vec2 e;varying float a;void main(){vec3 q=position;q.y=mod(q.y-time*(1.5+e.y),24.);q.x+=sin(time*.9+e.y*30.)*.5;q.z+=cos(time*.7+e.y*50.)*.5;q.xz-=blow.xz*(q.y-6.)*1.3;a=inside(q)?0.:.95;vec4 m=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;gl_PointSize=(150.+130.*e.y)/-m.z;}', 'uniform vec3 col;uniform float show;varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(col,a*show*smoothstep(.5,.15,r));}'));
    for (const q of [rain, splash, snow]) { q.frustumCulled = false; q.visible = false; world.add(q); } Object.assign(this.three, { rain, splash, snow });
    const bolt = this.three.bolt = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(27), 3)), new T.LineBasicMaterial({ color: '#eaf0ff', transparent: true, depthWrite: false })); bolt.frustumCulled = false; bolt.visible = false; scene.add(bolt);

    Object.assign(this.three, { sky, stars, sun, moon, world, floors }); this.labels(); this.controls(renderer.domElement);
    this.ratio = Math.min(devicePixelRatio || 1, 1.5); this.slow = 0;
    const size = () => { const a = this.$('.app'), w = a.clientWidth, h = a.clientHeight; if (!w) return; renderer.setPixelRatio(this.ratio); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); this.W = w; this.Hh = h; };
    this.size = size; this.ro = new ResizeObserver(size); this.ro.observe(this.$('.app')); size();
    this.yaw = -2.35; this.pitch = .3; this.zoom = 1;
  }
  labels() {
    const L = this.$('.labs'), T = this.T3; L.innerHTML = ''; this.lab = {};
    const tint = { solar: 1, bat: 1, grid: 1, car: 1, hp: 1, house: 1 }, add = (k, pos, f, room) => { const d = document.createElement('div'); d.className = 'lab' + (room ? ' r' : ''); d.append(document.createElement('span'), document.createElement('b')); if (tint[k]) d.classList.add('power'); if (k === 'wan') d.classList.add('net'); L.append(d); this.lab[k] = { d, pos: new T.Vector3(...pos), f, room, t: '' }; };
    add('solar', [0, 4.3, 1.75], 'roof'); add('bat', [4.6, 3.5, 1.4]); add('grid', [-1.3, 3.1, 10.6]); add('car', [-5.5, 2.4, 6.6]); add('hp', [-3.8, 2.2, 1.6], 0); for (const k of ['hp', 'bat']) { this.lab[k].d.dataset.a = k; this.lab[k].d.classList.add('pw'); } add('wan', [3.9, .5, 11.2]); add('house', [-1, -1.5, 7.6]);
    for (const [k, r] of Object.entries(ROOMS)) { if (k === 'top') continue; const [a, b, c, d] = r.b; add('r_' + k, r.at ? [-r.at[0], .9, -r.at[1]] : [(a + c) / 2, .9, (b + d) / 2], r.f, 1); Object.assign(this.lab['r_' + k].d.dataset, { a: 'room', v: k }); }
    for (const [k, [, x, y, up, , , h]] of Object.entries(SONOS)) { add('s_' + k, [-x, up + h + .15, -y], ROOMS[k].f); const l = this.lab['s_' + k]; l.snd = k; l.d.classList.add('snd'); Object.assign(l.d.dataset, { a: 'room', v: k }); l.d.append(document.createElement('i')); }
    TILES.forEach(([n, x0, y0, x1], i) => { add('f_' + i, [-(x0 + x1) / 2, i < 2 ? 2.8 : .4, -y0 + .7], i); const l = this.lab['f_' + i]; l.tile = 1; l.d.classList.add('f'); l.d.firstChild.textContent = n; });
  }
  controls(el) {
    const ps = new Map(); let moved = 0, pinch = 0;
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); ps.set(e.pointerId, [e.clientX, e.clientY]); if (ps.size === 1) moved = 0; pinch = 0; this.touch = performance.now(); });
    el.addEventListener('pointermove', e => {
      const o = ps.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; ps.set(e.pointerId, [e.clientX, e.clientY]); this.touch = performance.now(); moved += Math.abs(dx) + Math.abs(dy);
      if (ps.size > 1) { const [a, b] = [...ps.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) this.zoom = clamp(this.zoom * pinch / q, .45, 1.6); pinch = q; }
      else if (moved > 8 && this.sTo) { const q = 2 * .176 * this.D / this.Hh; this.pan = [clamp(this.pan[0] + dx * q, -16, 16), clamp(this.pan[1] + dy * q, -14, 14)]; }
      else if (moved > 8) { this.yaw -= dx * .006; this.pitch = clamp(this.pitch + dy * .005, .06, 1.35); }
    });
    const up = e => { if (ps.delete(e.pointerId) && !ps.size && moved < 9 && e.type === 'pointerup') this.tap(e); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); this.zoom = clamp(this.zoom * (1 + e.deltaY * .001), .45, 1.6); this.touch = performance.now(); }, { passive: false });
  }
  tap(e) {
    const T = this.T3, r = this.$('.app').getBoundingClientRect(), c = new T.Raycaster();
    c.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), this.three.cam);
    const h = c.intersectObjects([...Object.values(this.three.rooms).map(x => x.hit), this.three.hpHit])[0], k = h?.object.userData.k;
    k === 'hp' ? this.heat() : k ? this.room(k) : this.close();
  }

  // ---------- what you can do ----------
  close() { this.$('.card').classList.remove('on'); this.sel = null; }
  card(title, text, rows) {
    const c = this.$('.card'); c.innerHTML = '<h2></h2><p></p>'; c.children[0].textContent = title; c.children[1].textContent = text;
    for (const row of rows) { const d = document.createElement('div'); d.className = 'rw'; for (const [a, v, t, cls, bg] of row) { const b = document.createElement('button'); b.dataset.a = a; b.dataset.v = v; if (bg) { b.style.background = bg; b.setAttribute('aria-label', t); } else b.textContent = t; b.className = cls || ''; d.append(b); } c.append(d); }
    c.classList.add('on');
  }
  room(k) {
    const r = ROOMS[k]; this.sel = k;
    if (this.T != null) { this.leaveReplay(); }
    const s = r.l.map(i => this._h.states[i]), use = s.filter(x => !bad(x)), on = use.some(x => x.state === 'on'), color = use.some(x => (x.attributes.supported_color_modes || []).some(m => ['xy', 'hs', 'rgb'].includes(m)));
    const rows = use.length ? [[['toggle', k, on ? 'Turn off' : 'Turn on', 'go'], ['close', '', 'Close']]] : [[['close', '', 'Close']]];
    if (use.length && color) rows.push(Object.entries(SWATCH).map(([n, c]) => ['color', k + '|' + n, n, 'sw', `rgb(${c})`]));
    let music = '';
    if (SONOS[k]) {
      const m = this._h.states[SONOS[k][0]], a = m?.attributes || {}, play = m?.state === 'playing', what = a.media_title ? `${a.media_title}${a.media_artist ? ' by ' + a.media_artist : ''}` : 'something';
      music = bad(m) ? ' The Sonos is not reachable now.' : play ? ` The Sonos plays ${what}.` : m.state === 'paused' && a.media_title ? ` The Sonos is paused at ${what}.` : ' The Sonos is quiet.';
      if (play || m?.state === 'paused') rows.push([['music', k, play ? 'Pause music' : 'Play music'], ...(play ? [['vol', k + '|-1', 'Quieter'], ['vol', k + '|1', 'Louder']] : [])]);
    }
    this.card(r.n, (use.length ? `This is the real light. It is ${on ? 'on' : 'off'} now.` : !r.l.length ? 'Casa X knows no light here yet.' : 'The light here is not reachable now.') + music, rows);
  }
  tune(k) { const s = this.T == null && SONOS[k] && this._h.states[SONOS[k][0]]; return s && s.state === 'playing' ? s : null; }
  hpDoes(w) { return !(w.hp > 60) ? 'Standby' : w.dhw > 60 ? 'Hot water' : w.cool > 60 ? 'Cooling' : 'Heating'; }
  heat() {
    this.sel = null; if (this.T != null) this.leaveReplay();
    const w = { hp: this.num(P.hp), dhw: this.num(P.dhw), cool: this.num(P.cool) }, d = this.num('sensor.hp_electrical_energy_daily'), c = this.num('sensor.hp_scop_daily');
    this.card('Heat pump', w.hp == null ? 'The heat pump is not reachable now.' : `${this.hpDoes(w)}, using ${watts(w.hp)} now.${d == null ? '' : ` Today it used ${d.toFixed(1)} kWh${c ? ` and gave ${c.toFixed(1)} times as much heat` : ''}.`}`, [[['close', '', 'Close']]]);
  }
  cellCard() {
    this.sel = null; if (this.T != null) this.leaveReplay(); const c = this.num(P.soc), b = this.num(P.bat);
    this.card('Battery', c == null ? 'The battery is not reachable now.' : `${Math.round(c)}% full. ${b == null || Math.abs(b) < 20 ? 'It is resting now.' : b > 0 ? `It is charging with ${watts(b)} now.` : `It is giving ${watts(b)} to the house now.`} It stands in the washing room.`, [[['close', '', 'Close']]]);
  }
  async call(d, s, data) { try { await this._h.callService(d, s, data); return true; } catch (e) { console.error(e); this.note = ['Home Assistant did not accept that.', performance.now()]; return false; } }
  ids(k, colorOnly) { return ROOMS[k].l.filter(i => { const s = this._h.states[i]; return !bad(s) && (!colorOnly || (s.attributes.supported_color_modes || []).some(m => ['xy', 'hs', 'rgb'].includes(m))); }); }
  async act(a, v) {
    if (a === 'exit') { this.stopShow = true; if (this.board) this.toBoard(); else if (history.length > 1) history.back(); else { history.pushState(null, '', '/'); window.dispatchEvent(new Event('location-changed')); } }
    if (a === 'close') this.close();
    if (a === 'room') this.room(v); if (a === 'hp') this.heat(); if (a === 'bat') this.cellCard();
    if (a === 'music') { const id = SONOS[v][0], p = this._h.states[id]?.state === 'playing'; this.close(); await this.call('media_player', p ? 'media_pause' : 'media_play', { entity_id: id }); }
    if (a === 'vol') { const [k, d] = v.split('|'), id = SONOS[k][0], now = this._h.states[id]?.attributes.volume_level; if (now != null) await this.call('media_player', 'volume_set', { entity_id: id, volume_level: Math.round(clamp(now + d * .04) * 100) / 100 }); }
    if (a === 'open' || a === 'side') {
      const open = a === 'open' && !this.eTo, side = a === 'side' && !this.sTo; this.eTo = +open; this.sTo = +side; this.touch = 0; this.pan = [0, 0]; this.zoom = 1; this.close();
      const b = this.$('[data-a=open]'), c = this.$('[data-a=side]'); b.textContent = open ? 'Close the house' : 'Open the house'; c.textContent = side ? 'Back to the house' : 'Floors side by side'; b.classList.toggle('on', open); c.classList.toggle('on', side); this.$('.app').classList.toggle('side', side);
    }
    if (a === 'toggle') { const ids = this.ids(v), on = ids.some(i => this._h.states[i].state === 'on'); this.three.rooms[v].pulse = 1; this.close(); await this.call('light', on ? 'turn_off' : 'turn_on', on ? { entity_id: ids } : { entity_id: ids, brightness_pct: 100 }); }
    if (a === 'color') { const [k, n] = v.split('|'); this.three.rooms[k].pulse = 1; await this.call('light', 'turn_on', { entity_id: this.ids(k, true), brightness_pct: 100, ...(n === 'Warm' ? { color_temp_kelvin: 2400 } : { rgb_color: SWATCH[n] }) }); }
    if (a === 'replay') this.T == null ? this.replay() : this.leaveReplay();
    if (a === 'show') { if (this.showing) { this.stopShow = true; return; } this.leaveReplay(); this.card('Light show', 'Colours move through the real living room, dining and playroom lights for about 30 seconds. After that every light goes back to how it was.', [[['showgo', '', 'Start', 'go'], ['close', '', 'Not now']]]); }
    if (a === 'showgo') { this.close(); this.show(); }
  }
  async replay() {
    if (this.showing || this.loading) return;
    this.close(); this.loading = true; const b = this.$('[data-a=replay]'); b.textContent = 'Loading the last 24 hours…';
    try { await this.loadHistory(); } catch (e) { console.error(e); this.loading = false; b.textContent = 'Relive the last 24 hours'; this.note = ['The history could not be loaded.', performance.now()]; return; }
    this.loading = false; b.textContent = 'Back to now'; b.classList.add('on'); this.$('.time').classList.add('on');
    this.T = this.t0; this.playing = true; this.hold = 0;
  }
  leaveReplay() { this.T = null; this.playing = false; const b = this.$('[data-a=replay]'); if (!this.loading) b.textContent = 'Relive the last 24 hours'; b.classList.remove('on'); this.$('.time').classList.remove('on'); }
  async show() { // one command per light group per step, 1.6 s apart, so the Zigbee network keeps up
    const ids = SHOW.filter(i => !bad(this._h.states[i])), b = this.$('[data-a=show]'); if (!ids.length) return;
    if (!await this.call('scene', 'create', { scene_id: 'casa_x_before_show', snapshot_entities: ids })) return;
    this.showing = true; this.stopShow = false; b.textContent = 'Stop the show'; b.classList.add('on');
    const cols = [[255, 0, 60], [255, 110, 0], [20, 255, 80], [0, 120, 255], [150, 0, 255], [255, 0, 170]];
    try {
      for (let n = 0; n < 18 && !this.stopShow; n++) {
        const c = cols[Math.floor(n / ids.length + n) % cols.length], id = ids[n % ids.length];
        this.call('light', 'turn_on', { entity_id: id, rgb_color: c, brightness_pct: 100, transition: 1 });
        for (const [k, r] of Object.entries(ROOMS)) if (r.l.includes(id)) this.three && (this.three.rooms[k].pulse = 1);
        await wait(1600);
      }
    } finally {
      const back = await this.call('scene', 'turn_on', { entity_id: 'scene.casa_x_before_show', transition: 1 });
      this.showing = false; b.textContent = 'Light show'; b.classList.remove('on');
      if (back) this.note = ['Everything is back to how it was.', performance.now()];
    }
  }
  signals(a, b) {
    for (const id in b) {
      if (a[id] === b[id] || a[id]?.state === b[id].state && !id.startsWith('light.')) continue;
      this.sig++;
      const e = this._h.entities?.[id], ar = e?.area_id || this._h.devices?.[e?.device_id]?.area_id;
      const k = Object.keys(ROOMS).find(q => ROOMS[q].l.includes(id) || SONOS[q]?.[0] === id) || Object.keys(ROOMS).find(q => ROOMS[q].a?.includes(ar)) || (/heat_pump|hp_|marstek|venus|wtw/.test(id) ? 'tech' : /opendtu|solar|roof_|inverter/.test(id) ? 'roof' : null);
      if (!k || this.T != null) continue;
      if (this.three.sparks.length < 170) this.three.sparks.push({ k, t: 0, x: Math.random() - .5, z: Math.random() - .5 });
      if (id.startsWith('light.')) this.three.rooms[k].pulse = 1;
    }
  }

  // ---------- every frame ----------
  spots() { // (not "layout": Home Assistant sets that name on every card) where each floor lands side by side: one row on a wide screen, two rows on a phone. Returns shifts in plan metres and the camera distance that fits them
    const wide = this.W > this.Hh, key = this.W + 'x' + this.Hh; if (this.lk === key) return this.lo; this.lk = key;
    const rows = wide ? [[0, 1, 2, 3]] : [[0, 1], [2, 3]], gap = 1.5, size = i => { const [, a, b, c, d, k] = TILES[i]; return [(c - a) * k, (d - b) * k]; }, at = []; let y = 0, W = 0;
    for (const row of rows) { const w = row.reduce((n, i) => n + size(i)[0], gap * (row.length - 1)); let x = -w / 2; W = Math.max(W, w); for (const i of row) { const [, a, b, , , k] = TILES[i]; at[i] = [x - a * k, y - b * k]; x += size(i)[0] + gap; } y += Math.max(...row.map(i => size(i)[1])) + 2.2; }
    const H = y - 2.2, top = wide ? 130 : 150, bot = wide ? 95 : 140, D = Math.max((W / 2 + .8) * 1.08 / (.176 * this.W / this.Hh), (H / 2 + .6) * 1.02 / (.176 * (1 - (top + bot) / this.Hh)));
    for (const q of at) q[1] -= H / 2;
    return this.lo = { at, D, dz: -(bot - top) / 2 * 2 * .176 * D / this.Hh };
  }
  frame(now) {
    const T = this.T3, X = this.three, dt = clamp((now - this.last) / 1000, 0, .1), age = (now - this.born) / 1000; this.last = now;
    if (!this._h || !this.W) return;
    this.G.time.value = age;
    if (age > 5) { this.slow = this.slow * .97 + dt * .03; if (this.slow > .031 && this.ratio > .7 && age - (this.rt || 5) > 3) { this.ratio *= .82; this.rt = age; this.size(); } else if (this.slow > .031 && this.ratio <= .7) this.noShade = true; }
    if (this.T != null) {
      if (this.playing) { this.T += dt * DAY / REPLAY_S; this.$('input').value = (this.T - this.t0) / DAY * 1000; }
      if (this.T >= this.t1) { this.T = this.t1; this.hold += dt; if (this.playing && this.hold > 2) this.leaveReplay(); } else this.hold = 0;
    }
    const at = this.T ?? Date.now(), s = sunAt(at), day = clamp((s.el + .06) / .28), dusk = Math.exp(-(((s.el - .02) / .13) ** 2)), C = (o, a, b, t) => o.set(a).lerp(this._c.set(b), t);
    this._c ||= new T.Color(); this._v ||= new T.Vector3();
    const el = Math.max(s.el, -.4), up = Math.max(.07, Math.sin(s.el)); // south is the garden side, -z
    this.G.sunD.value.set(Math.sin(s.az) * Math.cos(el), up, -Math.cos(s.az) * Math.cos(el)).normalize();
    X.sun.position.set(Math.sin(s.az) * Math.cos(el) * 150, Math.sin(el) * 170, -Math.cos(s.az) * Math.cos(el) * 150); X.sun.material.opacity = clamp((s.el + .08) * 9);
    X.moon.position.set(-60, 85, 110); X.moon.material.opacity = 1 - day;
    // weather, easing from one state to the next. It follows the clock in the replay too
    const wt = skyOf(this.st(SKY)), W = this.air ||= { ...wt, mx: 0, mz: 0 }, away = 1 - ease(this.s), U = X.air; W.now = wt;
    for (const k of ['cloud', 'rain', 'snow', 'fog', 'storm', 'wx', 'wz']) W[k] += (wt[k] - W[k]) * (1 - Math.exp(-dt * 1.3));
    const c = W.cloud, sunny = 1 - .9 * c ** 1.5;
    W.mx += W.wx * dt * 3.2; W.mz += W.wz * dt * 3.2; W.mx += dt * .12; U.move.value.set(W.mx, W.mz); this.G.blow.value.set(W.wx, Math.hypot(W.wx, W.wz), W.wz);
    let flash = 0; if (W.storm > .5 && this.T == null) { // lightning, at most once every six seconds and soft, so it never flickers
      if (now > (this.nextBolt || 0)) { this.nextBolt = now + 6000 + Math.random() * 9000; this.boltAt = now; const g = X.bolt.geometry.attributes.position, an = this.yaw + Math.PI + (Math.random() - .5) * .8; let x = Math.sin(an) * 48, z = Math.cos(an) * 48; for (let i = 0; i < 9; i++) { g.setXYZ(i, x, 24 - i * 3, z); x += (Math.random() - .5) * 4; z += (Math.random() - .5) * 4; } g.needsUpdate = true; }
      flash = Math.exp(-(now - this.boltAt) / 260);
    }
    X.bolt.visible = flash > .05 && away > .5; X.bolt.material.opacity = flash;
    X.sun.material.opacity *= 1 - c * .93; X.moon.material.opacity *= 1 - c * .95;
    const u = X.sky.material.uniforms, foggy = this.G.fogC.value; C(foggy, '#1a2233', '#c3ccd4', day);
    C(u.a.value, '#050919', '#3f86cc', day).lerp(this._c.set('#0c1120').lerp(new T.Color('#7d8b9a'), day), c * .92); C(u.b.value, '#101b38', '#c4dff0', day).lerp(this._c.set('#161d2c').lerp(new T.Color('#aeb9c4'), day), c * .92);
    for (const q of [u.a.value, u.b.value]) { q.lerp(foggy, clamp(W.fog * .95)); q.addScalar(flash * .22); }
    u.h.value.set('#ff7a3c').multiplyScalar(dusk * (.95 - c * .8) * (1 - W.fog));
    X.stars.material.opacity = (1 - day) * (1 - c * .97) * (1 - clamp(W.fog * 1.5));
    C(this.G.amb.value, '#1b2647', '#8a9bb0', day).multiplyScalar(1 - .22 * day * (1 - c)).addScalar(flash * .35); this.G.sunC.value.set('#ffdfb4').multiplyScalar(day * 1.15).lerp(this._c.set('#ff8a48'), dusk * .5).multiplyScalar(sunny * clamp((s.el + .02) * 12));
    this.G.fogK.value = W.fog ** 1.5 * .075 * away; this.G.wet.value = clamp(W.rain * 2) * away; this.G.white.value = W.snow * away;
    C(U.top.value, '#2a3350', '#ffffff', day).lerp(this._c.set('#1c2233').lerp(new T.Color('#b3bdc8'), day), c * .85).lerp(this._c.set('#ffb48a'), dusk * .45 * (1 - c * .7)).addScalar(flash * .4); U.low.value.copy(U.top.value).multiplyScalar(.72);
    U.cover.value = c; U.show.value = away * (1 - W.fog * .8); X.clouds.visible = away > .02 && c > .02; C(U.col.value, '#8fa6cf', '#dfeaf5', day);
    for (const [q, v] of [[X.rain, W.rain], [X.splash, W.rain], [X.snow, W.snow]]) { q.visible = v * away > .02; q.material.uniforms.show.value = clamp(v * 3) * away * (q === X.rain ? .5 : .95); }
    X.rain.geometry.setDrawRange(0, 2 * Math.round(1300 * clamp(W.rain))); X.splash.geometry.setDrawRange(0, Math.round(420 * clamp(W.rain * 1.3))); X.snow.geometry.setDrawRange(0, Math.round(1500 * clamp(W.snow)));
    { const S = ease(this.s); this.G.amb.value.lerp(this._c.set('#8a9bb0'), .4 * S * (1 - day)); X.sky.material.uniforms.h.value.multiplyScalar(1 - S); }
    this.glass.opacity = .05 + day * .05; for (const m of this.edge) m.opacity = .3 + .3 * (1 - day);

    // floors fall into place, then the house opens and closes
    this.e += (this.eTo - this.e) * (1 - Math.exp(-dt * 3.2));
    const drop = i => { const t = clamp((age - .3 - i * .45) / 1.3); return (1 - (1 - (1 - t) ** 4)) * 26; };
    // side by side: the floors slide apart and land next to each other, the roof flies off and the land sinks away
    this.s = clamp(this.s + (this.sTo ? dt : -dt) / 1.5); const S = ease(this.s), out = ease(clamp(this.s * 1.6)), low = 1 - ease(clamp(this.s * 1.6 - .6)), lay = this.spots();
    X.floors.forEach((f, i) => { const n = i % 3, k = 1 + (TILES[i][5] - 1) * out; f.scale.setScalar(k); f.position.set(-lay.at[i][0] * out, (n * 2.93 + n * 3.1 * this.e) * low + drop(n), -lay.at[i][1] * out); });
    X.roof.position.y = 5.76 + 8.2 * this.e + drop(3) + 45 * S; X.roof.visible = S < .8; X.ground.position.y = -70 * S; X.ground.visible = S < .8;
    const core = this._v.set(0, 2.6 + 2.6 * this.e, 1.2).clone(); X.core.position.copy(core); X.core.scale.setScalar(2.6 + .3 * Math.sin(age * 2.4)); X.core.material.opacity = .75 * clamp(age - 2) * (1 - out);

    for (const [k, r] of Object.entries(ROOMS)) {
      const q = X.rooms[k], to = this.lightOf(r), v = 1 - Math.exp(-dt * 6); let m = 0;
      to.forEach((x, i) => { q.cur[i] += (x - q.cur[i]) * v; m = Math.max(m, q.cur[i]); });
      q.pulse *= Math.exp(-dt * 1.6); (k === 'garage' ? this.G.gL.value : q.u.L.value).setRGB(...q.cur); q.u.pulse.value = q.pulse; q.u.hi.value = this.sel === k ? 1 : 0;
      q.halos.forEach(h => { h.material.color.setRGB(...q.cur); h.material.opacity = (r.out ? .5 : .62) * (1 - day * .68); h.visible = m > .02; });
      q.hit.material.color.setRGB(...q.cur); q.hit.material.opacity = r.out ? 0 : m * .1; q.hit.visible = true;
    }

    for (const k in X.sound) {
      const q = X.sound[k], p = this.tune(k), v = p ? .5 + .5 * (p.attributes.volume_level ?? .3) : 0; q.halo.visible = !!p; q.halo.scale.setScalar(1.5 + .35 * Math.sin(age * 6.28));
      q.rings.forEach((m, i) => { const t = (age * .5 + i / 3) % 1; m.visible = !!p; m.scale.setScalar(.25 + t * 1.5); m.material.opacity = (1 - t) * v; });
    }
    // energy. Battery power: + charges, - gives back. Net power: + from the grid, - to the grid
    const w = Object.fromEntries(Object.keys(P).map(k => [k, this.num(P[k])])); w.house = w.net == null ? null : Math.max(0, w.net + (w.solar || 0) - (w.bat || 0));
    const each = (w.solar || 0) / 14, sum = (a, b, n) => a == null && b == null ? each * n : (a || 0) + (b || 0);
    for (const q of X.panels) { q.ids.forEach((id, i) => { q.w.array[i] += (clamp((this.num(id) ?? each) / 380) ** .5 - q.w.array[i]) * .05; }); q.w.needsUpdate = true; }
    // the battery stands next to the house while that is closed, so it is always in sight, and at its real spot in the washing room when you look inside
    const home = ease(clamp(Math.max(this.e, this.s) * 1.5)), F2 = X.floors[2], k2 = 1 - .4 * home; X.cell.scale.setScalar(k2);
    X.cell.position.set(4.6 + (F2.position.x + 2.2 - 4.6) * home, (F2.position.y + .1) * home, 1.4 + (F2.position.z + 4.8 - 1.4) * home); this.lab.bat.pos.copy(X.cell.position); this.lab.bat.pos.y += 3.3 * k2;
    const soc = clamp((w.soc ?? 0) / 100); X.bat.scale.y = Math.max(.03, 2.3 * soc); X.bat.position.y = .12 + X.bat.scale.y / 2; X.bat.material.color.set(soc < .2 ? '#ff8a5c' : '#5fe08f');
    const pos = { solar: [0, X.roof.position.y + 1.8, -.6], shed: [-5.5, 2.8, -17.2], bat: X.cell.position.toArray().map((v, i) => i === 1 ? v + 1.5 * X.cell.scale.x : v), grid: [-.9, -.45, 10.9], car: [-5.5, 1, 5], hp: [-3.7, 1.3, 1.6], down: [1.75, -.45, 10.8], up: [2.55, -.45, 10.8] }, pw = { solar: sum(w.top, w.bottom, 8), shed: sum(w.inv1, w.inv2, 6), bat: w.bat == null ? null : -w.bat, grid: w.net, car: w.car == null ? null : -w.car, hp: w.hp == null ? null : -w.hp, down: w.down, up: w.up == null ? null : -w.up };
    const run = clamp((w.hp || 0) / 3000); this.fan = (this.fan || 0) + ((w.hp || 0) > 60 ? .8 + run * 1.2 : 0) * dt * 6; X.fan.rotation.x = this.fan; X.hpGlow.material.opacity = (w.hp || 0) > 60 ? .3 + run * .5 : 0; X.hpMat.uniforms.pulse.value = run * .5;
    for (const f of X.flows) {
      // internet runs in at the front door, on a log scale: 1 Mbit/s is a trickle, 1000 a torrent. The router reports every second in bursts, so smooth it
      const wan = f.key === 'down' || f.key === 'up', p = pw[f.key] || 0, mag = Math.abs(p) < (wan ? .01 : 20) ? 0 : Math.abs(p); f.w += (mag - f.w) * (wan ? 1 - Math.exp(-dt / (this.T == null ? 2.5 : .3)) : .06);
      const k = wan ? clamp(Math.log10(1 + f.w) / 3) : 0;
      f.c.v0.set(...pos[f.key]); f.c.v2.copy(core); f.c.v1.addVectors(f.c.v0, f.c.v2).multiplyScalar(.5); f.c.v1.y += f.key === 'solar' ? 0 : 1.8; if (wan || f.key === 'grid') f.c.v1.set(pos[f.key][0], -.45, 5); if (wan) { f.pts.material.size = .8 + k; }
      const n = wan ? (f.w < .005 ? 0 : Math.round(4 + k * 66)) : f.w < 15 ? 0 : Math.round(clamp(6 + f.w / 45, 6, 70)); f.ph += dt * (wan ? .12 + k * .9 : .16 + clamp(f.w / 6000) * .35) * Math.sign(p || 1);
      const a = f.pts.geometry.attributes.position; for (let i = 0; i < n; i++) { f.c.getPoint((((i / n + f.ph) % 1) + 1) % 1, this._v); a.setXYZ(i, this._v.x + Math.sin(i * 12.9) * .16, this._v.y + Math.sin(i * 7.7 + age) * .16, this._v.z + Math.cos(i * 4.1) * .16); }
      a.needsUpdate = true; f.pts.geometry.setDrawRange(0, n); f.pts.material.opacity = clamp(age - 2.5) * (1 - out);
      const b = f.ln.geometry.attributes.position; for (let i = 0; i < 41; i++) { f.c.getPoint(i / 40, this._v); b.setXYZ(i, this._v.x, this._v.y, this._v.z); } b.needsUpdate = true; f.ln.material.opacity = clamp(age - 2.5) * (n ? .35 : .09) * (1 - out);
    }
    // sparks
    const sa = X.spk.geometry.attributes.position; X.sparks = X.sparks.filter(q => (q.t += dt * .75) < 1);
    for (let i = 0; i < 180; i++) { const q = X.sparks[i]; if (!q) { sa.setXYZ(i, 0, -999, 0); continue; }
      if (q.k === 'roof' || S && S < 1) { if (S) { sa.setXYZ(i, 0, -999, 0); continue; } } if (q.k === 'roof') this._v.set(q.x * 6, X.roof.position.y + 2, 1.75 + q.z * 3); else { const r = ROOMS[q.k]; this._v.copy(X.rooms[q.k].at); this._v.x += q.x * (r.b[2] - r.b[0]) * .7; this._v.z += q.z * (r.b[3] - r.b[1]) * .7; this._v.multiplyScalar(X.floors[r.f].scale.x).add(X.floors[r.f].position); }
      const t = ease(q.t); if (S) this._v.y += t * 3; else this._v.lerp(core, t); this._v.y += Math.sin(t * Math.PI) * 1.6; sa.setXYZ(i, this._v.x, this._v.y, this._v.z); }
    sa.needsUpdate = true;
    // camera: swoop in, then drift until someone touches it
    if (!this.sTo && (!this.touch || now - this.touch > 6000)) this.yaw += dt * (this.T != null ? .1 : .07);
    const fov = 38 - 18 * ease(this.s); if (X.cam.fov !== fov) { X.cam.fov = fov; X.cam.updateProjectionMatrix(); }
    const intro = 1 - ease(clamp(age / 4.2)), fit = Math.max(1, (1.45 / Math.max(.42, this.W / this.Hh)) ** .68), mix = (a, b) => a + (b - a) * S, D = this.D = mix((30.5 + 14 * this.e) * fit, lay.D) * this.zoom + intro * 70, ph = mix(clamp(this.pitch + intro * .75, .06, 1.4), 1.22), ya = mix(this.yaw, Math.PI * (1 + 2 * Math.round((this.yaw / Math.PI - 1) / 2))) - intro * 2.6, cy = mix(2.9 + 3.6 * this.e, 1.7), tx = this.pan[0] * S, tz = mix(-1.5, this.pan[1] + lay.dz * this.zoom);
    X.cam.position.set(Math.sin(ya) * Math.cos(ph) * D + tx, cy + Math.sin(ph) * D, Math.cos(ya) * Math.cos(ph) * D + tz); X.cam.lookAt(tx, cy - 1.7, tz); this.ya = ya;
    X.air.far.value = D; this.G.fogN.value = D * .55; X.air.roofY.value = X.roof.position.y; this.shadows(now, age, S);
    X.renderer.render(X.scene, X.cam);
    if (location.search.includes('debug') && now - (this.dbg || 0) > 1000) { // the tablet's own screenshots leave the 3D part out, so say in words what was drawn
      const g = X.renderer.getContext(), p = new Uint8Array(4), d = [.5, .2, .8].map(y => { g.readPixels(g.drawingBufferWidth / 2, g.drawingBufferHeight * y, 1, 1, g.RGBA, g.UNSIGNED_BYTE, p); return [...p.slice(0, 3)].join('/'); }), r = this.$('[data-a=open]').getBoundingClientRect();
      this.note = [`${((X.renderer.info.render.frame - (this.fr || 0)) * 1000 / (now - this.dbg)).toFixed(0)} fps, ratio ${this.ratio.toFixed(2)}, pixels ${d.join(' ')}, error ${g.getError()}, screen ${innerWidth}x${innerHeight}, button ${r.top.toFixed(0)}-${r.bottom.toFixed(0)}`, now]; this.dbg = now; this.fr = X.renderer.info.render.frame;
    }
    this.text(now, age, at, w);
  }
  shadows(now, age, S) { // draw the house as the sun sees it, only when the sun or the floors moved
    const X = this.three, on = (1 - S) * (this.noShade ? 0 : 1); this.G.sOn.value = on; if (on < .01 || this.G.sunC.value.r < .01) return;
    const d = this.G.sunD.value, key = [this.e, this.s, age < 6 ? age : 0].map(v => v.toFixed(3)).join(), turned = !this.shD || this.shD.distanceTo(d) > .002;
    if (key === this.shK && !(turned && now - this.shAt > 90)) return; this.shK = key; this.shAt = now; (this.shD ||= d.clone()).copy(d);
    const q = X.sunCam; q.position.copy(d).multiplyScalar(60); q.lookAt(0, 0, 0); q.updateMatrixWorld(); q.updateProjectionMatrix();
    this.G.sM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(q.projectionMatrix).multiply(q.matrixWorldInverse);
    this.G.sMap.value = null; X.scene.overrideMaterial = X.flat; X.renderer.setRenderTarget(X.shade); X.renderer.clear(); X.renderer.render(X.scene, q);
    if (this.noShade == null) { const g = X.renderer.getContext(); this.noShade = g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE; }
    X.renderer.setRenderTarget(null); X.scene.overrideMaterial = null; this.G.sMap.value = X.shade.depthTexture;
  }
  text(now, age, at, w) {
    const X = this.three, set = (el, t) => { if (el.textContent !== t) el.textContent = t; }, vis = clamp(age - 3.2);
    const full = { solar: ['Sun', w.solar], bat: ['Battery', w.soc], grid: [w.net > 0 ? 'From the grid' : 'To the grid', w.net], car: ['Car', w.carsoc], hp: ['Heat pump', w.hp], house: ['House uses', w.house], wan: ['Internet', w.down == null ? null : `↓ ${mbit(X.flows.find(f => f.key === 'down').w)}  ↑ ${mbit(X.flows.find(f => f.key === 'up').w)} Mbit/s`] };
    for (const [k, L] of Object.entries(this.lab)) {
      if (k === 'house') L.pos.set(Math.sin(this.ya) * 7, -1.5, Math.cos(this.ya) * 9); // always at the feet of the house
      if (L.snd) { // the album cover floats above the speaker. In a group only the leading speaker shows it
        const p = this.tune(L.snd), on = !!p && !(p.attributes.group_members?.length > 1 && p.attributes.group_members[0] !== SONOS[L.snd][0]); if (L.on !== on) { L.on = on; L.d.classList.toggle('on', on); } if (!on) continue;
        const pic = p.attributes.entity_picture || '', el = L.d.lastChild; if (L.pic !== pic) { L.pic = pic; el.textContent = pic ? '' : '♪'; el.style.backgroundImage = pic ? `url("${(this._h.hassUrl ? this._h.hassUrl(pic) : pic).replace(/["\\\n]/g, encodeURIComponent)}")` : ''; }
      }
      const v = this._v.copy(L.pos), side = this.s > .9 ? (this.s - .9) * 10 : 0; let o = L.tile ? side : L.room || L.snd ? vis : k === 'hp' || k === 'bat' ? vis : vis * (1 - clamp(this.s * 5));
      if (['bat', 'grid', 'car', 'wan', 'hp'].includes(k) && !((k === 'hp' || k === 'bat') && side) && !(k === 'bat' && this.e > .3)) o *= clamp(2.4 + 3 * (v.x * Math.sin(this.ya) + v.z * Math.cos(this.ya)) / Math.hypot(v.x, v.z)); // hidden behind the house
      if (L.f === 'roof') v.y += X.roof.position.y; else if (typeof L.f === 'number') v.multiplyScalar(X.floors[L.f].scale.x).add(X.floors[L.f].position);
      if (L.room) o *= Math.max(side, clamp(this.e * 2 - 1) * (this.W < 600 && !ROOMS[k.slice(2)].t ? 0 : 1));
      v.project(X.cam); L.d.style.opacity = v.z > 1 ? 0 : o;
      if (o > .01) L.d.style.transform = `translate(${(k === 'wan' ? clamp((v.x + 1) / 2 * this.W, 85, this.W - 85) : (v.x + 1) / 2 * this.W).toFixed(1)}px,${((1 - v.y) / 2 * this.Hh + (k === 'wan' && this.W < 600 ? 46 : 0)).toFixed(1)}px) translate(-50%,${L.snd ? -100 : -50}%)`;
      if (L.tile || L.snd || now - (L.at || 0) < 400) continue; L.at = now;
      if (L.room) { const r = ROOMS[k.slice(2)], s = this.T == null && r.t ? this._h.states[r.t] : null, t = s && !bad(s) ? parseFloat(r.t.startsWith('climate') ? s.attributes.current_temperature : s.state) : NaN; set(L.d.firstChild, r.n); set(L.d.lastChild, isNaN(t) ? '' : ` ${t.toFixed(1)}°`); }
      else { const [n, x] = full[k]; set(L.d.firstChild, n); set(L.d.lastChild, x == null ? '–' : k === 'wan' ? x : k === 'bat' || k === 'car' ? Math.round(x) + '%' : watts(x)); }
    }
    if (now - (this.tt || 0) < 120) return; this.tt = now;
    set(this.$('.clock'), hm(new Date(at))); set(this.$('.sig b'), this.sig.toLocaleString('en-GB'));
    let say;
    if (this.T != null) { const e = this.events.filter(x => x.t <= this.T).pop(); say = new Date(at).toLocaleDateString('en-GB', { weekday: 'long' }) + (e && this.T - e.t < 30 * 6e4 ? `, ${hm(new Date(e.t))}: ${e.r.n} light ${e.s}` : ''); }
    else if (this.note && now - this.note[1] < 6000) say = this.note[0];
    else { const n = Object.values(ROOMS).filter(r => r.l.some(i => this._h.states[i]?.state === 'on')).length; say = `${n ? n + (n === 1 ? ' room is' : ' rooms are') + ' lit' : 'All lights are off'}. Tap a room to change its light.`; }
    set(this.$('.say'), say);
    const a = this.air.now, far = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
    set(this.$('.wx'), WX[a.w] ? [WX[a.w], a.temp == null ? '' : Math.round(a.temp) + '°', a.kmh >= 5 ? `${Math.round(a.kmh)} km/h wind${a.from == null ? '' : ' from the ' + far[Math.round(a.from / 45) % 8]}` : ''].filter(Boolean).join(', ') : '');
  }
}
if (!customElements.get('casa-x')) customElements.define('casa-x', CasaX);
