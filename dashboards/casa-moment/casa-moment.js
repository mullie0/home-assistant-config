// Casa Moment: one page that changes with the time of day (concept A, Dec 2026).
// Source of truth: dashboards/casa-moment/ in home-assistant-config. Loaded as an inline dashboard resource.
const L = (n, g, ...e) => ({ n, g, e });
const ROOMS = {
  living: L('Living', 'Downstairs', 'light.lights_living_ceiling_helper'),
  wall: L('Living wall', 'Downstairs', 'light.light_living_wall1up_light', 'light.wall_light_2_light'),
  kitchen: L('Kitchen', 'Downstairs', 'light.lights_kitchen_ceiling_helper'),
  dining: L('Dining', 'Downstairs', 'light.silicon_labs_ezsp_lights_dinning_ceiling', 'light.dining_table_light'),
  pantry: L('Pantry', 'Downstairs', 'light.signify_netherlands_b_v_lcl006_light'),
  play: L('Playroom', 'Downstairs', 'light.light_playroom_ceiling_light'),
  hall: L('Hall', 'Downstairs', 'light.lights_hallway'),
  toilet: L('Toilet', 'Downstairs', 'light.philips_929003045001_01_light'),
  landing: L('Landing', 'Upstairs', 'light.lights_overloop'),
  bath: L('Bathroom', 'Upstairs', 'light.lights_bathroom_ceiling_helper'),
  bed: L('Bedroom', 'Upstairs', 'light.master_bedroom_spots'),
  lili: L('Lili', 'Upstairs', 'light.light_lili_light'),
  isa: L('Isa', 'Upstairs', 'light.ikea_of_sweden_jetstrom_3030_ceiling_light'),
  office: L('Office', 'Upstairs', 'light.office_desk_lamp', 'light.office_standing_lamp'),
  garden: L('Garden', 'Outside', 'light.garden_lights'),
  deck: L('Deck', 'Outside', 'light.outside_decklights_light'),
  garage: L('Garage', 'Outside', 'light.light_garage_outside_light'),
};
const MAIN = ['living', 'kitchen', 'dining', 'pantry'];
const DOORS = { 'lock.frontdoor': 'Front door', 'lock.backdoor': 'Back door' };
const HEAT = { 'climate.ground_floor_2': 'Downstairs', 'climate.bathroom': 'Bathroom', 'climate.bedroom1': 'Bedroom', 'climate.bedroom2': 'Lili', 'climate.bedroom3': 'Isa' };
const SPK = { 'media_player.sonos_living': 'Living', 'media_player.kitchen': 'Kitchen', 'media_player.bedroom': 'Bathroom', 'media_player.dining_room': 'Bedroom' };
const CALS = ['mucho', 'gezin', 'thuis', 'lilian', 'isa', 'school', 'afvalbeheer_gad'];
const WX = { 'clear-night': 'clear', sunny: 'sunny', partlycloudy: 'partly cloudy', cloudy: 'cloudy', fog: 'foggy', rainy: 'rainy', pouring: 'pouring', snowy: 'snowy', 'snowy-rainy': 'sleet', windy: 'windy', 'windy-variant': 'windy', lightning: 'thunder', 'lightning-rainy': 'thunder', hail: 'hail' };
const MOMENTS = { morning: ['mdi:weather-sunset-up', 'Morning'], day: ['mdi:white-balance-sunny', 'Day'], evening: ['mdi:sofa', 'Evening'], night: ['mdi:weather-night', 'Night'] };
const AWAY = ['mdi:map-marker-outline', 'Away from home'];
const CAMS = { 'camera.doorcam': 'Front door', 'camera.backyard': 'Garden' };
const TALK = '/casa-phone/home#doorbell'; // two-way talk still lives on the old page
const RING = 'event.outside_doorbell_doorbell', RING_MS = 9e4;
// Same names, colours, start hour and helper as the kitchen tablet (casa_mucho, familyboard/src/config.ts), so one check mark counts everywhere.
const BIN = { cal: 'afvalbeheer_gad', out: 'input_datetime.bins_outside_for', from: 16 };
const BINS = [[/gft|groente/i, 'Green bin', '#3B7F37', 'mdi:leaf'], [/papier/i, 'Paper bin', '#2D56A3', 'mdi:newspaper-variant-multiple-outline'], [/rest|pmd/i, 'Rest + plastic bin', '#5A5F66', 'mdi:trash-can-outline'], [/kerstbo/i, 'Christmas tree', '#3B7F37', 'mdi:pine-tree']];
const GUEST = 'input_datetime.casa_guest_until';
const TABS = { now: ['mdi:creation', 'Now'], rooms: ['mdi:lightbulb-group-outline', 'Rooms'], music: ['mdi:music', 'Music'], house: ['mdi:home-outline', 'House'] };
const K0 = 2000, K1 = 5500, BAD = ['unavailable', 'unknown', undefined];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ico = i => `<ha-icon icon="${i}"></ha-icon>`;
const hm = d => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const day0 = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const row = (i, t, s, r = '') => `<div class="row">${ico(i)}<div><b>${esc(t)}</b><span>${esc(s)}</span></div>${r}</div>`;
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const btn = (a, t, d = '', c = '') => `<button class="${c}" data-a="${a}" ${d}>${t}</button>`;

function morph(a, b) { // update the page in place, so nothing flickers or loses its scroll position
  const x = [...a.childNodes], y = [...b.childNodes];
  y.forEach((n, i) => {
    const o = x[i];
    if (!o) a.append(n);
    else if (o.nodeName !== n.nodeName) o.replaceWith(n);
    else if (n.nodeType === 3) { if (o.data !== n.data) o.data = n.data; }
    else {
      for (const t of [...o.attributes]) if (!n.hasAttribute(t.name)) o.removeAttribute(t.name);
      for (const t of n.attributes) if (o.getAttribute(t.name) !== t.value) o.setAttribute(t.name, t.value);
      if (n.nodeName !== 'HA-ICON') morph(o, n);
    }
  });
  x.slice(y.length).forEach(n => n.remove());
}

