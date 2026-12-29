// Casa X: the house as a live 3D model (Dec 2026). Loaded as an inline dashboard resource.
// Source of truth: dashboards/casa-x/ in home-assistant-config. The layout is made up, not the real floor plan.
const THREE_URLS = ['https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js', 'https://unpkg.com/three@0.170.0/build/three.module.min.js'];
const THREE_SRI = 'sha384-IDC7sAMAIMB/TZ6dgKKPPAKZ2bXXXP8+FBMBC8cU319eBhKITx+PaalhfDkDNH28';
const LAT = 52.28, LON = 5.17, DAY = 864e5, REPLAY_S = 45;

// floor, x0, z0, x1, z1 (metres), lights, temperature source, areas whose signals light up here
const ROOMS = {
  living: { n: 'Living room', f: 0, b: [-5, -4, 1, .5], l: ['light.lights_living_ceiling_helper', 'light.light_living_wall1up_light', 'light.wall_light_2_light'], t: 'sensor.thermometer_living_temperature', a: ['living_area'] },
  dining: { n: 'Dining', f: 0, b: [1, -4, 5, -.7], l: ['light.silicon_labs_ezsp_lights_dinning_ceiling', 'light.dining_table_light'] },
  kitchen: { n: 'Kitchen', f: 0, b: [1, -.7, 5, 2], l: ['light.lights_kitchen_ceiling_helper'] },
  play: { n: 'Playroom', f: 0, b: [-5, .5, -1.5, 4], l: ['light.light_playroom_ceiling_light'] },
  hall: { n: 'Hall', f: 0, b: [-1.5, .5, 1, 4], l: ['light.lights_hallway'], a: ['hallway'] },
  toilet: { n: 'Toilet', f: 0, b: [1, 2, 2.6, 4], l: ['light.philips_929003045001_01_light'], a: ['toilet'] },
  pantry: { n: 'Pantry', f: 0, b: [2.6, 2, 5, 4], l: ['light.signify_netherlands_b_v_lcl006_light'], a: ['washing_room'] },
  bed: { n: 'Bedroom', f: 1, b: [-5, -4, .3, 0], l: ['light.master_bedroom_spots'], t: 'climate.bedroom1', a: ['bedroom'] },
  bath: { n: 'Bathroom', f: 1, b: [.3, -4, 5, 0], l: ['light.lights_bathroom_ceiling_helper'], t: 'climate.bathroom', a: ['bathroom', 'bedroom_2'] },
  lili: { n: 'Lili', f: 1, b: [-5, 0, -1.5, 4], l: ['light.light_lili_light'], t: 'climate.bedroom2', a: ['bedroom_lili'] },
  landing: { n: 'Landing', f: 1, b: [-1.5, 0, 1, 4], l: ['light.lights_overloop'] },
  isa: { n: 'Isa', f: 1, b: [1, 0, 5, 4], l: ['light.ikea_of_sweden_jetstrom_3030_ceiling_light'], t: 'climate.bedroom3', a: ['bedroom3'] },
  office: { n: 'Office', f: 2, b: [-5, -4, 1.6, 4], l: ['light.office_desk_lamp', 'light.office_standing_lamp'], t: 'sensor.temperature_office_temperature', a: ['office'] },
  tech: { n: 'Technical room', f: 2, b: [1.6, -4, 5, 4], l: ['light.light_closet_light'], t: 'sensor.heat_pump_v2_technical_room_temperature', a: ['technical_closet', 'heatpump'] },
  deck: { n: 'Deck', f: 0, out: 1, b: [-5, -7.4, 5, -4.2], l: ['light.outside_decklights_light'] },
  garden: { n: 'Garden', f: 0, out: 1, b: [-5, -13, 5, -7.6], l: ['light.garden_lights'], a: ['outside'] },
  garage: { n: 'Garage', f: 0, out: 1, b: [7.4, -3, 11, 2.4], l: ['light.light_garage_outside_light'], a: ['car'] },
};
const P = { solar: 'sensor.total_solar', net: 'sensor.net_power', bat: 'sensor.marstek_venus_modbus_battery_power', soc: 'sensor.marstek_venus_modbus_battery_soc', car: 'sensor.tesla_wall_connector_total_power', carsoc: 'sensor.blue_thunder_battery', hp: 'sensor.hp_power_total', down: 'sensor.ucg_ultra_port_5_rx', up: 'sensor.ucg_ultra_port_5_tx' }; // down and up: internet port of the router, Mbit/s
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

