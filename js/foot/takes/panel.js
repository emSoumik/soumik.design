// under every map: the deck (decks.js) and the bottom bar with the capsule in its middle. it keeps which
// place you're on, and what there is to say about any of them
import { useCss, plural } from '../counter/shared.js';
import { HOME, DOTS, W, sun, height, time, clock, zoneOf, fromZone, cellOf, lonOf, people, country, spring, fitCanvas, lightCell } from './world.js';
import { DECKS } from './decks.js';
export * from './light.js';

const CSS = `
.dl-stage { position: relative; height: var(--dl-h); outline: none; touch-action: pan-y; cursor: grab; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; -webkit-touch-callout: none; }
.dl-stage[data-held] { cursor: grabbing; }
.dl-stage[data-over] { cursor: pointer; }
.sf .dl-stage:focus-visible { outline: none; }
.dl-stage:focus-visible::after { content: ''; position: absolute; inset: 0 var(--gut, 24px); border: 2px solid var(--f-ink); border-radius: 12px; pointer-events: none; }
.dl-stage canvas { display: block; color: var(--f-ink); }
.dl-me { position: absolute; left: 0; top: 0; width: 26px; height: 26px; margin: -13px; border-radius: 50%; background: #ffd04a; box-shadow: 0 0 0 2px var(--f-paper), 0 1px 4px 2px rgba(0, 0, 0, .2); overflow: hidden; pointer-events: none; opacity: 0; }
.dl-me img { display: block; width: 22px; height: 22px; margin: 3px 2px 0; }
.dl-tag { position: absolute; left: 0; top: 0; padding: 6px 10px; border-radius: 8px; background: var(--f-ink); color: var(--f-paper); font: 500 12.5px/1.25 var(--f-sans); white-space: nowrap; pointer-events: none; opacity: 0; }
.dl-tag[data-on] { opacity: 1; }
.dl-row { position: relative; margin-top: 30px; }
/* the bottom bar: the capsule in the middle, just over the dock (js/foot/takes/index.js moves the real one in) */
.ft[data-panel] .ft-end { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 16px; margin-top: 34px; }
.ft-end > :last-child { justify-self: end; }
.ft-hi { min-width: 0; }
@media (max-width: 720px) { .ft[data-panel] .ft-end { grid-template-columns: 1fr auto; row-gap: 12px; margin-top: 26px; } .ft-hi { grid-column: 1 / -1; grid-row: 1; } }
@media (max-width: 560px) { .dl-row { margin-top: 18px; } }
@media (prefers-reduced-motion: no-preference) { .dl-tag { transition: opacity 140ms var(--f-ease); } }
`;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const wrap = (c) => ((c + W / 2) % W + W) % W - W / 2; // columns from the camera, the short way round the world