const CSS = `
:host{display:block}
*{box-sizing:border-box;margin:0;-webkit-tap-highlight-color:transparent}
button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer;text-align:inherit}
:focus-visible{outline:3px solid var(--fg);outline-offset:2px}
ha-icon{flex:none;display:block;--mdc-icon-size:24px}
.app{position:fixed;inset:0;z-index:6;display:flex;flex-direction:column;background:var(--bg);color:var(--fg);font-family:Figtree,ui-rounded,"SF Pro Rounded",system-ui,Roboto,sans-serif;line-height:1.3;user-select:none;-webkit-user-select:none}
.app.edit{position:relative;min-height:80vh;z-index:0}
.morning{--bg:linear-gradient(#FFD9A0,#FFF1DC 58%);--fg:#3B2410;--card:#ffffffa6;--track:#3b241024;--acc:#F08A24;--accfg:#2B1602;--fill:#FFB84D;--fillfg:#3B1A08;--foot:#FFF1DC}
.day{--bg:linear-gradient(#BFE1F3,#F2F8F6 58%);--fg:#12303F;--card:#ffffffb3;--track:#12303f20;--acc:#1F6F8F;--accfg:#fff;--fill:#FFC861;--fillfg:#3B2408;--foot:#F2F8F6}
.evening{--bg:linear-gradient(#C9502F,#7A2A3C 62%,#5A2238);--fg:#FFF3E6;--card:#ffffff21;--track:#0000003d;--acc:#FFB84D;--accfg:#3B1A08;--fill:#FFB84D;--fillfg:#3B1A08;--foot:#5A2238}
.night{--bg:linear-gradient(#141A3A,#0B0E22);--fg:#E8ECFF;--card:#ffffff17;--track:#ffffff1c;--acc:#39459A;--accfg:#fff;--fill:#F4E7B8;--fillfg:#1A2150;--foot:#0B0E22}
.away{--bg:linear-gradient(#24564E,#12302E 70%);--fg:#ECF7F0;--card:#ffffff1c;--track:#ffffff21;--acc:#BFE3C8;--accfg:#12302E;--fill:#F2D98B;--fillfg:#2E2508;--foot:#12302E}
.cams{display:grid;grid-template-columns:1fr 1fr;gap:10px}.cams button{position:relative;aspect-ratio:4/3;border-radius:22px;overflow:hidden;background:var(--card)}.cams img{width:100%;height:100%;object-fit:cover;display:block}.cams span{position:absolute;left:8px;bottom:8px;padding:4px 10px;border-radius:12px;background:#000000a6;color:#fff;font-size:14px;font-weight:600}
.top{display:flex;align-items:center;padding:calc(8px + var(--safe-area-inset-top,env(safe-area-inset-top,0px))) 14px 0}
.top button{width:46px;height:44px;display:grid;place-items:center;border-radius:22px;opacity:.62}.top .on{opacity:1;background:var(--card)}.top .menu{margin-left:auto;opacity:.9}
.body{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:18px 22px 26px}
.in{max-width:460px;margin:0 auto;display:grid;gap:14px}
h1{font-size:36px;font-weight:700;letter-spacing:-.7px;line-height:1.1}h2{font-size:19px;font-weight:650;margin:10px 4px 0}
.sub{font-size:18px;margin-top:6px;opacity:.88}
.col{display:grid;gap:12px;align-content:start;min-width:0}
.big{width:100%;min-height:230px;border-radius:38px;background:var(--acc);color:var(--accfg);padding:26px;display:flex;flex-direction:column;justify-content:space-between;gap:20px;transition:transform .15s}.big:active{transform:scale(.98)}
.big ha-icon{--mdc-icon-size:50px}.big b{display:block;font-size:31px;line-height:1.08;letter-spacing:-.5px}.big span{display:block;font-size:17px;margin-top:8px}
.row{display:flex;align-items:center;gap:14px;padding:12px 16px;min-height:66px;border-radius:22px;background:var(--card);width:100%}
.row>div{flex:1;min-width:0}.row b{display:block;font-size:17px;font-weight:600}.row span{display:block;font-size:15px;opacity:.86}
.pill{flex:none;min-width:44px;min-height:44px;padding:0 16px;border-radius:22px;background:var(--acc);color:var(--accfg);font-weight:600;font-size:16px;text-align:center}.pill.soft{background:var(--track);color:inherit}
.card{border-radius:32px;background:var(--card);padding:18px;display:grid;gap:10px}
.dim{position:relative;height:68px;border-radius:23px;background:var(--track);overflow:hidden;touch-action:pan-y;cursor:pointer}
.dim>div{position:absolute;inset:0;display:flex;align-items:center;justify-content:space-between;padding:0 20px;font-size:19px}.dim b{font-weight:650}.dim .fill{background:var(--fill);color:var(--fillfg);transition:clip-path .25s}.drag .fill{transition:none!important}
.dim[aria-disabled=true]{opacity:.5}
.warm{display:flex;gap:12px;align-items:center;font-size:15px;padding:4px}.warm>div{flex:1;height:44px;position:relative;touch-action:pan-y;cursor:pointer}.warm>div:before{content:"";position:absolute;inset:7px 0;border-radius:15px;background:linear-gradient(90deg,#FF9A3C,#FFE2B0,#E9F1FF)}.warm i{position:absolute;top:4px;width:36px;height:36px;margin-left:-18px;border-radius:50%;background:#fff;border:5px solid #FFC477}.warm.off{opacity:.45;pointer-events:none}
.chk{display:flex;align-items:center;gap:16px;font-size:20px;padding:15px 2px;border-bottom:1px solid var(--track);width:100%}.chk b{font-weight:600}.chk span{margin-left:auto;opacity:.82;font-size:17px;text-align:right}.chk.no{opacity:.5}
.chips{display:flex;flex-wrap:wrap;gap:8px}.chip{min-height:44px;padding:0 16px;border-radius:22px;background:var(--track);font-size:16px;font-weight:550;display:flex;align-items:center;gap:8px;max-width:100%}.chip.on{background:var(--fill);color:var(--fillfg)}.chip ha-icon{--mdc-icon-size:18px}
.agenda{border:2px solid var(--track);border-radius:22px;padding:2px 14px}.ev{display:flex;align-items:center;gap:14px;padding:11px 0}.ev+.ev{border-top:2px solid var(--track)}.leaf{flex:none;width:48px;height:50px;border-radius:13px;background:var(--fg);color:var(--foot);display:grid;align-content:center;text-align:center;line-height:1.05;font-size:12.5px;font-weight:650}.leaf b{font-size:22px}.ev>div:last-child{min-width:0}.ev p{font-size:17px;font-weight:600}.ev span{font-size:15px;opacity:.86}
.bin{border-radius:28px;background:var(--bin);color:#fff;padding:16px;display:grid;gap:14px}.bin>div{display:flex;align-items:center;gap:14px}.bin i{flex:none;width:56px;height:56px;border-radius:17px;background:#fff;color:var(--bin);display:grid;place-items:center}.bin i ha-icon{--mdc-icon-size:32px}.bin b{display:block;font-size:22px;line-height:1.15;letter-spacing:-.3px}.bin span{display:block;font-size:16px;margin-top:3px}.bin button{min-height:54px;border-radius:27px;background:#fff;color:var(--bin);font-size:18px;font-weight:650;display:flex;align-items:center;justify-content:center;gap:10px}
.plan{border-radius:28px;background:var(--card);padding:6px 16px}.plan h2{margin:10px 0 4px;font-size:17px}.plan .line{display:flex;align-items:center;gap:14px;width:100%;min-height:62px;padding:9px 0}.plan .line+.line,.plan .why+.line{border-top:1px solid var(--track)}.line>div{flex:1;min-width:0}.line b{display:block;font-size:17px;font-weight:600}.line span{display:block;font-size:15px;opacity:.86}.line>ha-icon:last-child{opacity:.7;transition:transform .2s}.line[aria-expanded=true]>ha-icon:last-child{transform:rotate(180deg)}
.why{padding:0 0 14px 38px;font-size:16px;display:grid;gap:12px;justify-items:start}
.door{border-radius:32px;background:var(--card);padding:12px;display:grid;gap:12px}.door img,.cam img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block;border-radius:22px;background:var(--track)}.door b{font-size:24px;letter-spacing:-.3px;padding:0 6px}.door .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}.door .pill{min-height:56px;border-radius:28px;font-size:17px}
.cam{display:grid;gap:8px}.cam b{font-size:18px;margin:0 4px}
.note{font-size:15px;opacity:.86;margin:0 4px}
.slide{position:relative;height:96px;border-radius:48px;background:var(--acc);color:var(--accfg);touch-action:pan-y;display:grid;place-items:center;font-size:20px;font-weight:650;padding-left:80px;margin-top:8px}.knob{position:absolute;left:8px;top:8px;width:80px;height:80px;border-radius:50%;background:var(--fill);color:var(--fillfg);display:grid;place-items:center;transition:transform .25s}.drag .knob{transition:none}.knob ha-icon{--mdc-icon-size:32px}
.np{display:flex;gap:14px;align-items:center}.np img,.np .art{width:76px;height:76px;border-radius:18px;object-fit:cover;background:var(--track);display:grid;place-items:center;flex:none}.np>div:last-child{min-width:0}.np b{display:block;font-size:18px}.np span{font-size:15px;opacity:.86}
.ctl{display:flex;justify-content:center;gap:14px}.ctl button{width:60px;height:60px;border-radius:50%;background:var(--track);display:grid;place-items:center}.ctl .p{background:var(--acc);color:var(--accfg)}
.row>.step{display:flex;align-items:center;gap:8px;flex:none}.step button{width:44px;height:44px;border-radius:50%;background:var(--track);display:grid;place-items:center}.row .step span{font-size:18px;font-weight:650;opacity:1;min-width:48px;text-align:center}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:10px}.stats div{background:var(--card);border-radius:22px;padding:14px 16px}.stats b{display:block;font-size:22px}.stats span{font-size:15px;opacity:.86}
.tabs{display:flex;justify-content:center;background:var(--foot);padding:6px 10px calc(8px + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))}.tabs button{flex:1;max-width:120px;min-height:54px;font-size:13px;font-weight:600;display:grid;justify-items:center;align-content:center;gap:3px;opacity:.68}.tabs .on{opacity:1}
.toast{position:absolute;left:22px;right:22px;bottom:96px;max-width:420px;margin:auto;padding:14px 18px;border-radius:20px;background:#1b1b1f;color:#fff;font-size:16px}
@media(min-width:900px){.in{max-width:960px;grid-template-columns:1fr 1fr;gap:18px 26px;padding-top:12px}.in>header,.in>h2,.in>.wide{grid-column:1/-1}h1{font-size:44px}.g{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:12px}}
@media(max-width:899px){.g{display:grid;gap:10px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}`;