function sunAt(ms) { // elevation and azimuth in radians
  const r = Math.PI / 180, d = ms / DAY - 10957.5, g = (357.529 + .98560028 * d) * r;
  const q = 280.459 + .98564736 * d, l = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * r, e = 23.439 * r;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l));
  const h = (280.46062 + 360.98564737 * d + LON) * r - ra, la = LAT * r;
  return { el: Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(h)), az: Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(la) - Math.tan(dec) * Math.cos(la)) };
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
.lab{position:absolute;left:0;top:0;pointer-events:none;white-space:nowrap;text-align:center;font-size:14px;text-shadow:0 1px 6px #000c;will-change:transform;transition:opacity .4s}
.lab b{display:block;font-size:18px;font-weight:650;font-variant-numeric:tabular-nums}.lab.r{font-size:13px;font-weight:600}.lab.r b{display:inline;font-size:13px;font-weight:500;opacity:.8}
.top{position:absolute;left:0;right:0;top:0;padding:calc(16px + env(safe-area-inset-top,0px)) 20px 0;display:flex;align-items:flex-start;gap:16px;pointer-events:none;text-shadow:0 1px 10px #0009}
.top button{pointer-events:auto;width:48px;height:48px;border-radius:24px;background:#0a1024a8;display:grid;place-items:center;flex:none}
.clock{font-size:44px;font-weight:650;letter-spacing:-.02em;line-height:1;font-variant-numeric:tabular-nums}.say{font-size:17px;margin-top:6px;max-width:34ch;min-height:1.3em}
.sig{margin-left:auto;text-align:right;font-size:14px}.sig b{display:block;font-size:24px;font-weight:650;font-variant-numeric:tabular-nums}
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
  setConfig(c) { this.cfg = c || {}; }
  getCardSize() { return 12; }
  set hass(h) {
    const old = this._h; this._h = h;
    if (old && old.states !== h.states && this.three) this.signals(old.states, h.states);
  }
  connectedCallback() {
    if (!this.shadowRoot) this.build();
    this.alive = true; this.start();
  }
  disconnectedCallback() {
    this.alive = false; cancelAnimationFrame(this.raf); this.stopShow = true;
    this.ro?.disconnect(); this.three?.renderer.dispose(); this.three?.renderer.forceContextLoss(); this.three = null;
    this.$('canvas')?.remove();
  }
  $(q) { return this.shadowRoot.querySelector(q); }
  build() {
    this.attachShadow({ mode: 'open' }).innerHTML = `<style>${CSS}</style><div class="app"><div class="labs"></div>
<div class="top"><button data-a="exit" aria-label="Back"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><div><div class="clock"></div><div class="say"></div></div><div class="sig"><b>0</b>signals from the house<br>since you opened this</div></div>
<div class="bar"><div class="card"></div><div class="time"><input type="range" min="0" max="1000" value="0" aria-label="Time in the last 24 hours"></div>
<div class="btns"><button data-a="open">Open the house</button><button data-a="replay">Relive the last 24 hours</button><button data-a="show">Light show</button></div></div><div class="msg">Building your house…</div></div>`;
    const app = this.$('.app');
    app.addEventListener('click', e => { const b = e.composedPath().find(x => x.dataset?.a); if (b) this.act(b.dataset.a, b.dataset.v); });
    const s = this.$('input');
    s.addEventListener('input', () => { this.playing = false; this.T = this.t0 + s.value / 1000 * DAY; });
    s.addEventListener('change', () => { this.playing = true; });
    this.sig = 0; this.e = 0; this.eTo = 0; this.T = null;
  }
  async start() {
    try { this.T3 ||= await loadThree(); } catch (e) { this.$('.msg').textContent = 'The 3D part could not be loaded. It needs the internet once.'; return; }
    if (!this.alive || this.three) return;
    try { this.scene3(); } catch (e) { console.error(e); this.$('.msg').textContent = 'This screen cannot show 3D.'; return; }
    this.$('.msg').style.opacity = 0;
    this.born = performance.now(); this.last = this.born;
    const loop = t => { if (!this.alive) return; this.raf = requestAnimationFrame(loop); this.frame(t); };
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
    const ids = LIGHTS.filter(i => this._h.states[i]), pw = Object.values(P);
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
    const G = this.G = { amb: { value: new T.Color() }, sunC: { value: new T.Color() }, sunD: { value: new T.Vector3(0, 1, 0) }, time: { value: 0 } };
    this.three = { renderer, scene, cam, rooms: {}, floors: [], flows: [], sparks: [] };
    const V = `varying vec3 p,n,c;varying float d;attribute vec3 color;void main(){p=position;n=normal;c=color;vec4 m=modelViewMatrix*vec4(position,1.);d=-m.z;gl_Position=projectionMatrix*m;}`;
    const F = `varying vec3 p,n,c;varying float d;uniform vec3 amb,sunC,sunD,L,A,B;uniform float pulse,hi;
void main(){vec3 N=normalize(n),v=vec3(0);vec3 q=A-p;float s=dot(q,q);v+=L*(.35+.65*max(dot(N,normalize(q)),0.))*5.5/(2.2+s);
q=B-p;s=dot(q,q);v+=L*(.35+.65*max(dot(N,normalize(q)),0.))*5.5/(2.2+s);
v+=amb*(.72+.28*N.y)+sunC*max(dot(N,sunD),0.)+vec3(1.,.72,.35)*(pulse*.35+hi*.18);
vec3 o=1.-exp(-c*v*1.7);gl_FragColor=vec4(o,1.);}`;
    const mat = u => new T.ShaderMaterial({ vertexShader: V, fragmentShader: F, uniforms: { ...G, L: { value: new T.Color(0, 0, 0) }, A: { value: new T.Vector3(0, -99, 0) }, B: { value: new T.Vector3(0, -99, 0) }, pulse: { value: 0 }, hi: { value: 0 }, ...u } });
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
    const land = [[new T.CylinderGeometry(21, 19.5, 1.2, 56), 0, -.72, -1, '#5d8a4c'], box(34, .06, 4.4, 0, -.1, 11.3, '#59606c'), box(3, .07, 5.2, 8.9, -.09, 6.6, '#8d8a86'), box(2, .07, 5.2, -.2, -.09, 6.6, '#a39a8c')];
    for (const [x, z, s] of [[-9, -9, 1.3], [-12, -3, 1], [-10.5, 4.6, .9], [9.5, -10, 1.2], [13.5, -5, 1.4], [13.6, 5.4, .9], [-6.8, -13, 1], [6.9, -14.2, 1.1], [-14.8, 2, 1.2]]) land.push(cyl(.16 * s, 1.6 * s, x, .6 * s, z, '#6b4b36'), ball(1.25 * s, x, 2.3 * s, z, '#4f8a55'), ball(.85 * s, x + .6 * s, 3.1 * s, z + .2, '#62a05f'));
    for (let i = -14; i < 15; i += 4) land.push(box(1.5, .07, .16, i, -.06, 11.3, '#d9dce2'));
    world.add(new T.Mesh(solid(land), mat()));

    // rooms
    const H = 2.5, floors = [0, 1, 2].map(() => { const g = new T.Group(); world.add(g); return g; });
    const furn = {
      living: [box(2.6, .45, .95, -3.2, .25, -3.1, '#7d8fb3'), box(2.6, .5, .25, -3.2, .65, -3.5, '#6c7ea3'), box(.95, .45, 1.7, -4.4, .25, -1.8, '#7d8fb3'), box(1.2, .3, .7, -2.6, .18, -1.7, '#b98d5f'), box(.12, 1, 1.9, .82, 1.1, -2, '#15171c'), box(2.9, .03, 2.2, -2.7, .05, -1.8, '#d8c5a8')],
      dining: [box(2.1, .1, 1, 3, .78, -2.4, '#b98d5f'), box(.15, .75, .8, 2.2, .38, -2.4, '#94703f'), box(.15, .75, .8, 3.8, .38, -2.4, '#94703f'), ...[2.4, 3, 3.6].flatMap(x => [box(.4, .5, .4, x, .25, -1.5, '#e4dccf'), box(.4, .5, .4, x, .25, -3.3, '#e4dccf')])],
      kitchen: [box(.65, .95, 2.4, 4.62, .48, .65, '#eceef0'), box(1.9, .95, .8, 2.7, .48, .6, '#dcdfe3'), box(2, .07, .9, 2.7, .99, .6, '#4a4f58'), box(.7, 2.1, .6, 4.6, 1.05, 1.6, '#c9ced6')],
      play: [box(1.1, .5, .6, -4.3, .25, 3.4, '#e0884f'), box(.5, .5, .5, -3, .25, 2.4, '#e9c04c'), box(.4, .4, .4, -2.6, .2, 1.8, '#5aa6c9'), ball(.32, -3.6, .32, 1.6, '#d9566b')],
      hall: Array.from({ length: 7 }, (_, i) => box(1, .3 * (i + 1), .32, .4, .15 * (i + 1), 3 - i * .32, '#c9a77d')),
      toilet: [box(.45, .45, .6, 1.8, .23, 3.3, '#f3f5f7')], pantry: [box(.5, 1.8, 1.6, 4.65, .9, 3, '#c4b49c')],
      bed: [box(2, .45, 2.1, -3, .25, -2.7, '#e8e2d8'), box(2.1, .9, .15, -3, .5, -3.8, '#8b6b4a'), box(2, .15, 1.2, -3, .52, -2.2, '#6d86b8'), box(.6, 2, 1.8, -.1, 1, -1.2, '#d9cdb9')],
      bath: [box(1.8, .6, .85, 3.9, .3, -3.4, '#f4f7f9'), box(1.4, .8, .5, 1.4, .4, -3.6, '#cbd3da'), box(1, .05, 1, 4.3, .05, -.7, '#9fb6c4')],
      lili: [box(1, .45, 1.9, -4.3, .25, 2.7, '#f0c9d8'), box(1, .4, .5, -2.2, .2, 3.5, '#c8a2dc'), ball(.25, -3, .25, 1.4, '#f0d264')],
      isa: [box(1, .45, 1.9, 4.3, .25, 2.7, '#b9dcc9'), box(1.2, .72, .55, 2.2, .36, 3.5, '#c9a77d')], landing: [box(.9, .03, 2.4, -.4, .05, 1.8, '#b9a78c')],
      office: [box(1.8, .08, .8, -2, .75, -2.6, '#c9a77d'), box(.9, .55, .06, -2, 1.12, -2.85, '#1b2130'), box(.5, .9, .5, -2, .45, -1.7, '#4b5568'), box(1.8, .5, .8, -3, .25, 2.2, '#7d8fb3')],
      tech: [cyl(.42, 1.7, 2.6, .85, -1.6, '#e7ebef'), box(.9, 1.3, .7, 4, .65, -1.6, '#d3dae1'), box(.9, .8, .5, 3, .4, 1.4, '#8e99a8')],
      deck: [box(1.6, .1, .9, 1.4, .72, -5.8, '#c9a77d'), box(.4, .45, .4, .8, .24, -6.6, '#8b98a8'), box(.4, .45, .4, 2, .24, -6.6, '#8b98a8')],
      garden: [ball(.5, -4, .35, -8.4, '#5da061'), ball(.6, 3.9, .4, -8.6, '#6cae62'), ball(.45, -1.5, .3, -12, '#e08aa0'), ball(.4, 1.2, .3, -12.2, '#ecc25d')], garage: [],
    };
    for (const [k, r] of Object.entries(ROOMS)) {
      const [x0, z0, x1, z1] = r.b, w = x1 - x0, d = z1 - z0, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, wall = r.f === 2 ? .8 : 1.15, wc = '#e9e2d6';
      const parts = [...furn[k]];
      if (k === 'deck') for (let i = 0; i < 8; i++) parts.push(box(w, .12, .34, mx, -.02, z0 + .2 + i * .4, i % 2 ? '#a87f57' : '#9b734c'));
      else if (k === 'garden') parts.push(box(w, .04, d, mx, -.11, mz, '#69994f'));
      else if (k === 'garage') parts.push(box(w, .1, d, mx, 0, mz, '#8d929b'), box(.12, 2.3, d, x0, 1.15, mz, wc), box(.12, 2.3, d, x1, 1.15, mz, wc), box(w, 2.3, .12, mx, 1.15, z0, wc), box(w + .3, .14, d + .3, mx, 2.36, mz, '#4d5563'));
      else {
        parts.push(box(w, .14, d, mx, -.05, mz, ['bath', 'toilet'].includes(k) ? '#a9bcc6' : ['tech', 'pantry'].includes(k) ? '#a8a9ab' : '#c79f72'));
        const t = .1, door = 1; // each inner wall belongs to the room on its low side
        if (x1 < 4.9) parts.push(box(t, wall, Math.max(.2, d - door), x1, wall / 2, z0 + (d - door) / 2, wc));
        if (z1 < 3.9) parts.push(box(Math.max(.2, w - door), wall, t, x0 + (w - door) / 2, wall / 2, z1, wc));
      }
      const u = { A: { value: new T.Vector3(x0 + w * .3, 2.1, z0 + d * .35) }, B: { value: new T.Vector3(x0 + w * .7, 2.1, z0 + d * .65) } };
      const me = new T.Mesh(solid(parts), mat(u)); floors[r.f].add(me);
      const hit = new T.Mesh(new T.BoxGeometry(w, H, d), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); hit.position.set(mx, H / 2, mz); hit.userData.k = k; floors[r.f].add(hit);
      const halos = [u.A, u.B].map(q => { const s = spr(Math.min(w, d) * 1.15 + .8); s.position.copy(q.value); floors[r.f].add(s); return s; });
      this.three.rooms[k] = { me, u: me.material.uniforms, hit, halos, cur: [0, 0, 0], pulse: 0, at: new T.Vector3(mx, 1.4, mz) };
    }

    // glass shell per floor, and the roof with the solar panels
    const line = (g, c, o) => new T.LineSegments(new T.EdgesGeometry(g), new T.LineBasicMaterial({ color: c, transparent: true, opacity: o }));
    const glass = this.glass = new T.MeshBasicMaterial({ color: '#9fc4e6', transparent: true, opacity: .07, depthWrite: false, side: T.DoubleSide });
    this.edge = [];
    for (const i of [0, 1]) {
      const g = new T.BoxGeometry(10.1, H + .2, 8.1), m = new T.Mesh(g, glass), l = line(g, '#fff0d8', .55); m.position.y = l.position.y = 1.2; floors[i].add(m, l); this.edge.push(l.material);
      const wins = []; for (const s of [-1, 1]) { for (const x of [-3.4, 0, 3.4]) wins.push([1.7, 1.3, x, s * 4.06, 0]); for (const z of [-2, 2]) wins.push([1.7, 1.3, s * 5.06, z, 1]); }
      for (const [w, h, a, b, side] of wins) { const q = line(new T.PlaneGeometry(w, h), '#ffffff', .4); side ? (q.position.set(a, 1.5, b), q.rotation.y = Math.PI / 2) : q.position.set(a, 1.5, b); floors[i].add(q); this.edge.push(q.material); }
    }
    const roof = this.three.roof = new T.Group(); world.add(roof);
    const rh = 3.3, sl = Math.hypot(4.3, rh), an = Math.atan2(rh, 4.3), pr = new T.Shape([[-4.3, 0], [4.3, 0], [0, rh]].map(q => new T.Vector2(...q)));
    const pg = new T.ExtrudeGeometry(pr, { depth: 10.4, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-5.2, 0, 0);
    const pl = line(pg, '#fff0d8', .6); roof.add(new T.Mesh(pg, glass), pl); this.edge.push(pl.material);
    this.panelU = { ...G, k: { value: 0 } };
    const panels = []; for (const s of [1, -1]) for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) panels.push([i, j, s]);
    const pm = new T.ShaderMaterial({ uniforms: this.panelU, vertexShader: 'varying vec2 u;varying float x;void main(){u=uv;vec4 w=instanceMatrix*vec4(position,1.);x=w.x;gl_Position=projectionMatrix*modelViewMatrix*w;}', fragmentShader: 'varying vec2 u;varying float x;uniform vec3 amb,sunC;uniform float k,time;void main(){vec2 g=abs(fract(u*vec2(6.,4.))-.5);float l=smoothstep(.44,.5,max(g.x,g.y));float w=pow(.5+.5*sin(x*.9+u.y*2.-time*2.2),8.);vec3 c=vec3(.05,.09,.2)*(1.+amb+sunC)+l*vec3(.16,.22,.34)*(.4+amb.b)+k*(w*vec3(1.,.72,.25)*.85+vec3(.24,.15,.03));gl_FragColor=vec4(c,1.);}' });
    const im = new T.InstancedMesh(new T.BoxGeometry(1.45, .07, 2.05), pm, panels.length), o = new T.Object3D();
    panels.forEach(([i, j, s], n) => { const q = sl * (.3 + j * .4); o.position.set(-3.9 + i * 1.56, q * Math.sin(an) + .1 * Math.cos(an), s * (4.3 - q * Math.cos(an)) + s * .1 * Math.sin(an)); o.rotation.set(s * an, 0, 0); o.updateMatrix(); im.setMatrixAt(n, o.matrix); });
    roof.add(im);

    // battery, car, power line
    const things = new T.Group(); world.add(things);
    things.add(new T.Mesh(solid([box(.9, .2, .9, -6.6, 0, 1.4, '#3c4452'), box(.9, .12, .9, -6.6, 2.55, 1.4, '#3c4452'), box(.16, 6.4, .16, -9.4, 3.2, 7.4, '#6b5240'), box(1.9, .12, .12, -9.4, 5.9, 7.4, '#6b5240'),
      box(1.8, .5, 4.2, 8.9, .55, 6.6, '#2f6fb7'), box(1.5, .5, 2.2, 8.9, 1.02, 6.5, '#1c2a3d'), box(1.4, .06, 1.6, 8.9, 1.3, 6.5, '#2f6fb7'), ...[-1, 1].flatMap(s => [5.2, 8].map(z => box(.25, .6, .6, 8.9 + s * .85, .3, z, '#14161b')))]), mat()));
    const bt = this.three.bat = new T.Mesh(new T.BoxGeometry(.66, 1, .66), new T.MeshBasicMaterial({ color: '#5fe08f', transparent: true, opacity: .85 })); bt.position.set(-6.6, .1, 1.4); things.add(bt);
    const bl = line(new T.BoxGeometry(.8, 2.4, .8), '#c9ffe0', .5); bl.position.set(-6.6, 1.3, 1.4); things.add(bl);
    this.three.batGlow = spr(4, '#4be08a', .5); this.three.batGlow.position.set(-6.6, 1.3, 1.4); things.add(this.three.batGlow);
    this.three.core = spr(3.4, '#ffd9a0', .9); world.add(this.three.core);

    // energy: glowing dots that travel along a curve; number and speed follow the real power
    const N = 70, mk = (key, color) => {
      const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(new Float32Array(N * 3), 3));
      const pts = new T.Points(g, new T.PointsMaterial({ map: glow, size: .85, color, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); pts.frustumCulled = false; world.add(pts);
      const ln = new T.Line(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(new Float32Array(41 * 3), 3)), new T.LineBasicMaterial({ color, transparent: true, opacity: .25, blending: T.AdditiveBlending, depthWrite: false })); ln.frustumCulled = false; world.add(ln);
      this.three.flows.push({ key, pts, ln, w: 0, ph: 0, c: new T.QuadraticBezierCurve3(new T.Vector3(), new T.Vector3(), new T.Vector3()) });
    };
    mk('solar', '#ffc23d'); mk('bat', '#4be08a'); mk('grid', '#7db7ff'); mk('car', '#6fd0ff'); mk('hp', '#ff7d5c'); mk('down', '#b388ff'); mk('up', '#ff7ad1');

    // sparks: every real state change in Home Assistant
    const ng = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(new Float32Array(180 * 3).fill(-999), 3));
    this.three.spk = new T.Points(ng, new T.PointsMaterial({ map: glow, size: .7, color: '#fff3d6', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); this.three.spk.frustumCulled = false; world.add(this.three.spk);

    // rain or snow
    const rp = new Float32Array(900 * 3); for (let i = 0; i < 900; i++) { rp[i * 3] = (Math.random() - .5) * 44; rp[i * 3 + 1] = Math.random() * 24; rp[i * 3 + 2] = (Math.random() - .5) * 44; }
    this.three.rain = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(rp, 3)), new T.PointsMaterial({ size: .13, color: '#cfe2ff', transparent: true, opacity: .7, depthWrite: false })); this.three.rain.visible = false; world.add(this.three.rain);

    Object.assign(this.three, { sky, stars, sun, moon, world, floors }); this.labels(); this.controls(renderer.domElement);
    this.ratio = Math.min(devicePixelRatio || 1, 1.5); this.slow = 0;
    const size = () => { const a = this.$('.app'), w = a.clientWidth, h = a.clientHeight; if (!w) return; renderer.setPixelRatio(this.ratio); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); this.W = w; this.Hh = h; };
    this.size = size; this.ro = new ResizeObserver(size); this.ro.observe(this.$('.app')); size();
    this.yaw = .62; this.pitch = .3; this.zoom = 1;
  }
  labels() {
    const L = this.$('.labs'), T = this.T3; L.innerHTML = ''; this.lab = {};
    const add = (k, pos, f, room) => { const d = document.createElement('div'); d.className = 'lab' + (room ? ' r' : ''); d.append(document.createElement('span'), document.createElement('b')); L.append(d); this.lab[k] = { d, pos: new T.Vector3(...pos), f, room, t: '' }; };
    add('solar', [0, 4.3, 0], 'roof'); add('bat', [-6.6, 3.5, 1.4]); add('grid', [-9.4, 7.2, 7.4]); add('car', [8.9, 2.4, 6.6]); add('wan', [-3.6, .6, 11.4]); add('house', [0, -1.5, 5.6]);
    for (const [k, r] of Object.entries(ROOMS)) { const [a, b, c, d] = r.b; add('r_' + k, [(a + c) / 2, .9, (b + d) / 2], r.f, 1); }
  }
  controls(el) {
    const ps = new Map(); let moved = 0, pinch = 0;
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); ps.set(e.pointerId, [e.clientX, e.clientY]); if (ps.size === 1) moved = 0; pinch = 0; this.touch = performance.now(); });
    el.addEventListener('pointermove', e => {
      const o = ps.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; ps.set(e.pointerId, [e.clientX, e.clientY]); this.touch = performance.now(); moved += Math.abs(dx) + Math.abs(dy);
      if (ps.size > 1) { const [a, b] = [...ps.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) this.zoom = clamp(this.zoom * pinch / q, .45, 1.6); pinch = q; }
      else if (moved > 8) { this.yaw -= dx * .006; this.pitch = clamp(this.pitch + dy * .005, .06, 1.35); }
    });
    const up = e => { if (ps.delete(e.pointerId) && !ps.size && moved < 9 && e.type === 'pointerup') this.tap(e); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); this.zoom = clamp(this.zoom * (1 + e.deltaY * .001), .45, 1.6); this.touch = performance.now(); }, { passive: false });
  }
  tap(e) {
    const T = this.T3, r = this.$('.app').getBoundingClientRect(), c = new T.Raycaster();
    c.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), this.three.cam);
    const h = c.intersectObjects(Object.values(this.three.rooms).map(x => x.hit))[0];
    h ? this.room(h.object.userData.k) : this.close();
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
    this.card(r.n, use.length ? `This is the real light. It is ${on ? 'on' : 'off'} now.` : 'The light here is not reachable now.', rows);
  }
  async call(d, s, data) { try { await this._h.callService(d, s, data); return true; } catch (e) { console.error(e); this.note = ['Home Assistant did not accept that.', performance.now()]; return false; } }
  ids(k, colorOnly) { return ROOMS[k].l.filter(i => { const s = this._h.states[i]; return !bad(s) && (!colorOnly || (s.attributes.supported_color_modes || []).some(m => ['xy', 'hs', 'rgb'].includes(m))); }); }
  async act(a, v) {
    if (a === 'exit') { this.stopShow = true; if (history.length > 1) history.back(); else { history.pushState(null, '', '/'); window.dispatchEvent(new Event('location-changed')); } }
    if (a === 'close') this.close();
    if (a === 'open') { this.eTo = this.eTo ? 0 : 1; this.touch = 0; const b = this.$('[data-a=open]'); b.textContent = this.eTo ? 'Close the house' : 'Open the house'; b.classList.toggle('on', !!this.eTo); }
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
      const k = Object.keys(ROOMS).find(q => ROOMS[q].l.includes(id)) || Object.keys(ROOMS).find(q => ROOMS[q].a?.includes(ar)) || (/heat_pump|hp_|marstek|venus|wtw/.test(id) ? 'tech' : /opendtu|solar|roof_|inverter/.test(id) ? 'roof' : null);
      if (!k || this.T != null) continue;
      if (this.three.sparks.length < 170) this.three.sparks.push({ k, t: 0, x: Math.random() - .5, z: Math.random() - .5 });
      if (id.startsWith('light.')) this.three.rooms[k].pulse = 1;
    }
  }

  // ---------- every frame ----------
  frame(now) {
    const T = this.T3, X = this.three, dt = clamp((now - this.last) / 1000, 0, .1), age = (now - this.born) / 1000; this.last = now;
    if (!this._h || !this.W) return;
    this.G.time.value = age;
    if (age > 5) { this.slow = this.slow * .97 + dt * .03; if (this.slow > .031 && this.ratio > .7 && age - (this.rt || 5) > 3) { this.ratio *= .82; this.rt = age; this.size(); } }
    if (this.T != null) {
      if (this.playing) { this.T += dt * DAY / REPLAY_S; this.$('input').value = (this.T - this.t0) / DAY * 1000; }
      if (this.T >= this.t1) { this.T = this.t1; this.hold += dt; if (this.playing && this.hold > 2) this.leaveReplay(); } else this.hold = 0;
    }
    const at = this.T ?? Date.now(), s = sunAt(at), day = clamp((s.el + .06) / .28), dusk = Math.exp(-(((s.el - .02) / .13) ** 2)), C = (o, a, b, t) => o.set(a).lerp(this._c.set(b), t);
    this._c ||= new T.Color(); this._v ||= new T.Vector3();
    const el = Math.max(s.el, -.4), up = Math.max(.12, s.el * 1.6); // south is the street side
    this.G.sunD.value.set(-Math.sin(s.az) * Math.cos(el), up, Math.cos(s.az) * Math.cos(el)).normalize();
    X.sun.position.set(-Math.sin(s.az) * Math.cos(el) * 150, Math.sin(el) * 170, Math.cos(s.az) * Math.cos(el) * 150); X.sun.material.opacity = clamp((s.el + .08) * 9);
    X.moon.position.set(60, 85, -110); X.moon.material.opacity = 1 - day;
    const wx = this._h.states['weather.forecast_home']?.state || '', grey = this.T == null && /cloud|rain|pour|snow|fog/.test(wx) ? .45 : 0;
    C(X.sky.material.uniforms.a.value, '#050919', '#4d92cf', day).lerp(this._c.set('#73879c'), grey * day); C(X.sky.material.uniforms.b.value, '#101b38', '#c4dff0', day).lerp(this._c.set('#b4c0cb'), grey * day);
    X.sky.material.uniforms.h.value.set('#ff7a3c').multiplyScalar(dusk * (.95 - grey * .5));
    X.stars.material.opacity = 1 - day;
    C(this.G.amb.value, '#1b2647', '#8a9bb0', day); this.G.sunC.value.set('#ffd9a8').multiplyScalar(day * (.75 - grey * .4)).lerp(this._c.set('#ff9a5c'), dusk * .25);
    this.glass.opacity = .05 + day * .05; for (const m of this.edge) m.opacity = .3 + .3 * (1 - day);

    // floors fall into place, then the house opens and closes
    this.e += (this.eTo - this.e) * (1 - Math.exp(-dt * 3.2));
    const drop = i => { const t = clamp((age - .3 - i * .45) / 1.3); return (1 - (1 - (1 - t) ** 4)) * 26; };
    X.floors.forEach((f, i) => { f.position.y = i * 2.75 + i * 3.1 * this.e + drop(i); });
    X.roof.position.y = 5.4 + 8.2 * this.e + drop(3);
    const core = this._v.set(0, 2.6 + 2.6 * this.e, 0).clone(); X.core.position.copy(core); X.core.scale.setScalar(2.6 + .3 * Math.sin(age * 2.4)); X.core.material.opacity = .75 * clamp(age - 2);

    for (const [k, r] of Object.entries(ROOMS)) {
      const q = X.rooms[k], to = this.lightOf(r), v = 1 - Math.exp(-dt * 6); let m = 0;
      to.forEach((x, i) => { q.cur[i] += (x - q.cur[i]) * v; m = Math.max(m, q.cur[i]); });
      q.pulse *= Math.exp(-dt * 1.6); q.u.L.value.setRGB(...q.cur); q.u.pulse.value = q.pulse; q.u.hi.value = this.sel === k ? 1 : 0;
      q.halos.forEach(h => { h.material.color.setRGB(...q.cur); h.material.opacity = (r.out ? .5 : .62) * (1 - day * .68); h.visible = m > .02; });
      q.hit.material.color.setRGB(...q.cur); q.hit.material.opacity = r.out ? 0 : m * .1; q.hit.visible = true;
    }

    // energy. Battery power: + charges, - gives back. Net power: + from the grid, - to the grid
    const w = Object.fromEntries(Object.keys(P).map(k => [k, this.num(P[k])])); w.house = w.net == null ? null : Math.max(0, w.net + (w.solar || 0) - (w.bat || 0));
    this.panelU.k.value += (clamp((w.solar || 0) / 2500, 0, 1) ** .5 - this.panelU.k.value) * .05;
    const soc = clamp((w.soc ?? 0) / 100); X.bat.scale.y = Math.max(.03, 2.3 * soc); X.bat.position.y = .12 + X.bat.scale.y / 2; X.bat.material.color.set(soc < .2 ? '#ff8a5c' : '#5fe08f');
    const pos = { solar: [0, X.roof.position.y + 2, 0], bat: [-6.6, 1.5, 1.4], grid: [-9.4, 5.9, 7.4], car: [8.9, 1, 5], hp: [3.6, X.floors[2].position.y + 1, -1.6], down: [-1.9, .2, 10.8], up: [-.7, .2, 10.8] }, pw = { solar: w.solar, bat: w.bat == null ? null : -w.bat, grid: w.net, car: w.car == null ? null : -w.car, hp: w.hp == null ? null : -w.hp, down: w.down, up: w.up == null ? null : -w.up };
    for (const f of X.flows) {
      // internet runs in at the front door, on a log scale: 1 Mbit/s is a trickle, 1000 a torrent. The router reports every second in bursts, so smooth it
      const wan = f.key === 'down' || f.key === 'up', p = pw[f.key] || 0, mag = Math.abs(p) < (wan ? .01 : 20) ? 0 : Math.abs(p); f.w += (mag - f.w) * (wan ? 1 - Math.exp(-dt / (this.T == null ? 2.5 : .3)) : .06);
      const k = wan ? clamp(Math.log10(1 + f.w) / 3) : 0;
      f.c.v0.set(...pos[f.key]); f.c.v2.copy(core); f.c.v1.addVectors(f.c.v0, f.c.v2).multiplyScalar(.5); f.c.v1.y += f.key === 'solar' ? 0 : 1.8; if (wan) { f.c.v1.set(pos[f.key][0], .6, 4); f.pts.material.size = .8 + k; }
      const n = wan ? (f.w < .005 ? 0 : Math.round(4 + k * 66)) : f.w < 15 ? 0 : Math.round(clamp(6 + f.w / 45, 6, 70)); f.ph += dt * (wan ? .12 + k * .9 : .16 + clamp(f.w / 6000) * .35) * Math.sign(p || 1);
      const a = f.pts.geometry.attributes.position; for (let i = 0; i < n; i++) { f.c.getPoint((((i / n + f.ph) % 1) + 1) % 1, this._v); a.setXYZ(i, this._v.x + Math.sin(i * 12.9) * .16, this._v.y + Math.sin(i * 7.7 + age) * .16, this._v.z + Math.cos(i * 4.1) * .16); }
      a.needsUpdate = true; f.pts.geometry.setDrawRange(0, n); f.pts.material.opacity = clamp(age - 2.5);
      const b = f.ln.geometry.attributes.position; for (let i = 0; i < 41; i++) { f.c.getPoint(i / 40, this._v); b.setXYZ(i, this._v.x, this._v.y, this._v.z); } b.needsUpdate = true; f.ln.material.opacity = clamp(age - 2.5) * (n ? .35 : .09);
    }
    // sparks
    const sa = X.spk.geometry.attributes.position; X.sparks = X.sparks.filter(q => (q.t += dt * .75) < 1);
    for (let i = 0; i < 180; i++) { const q = X.sparks[i]; if (!q) { sa.setXYZ(i, 0, -999, 0); continue; }
      if (q.k === 'roof') this._v.set(q.x * 8, X.roof.position.y + 2, q.z * 3); else { const r = ROOMS[q.k]; this._v.copy(X.rooms[q.k].at); this._v.x += q.x * (r.b[2] - r.b[0]) * .7; this._v.z += q.z * (r.b[3] - r.b[1]) * .7; this._v.y += X.floors[r.f].position.y; }
      const t = ease(q.t); this._v.lerp(core, t); this._v.y += Math.sin(t * Math.PI) * 1.6; sa.setXYZ(i, this._v.x, this._v.y, this._v.z); }
    sa.needsUpdate = true;
    const wet = this.T == null && /rain|pour|snow|hail/.test(wx), snow = /snow/.test(wx); X.rain.visible = wet;
    if (wet) { const a = X.rain.geometry.attributes.position; for (let i = 0; i < 900; i++) { let y = a.getY(i) - dt * (snow ? 2 : 17); if (y < 0) y += 24; a.setY(i, y); } a.needsUpdate = true; }

    // camera: swoop in, then drift until someone touches it
    if (!this.touch || now - this.touch > 6000) this.yaw += dt * (this.T != null ? .1 : .07);
    const intro = 1 - ease(clamp(age / 4.2)), fit = Math.max(1, (1.45 / Math.max(.42, this.W / this.Hh)) ** .68), D = (30.5 + 11 * this.e) * this.zoom * fit + intro * 70, ph = clamp(this.pitch + intro * .75, .06, 1.4), ya = this.yaw - intro * 2.6, cy = 2.9 + 3.6 * this.e;
    X.cam.position.set(Math.sin(ya) * Math.cos(ph) * D, cy + Math.sin(ph) * D, Math.cos(ya) * Math.cos(ph) * D - .5); X.cam.lookAt(0, cy - 1.7, -.5);
    X.renderer.render(X.scene, X.cam);
    if (location.search.includes('debug') && now - (this.dbg || 0) > 1000) { // the tablet's own screenshots leave the 3D part out, so say in words what was drawn
      const g = X.renderer.getContext(), p = new Uint8Array(4), d = [.5, .2, .8].map(y => { g.readPixels(g.drawingBufferWidth / 2, g.drawingBufferHeight * y, 1, 1, g.RGBA, g.UNSIGNED_BYTE, p); return [...p.slice(0, 3)].join('/'); }), r = this.$('[data-a=open]').getBoundingClientRect();
      this.note = [`${((X.renderer.info.render.frame - (this.fr || 0)) * 1000 / (now - this.dbg)).toFixed(0)} fps, ratio ${this.ratio.toFixed(2)}, pixels ${d.join(' ')}, error ${g.getError()}, screen ${innerWidth}x${innerHeight}, button ${r.top.toFixed(0)}-${r.bottom.toFixed(0)}`, now]; this.dbg = now; this.fr = X.renderer.info.render.frame;
    }
    this.text(now, age, at, w);
  }
  text(now, age, at, w) {
    const X = this.three, set = (el, t) => { if (el.textContent !== t) el.textContent = t; }, vis = clamp(age - 3.2);
    const full = { solar: ['Sun', w.solar], bat: ['Battery', w.soc], grid: [w.net > 0 ? 'From the grid' : 'To the grid', w.net], car: ['Car', w.carsoc], house: ['House uses', w.house], wan: ['Internet', w.down == null ? null : `↓ ${mbit(X.flows.find(f => f.key === 'down').w)}  ↑ ${mbit(X.flows.find(f => f.key === 'up').w)} Mbit/s`] };
    for (const [k, L] of Object.entries(this.lab)) {
      const v = this._v.copy(L.pos); let o = vis;
      if (L.f === 'roof') v.y += X.roof.position.y; else if (typeof L.f === 'number') v.y += X.floors[L.f].position.y;
      if (L.room) o *= clamp(this.e * 2 - 1) * (this.W < 600 && !ROOMS[k.slice(2)].t ? 0 : 1);
      v.project(X.cam); L.d.style.opacity = v.z > 1 ? 0 : o;
      if (o > .01) L.d.style.transform = `translate(${(k === 'wan' ? clamp((v.x + 1) / 2 * this.W, 85, this.W - 85) : (v.x + 1) / 2 * this.W).toFixed(1)}px,${((1 - v.y) / 2 * this.Hh + (k === 'wan' && this.W < 600 ? 46 : 0)).toFixed(1)}px) translate(-50%,-50%)`;
      if (now - (L.at || 0) < 400) continue; L.at = now;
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
  }
}
if (!customElements.get('casa-x')) customElements.define('casa-x', CasaX);