export function panel(el, { d, places, you, reduced, phone, since, end, above = '', pick, deck }) {
  useCss('ft-css-panel', CSS); el.dataset.panel = '';
  const first = places?.length ? places[0][1] : 1;
  const pts = (places || []).filter(([c]) => DOTS[c]).map(([code, n]) => ({ code, n, at: DOTS[code], sky: lightCell(code), v: Math.sqrt(n / first), big: spring(0, 16) }));
  const count = Math.max(d?.countries || 0, pts.length), all = pts.length, home = cellOf(HOME.lat, HOME.lon);
  if (you && !DOTS[you]) you = null;
  el.innerHTML = above + `<div class="ft-bleed"><div class="dl-stage" tabindex="0" role="slider" aria-label="Visitors by country, biggest first. Escape shows the whole world" aria-valuemin="0" aria-valuemax="${all}" aria-valuenow="0"><canvas aria-hidden="true"></canvas><span class="dl-me" aria-hidden="true"><img src="/assets/brand/avatar.webp" alt="" width="22" height="22"></span><span class="dl-tag" aria-hidden="true"></span></div></div>` +
    `<div class="dl-row" role="group" aria-label="Show on the map"></div><div class="ft-end">${end.copy}<div class="ft-hi"></div>${end.up}</div>`;
  const $ = (s) => el.querySelector(s), stage = $('.dl-stage'), row = $('.dl-row');
  const P = { on: null, pts, all, home, you, stage, row, sel: spring(0, 14), day: '#fbd274', night: '#6fa0cc' };
  const where = (kind = P.on.kind, i = P.on.i) => {
    const mine = Intl.DateTimeFormat().resolvedOptions().timeZone;
    // your own clock, unless it plainly belongs to another country (a vpn, or ?from= in dev)
    if (kind === 'you') { const z = zoneOf(you), same = fromZone() === you || !z.tz; return { tz: same ? mine : z.tz, city: same ? '' : z.city, at: lightCell(you, same ? mine : null) }; }
    const p = pts[i]; if (p) return { ...zoneOf(p.code), at: p.sky };
    return { tz: HOME.tz, city: 'Bengaluru', at: home };
  };
  // sunrise and sunset are the three quarters of an hour by the horizon, however low the sun stays the rest of the day
  const part = (a, hr) => { const q = lightAt(a), am = hr < 12, near = lightAt(a, am ? -27e5 : 27e5) < -.0145; return [q < -.2 ? 'Night' : q < -.0145 ? (am ? 'Dawn' : 'Dusk') : near ? (am ? 'Sunrise' : 'Sunset') : am ? 'Morning' : hr < 17 ? 'Afternoon' : 'Evening', q]; };
  // letters that stay, stay, and the rest slide into place; the time's digits roll (torph, fetched when the footer nears)
  const morphs = new Map(); let gone = false, make = null;
  const text = (e, roll) => { let was = null; const put = (t) => { t ??= ''; if (t === was) return; was = t; const m = morphs.get(e); if (m) m.update(t); else e.textContent = t; }; const up = () => { const m = make(e, roll); m.update(was || ''); morphs.set(e, m); }; if (make) up(); else late.push(up); return put; }, late = [];
  if (!reduced) Promise.all([import('torph'), import('torph/plugins/odometer')]).then(([{ TextMorph, classic }, { odometer }]) => {
    if (gone) return;
    make = (e, roll) => new TextMorph({ element: e, duration: 420, plugins: roll ? [classic(), odometer({ trend: 'up' })] : [classic()] }); late.splice(0).forEach((f) => f());
  }, () => {});
  const lightAt = (a, later = 0) => height(84 - (a[1] + .5) * 2.88, lonOf(a[0]), sun(time() + later));
  const name = (c) => cap(country(c).replace(/^the /, ''));
  // everything there is to say about a place: its name, who came, the time on its clock and the light over it
  const look = (kind, i = -1) => {
    const p = pts[i], w = where(kind, i), z = (p?.code || (kind === 'you' && you)) === 'IN' ? { ...w, at: home } : w, t = time(), // india keeps one clock, so its light is mine too
      o = { ...z, kind, i, n: p?.n || 0, code: p?.code || (kind === 'you' ? you : ''), l: lightAt(z.at), time: '', word: '', hr: 12, mi: 0 };
    if (z.tz) { [o.hr, o.mi] = new Intl.DateTimeFormat('en-GB', { timeZone: z.tz, hour: 'numeric', minute: 'numeric' }).format(t).split(':').map(Number); o.word = part(z.at, o.hr)[0]; o.time = clock(t, z.tz); }
    if (kind === 'sun' || kind === 'me') { o.name = 'Bengaluru'; o.sub = 'Where I am'; }
    else if (kind === 'you') { o.name = name(you); o.sub = p ? people(p.n) : phone ? 'Early visitor' : 'One of the first here'; }
    else if (p) { o.name = name(p.code); o.sub = people(p.n); }
    else { o.name = count ? `${count} ${plural(count, 'country', 'countries')}` : 'The world now'; o.sub = d ? `${people(d.visitors)}${since && !phone ? ` ${since}` : ''}` : ''; }
    return o;
  };
  const which = DECKS.find((x) => x.n === deck) || DECKS[0]; el.dataset.deck = which.n;
  const D = which.mount(row, { P, total: d?.visitors, d, since, came: d ? `${people(d.visitors)} visited` : '', here: d?.now > 0 ? (d.now === 1 ? 'Just you right now' : `${d.now} here right now`) : '', // the two things the footer has to say
     pts, you, phone, reduced, pick, look, lightAt, text });
  const [ball, size] = D.ball || [], gb = ball && fitCanvas(ball, size, size), q = size / 44;
  const tell = () => {
    D.tell(P.on); const a = look(P.on.kind, P.on.i);
    stage.setAttribute('aria-valuenow', String(P.on.i >= 0 ? P.on.i + 1 : 0));
    stage.setAttribute('aria-valuetext', `${a.name}, ${a.sub}${a.time ? `, ${a.time}` : ''}`);
  };
  P.say = (kind, i = -1) => { if (P.on && P.on.kind === kind && P.on.i === i) return false; P.on = { kind, i }; pts.forEach((p, k) => { p.big.to = k === i ? 1 : 0; }); P.sel.to = i >= 0 || kind === 'you' || kind === 'me' ? 1 : 0; tell(); return true; };
  // the little globe turns with the map: the same land and the same light, seen from over the middle of the view
  P.globe = (cells, lonDeg, lights) => {
    if (!gb) return;
    const lon = lonDeg * Math.PI / 180, st = Math.sin(.3), ct = Math.cos(.3), lit = [], dim = [];
    cells.forEach((c, i) => { if ((c.c + c.r) % 2) return; const q = c.lo - lon, z = st * c.sl + ct * c.cl * Math.cos(q); if (z < .08) return; (lights[i] < -.045 ? dim : lit).push(22 + 19 * c.cl * Math.sin(q), 22 - 19 * (ct * c.sl - st * c.cl * Math.cos(q)), .45 + .5 * z); });
    gb.save(); gb.scale(q, q); gb.clearRect(0, 0, 44, 44);
    for (const [b, col] of [[lit, P.day], [dim, P.night]]) { gb.fillStyle = col; gb.beginPath(); for (let i = 0; i < b.length; i += 3) { gb.moveTo(b[i] + b[i + 2], b[i + 1]); gb.arc(b[i], b[i + 1], b[i + 2], 0, 6.2832); } gb.fill(); }
    gb.restore();
  };
  Object.assign(P, { tell, look, tellTime: tell, settle: () => D.place?.(), lightAt, name, where, live: () => {}, destroy() { gone = true; D.destroy?.(); morphs.forEach((m) => m.destroy()); } });
  return P;
}