class CasaMoment extends HTMLElement {
  constructor() {
    super();
    this.tab = 'now'; this.opt = {}; this.keep = new Set(); this.ev = []; this.fc = null; this.spk = null;
    const r = this.attachShadow({ mode: 'open' });
    r.innerHTML = `<style>${CSS}</style><div class="app"><nav class="top"></nav><main class="body"><div class="in"></div></main><nav class="tabs"></nav></div>`;
    this.app = r.querySelector('.app');
    r.addEventListener('click', e => this.click(e));
    r.addEventListener('pointerdown', e => this.down(e));
    r.addEventListener('keydown', e => this.key(e));
  }
  setConfig(c) { this.cfg = c || {}; }
  getCardSize() { return 12; }
  set hass(h) { const first = !this.h; this.h = h; if (first) { this.load(); this.draw(); } else this.later(); }
  later() { if (!this.t) this.t = setTimeout(() => { this.t = 0; this.draw(); }, 300); }
  connectedCallback() {
    this.iv = setInterval(() => { if (Date.now() - (this.loaded || 0) > 9e5) this.load(); this.draw(); }, 15000);
    this.place = () => {
      const edit = /[?&]edit=1/.test(location.search);
      this.app.classList.toggle('edit', edit);
      this.app.style.left = edit ? '' : Math.max(0, Math.round(this.getBoundingClientRect().left)) + 'px';
    };
    this.ro = new ResizeObserver(this.place); this.ro.observe(this);
    addEventListener('location-changed', this.place);
    requestAnimationFrame(this.place);
    if (this.h) this.draw();
  }
  disconnectedCallback() { clearInterval(this.iv); clearInterval(this.lt); this.lt = 0; this.ro.disconnect(); removeEventListener('location-changed', this.place); }

  // ---- reading the house ----
  s(id) { const s = this.h.states[id], o = this.opt[id]; return o && o.t > Date.now() ? { state: o.state ?? s?.state, attributes: { ...s?.attributes, ...o.a } } : s; }
  v(id) { return this.s(id)?.state; }
  num(id) { const n = parseFloat(this.v(id)); return isNaN(n) ? null : n; }
  set(id, state, a, ms = 5000) { this.opt[id] = { state, a, t: Date.now() + ms }; setTimeout(() => this.draw(), ms + 50); }
  room(k) {
    const e = ROOMS[k].e.filter(i => !BAD.includes(this.v(i))), on = e.filter(i => this.v(i) === 'on');
    const b = on.map(i => this.s(i).attributes.brightness ?? 255);
    return { e, on, pct: b.length ? Math.max(1, Math.round(b.reduce((x, y) => x + y) / b.length / 2.55)) : 0, dims: e.some(i => (this.s(i).attributes.supported_color_modes || []).some(m => m !== 'onoff')) };
  }
  lit(ks) { return ks.filter(k => this.room(k).on.length); }
  me() { return ['person.olivier', 'person.carla'].find(p => this.h.states[p]?.attributes.user_id === this.h.user?.id); } // whoever is looking at this page
  out() { const w = this.me() && this.v(this.me()); return !!w && w !== 'home' && !BAD.includes(w); }
  others() { return ['person.olivier', 'person.carla'].filter(p => p !== this.me() && this.v(p) !== 'not_home' && (this.v(p) === 'home' || BAD.includes(this.v(p)))).map(p => p[7].toUpperCase() + p.slice(8)).concat(this.guest() ? ['a guest'] : []); } // no signal counts as home, to be safe
  guest() { const t = this.s(GUEST)?.attributes.timestamp * 1000; return t > Date.now() ? new Date(t) : null; } // guest mode ends by itself at this time
  guestRow() { const g = this.guest(); return g ? row('mdi:account-group', 'Guest mode is on', `Until ${g.toLocaleDateString('en-GB', { weekday: 'long' })} ${hm(g)}`, btn('guest', 'Turn off', 'data-k="off"', 'pill soft')) : ''; }
  guestPick() { return this.s(GUEST) && !this.guest() ? `<p class="note">Someone else in the house? Turn on guest mode:</p><div class="chips">${[['night', 'Until 06:00'], ['24', '1 day'], ['72', '3 days']].map(x => btn('guest', x[1], `data-k="${x[0]}"`, 'chip')).join('')}</div>` : ''; }
  moment() {
    if (this.pick && this.pickT > Date.now()) return this.pick;
    if (this.out()) return 'away';
    const d = new Date(), t = d.getHours() + d.getMinutes() / 60;
    return t >= 5 && t < 10 ? 'morning' : t >= 10 && t < 17 ? 'day' : t >= 17 && t < 22.5 ? 'evening' : 'night';
  }
  async load() {
    this.loaded = Date.now();
    const a = day0(new Date()), b = new Date(a); b.setDate(b.getDate() + 8);
    const got = await Promise.all(CALS.map(async c => {
      if (!this.h.states['calendar.' + c]) return [];
      try {
        const r = await this.h.callApi('GET', `calendars/calendar.${c}?start=${a.toISOString()}&end=${(c === BIN.cal ? new Date(+a + 35 * 864e5) : b).toISOString()}`);
        return r.map(e => ({ c, n: e.summary, all: !e.start.dateTime, s: new Date(e.start.dateTime || e.start.date + 'T00:00'), e: new Date(e.end.dateTime || e.end.date + 'T00:00') }));
      } catch { return []; }
    }));
    this.ev = got.flat().sort((x, y) => x.s - y.s);
    try {
      const w = 'weather.forecast_home', r = await this.h.callService('weather', 'get_forecasts', { type: 'daily' }, { entity_id: w }, false, true);
      this.fc = r?.response?.[w]?.forecast?.[0] || null;
    } catch { this.fc = null; }
    this.draw();
  }
  when(e) {
    const n = Math.round((day0(e.s) - day0(new Date())) / 864e5);
    const d = n <= 0 ? 'Today' : n === 1 ? 'Tomorrow' : e.s.toLocaleDateString('en-GB', { weekday: 'long' });
    return e.all ? d : `${d} ${hm(e.s)}`;
  }
  next(n) { return this.ev.filter(e => !['school', 'afvalbeheer_gad'].includes(e.c) && (e.all ? e.e : e.s) > new Date()).slice(0, n); }
  cheap() { // cheapest 2 hours in the next 24
    const now = Date.now(), d = (this.h.states['sensor.merged_power_price']?.attributes.data || []).map(x => [Date.parse(x.start_time), Date.parse(x.end_time), +x.price_per_kwh]).filter(x => x[1] > now && x[0] < now + 864e5);
    let best = null;
    for (let i = 0; i < d.length; i++) {
      let j = i, sum = 0;
      while (j < d.length && d[j][0] < d[i][0] + 72e5) sum += d[j++][2];
      if (d[j - 1][1] < d[i][0] + 72e5) break;
      if (!best || sum / (j - i) < best.p - 1e-6) best = { p: sum / (j - i), t: Math.max(now, d[i][0]) };
    }
    return best;
  }
  dish() {
    const s = this.v('sensor.dishwasher_operation_state');
    if (s === 'run' || s === 'pause') { const d = new Date(this.v('sensor.dishwasher_remaining_program_time')); return s === 'pause' ? 'Paused' : isNaN(d) ? 'Running' : `Done at ${hm(d)}`; }
    if (s === 'finished') return 'Done, ready to empty';
    if (s === 'delayedstart') return 'Starts by itself later';
    if (s === 'actionrequired' || s === 'error') return 'Needs a look';
    const c = this.cheap();
    return !c ? 'Not running' : c.t - Date.now() < 9e5 ? 'Now is the cheapest time' : `Cheapest from ${hm(new Date(c.t))}`;
  }
  car() {
    const b = this.num('sensor.blue_thunder_battery'), w = this.v('device_tracker.blue_thunder_location_tracker'), c = this.v('binary_sensor.blue_thunder_charger') === 'on';
    if (b === null) return null;
    return `${Math.round(b)}%, ${c ? 'charging' : w === 'home' ? 'not charging' : BAD.includes(w) || w === 'not_home' ? 'away' : 'at ' + w}`;
  }
  doors() { return Object.keys(DOORS).filter(d => ['unlocked', 'open', 'jammed'].includes(this.v(d))); }
  who() {
    const p = ['olivier', 'carla'].filter(x => this.v('person.' + x) === 'home').map(x => x[0].toUpperCase() + x.slice(1));
    return p.length === 2 ? 'Everyone is home.' : p.length ? `${p[0]} is home.` : 'Nobody is home.';
  }
  weather() {
    const w = this.s('weather.forecast_home'); if (!w || BAD.includes(w.state)) return '';
    const r = this.fc?.precipitation;
    return `${Math.round(w.attributes.temperature)}°, ${WX[w.state] || w.state}${r == null ? '' : r < .3 ? ', dry today' : `, ${Math.round(r * 10) / 10} mm rain today`}.`;
  }
  alerts() {
    const a = [];
    if (this.num('sensor.heat_pump_v2_error_code')) a.push(['mdi:heat-pump-outline', 'Heat pump has a fault', 'Heating may stop']);
    for (const d in DOORS) { const b = this.num(`sensor.${d.slice(5)}_battery`); if (b !== null && b < 15) a.push(['mdi:battery-alert', `${DOORS[d]} battery is low`, `${b}% left`]); }
    if (['finished', 'actionrequired', 'error'].includes(this.v('sensor.dishwasher_operation_state'))) a.push(['mdi:dishwasher', 'Dishwasher', this.dish()]);
    return a;
  }

  bins() { // the next pickup: which containers, how many days away, and whether somebody ticked it
    const t = day0(new Date()), f = this.ev.find(e => e.c === BIN.cal && e.s >= t); if (!f) return null;
    const l = this.ev.filter(e => e.c === BIN.cal && +e.s === +f.s).map(e => { const o = BINS.findIndex(b => b[0].test(e.n)), k = BINS[o] || [0, e.n, '#5A5F66', 'mdi:trash-can-outline']; return { n: k[1], c: k[2], i: k[3], o: o < 0 ? 9 : o }; }).sort((x, y) => x.o - y.o);
    const n = Math.round((f.s - t) / 864e5), names = list(l.map((b, i) => i && b.n.endsWith(' bin') ? b.n[0].toLowerCase() + b.n.slice(1) : b.n));
    return { names, many: l.length > 1, c: l[0].c, i: l[0].i, l, n, d: f.s, key: ymd(f.s), out: this.v(BIN.out) === ymd(f.s), due: n === 0 || (n === 1 && new Date().getHours() >= BIN.from) };
  }
  ringing() { const t = Date.parse(this.v(RING)); return this.v('binary_sensor.doorbell_button_pressed') === 'on' || Date.now() - t < RING_MS ? t || 1 : 0; }
  cam(id, sec) { const p = this.h.states[id]?.attributes.entity_picture; return p && !BAD.includes(this.v(id)) ? `<img alt="${CAMS[id]} camera" src="${esc(p)}&t=${Math.floor(Date.now() / 1e3 / sec)}">` : ''; }
  carPlan() { // what the car charging automation has decided, in plain words: [title, detail, why, can start now]
    const s = this.v('input_select.car_charging_status'), at = k => new Date(this.s('input_datetime.car_charging_' + k)?.attributes.timestamp * 1000);
    const pct = this.num('sensor.blue_thunder_battery_level') ?? this.num('sensor.blue_thunder_battery'), lim = this.num('number.blue_thunder_charge_limit_2'), eur = this.num('sensor.car_cost_to_charge_to_the_limit');
    const lvl = pct === null ? '' : `${Math.round(pct)}% now`, cost = eur ? `about €${Math.round(eur)}${lim ? ` to reach ${lim}%` : ''}` : '', a = at('start'), b = at('end'), now = this.num('sensor.power_price_import');
    const q = (this.h.states['sensor.power_price_import']?.attributes.data || []).filter(x => Date.parse(x.start_time) >= +a && Date.parse(x.start_time) < +b), p = q.length ? q.reduce((t, x) => t + +x.price_per_kwh, 0) / q.length : null;
    const sub = [lvl, cost].filter(Boolean).join(', ');
    if (s === 'Waiting') return ['Car charges ' + (day0(a) > day0(new Date()) && a.getHours() >= 12 ? 'tomorrow ' : '') + `${hm(a)} to ${hm(b)}`, sub, p === null || now === null ? 'It waits for the cheapest hours.' : `Power costs about €${p.toFixed(2)} per kWh then. Right now it is €${now.toFixed(2)}.`, true];
    if (s === 'Charging') return [`Car is charging until ${hm(b)}`, sub, p === null ? 'These are the cheapest hours.' : `These are the cheapest hours, about €${p.toFixed(2)} per kWh.`];
    if (s === 'Charge now') return ['Car is charging now', sub, 'Somebody asked to charge right away, so it does not wait for cheaper power.'];
    if (s === 'Too expensive') return ['Car is waiting for cheaper power', sub, `No hours are below your price limit${now === null ? '' : `. Right now power costs €${now.toFixed(2)} per kWh`}.`, true];
    if (s === 'Full') return ['Car is charged', lvl, ''];
    return pct === null ? null : ['Car is not plugged in', lvl, ''];
  }

  // ---- drawing ----
  binRow() { // big and in the colour of the container until somebody ticks it, then one quiet line
    const b = this.bins(); if (!b || !b.due || !this.s(BIN.out)) return '';
    const day = `${b.n ? 'tomorrow' : 'today'}, ${b.d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}`;
    return b.out ? row('mdi:check-circle-outline', `${b.names} ${b.many ? 'are' : 'is'} outside`, `Pickup ${b.n ? 'tomorrow' : 'today'}`, btn('bin', 'Undo', 'data-k="2000-01-01"', 'pill soft'))
      : `<div class="bin" style="--bin:${b.c}"><div>${b.l.map(x => `<i style="color:${x.c}">${ico(x.i)}</i>`).join('')}<div><b>${b.names} to the street</b><span>Pickup ${day}</span></div></div>${btn('bin', `${ico('mdi:check-bold')}It's outside`, `data-k="${b.key}"`)}</div>`;
  }
  binNext() { const b = this.bins(); return b ? row(b.i, b.names, b.n === 0 ? 'Pickup today' : b.n === 1 ? 'Pickup tomorrow' : `Next pickup ${b.d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}`) : ''; }
  doorCard() {
    if (!this.ringing() || this.rung === this.ringing()) return '';
    return `<div class="door wide">${this.cam('camera.doorcam', 2)}<b>Someone is at the door</b><div class="two">${btn('go', 'Talk', `data-k="${TALK}"`, 'pill')}${btn('ringx', 'Close', '', 'pill soft')}</div></div>`;
  }
  line(k, i, t, s, why, more = '') {
    const o = this.open === k, body = `${ico(i)}<div><b>${esc(t)}</b><span>${esc(s)}</span></div>`;
    return why ? `${btn('why', body + ico('mdi:chevron-down'), `data-k="${k}" aria-expanded="${o}"`, 'line')}${o ? `<div class="why"><p>${esc(why)}</p>${more}</div>` : ''}` : `<div class="line">${body}</div>`;
  }
  tonight() {
    const c = this.carPlan(), d = this.v('sensor.dishwasher_operation_state'), ch = this.cheap(), idle = ['ready', 'inactive'].includes(d), u = this.doors();
    const now = c && c[3] && this.h.states['script.car_charge_now'] ? btn('carnow', this.sure === 'carnow' ? 'Tap again to start' : 'Charge now instead', '', 'pill soft') : '';
    return `<div class="plan"><h2>Tonight</h2>${c ? this.line('car', 'mdi:car-electric-outline', c[0], c[1], c[2], now) : ''}${this.line('dish', 'mdi:dishwasher', 'Dishwasher', this.dish(), idle && ch ? `Power costs about €${ch.p.toFixed(2)} per kWh then. Set the delay on the machine and it picks the cheapest night hours by itself.` : '')}${this.line('doors', u.length ? 'mdi:lock-open-variant-outline' : 'mdi:lock-outline', !u.length ? 'Doors are locked' : u.length === 2 ? 'Both doors are unlocked' : `${DOORS[u[0]]} is unlocked`, u.length ? 'Good night locks them' : 'Front and back')}</div>`;
  }
  cams() {
    return `<header><h1>Cameras</h1><p class="sub">A new picture every 2 seconds.</p></header>${Object.keys(CAMS).map(c => { const i = this.cam(c, 2); return `<div class="cam"><b>${CAMS[c]}</b>${i || row('mdi:camera-off-outline', 'No picture', 'The camera has no contact')}</div>`; }).join('')}<div class="wide">${btn('go', `${ico('mdi:phone-outline')}<div><b>Talk at the front door</b><span>Opens the doorbell with sound</span></div>${ico('mdi:chevron-right')}`, `data-k="${TALK}"`, 'row')}</div>`;
  }
  dim(k, kind = 'dim') {
    let n, p, t, dis = false;
    if (kind === 'vol') { n = 'Volume'; p = Math.round((this.s(k).attributes.volume_level || 0) * 100); t = p + '%'; }
    else { const r = this.room(k); n = ROOMS[k].n; dis = !r.e.length; p = !r.on.length ? 0 : r.dims ? r.pct : 100; t = dis ? 'No contact' : !p ? 'Off' : r.dims ? p + '%' : 'On'; }
    const l = `<b>${n}</b><span>${t}</span>`;
    return `<div class="dim" data-s="${kind}" data-k="${k}" role="slider" tabindex="0" aria-label="${n}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}" aria-valuetext="${t}" aria-disabled="${dis}"><div>${l}</div><div class="fill" aria-hidden="true" style="clip-path:inset(0 ${100 - p}% 0 0)">${l}</div></div>`;
  }
  warm(g, ks) {
    const k = ks.flatMap(x => this.room(x).on).map(i => this.s(i).attributes.color_temp_kelvin).filter(Boolean);
    const p = k.length ? Math.min(100, Math.max(0, (k.reduce((a, b) => a + b) / k.length - K0) / (K1 - K0) * 100)) : 0;
    return `<div class="warm ${k.length ? '' : 'off'}"><span>Warm</span><div data-s="warm" data-k="${g}" role="slider" tabindex="0" aria-label="Warm or cool light" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p)}"><i style="left:calc(18px + (100% - 36px) * ${(p / 100).toFixed(3)})"></i></div><span>Cool</span></div>`;
  }
  evRows(n) { // a calendar page per appointment, in an outlined block, so it never looks like a button
    const l = this.next(n).map(e => {
      const d = e.s < day0(new Date()) ? new Date() : e.s, who = { lilian: 'Lili', isa: 'Isa' }[e.c];
      return `<div class="ev"><div class="leaf" aria-hidden="true">${d.toLocaleDateString('en-GB', { weekday: 'short' })}<b>${d.getDate()}</b></div><div><p>${esc(e.n)}</p><span>${this.when(e)}${who ? `, ${who}` : ''}</span></div></div>`;
    }).join('');
    return l && `<div class="agenda">${l}</div>`;
  }
  school() { const n = new Date(), e = this.ev.find(e => e.c === 'school' && e.s <= n && e.e > n); return e ? row('mdi:school-outline', 'School', e.n) : ''; }
  alertRows() { return this.alerts().map(a => row(...a)).join(''); }
  doorRow() { const u = this.doors(); return row(u.length ? 'mdi:lock-open-variant-outline' : 'mdi:lock-outline', 'Doors', !u.length ? 'Both locked' : u.length === 2 ? 'Both unlocked' : `${DOORS[u[0]]} is unlocked`); }
  bigBtn() {
    const on = this.lit(MAIN), all = on.length === MAIN.filter(k => this.room(k).e.length).length;
    return btn('main', `${ico(all ? 'mdi:lightbulb-on-outline' : 'mdi:weather-sunset-up')}<div><b>${all ? 'Lights off' : 'Lights on'} downstairs</b><span>${on.length && !all ? `${list(on.map(k => ROOMS[k].n))} ${on.length > 1 ? 'are' : 'is'} already on` : 'Living, kitchen, dining and pantry'}</span></div>`, `data-k="${all ? 'off' : 'on'}"`, 'big');
  }
  result(hi, ok) {
    const g = this.gn; if (!g) return '';
    if (g.busy) return `${hi('One moment')}Closing up the house.</p></header>`;
    return `${hi(g.bad.length ? 'Almost there' : ok)}${g.bad.length ? 'This did not work:' : 'Everything is done.'}</p></header><div class="col">${g.bad.map(b => row('mdi:alert-circle-outline', b, 'Try again, or have a look')).join('')}${g.bad.length ? btn('gn', 'Try again', '', 'pill') : ''}${btn('gnx', 'Back', '', 'pill soft')}</div>`;
  }
  items(p, wtw) {
    const chk = (k, i, t, s) => btn('keep', `${ico(i)}<b>${t}</b><span>${this.keep.has(k) ? 'leave it' : s}</span>`, `data-k="${k}" aria-pressed="${!this.keep.has(k)}"`, 'chk' + (this.keep.has(k) ? ' no' : ''));
    return (p.rooms.length ? `<div class="chk">${ico('mdi:lightbulb-outline')}<b>${p.off.length} ${p.off.length === 1 ? 'room' : 'rooms'}</b><span>lights off</span></div>` : '')
      + p.doors.map(d => chk(d, 'mdi:lock-open-variant-outline', DOORS[d], 'locks')).join('')
      + (p.music.length ? chk('music', 'mdi:music', 'Music', 'stops') : '') + (!wtw || p.quiet ? '' : chk('wtw', 'mdi:fan', 'Ventilation', 'quiet for 15 min'));
  }
  slide(t, i) { return `<div class="slide" data-s="slide"><button class="knob" data-a="knob" aria-label="${t}: do everything in the list">${ico(i)}</button>${t}</div>`; }
  chips(p) { return p.rooms.length ? `<p class="note">${this.guest() && !this.out() ? 'You have a guest. ' : ''}Tap a room to keep its light on</p><div class="chips">${p.rooms.map(k => btn('keep', `${this.keep.has(k) ? ico('mdi:lightbulb-on') : ''}${ROOMS[k].n}`, `data-k="${k}" aria-pressed="${this.keep.has(k)}"`, 'chip' + (this.keep.has(k) ? ' on' : ''))).join('')}</div>` : ''; }
  away(hi) {
    const o = this.others(), are = o.length > 1 ? 'are' : 'is', cap = x => x[0].toUpperCase() + x.slice(1), p = this.plan(), a = this.alertRows(), t = this.num('sensor.thermometer_living_temperature'), w = this.v(this.me());
    if (!o.length && this.gn) return this.result(hi, 'All closed up');
    const place = !this.out() ? 'This is what you see when you are out. ' : w !== 'not_home' ? `You are at ${esc(w)}. ` : '', it = this.items(p, false), sun = this.num('sensor.total_solar'), bat = this.num('sensor.marstek_venus_modbus_battery_soc');
    const lights = p.rooms.length ? `Lights are on in ${p.rooms.length} room${p.rooms.length > 1 ? 's' : ''}` : 'All lights are off', temp = t === null ? '' : `, and it is ${t.toFixed(1)}° downstairs`;
    const top = o.length || !it ? `${btn('tab', `${ico(a ? 'mdi:hand-wave-outline' : 'mdi:home-heart')}<div><b>${a ? 'Something for you' : 'All is well at home'}</b><span>${lights}${temp}.</span></div>`, `data-k="${o.length ? 'house' : 'rooms'}"`, 'big')}${this.guestRow()}${a}${this.doorRow()}${o.length ? '' : this.guestPick()}`
      : `<div>${it}</div>${this.slide('Slide to close up', 'mdi:home-lock')}${this.chips(p)}${this.guestPick()}${a}`;
    const cams = Object.keys(CAMS).filter(c => this.h.states[c]?.attributes.entity_picture && !BAD.includes(this.v(c)));
    return `${hi(o.length ? `${cap(list(o))} ${are} home` : it ? 'Nobody is home' : 'All closed up')}${place}${o.length ? '' : it ? 'This is still on or open:' : 'Nobody is home, everything is off and locked.'}</p></header><div class="col">${top}</div><div class="col">${cams.length ? `<div class="cams">${cams.map(c => btn('go', `<img alt="${CAMS[c]} camera" src="${esc(this.h.states[c].attributes.entity_picture)}&t=${Math.floor(Date.now() / 6e4)}"><span>${CAMS[c]}</span>`, 'data-k="cams"').replace('data-a="go"', 'data-a="tab"')).join('')}</div>` : ''}${this.car() ? row('mdi:car-outline', 'Car', this.car()) : ''}${this.evRows(2)}${row('mdi:dishwasher', 'Dishwasher', this.dish())}${bat === null ? '' : row('mdi:home-battery-outline', 'Home battery', `${Math.round(bat)}%${sun === null ? '' : `, solar gives ${Math.round(sun)} W`}`)}</div>`;
  }
  now(m) {
    const name = (this.h.user?.name || '').split(' ')[0], hi = n => `<header><h1>${n}</h1><p class="sub">`;
    const car = this.car(), carRow = car ? row('mdi:car-outline', 'Car', car) : '';
    const g = { morning: 'Good morning', day: new Date().getHours() < 12 ? 'Good morning' : 'Good afternoon', evening: 'Good evening' }[m] + (name && name !== 'Tablet' ? `, ${esc(name)}` : '');
    if (m === 'morning') return `${hi(g)}${this.weather()}</p></header><div class="col">${this.bigBtn()}</div><div class="col">${this.binRow()}${this.guestRow()}${this.alertRows()}${carRow}${this.doorRow()}${this.school()}${this.evRows(1)}</div>`;
    if (m === 'day') {
      const t = this.num('sensor.thermometer_living_temperature'), on = this.lit(Object.keys(ROOMS).filter(k => ROOMS[k].g !== 'Outside')), a = this.alertRows();
      return `${hi(g)}${this.who()} ${this.weather()}</p></header><div class="col">${btn('tab', `${ico(a ? 'mdi:hand-wave-outline' : 'mdi:check-circle-outline')}<div><b>${a ? 'Something for you' : 'All is well'}</b><span>${t === null ? '' : `It is ${t.toFixed(1)}° downstairs. `}${on.length ? `Lights are on in ${on.length} room${on.length > 1 ? 's' : ''}.` : 'All lights are off.'}</span></div>`, 'data-k="rooms"', 'big')}${this.binRow()}${this.guestRow()}${a}${on.length && !(this.out() && this.others().length) ? btn('alloff', this.sure === 'alloff' ? 'Tap again: everything off' : 'All lights and music off', '', 'pill soft') : ''}</div><div class="col">${this.evRows(3)}${row('mdi:dishwasher', 'Dishwasher', this.dish())}${carRow}</div>`;
    }
    if (m === 'evening') return `${hi(g)}${this.who()}</p></header><div class="col">${this.binRow()}<div class="card">${['living', 'kitchen', 'dining'].map(k => this.dim(k)).join('')}${this.warm('main', MAIN)}</div>${btn('mom', `${ico('mdi:weather-night')}<div><b>Going to bed?</b><span>Everything off in one go</span></div>${ico('mdi:chevron-right')}`, 'data-k="night"', 'row')}</div><div class="col">${this.tonight()}${this.guestRow()}${this.alertRows()}${this.evRows(2)}</div>`;
    return m === 'away' ? this.away(hi) : this.night(hi);
  }
  plan() {
    const rooms = this.lit(Object.keys(ROOMS).filter(k => ROOMS[k].g !== 'Outside')), off = rooms.filter(k => !this.keep.has(k));
    const quiet = Date.parse((this.v('input_datetime.wtw_silence_until') || '').replace(' ', 'T')) > Date.now();
    return { rooms, off, doors: this.doors(), quiet, music: Object.keys(SPK).filter(i => this.v(i) === 'playing') };
  }
  night(hi) {
    const p = this.plan(), o = this.others();
    if (this.out() && o.length) return `${hi('Good night')}You are not at home.</p></header><div class="col">${row('mdi:home-account', `At home: ${list(o)}`, 'So the good night slide is off for you here')}${this.guestRow()}${btn('tab', 'See all lights', 'data-k="rooms"', 'pill soft')}${btn('tab', 'See the doors', 'data-k="house"', 'pill soft')}</div>`;
    if (this.gn) return this.result(hi, 'Good night');
    const items = this.items(p, !this.out());
    const calm = !p.rooms.length && !p.doors.length && !p.music.length;
    return `${hi(calm ? 'All quiet' : 'Going to bed?')}${calm ? 'Lights are off and the doors are locked.' : 'One slide does all of this:'}</p></header><div class="col">${this.binRow()}<div>${items}</div>${items ? this.slide('Slide for good night', 'mdi:weather-night') : ''}</div><div class="col">${this.guestRow()}${this.chips(p)}${btn('mom', `${ico('mdi:tune-variant')}<div><b>Not yet</b><span>Dim the lights downstairs instead</span></div>${ico('mdi:chevron-right')}`, 'data-k="evening"', 'row')}</div>`;
  }
  rooms() {
    return `<header><h1>Rooms</h1><p class="sub">Tap for on or off, slide to dim.</p></header>` + ['Downstairs', 'Upstairs', 'Outside'].map(g => {
      const ks = Object.keys(ROOMS).filter(k => ROOMS[k].g === g);
      return `<h2>${g}</h2><div class="g">${ks.map(k => this.dim(k)).join('')}</div>${g === 'Outside' ? '' : `<div class="wide">${this.warm(g, ks)}</div>`}`;
    }).join('');
  }
  music() {
    const ids = Object.keys(SPK).filter(i => !BAD.includes(this.v(i)));
    if (!ids.length) return '<header><h1>Music</h1><p class="sub">No speakers found.</p></header>';
    const k = ids.includes(this.spk) ? this.spk : ids.find(i => this.v(i) === 'playing') || ids[0], s = this.s(k), a = s.attributes, pl = s.state === 'playing';
    const src = (a.source_list || []).filter(x => x !== 'TV');
    return `<header><h1>Music</h1></header><div class="wide chips">${ids.map(i => btn('spk', `${this.v(i) === 'playing' ? ico('mdi:volume-high') : ''}${SPK[i]}`, `data-k="${i}" aria-pressed="${i === k}"`, 'chip' + (i === k ? ' on' : ''))).join('')}</div>
<div class="col"><div class="card"><div class="np">${a.entity_picture ? `<img alt="" src="${esc(a.entity_picture)}">` : `<div class="art">${ico('mdi:music')}</div>`}<div><b>${esc(a.media_title || (pl ? 'Playing' : 'Nothing playing'))}</b><span>${esc(a.media_artist || SPK[k])}</span></div></div>
<div class="ctl">${[['media_previous_track', 'mdi:skip-previous', 'Previous'], [pl ? 'media_pause' : 'media_play', pl ? 'mdi:pause' : 'mdi:play', pl ? 'Pause' : 'Play'], ['media_next_track', 'mdi:skip-next', 'Next']].map((x, i) => btn('mp', ico(x[1]), `data-k="${x[0]}" data-e="${k}" aria-label="${x[2]}"`, i === 1 ? 'p' : '')).join('')}</div>${this.dim(k, 'vol')}</div></div>
<div class="col">${src.length ? `<p class="note">Your favourites, in ${SPK[k].toLowerCase()}</p><div class="chips">${src.map(x => btn('src', esc(x), `data-k="${esc(x)}" data-e="${k}"`, 'chip')).join('')}</div>` : ''}</div>`;
  }
  house() {
    const w = (id, f = x => Math.round(x) + ' W') => { const n = this.num(id); return n === null ? '–' : f(n); };
    const c = this.cheap(), quiet = this.plan().quiet, warm = this.v('switch.shelly_pc');
    return `<header><h1>House</h1></header><h2>Doors</h2><div class="g">${Object.keys(DOORS).map(d => { const s = this.v(d), l = s === 'locked'; return row(l ? 'mdi:lock-outline' : 'mdi:lock-open-variant-outline', DOORS[d], BAD.includes(s) ? 'No contact' : s[0].toUpperCase() + s.slice(1), BAD.includes(s) || s.endsWith('ing') ? '' : btn('lock', l ? (this.sure === d ? 'Tap again' : 'Unlock') : 'Lock', `data-k="${d}" data-l="${l ? 1 : ''}"`, 'pill' + (l ? ' soft' : ''))); }).join('')}</div>
${this.s(GUEST) ? `<h2>Guests</h2><div class="col wide">${this.guestRow() || this.guestPick()}</div>` : ''}
<h2>Heating</h2><div class="g">${Object.keys(HEAT).map(i => { const a = this.s(i)?.attributes; if (!a) return ''; return row('mdi:thermometer', HEAT[i], a.current_temperature == null ? 'Sensor has no contact' : `Now ${a.current_temperature.toFixed(1)}°`, a.temperature == null ? '' : `<div class="step">${btn('heat', ico('mdi:minus'), `data-e="${i}" data-k="-0.5" aria-label="Cooler"`)}<span>${a.temperature.toFixed(1)}°</span>${btn('heat', ico('mdi:plus'), `data-e="${i}" data-k="0.5" aria-label="Warmer"`)}</div>`); }).join('')}</div>
<h2>Around the house</h2><div class="g">${this.binNext()}${row('mdi:dishwasher', 'Dishwasher', this.dish())}${this.car() ? row('mdi:car-outline', 'Car', this.car()) : ''}${row('mdi:fan', 'Ventilation', quiet ? 'Quiet for a moment' : 'Normal', btn('wtw', quiet ? 'Normal' : 'Quiet', `data-k="${quiet ? '_cancel' : ''}"`, 'pill soft'))}${BAD.includes(warm) ? '' : row('mdi:heating-coil', 'Towel heater', warm === 'on' ? 'On' : 'Off', btn('sw', warm === 'on' ? 'Off' : 'On', 'data-k="switch.shelly_pc"', 'pill soft'))}</div>
<h2>Energy now</h2><div class="stats wide"><div><b>${w('sensor.house_power_usage')}</b><span>House uses</span></div><div><b>${w('sensor.total_solar')}</b><span>Solar gives</span></div><div><b>${w('sensor.marstek_venus_modbus_battery_soc', x => Math.round(x) + '%')}</b><span>Home battery</span></div><div><b>${w('sensor.merged_power_price', x => '€' + x.toFixed(2))}</b><span>${c ? `Cheapest ${hm(new Date(c.t))}, €${c.p.toFixed(2)}` : 'Price per kWh'}</span></div></div>
<h2>More detail</h2><div class="chips wide">${[['/casa-phone', 'Casa Phone'], ['/casa-tablet', 'Casa'], ['/climate-monitor', 'Climate'], ['/venus-battery', 'Battery']].map(x => btn('go', x[1], `data-k="${x[0]}"`, 'chip')).join('')}</div>`;
  }
  draw() {
    if (!this.h || this.dragging) return;
    const m = this.moment(), q = c => this.app.querySelector(c), put = (el, html) => { if (el._h === html) return; el._h = html; const t = document.createElement('template'); t.innerHTML = html; morph(el, t.content); };
    const M = { ...MOMENTS, away: AWAY };
    for (const k in M) this.app.classList.toggle(k, k === m);
    put(q('.top'), Object.keys(M).map(k => btn('mom', ico(M[k][0]), `data-k="${k}" aria-label="${M[k][1]}" aria-pressed="${k === m}"`, k === m ? 'on' : '')).join('') + btn('tab', ico('mdi:cctv'), `data-k="cams" aria-label="Cameras" aria-pressed="${this.tab === 'cams'}"`, 'menu' + (this.tab === 'cams' ? ' on' : '')) + btn('menu', ico('mdi:menu'), 'aria-label="Menu"'));
    put(q('.in'), this.doorCard() + (this.tab === 'now' ? this.now(m) : this[this.tab]()));
    const live = this.tab === 'cams' || !!this.doorCard(); // pictures refresh only while they are on screen
    if (live && !this.lt) this.lt = setInterval(() => this.draw(), 2000); else if (!live && this.lt) { clearInterval(this.lt); this.lt = 0; }
    put(q('.tabs'), Object.keys(TABS).map(k => btn('tab', ico(TABS[k][0]) + `<span>${TABS[k][1]}</span>`, `data-k="${k}" ${k === this.tab ? 'aria-current="page"' : ''}`, k === this.tab ? 'on' : '')).join(''));
  }
  toast(t) { this.app.querySelector('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; this.app.append(d); setTimeout(() => d.remove(), 4000); }

  // ---- doing things ----
  async call(d, s, data = {}, e) { try { await this.h.callService(d, s, data, e ? { entity_id: e } : undefined); return true; } catch (x) { this.toast('That did not work. Try again.'); this.opt = {}; this.later(); return false; } }
  on(ks) { // same script as the wall switches: warm, and as bright as fits the hour
    for (const i of ks.flatMap(k => this.room(k).e)) {
      if (this.v(i) === 'on') continue;
      this.set(i, 'on');
      if (ks.some(k => ROOMS[k].g === 'Outside')) this.call('light', 'turn_on', {}, i);
      else this.call('script', 'turn_on', { variables: { light: i, force_on: true } }, 'script.light_toggle_warm');
    }
    this.draw();
  }
  off(ks) { const e = ks.flatMap(k => this.room(k).on); if (!e.length) return; e.forEach(i => this.set(i, 'off')); this.draw(); return this.call('light', 'turn_off', {}, e); }
  ask(k) { if (this.sure === k) { this.sure = null; return true; } this.sure = k; setTimeout(() => { if (this.sure === k) { this.sure = null; this.draw(); } }, 4000); this.draw(); return false; }
  async goodnight() {
    if (this.out() && this.others().length) { this.gn = null; this.draw(); return this.toast('Someone is at home, so nothing was changed.'); }
    const p = this.plan(), doors = p.doors.filter(d => !this.keep.has(d)), kept = p.rooms.filter(k => this.keep.has(k)), stop = !this.keep.has('music');
    this.gn = { busy: true }; this.draw();
    // Nothing kept: the existing "all off" script, which repeats itself for bulbs that miss it. Otherwise only the listed rooms.
    if (!kept.length && stop && (p.off.length || p.music.length)) this.call('script', 'turn_on', {}, 'script.house_all_off');
    else { this.off(p.off); if (stop && p.music.length) this.call('media_player', 'media_pause', {}, p.music); }
    doors.forEach(d => this.call('lock', 'lock', {}, d));
    if (!p.quiet && !this.keep.has('wtw') && !this.out()) this.call('script', 'turn_on', {}, 'script.wtw_silence');
    await new Promise(r => setTimeout(r, this.cfg?.check_ms || 14000));
    this.opt = {};
    this.gn = { bad: [...this.lit(p.off).map(k => `${ROOMS[k].n} light is still on`), ...doors.filter(d => this.v(d) !== 'locked').map(d => `${DOORS[d]} is not locked`)] };
    if (!this.gn.bad.length) { this.keep.clear(); const g = this.gn; setTimeout(() => { if (this.gn === g) { this.gn = null; this.draw(); } }, 120000); }
    this.draw();
  }
  click(e) {
    const b = e.target.closest?.('[data-a]'); if (!b || this.moved) return;
    const { a, k, e: id } = b.dataset;
    if (a === 'tab') { this.tab = k; this.draw(); this.app.querySelector('.body').scrollTop = 0; }
    else if (a === 'mom') { this.tab = 'now'; this.pick = k; this.pickT = Date.now() + 3e5; this.gn = null; this.draw(); this.app.querySelector('.body').scrollTop = 0; }
    else if (a === 'menu') this.dispatchEvent(new CustomEvent('hass-toggle-menu', { bubbles: true, composed: true }));
    else if (a === 'main') k === 'on' ? this.on(MAIN) : this.off(MAIN);
    else if (a === 'alloff') { if (this.ask('alloff')) { this.call('script', 'turn_on', {}, 'script.house_all_off'); this.toast('Turning everything off'); this.draw(); } }
    else if (a === 'keep') { this.keep.has(k) ? this.keep.delete(k) : this.keep.add(k); this.draw(); }
    else if (a === 'bin') { this.set(BIN.out, k); this.draw(); this.call('input_datetime', 'set_datetime', { date: k }, BIN.out); }
    else if (a === 'why') { this.open = this.open === k ? null : k; this.draw(); }
    else if (a === 'ringx') { this.rung = this.ringing(); this.draw(); }
    else if (a === 'carnow') { if (this.ask('carnow')) { this.call('script', 'turn_on', {}, 'script.car_charge_now'); this.toast('Asking the car to start'); this.draw(); } }
    else if (a === 'gn') this.goodnight();
    else if (a === 'gnx') { this.gn = null; this.draw(); }
    else if (a === 'knob') { if (e.detail === 0) this.goodnight(); else this.toast('Slide it to the right'); }
    else if (a === 'spk') { this.spk = k; this.draw(); }
    else if (a === 'mp') this.call('media_player', k, {}, id);
    else if (a === 'src') { this.call('media_player', 'select_source', { source: k }, id); this.toast(`Starting ${k}`); }
    else if (a === 'lock') { if (!b.dataset.l) { this.set(k, 'locking'); this.draw(); this.call('lock', 'lock', {}, k); } else if (this.ask(k)) { this.set(k, 'unlocking'); this.draw(); this.call('lock', 'unlock', {}, k); } }
    else if (a === 'heat') {
      const c = this.s(id).attributes, t = Math.min(c.max_temp ?? 24, Math.max(c.min_temp ?? 15, c.temperature + +k));
      this.set(id, undefined, { temperature: t }, 8000); this.draw();
      (this.ht ||= {}); clearTimeout(this.ht[id]); this.ht[id] = setTimeout(() => this.call('climate', 'set_temperature', { temperature: t }, id), 900);
    }
    else if (a === 'guest') {
      const t = new Date(); if (k === 'night') { t.setDate(t.getDate() + (t.getHours() < 6 ? 0 : 1)); t.setHours(6, 0, 0, 0); } else if (k === 'off') t.setMinutes(t.getMinutes() - 1); else t.setHours(t.getHours() + +k);
      const s = Math.floor(t / 1000); this.set(GUEST, undefined, { timestamp: s }); this.draw(); this.call('input_datetime', 'set_datetime', { timestamp: s }, GUEST);
    }
    else if (a === 'wtw') this.call('script', 'turn_on', {}, 'script.wtw_silence' + k);
    else if (a === 'sw') this.call('switch', 'toggle', {}, k);
    else if (a === 'go') { history.pushState(null, '', k); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); }
  }
  tap(k) { this.room(k).on.length ? this.off([k]) : this.on([k]); }
  apply(kind, k, p) {
    if (kind === 'vol') { this.set(k, undefined, { volume_level: p / 100 }); this.call('media_player', 'volume_set', { volume_level: p / 100 }, k); }
    else if (kind === 'warm') {
      const ks = k === 'main' ? MAIN : Object.keys(ROOMS).filter(x => ROOMS[x].g === k), K = Math.round((K0 + (K1 - K0) * p / 100) / 50) * 50;
      const e = ks.flatMap(x => this.room(x).on).filter(i => (this.s(i).attributes.supported_color_modes || []).includes('color_temp'));
      e.forEach(i => this.set(i, 'on', { color_temp_kelvin: K })); if (e.length) this.call('light', 'turn_on', { color_temp_kelvin: K, transition: .5 }, e);
    } else {
      const r = this.room(k); if (!r.e.length) return;
      if (!r.dims) return p > 50 ? this.on([k]) : this.off([k]);
      if (p < 3) return this.off([k]);
      const e = r.on.length ? r.on : r.e; e.forEach(i => this.set(i, 'on', { brightness: Math.round(p * 2.55) }));
      this.call('light', 'turn_on', { brightness_pct: p, transition: .4 }, e);
    }
    this.draw();
  }
  down(e) {
    const el = e.target.closest?.('[data-s]'); this.moved = false; if (!el || e.button || el.getAttribute('aria-disabled') === 'true') return;
    const { s, k } = el.dataset, r = el.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, knob = s === 'slide' ? el.querySelector('.knob') : null;
    if (knob && !e.target.closest('.knob')) return;
    const p0 = +el.getAttribute('aria-valuenow'), max = r.width - 96; let p = p0, go = false;
    const at = x => s === 'warm' ? (x - r.left - 18) / (r.width - 36) * 100 : p0 + (x - x0) / r.width * 100;
    const move = v => {
      if (!go) { if (Math.abs(v.clientX - x0) < 8 || Math.abs(v.clientX - x0) < Math.abs(v.clientY - y0)) return; go = this.dragging = this.moved = true; el.classList.add('drag'); try { el.setPointerCapture(e.pointerId); } catch { } }
      if (knob) { p = Math.min(1, Math.max(0, (v.clientX - x0) / max)); knob.style.transform = `translateX(${p * max}px)`; return; }
      p = Math.round(Math.min(100, Math.max(0, at(v.clientX))));
      if (s === 'warm') el.firstChild.style.left = `calc(18px + (100% - 36px) * ${p / 100})`;
      else { el.lastChild.style.clipPath = `inset(0 ${100 - p}% 0 0)`; el.querySelectorAll('span').forEach(n => n.textContent = p + '%'); }
    };
    const end = v => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
      el.classList.remove('drag'); this.dragging = false; this.app.querySelector('.in')._h = null; setTimeout(() => this.moved = false, 50);
      if (knob) { knob.style.transform = ''; if (v.type === 'pointerup' && p > .85 && go) this.goodnight(); return; }
      if (v.type === 'pointercancel') return this.draw();
      if (go) this.apply(s, k, p);
      else if (s === 'dim' && Math.abs(v.clientY - y0) < 8) this.tap(k);
      else if (s !== 'dim' && Math.abs(v.clientY - y0) < 8) this.apply(s, k, Math.round(Math.min(100, Math.max(0, s === 'warm' ? at(v.clientX) : (v.clientX - r.left) / r.width * 100))));
    };
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  }
  key(e) {
    const el = e.target.closest?.('[role=slider]'); if (!el || el.getAttribute('aria-disabled') === 'true') return;
    const d = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10 }[e.key], { s, k } = el.dataset;
    if (d) this.apply(s, k, Math.min(100, Math.max(0, +el.getAttribute('aria-valuenow') + d)));
    else if ((e.key === 'Enter' || e.key === ' ') && s === 'dim') this.tap(k); else return;
    e.preventDefault();
  }
}
if (!customElements.get('casa-moment')) customElements.define('casa-moment', CasaMoment);
