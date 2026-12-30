// horizon: the white page runs down through one long, grainy stretch of light to the edge of the world. the dots start as its
// stars; a shooting star lands on bengaluru and they stream out from there into the map, which lies along the ground. then it
// glides to your country and the light turns to that country's own hour. two skins of it:
// meadow: a plain green hill, land in stitched squares, every country people came from a small pixel flower
// orbit: the same place from high up, polished: black space, a thin bright band of air, the land in fine round dots that turn to
// city lights where it's night
// the map is flat, so the ground is too: a plate laid along one long low arc. `put` and `back` are the only projection, for
// dots, labels and taps alike
import { useCss } from '../counter/shared.js';
import { lightCell, W, ROWS, HOME, DOTS, sun, height, land, time, morning, lonOf, people, spring, loop, fitCanvas, note } from './world.js';
import { FW, FH, fine } from './land-fine.js';
import { NW, NH, CODES, nearLand } from './land-near.js';
import { panel, lim, ease, mix, LEVELS, levelOf, ramp, SIZE } from './panel.js';
import { makeSky } from './sky.js';
import { makeDots } from './dots.js';
import { stitch, PETALS } from './meadow.js';

const CSS = `
.ft[data-hz] { position: relative; isolation: isolate; --f-ring: rgba(243, 246, 232, .2); --f-paper: #14202e; --f-surface: rgba(10, 16, 28, .4); --f-ink: #fff; --f-ink2: rgba(247, 248, 238, .88); --f-ink3: rgba(243, 246, 232, .8); --f-line: rgba(243, 246, 232, .17); --f-line2: rgba(243, 246, 232, .34); --f-wash: rgba(255, 255, 255, .08); }
.hz-sky { position: absolute; z-index: -1; top: 0; left: calc(50% - 50vw); width: 100vw; bottom: calc(-96px - var(--dock-f, max(22px, env(safe-area-inset-bottom)))); overflow: hidden; pointer-events: none; background: #0d1c30; }
.ft[data-hz] .dl-stage { overflow: clip; } /* what's round the back of the globe mustn't lengthen the page */
.hz-sky canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.hz-far { position: absolute; inset: 0 0 auto; height: 300px; opacity: 0; }
.hz-far i { position: absolute; border-radius: 50%; background: #fff; opacity: .15; animation: hz-tw 5s ease-in-out infinite; animation-play-state: paused; }
.hz-sky[data-live] .hz-far i { animation-play-state: running; }
@keyframes hz-tw { 50% { opacity: .95; } }
[data-hz="orbit"] { --f-paper: #0a1328 !important; --f-surface: rgba(12, 24, 52, .62) !important; }
[data-hz="orbit"] .hz-sky { background: #04060d; }
@media (prefers-reduced-motion: reduce) { .hz-far i { animation: none; opacity: .6; } }
/* the capsule on a dark sky: white ink, so what sits on it is dark, as at night */
.ft[data-hz] .c4 { --on2: rgba(8, 18, 32, .6); --on-wash: rgba(8, 18, 32, .07); --on-wash2: rgba(8, 18, 32, .12); }
.ft[data-hz] .c4:not([data-open]):has(.c4-say:hover) .c4-ink { background: #fff; }
`;
const R = Math.PI / 180, LAT = (r) => 84 - (r + .5) * 2.88, turn = (d) => ((d + 180) % 360 + 360) % 360 - 180;
const smooth = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// stitches by the light on them: lamps at night, the last warm light, pale leaf by day
const RAMPS = {
  meadow: ramp([[-1, [255, 196, 118]], [-.12, [255, 204, 134]], [0, [255, 220, 170]], [.16, [255, 238, 208]], [.45, [252, 250, 234]], [1, [255, 255, 246]]]),
  orbit: ramp([[-1, [255, 188, 92]], [-.14, [255, 194, 106]], [-.02, [255, 206, 150]], [.1, [236, 226, 220]], [.3, [214, 232, 250]], [1, [230, 242, 255]]]),
};

export function mount(el, o) {
  useCss('ft-css-hz', CSS);
  const { reduced, phone, skin = 'meadow' } = o, orbit = skin === 'orbit', RAMP = RAMPS[skin]; el.dataset.hz = skin;
  const P = panel(el, { ...o, above: '<div class="hz-sky" aria-hidden="true"><canvas></canvas><div class="hz-far"></div></div>', pick: (k, i) => { mine(); M.to = 1; M.pace = 1.1; if (!arrived) { arrived = true; D.to = 1; } if (k === 'you') goYou(); else show(k, i); } });
  const { pts, all, you, stage } = P, $ = (s) => el.querySelector(s), cv = $('.dl-stage canvas'), heaven = $('.hz-sky'), far = $('.hz-far'), avatar = $('.dl-me'), tag = $('.dl-tag');
  const sky = makeSky(heaven.querySelector('canvas'), skin);
  const lonlat = ([c, r]) => [lonOf(c), LAT(r)];
  for (const p of pts) p.ll = lonlat(p.at);
  const home = [HOME.lon, HOME.lat], yours = you ? lonlat(DOTS[you]) : null;

  // ---- the dots. the whole world uses the map's own 3 degree grid; close in, each opens into finer
  // ones that know their country, set in rows that stay evenly spaced however far north you are
  const rand = (n) => { let a = n; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const L = land(), N = L.length, arr = (n = N) => new Float32Array(n);
  const A = { la: arr(), lo: arr(), l: arr(), sx: arr(), sy: arr(), mag: arr(), lag: arr(), far: arr(), turn: arr(), px: arr(), py: arr(), b: arr() };
  const f0 = rand(5), away = (lon, lat) => Math.hypot(turn(lon - HOME.lon), lat - HOME.lat) / 3;
  // towns gather: a slow noise over the land decides where the lights are thick
  const lump = (lo, la) => .5 + .25 * (Math.sin(lo * .21 + Math.sin(la * .17) * 2) + Math.sin(la * .29 - lo * .11 + 1.7)), bright = (lo, la) => lim(lump(lo, la) * .85 + f0() * .6 - .2, .12, 1);
  L.forEach((c, i) => { const lo = lonOf(c.c), la = LAT(c.r), j = f0(); A.lo[i] = lo; A.la[i] = la; A.far[i] = away(lo, la); A.lag[i] = Math.min(1, A.far[i] / 62) * .8 + j * .2; A.turn[i] = j - .5; A.b[i] = mix(.55, 1, bright(lo, la)); });
  const isLand = fine(), near = new Set(L.map((c) => c.r * W + c.c)), F = [];
  if (!orbit) { for (let r = 0; r < FH - 14; r += 2) for (let c = 0; c < FW; c += 2) if (isLand(c, r)) { const lo = c - 179.5, la = 84 - (r + .5) * .96; F.push(lo, la, mix(.55, 1, bright(lo, la)), away(lo, la), 999); } }
  else for (let r = 0; r < FH - 14; r++) { const la = 84 - (r + .5) * .96, n = FW; for (let j = 0; j < n; j++) { const lo = -180 + (j + .5) * 360 / n; if (!isLand(Math.min(FW - 1, Math.floor(lo + 180)), r)) continue;
    F.push(lo, la, bright(lo, la), away(lo, la), 999); } }
  const cells = nearLand(), rows = [], C = [];
  for (let r = 0; r < NH - 30; r++) {
    const la = 84 - (r + .5) * .48, n = Math.round(NW * Math.cos(la * R)), id = new Uint8Array(n);
    for (let j = 0; j < n; j++) { const lo = -180 + (j + .5) * 360 / n; id[j] = cells[r * NW + Math.min(NW - 1, Math.floor((j + .5) / n * NW))]; if (id[j]) C.push(lo, la, bright(lo, la), away(lo, la), id[j]); }
    rows.push({ la, n, id, c: Math.cos(la * R) });
  }
  const chip = makeDots([C, F], (l) => RAMP[levelOf(l)].match(/\d+/g).slice(0, 3).map(Number), orbit);
  for (const p of pts) p.id = CODES.indexOf(p.code);
  // a visitor from a place with no flower yet still sees their own country light up
  const guest = you && !pts.some((p) => p.code === you) ? { id: CODES.indexOf(you), ll: yours, big: spring(0, 16) } : null, lamps = guest ? [...pts, guest] : pts;
  let S0 = sun(time());
  // on the meadow another hour isn't a cut: the sun goes round to it, always westward, and the sky and the map follow it there
  const SL = spring(0, 1.7); SL.rest = .02; let sunny = false;
  const nights = () => {
    const s = sun(time());
    if (!orbit && sunny && visible && !reduced && M.x > .99) { let d = ((SL.x - s.lon) % 360 + 360) % 360; if (d > 350) d -= 360; SL.to = SL.x - d; } else SL.snap(s.lon);
    sunny = true; S0 = { dec: s.dec, lon: turn(SL.x) }; shine0();
  };
  const shine0 = () => { const sd = Math.sin(S0.dec), cd = Math.cos(S0.dec), at0 = S0.lon * R; L.forEach((c, i) => { A.l[i] = c.sl * sd + c.cl * cd * Math.cos(c.lo - at0); }); };

  // ---- the camera: a longitude, a latitude, and how close (0 the whole world, 1 a country)
  let g, w = 0, seen = 0, full = 0;
  // the stage takes the screen it's given: room for the sky, the hill and the words under it, on a short laptop too
  const below = () => { const b = stage.getBoundingClientRect(); return b.height ? Math.round(document.documentElement.scrollHeight - scrollY - b.bottom) : 282; };
  const tall = () => (phone ? lim(Math.round(orbit ? innerHeight * .57 : innerHeight - below() + 14), 360, 500) : orbit ? lim(innerHeight - 370, 440, 680) : lim(innerHeight - below(), 440, 700));
  const HIGH = phone ? .47 : .44;
  let h = tall(), SKY = Math.round(h * HIGH);
  const DISC = orbit ? (phone ? 10 : 16) : phone ? 38 : 62;
  const cx = spring(8, 4.4), cy = spring(0, 4.4), cz = spring(0, 3.7), M = spring(reduced ? 1 : 0, 1.55), S = spring(reduced ? 1 : 0, 9), D = spring(reduced ? 1 : 0, 2.6), par = spring(0, 11), sel = P.sel;
  // the arrival runs on a steady clock, not a spring: a spring does most of its travel at once, and this should drift
  const LONG = orbit ? 6.2 : 7.4; M.pace = LONG; M.step = (dt) => { if (M.to <= M.x) { const was = M.x; M.x = M.to; return was !== M.to; } M.x = Math.min(M.to, M.x + dt / M.pace); return M.x < M.to; };
  cx.rest = cy.rest = .02; cz.rest = .001; par.rest = .004;
  // the light goes with the clock, which can be a way off from the middle of a big country
  const ox = spring(0, 4), oy = spring(0, 4); ox.rest = oy.rest = .05;
  const lean = () => { const k = P.on?.kind, c = k === 'you' ? yours : P.on?.i >= 0 ? pts[P.on.i].ll : null, [lon, lat] = c ? lonlat(P.where().at) : [0, 0]; ox.to = c ? turn(lon - c[0]) : 0; oy.to = c ? lat - c[1] : 0; };
  let zoomTo = 0;
  const MAX = 1.55, G = {}; // G: this frame's projection
  const aim = () => {
    const q = cz.x, e = ease(M.x), o = smooth(0, .7, q), room = h - SKY, all = Math.min(w * (phone ? .95 : .84) / 360, (room - (phone ? 26 : 34)) / 133);
    G.px = Math.exp(mix(Math.log(all), Math.log(phone ? 9 : 15), q)); // px to a degree
    G.r = w * (orbit ? (phone ? 1.9 : 2.1) : phone ? 3.6 : 4.6) * mix(1.35, 1, e); G.limb = mix(h * (orbit ? (phone ? .84 : .8) : .74), SKY, e) + (1 - par.x) * (orbit ? (phone ? 26 : 54) : phone ? 74 : 120); G.x = w / 2; G.y = G.limb + G.r;
    // which latitude rests where, measured down from the edge
    G.lat = mix(18, cy.x, o); G.down = room * mix(phone ? .47 : .51, phone ? .46 : .5, o) + (orbit ? 0 : (phone ? 12 : 16) * (1 - o)); G.lon = cx.x;
    G.wx = G.px * mix(1, Math.max(.3, Math.cos(G.lat * R)), o); // and a degree sideways, so countries keep their true shape close in
  };
  // a place on earth to a point on screen; z is how far under the edge, 0 on it
  const put = (lon, lat, out = [0, 0, 0]) => { const deep = G.down - (lat - G.lat) * G.px, a = turn(lon - G.lon) * G.wx / G.r, d = G.r - deep; out[0] = G.x + d * Math.sin(a); out[1] = G.y - d * Math.cos(a); out[2] = d < G.r * .3 ? -1 : deep / 90; return out; };
  const back = (x, y) => { const a = x - G.x, b = G.y - y, deep = G.r - Math.hypot(a, b); return deep < 0 ? null : [G.lon + Math.atan2(a, b) * G.r / G.wx, lim(G.lat + (G.down - deep) / G.px, -90, 90)]; };
  const aimAt = (lon, lat, z) => { cx.w = cy.w = 4.4; if (cz.x < .04) cy.snap(lat); cx.to = cx.x + turn(lon - cx.x); cy.to = lat; zoomTo = z; run(); };

  // ---- the sky's hour: bengaluru's over the whole world, and the hour of wherever you go. it always opens at night
  const hour = () => {
    const lx = lim((cz.x - .1) / .5, 0, 1), s = { lon: S0.lon, dec: S0.dec }, a = height(HOME.lat, HOME.lon, s), at = cx.x + ox.x, b = height(cy.x + oy.x, at, s), day = mix(a, b, lx * lx * (3 - 2 * lx));
    const side = Math.cos(S0.dec) * Math.sin((S0.lon - mix(HOME.lon, HOME.lon + turn(at - HOME.lon), lx)) * R);
    const up = smooth(-.18, .18, side), m = M.x;
    if (orbit || m >= 1) return { l: orbit ? mix(-.24, day, smooth(.26, 1, m)) : day, side, up };
    // the meadow opens in the light just before: a night begins as a sunset, a noon as a dawn, a sunset in the gold of the afternoon
    const [from, u0] = day < -.2 ? [.12, 0] : day > .25 ? [-.1, 1] : side < 0 ? [day + .22, 0] : [day - .24, 1];
    return { l: mix(from, day, smooth(.04, .94, m)), side, up: mix(u0, up, smooth(.74, 1, m)) };
  };

  let over = -1, touched = false, arrived = false, timer = 0, visible = false, held = false;
  const rings = [], drop = ([lon, lat]) => { if (reduced) return; const x = spring(0, 3.4); x.to = 1; rings.push({ lon, lat, x }); if (rings.length > 3) rings.shift(); };
  const ring = (i) => { const p = pts[i]; if (p) drop(p.ll); note(p ? p.v : .5, w / 2); };
  // how close to stand: near enough that the country fills the stage, never so near that a big one runs off it
  const reach = (p) => { if (p.reach) return p.reach; const xs = [], ys = [], [lo0, la0] = p.ll; for (const e of rows) if (Math.abs(e.la - la0) < 22) e.id.forEach((id, i) => { if (id !== p.id) return; const d = turn(-180 + (i + .5) * 360 / e.n - lo0); if (Math.abs(d) < 34) { xs.push(Math.abs(d) * e.c); ys.push(Math.abs(e.la - la0)); } }); const far = (a) => a.sort((m, n) => m - n)[Math.floor(a.length * .96)] || 1; return p.reach = [far(xs), far(ys)]; };
  const closeOn = (a) => { const p = lamps.find((q) => q.ll === a || (q.ll[0] === a[0] && q.ll[1] === a[1])); if (!p) return 1; const [x, y] = reach(p), room = h - SKY, all = Math.min(w * (phone ? .95 : .84) / 360, (room - (phone ? 26 : 34)) / 133), px = Math.min(w * .44 / x, room * (orbit ? .46 : .385) / y); return lim(Math.log(px / all) / Math.log((phone ? 9 : 15) / all), .72, 1.32); };
  const show = (kind, i = -1) => { P.say(kind, i); if (kind === 'world') aimAt(8, 0, 0); else { const a = kind === 'me' ? home : kind === 'you' ? yours : pts[i].ll; if (kind !== 'land') drop(a); aimAt(a[0], a[1], closeOn(a)); } };
  const goYou = () => show('you', pts.findIndex((p) => p.code === you));

  // ---- drawing. dots are gathered by light, size and weight, so a frame is a few hundred fills at most
  const SW = 6, AB = 8, bins = Array.from({ length: (LEVELS + 1) * SW * (AB + 1) }, () => []), streaks = Array.from({ length: LEVELS + 1 }, () => []), stars = Array.from({ length: 3 * (AB + 1) }, () => []), hits = [], BIG = [.7, 1.05, 1.7];
  stage.hits = hits; if (import.meta.env.DEV) stage.peek = () => ({ m: M.x, seen, z: cz.x }), stage.go = (k) => { mine(); arrived = true; M.snap(1); D.snap(1); k === 'you' ? goYou() : show(k); };
  const hole = (draw) => { g.globalCompositeOperation = 'destination-out'; g.beginPath(); draw(); g.fill(); g.globalCompositeOperation = 'source-over'; };
  const discs = (b, r) => { g.beginPath(); for (let i = 0; i < b.length; i += 2) { g.moveTo(b[i] + r, b[i + 1]); g.arc(b[i], b[i + 1], r, 0, 6.2832); } g.fill(); };
  let lastM = -1; const pt = [0, 0, 0];
  const paint = () => {
    if (!g) return;
    aim(); const m = M.x, q = cz.x, ok = chip && !chip.lost, close = ok ? smooth(.1, .6, q) : 0, mid = ok && (orbit || !phone) ? Math.max(smooth(.35, .95, D.x), smooth(.02, .3, q)) * (m > .99 ? 1 : 0) : 0, open = Math.max(mid, close), t = hour(), limb = G.limb;
    const near0 = smooth(-.2, -.05, t.l) * (orbit ? smooth(.2, .05, t.l) : smooth(.42, .16, t.l)), page = document.documentElement.dataset.theme === 'dark' ? 0 : 1;
    // the sun keeps to the sky there is: it slows as it climbs and is never cut off by the top
    const top = SKY - DISC - (phone ? 30 : 26), rise = t.l > 0 && !orbit ? top * (1 - Math.exp(-t.l * h * 1.15 / top)) : t.l * h * (orbit ? .5 : 1.15);
    sky.draw({ x: G.x, y: +G.y.toFixed(1), r: +G.r.toFixed(1), l: +t.l.toFixed(4), up: +t.up.toFixed(3), sun: [G.x, +(limb - rise - DISC * (orbit ? .3 : .6)).toFixed(1), +near0.toFixed(3)], disc: DISC, drift: [0, +((1 - par.x) * (phone ? 30 : 60)).toFixed(1)], page });
    far.style.opacity = String(smooth(.1, -.14, t.l).toFixed(2)); far.style.transform = `translate3d(0, ${((1 - par.x) * -22).toFixed(1)}px, 0)`;
    g.clearRect(0, 0, w, h); for (const a of [bins, streaks, stars]) for (const b of a) b.length = 0;
    const flying = m > .001 && m < .999, moving = flying && lastM >= 0 && Math.abs(m - lastM) > 1e-4, amp = phone ? 36 : 74; lastM = m;
    const front = D.x * 92 - 4, gust = arrived ? 1 - D.x : 0;
    const swell = (lon, lat, fa) => { let v = 0; if (gust > .02) { const d = (fa - front) / 4.2; v = Math.exp(-d * d) * Math.min(1, gust * 2.2); } for (const c of rings) { const d = (Math.hypot(turn(lon - c.lon) * Math.cos(lat * R), lat - c.lat) / 3 - c.x.x * mix(12, 7, open)) / mix(1.5, .8, open); v = Math.max(v, Math.exp(-d * d) * (1 - c.x.x) * 1.15); } return Math.min(1, v); };
    const calm = gust <= .02 && !rings.length;
    // one dot: how squarely it faces you sets its size and weight, its light sets its colour; at night some shine and some barely
    const base = lim(G.px * .6, .95, 2.5), tiny = orbit ? lim(G.px * .2, phone ? .5 : .62, 1.9) : lim(G.px * .5, .75, 2.7);
    const dot = (x, y, z, l, b, a, r, sw) => { const lit = smooth(-.12, .14, l), lv = levelOf(l), shine = mix(b * b, .78, lit), size = lim(Math.round((mix(b * 1.25, 1, lit) * .62 + sw * .5) * (SW - 1)), 0, SW - 1), ai = Math.round(a * mix(.22, 1, lim(shine + sw, 0, 1)) * smooth(0, .3, z) * AB); if (ai > 0) bins[(lv * SW + size) * (AB + 1) + ai].push(x, y); };
    const sideA = (x) => Math.min(1, (x + 10) / 40, (w - x + 10) / 40);
    if (open < .999) for (let i = 0; i < N; i++) {
      // each star lets go in turn, outward from where the first one landed, and drifts down to its place: it leaves slowly, leans on
      // the same breeze as everything near it, and has all but stopped by the time it touches the ground
      const u = lim(orbit ? (m - .23 - A.lag[i] * .33) / .43 : (m - .08 - A.lag[i] * .38) / .5, 0, 1), k = u * u * u * (u * (6 * u - 15) + 10); put(A.lo[i], A.la[i], pt);
      const mx = pt[0], my = pt[1], z = pt[2]; let x = mx, y = my, lift = 0;
      if (k < 1) { x = A.sx[i]; y = A.sy[i]; if (u > 0) { const across = 1 - (1 - u) ** 2.2, kx = mix(k, across * across, .35), air = Math.sin(Math.PI * k); lift = air; x = mix(x, mx, kx) + air * amp * (.55 * Math.sin(A.sx[i] / w * 5.2 + m * 5) + A.turn[i] * .22); y = mix(y, my, k) - air * amp * (.3 + .2 * Math.cos(A.sx[i] / w * 4.1 - m * 4)); } }
      const ox = A.px[i], oy = A.py[i]; A.px[i] = x; A.py[i] = y;
      if (x < -4 || x > w + 4 || y < -4 || y > h + 4 || (k === 1 && z < 0)) continue;
      const lit = smooth(.35, .95, k), fadeY = Math.min(1, (h - y + 8) / 50);
      if (lit < 1) { const v = A.mag[i], a = Math.round(S.x * (v > 1 ? 1 : v ? .9 : .62) * (1 - lit) * smooth(limb * (document.documentElement.dataset.theme === 'dark' ? .1 : .4), limb * .62, y) * (orbit ? 1 : Math.max(smooth(-.04, -.2, t.l), smooth(limb - 40, limb + 30, y))) * AB); if (a > 0) stars[v * (AB + 1) + a].push(x, y); }
      if (lit > 0) dot(x, y, mix(1, z, k), A.l[i], A.b[i], S.x * lit * (1 - open) * fadeY * sideA(x), 0, k === 1 && !calm ? swell(A.lo[i], A.la[i], A.far[i]) : u < 1 ? .55 * smooth(.8, .97, k) : 0);
      if (orbit && moving && lift > .3 && A.mag[i] > 0) { const dx = ox - x, dy = oy - y, d = Math.hypot(dx, dy); if (d > .5 && d < 40) { const f = Math.min(3.4, (phone ? 9 : 15) / d); streaks[levelOf(A.l[i])].push(x, y, x + dx * f, y + dy * f); } }
    }
    if (open > .001) {
      const on = lamps.filter((p) => p.id > 0 && p.big.x > .01).sort((a, b) => b.big.x - a.big.x).slice(0, 2).map((p) => [p.id, lim(p.big.x, 0, 1)]), rest = 1 - .55 * (on[0]?.[1] || 0), size = mix(mix(base, tiny, mid), G.px * (phone ? .115 : .12), close);
      const near = [0, close, 1 - (1 - close) ** 3, size, rest]; // the dots come apart quickly, then settle
      chip.draw({ G, sun: S0, rings: rings.map((c) => [c.lon, c.lat, c.x.x, (1 - c.x.x) * 1.15]), wave: [front, gust], on, open, layers: [[1, mid * (1 - close), mid, size, 1], near] });
      g.globalAlpha = S.x; g.drawImage(chip.canvas, 0, 0, w, h); g.globalAlpha = 1;
    }
    g.fillStyle = '#fff6e2'; for (let v = 0; v < 3; v++) for (let a = 1; a <= AB; a++) { const b = stars[v * (AB + 1) + a]; if (!b.length) continue; g.globalAlpha = a / AB; const r = BIG[v]; if (v < 2) discs(b, r); else { g.beginPath(); for (let i = 0; i < b.length; i += 2) { g.rect(b[i] - r * 1.5, b[i + 1] - r / 2, r * 3, r); g.rect(b[i] - r / 2, b[i + 1] - r * 1.5, r, r * 3); } g.fill(); } }
    g.lineCap = 'round'; g.globalAlpha = .26 * S.x; for (let c = 0; c <= LEVELS; c++) { const b = streaks[c]; if (!b.length) continue; g.strokeStyle = RAMP[c]; g.lineWidth = base * .8; g.beginPath(); for (let i = 0; i < b.length; i += 4) { g.moveTo(b[i], b[i + 1]); g.lineTo(b[i + 2], b[i + 3]); } g.stroke(); }
    const r0 = mix(base, tiny, open) ;
    for (let c = 0; c <= LEVELS; c++) { g.fillStyle = RAMP[c]; for (let v = 0; v < SW; v++) for (let a = 1; a <= AB; a++) { const b = bins[(c * SW + v) * (AB + 1) + a]; if (b.length) { g.globalAlpha = a / AB; { const r = r0 * (.5 + v / (SW - 1) * .85), d = r * 2; if (orbit && r > .8) discs(b, r * 1.08); else { g.beginPath(); for (let i = 0; i < b.length; i += 2) g.rect(b[i] - r, b[i + 1] - r, d, d); g.fill(); } }; } } }

    // the shooting star: down out of the top right, onto bengaluru, and that is what sets the rest moving
    const fall = (m - .03) / .21;
    if (orbit && fall > 0 && fall < 1.5) {
      const [ex, ey] = put(...home), u = Math.min(1, fall) ** 1.25, sx = ex + (phone ? 150 : 460), sy = ey - (phone ? 190 : 330), x = mix(sx, ex, u), y = mix(sy, ey, u), d = Math.hypot(ex - sx, ey - sy), ux = (sx - ex) / d, uy = (sy - ey) / d;
      const go = fall > 1 ? 1 - (fall - 1) * 2 : 1, len = (phone ? 92 : 190) * Math.min(1, fall * 2.2) * go, wd = phone ? 1.1 : 1.5;
      const tail = g.createLinearGradient(x, y, x + ux * len, y + uy * len); tail.addColorStop(0, 'rgba(255, 240, 205, .95)'); tail.addColorStop(.3, 'rgba(255, 216, 150, .5)'); tail.addColorStop(1, 'rgba(255, 216, 150, 0)');
      g.globalAlpha = Math.max(0, Math.min(1, fall * 6) * go); g.fillStyle = tail; g.beginPath(); g.moveTo(x - uy * wd, y + ux * wd); g.lineTo(x + ux * len, y + uy * len); g.lineTo(x + uy * wd, y - ux * wd); g.fill();
      g.fillStyle = '#fff6df'; g.beginPath(); g.arc(x, y, wd * 1.5, 0, 6.2832); g.fill();
      if (fall > .96) { const k = (fall - .96) / .54; g.globalAlpha = Math.max(0, 1 - k) * .8; g.strokeStyle = '#ffe9b8'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(ex, ey, 3 + k * (phone ? 22 : 38), (3 + k * (phone ? 22 : 38)) * .6, 0, 0, 6.2832); g.stroke(); }
    }

    hits.length = 0;
    const names = smooth(.4, .7, q), [ax, ay, az] = put(...home), boxes = [[ax - 16, ay - 16, ax + 16, ay + 16]];
    if (P.on?.kind === 'you') { const [x, y] = put(...yours); boxes.push([x - (orbit ? 80 : 46), y - 56, x + (orbit ? 80 : 46), y - 20]); }
    pts.forEach((p, i) => {
      const s = lim((front - away(...p.ll) + 3) / 10, 0, 1); if (!s) return; // each lights as the wave reaches it
      const [x, y, z] = put(...p.ll); if (z < .1 || x < -20 || x > w + 20 || y > h) return;
      const e = smooth(.08, .3, z) * Math.min(1, (h - y) / 30) * lim(Math.min(x + 6, w - x + 6) / 24, 0, 1); if (e < .05) return;
      const b = lim(p.big.x, 0, 1), pop = 1 + .28 * Math.sin(Math.PI * s), z1 = lim(q, 0, 1), up1 = .5 + .5 * ease(s), hov = i === over ? 1.5 : 0;
      const rr = orbit ? (phone ? 1.7 + 2.6 * p.v : 2.6 + 4.2 * p.v) * mix(1, 1.5, z1) * up1 + b * 2.4 + hov : (phone ? 3.3 + 3 * p.v : 4.6 + 5 * p.v) * mix(1, 1.45, z1) * up1 + b * (phone ? 2.4 : 3.4) + hov;
      g.globalAlpha = Math.min(1, s * 2) * e;
      if (orbit) {
        hole(() => g.arc(x, y, rr * pop + 1.6 + b * 2, 0, 6.2832)); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(x, y, rr * pop, 0, 6.2832); g.fill();
        if (b > .02) { hole(() => g.arc(x, y, rr * .7 * b, 0, 6.2832)); g.fillStyle = P.lightAt(p.sky) < 0 ? '#ffb765' : '#ffe08a'; g.beginPath(); g.arc(x, y, rr * .4 * b, 0, 6.2832); g.fill(); }
      } else { const c = rr * pop / 1.5; hole(() => g.roundRect(x - c * 1.5 - 2, y - c * 1.5 - 2, c * 3 + 4, c * 3 + 4, c)); stitch(g, x, y, c, PETALS[i % PETALS.length], b); }
      hits.push({ i, x, y, r: rr, code: p.code });
    });
    // you, from somewhere too new to have a dot: a ring marks the spot
    if (P.on?.kind === 'you' && P.on.i < 0) { const [x, y] = put(...yours); g.globalAlpha = sel.x; hole(() => g.arc(x, y, 7, 0, 6.2832)); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 5, 0, 6.2832); g.stroke(); }
    // close in, countries carry their names, biggest first, where there's room
    if (names > 0) {
      g.font = `500 ${phone ? 12 : 13}px Allo, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'top';
      for (const c of [...hits].sort((a, b) => (b.i === P.on?.i) - (a.i === P.on?.i) || a.i - b.i)) {
        if (!orbit && c.i === P.on?.i && P.on.kind === 'you') continue; // the tag and the line below already say it
        const s = P.name(c.code), tw = g.measureText(s).width / 2 + 3, gap = c.r + 6 + pts[c.i].big.x * 4;
        for (const [x, y] of [[c.x, c.y + gap], [c.x + gap + tw, c.y - 7], [c.x - gap - tw, c.y - 7]]) {
          const b = [x - tw, y - 2, x + tw, y + 15];
          if (b[0] < 4 || b[2] > w - 4 || b[1] < limb + 8 || b[3] > h - 4 || boxes.some((k) => b[0] < k[2] && b[2] > k[0] && b[1] < k[3] && b[3] > k[1]) || hits.some((k) => k !== c && k.x > b[0] - k.r && k.x < b[2] + k.r && k.y > b[1] - k.r && k.y < b[3] + k.r)) continue;
          boxes.push(b); g.globalAlpha = names; hole(() => g.roundRect(x - tw - 2, y - 4, tw * 2 + 4, 20, 6)); g.fillStyle = '#fff'; g.fillText(s, x, y); break;
        }
      }
    }
    g.globalAlpha = 1;
    avatar.style.transform = `translate3d(${ax.toFixed(1)}px, ${ay.toFixed(1)}px, 0) scale(${mix(phone ? .5 : .72, 1, smooth(0, .8, q)).toFixed(3)})`; avatar.style.opacity = String((ease(D.x * 2 - .6) * smooth(.12, .4, az) * lim(Math.min(ax - 8, w - ax - 8, h - ay - 8) / 16, 0, 1)).toFixed(3));
    // one label at a time: the dot under the pointer, or "you're here"
    const u = over >= 0 ? hits.find((c) => c.i === over) : null, y0 = !u && P.on?.kind === 'you' && q > .7 ? put(...yours) : null;
    if (u || y0) {
      const text = u ? `${P.name(u.code)}, ${people(pts[over].n)}` : orbit ? 'You’re visiting from here' : 'You’re here'; if (tag.textContent !== text) { tag.textContent = text; tag.w = tag.offsetWidth; }
      const [x, y, rr] = u ? [u.x, u.y, u.r] : [...y0.slice(0, 2), 13];
      tag.style.transform = `translate3d(${lim(x - tag.w / 2, 8, w - tag.w - 8).toFixed(1)}px, ${(y - rr - 40).toFixed(1)}px, 0)`;
    }
    tag.toggleAttribute('data-on', !!(u || y0));
  };

  const frame = loop((dt) => {
    // a long flight pulls back a little on the way and comes down as it nears
    const gap = Math.min(1, Math.abs(cx.x - cx.to) / 130); cz.to = Math.max(0, zoomTo - (zoomTo > .3 ? gap * .42 : 0));
    let more = false; lean(); if (guest) guest.big.to = P.on.kind === 'you' ? 1 : 0;
    for (const s of held ? [ox, oy, cz, M, S, D, sel, par] : [ox, oy, cx, cy, cz, M, S, D, sel, par]) if (s.step(dt)) more = true; else s.x = s.to;
    if (SL.x !== SL.to) { if (SL.step(dt)) more = true; else SL.x = SL.to; S0.lon = turn(SL.x); shine0(); }
    lamps.forEach((p) => { if (p.big.step(dt)) more = true; else p.big.x = p.big.to; });
    for (let i = rings.length; i--;) if (rings[i].x.step(dt)) more = true; else rings.splice(i, 1);
    if (M.x > .5 && P.on.kind === 'sun') P.say('world'); words();
    if (M.to > .98 && M.x > .97 && !arrived) arrive();
    paint(); P.globe(L, G.lon, A.l);
    return more;
  });
  // the line under the hill comes in with the light, already saying the right thing
  const line = $('.dl-row'), words = () => { const k = arrived || touched || reduced ? 1 : smooth(.62, .93, M.x), v = k.toFixed(3); if (line.k === v) return; line.k = v; line.style.opacity = v; line.style.transform = k < 1 ? `translate3d(0, ${((1 - k) * 14).toFixed(1)}px, 0)` : ''; line.style.pointerEvents = k < .5 ? 'none' : ''; };
  const run = () => { if (!w) return; if (reduced) { lean(); for (const s of [ox, oy, cx, cy, M, S, D, sel]) s.snap(s.to); par.snap(1); cz.snap(zoomTo); if (guest) guest.big.to = P.on.kind === 'you' ? 1 : 0; lamps.forEach((p) => p.big.snap(p.big.to)); if (!arrived) arrive(); paint(); P.globe(L, G.lon, A.l); } else frame.go(); };

  // ---- the arrival: scroll brings the planet up, then it finds you
  const arrive = () => { arrived = true; D.to = 1; if (P.on.kind === 'sun') P.say('world'); if (reduced) return; wait(); run(); };
  const wait = () => { clearTimeout(timer); if (touched || !you || reduced) return; timer = setTimeout(() => { if (visible && !touched && P.on.kind === 'world') goYou(); }, 3800); };
  const mine = () => { touched = true; clearTimeout(timer); };
  // out of sight it goes back to the start, so coming down again plays the whole arrival
  const again = () => { if (reduced || !(arrived || touched || up || M.x > 0)) return; clearTimeout(timer); frame.stop(); arrived = touched = held = false; over = -1; zoomTo = 0; rings.length = 0; for (const q of [M, D, S, cz, par]) q.snap(0); cx.snap(8); cy.snap(0); P.say('sun'); lamps.forEach((q) => q.big.snap(0)); clearTimeout(held0); up = false; M.pace = LONG; words(); paint(); };
  // scrolling brings the hill and the stars up. they only start to fall once the whole scene is above the dock, a beat after, and
  // from there it plays by itself, however you got here
  const BEAT = 650; let up = false, held0 = 0;
  const scroll = () => {
    if (reduced || !w) return;
    const b = stage.getBoundingClientRect(); seen = (innerHeight - 84 - b.top) / b.height; // the dock covers the last 84px
    S.to = lim((seen - .08) / .3, 0, 1); par.to = lim(seen, 0, 1); // the planet, its air and the stars keep moving at their own speeds
    if (seen < .99 && !up) clearTimeout(held0), held0 = 0; else if (!up && !held0) held0 = setTimeout(() => { up = true; scroll(); }, BEAT);
    M.to = arrived || touched || up ? 1 : 0;
    run();
  };

  // ---- hands
  let p2 = null, trail = [], start = null, moved = false, lit = -1; const fingers = new Map();
  const xy = (e) => { const b = stage.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const nearest = (x, y, reach) => { let best = -1, dist = reach; for (const q of hits) { const k = Math.hypot(q.x - x, q.y - y) - q.r; if (k < dist) { dist = k; best = q.i; } } return best; };
  const around = (lon, lat) => { let best = -1, dist = 1e9; pts.forEach((q, i) => { const k = Math.hypot(turn(q.ll[0] - lon) * Math.cos(lat * R), q.ll[1] - lat); if (k < dist) { dist = k; best = i; } }); return [best, dist]; };
  const bound = (v) => lim(v, -48, 68);
  const zoomAt = (x, y, z) => { // keeps the place under the fingers under the fingers
    const was = back(x, y); z = lim(z, 0, MAX); cz.snap(z); zoomTo = z; aim(); const now = back(x, y);
    if (was && now && z > .3) { cx.snap(cx.x + turn(was[0] - now[0])); cy.snap(bound(cy.x + was[1] - now[1])); }
  };
  // turning the globe lights whichever country you're nearest, once you're close enough to mean it
  const light = () => { if (cz.x < .45) { if (P.on.kind !== 'world') P.say('world'); return; } const [i] = around(cx.x, cy.x); if (i >= 0 && i !== lit) { lit = i; if (P.say('land', i)) ring(i); } };
  const spin = () => 1 / G.wx; // degrees a pixel turns the globe
  stage.addEventListener('pointerdown', (e) => {
    if (e.button) return; if (!arrived) { up = true; M.pace = 1.1; M.to = 1; run(); return; } // a tap hurries it along
    fingers.set(e.pointerId, xy(e)); mine();
    if (fingers.size === 1) { start = xy(e); moved = false; trail = [[e.timeStamp, start[0]]]; cx.w = cy.w = 6; if (e.pointerType === 'mouse') { try { stage.setPointerCapture(e.pointerId); } catch {} } }
    else if (fingers.size === 2) { held = moved = true; const [a, b] = [...fingers.values()]; if (cz.x < .04) cy.snap(back((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)?.[1] ?? 0); p2 = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: cz.x }; }
  });
  stage.addEventListener('pointermove', (e) => {
    const [x, y] = xy(e);
    if (!fingers.has(e.pointerId)) { if (e.pointerType === 'mouse' && arrived) { const i = nearest(x, y, 12); if (i !== over) { over = i; stage.toggleAttribute('data-over', i >= 0); run(); } } return; }
    const was = fingers.get(e.pointerId); fingers.set(e.pointerId, [x, y]);
    if (fingers.size === 2 && p2) { const [a, b] = [...fingers.values()]; zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, p2.z + Math.log(Math.max(.05, Math.hypot(a[0] - b[0], a[1] - b[1]) / p2.d)) * .8); light(); run(); return; }
    // on a touch screen a mostly vertical move is the page scrolling, not the globe
    if (!moved) { if (Math.hypot(x - start[0], y - start[1]) < 6 || (e.pointerType !== 'mouse' && Math.abs(y - start[1]) > Math.abs(x - start[0]))) return; moved = held = true; over = -1; lit = P.on.i; stage.setAttribute('data-held', ''); zoomTo = cz.x; cz.snap(cz.x); try { stage.setPointerCapture(e.pointerId); } catch {} return; }
    cx.snap(cx.x - (x - was[0]) * spin()); cy.snap(bound(cy.x + (y - was[1]) * spin()));
    trail.push([e.timeStamp, x]); while (trail.length > 2 && e.timeStamp - trail[0][0] > 80) trail.shift();
    light(); run();
  });
  const lift = (e) => {
    if (!fingers.delete(e.pointerId)) return;
    if (fingers.size) { p2 = null; trail = []; return; }
    p2 = null; const was = held; held = false; stage.removeAttribute('data-held');
    if (e.type === 'pointercancel') { run(); return; }
    if (!moved) { const i = nearest(...xy(e), e.pointerType === 'mouse' ? 14 : 24); if (i >= 0) { const own = pts[i].code === you; show(own ? 'you' : 'land', i); if (!own) ring(i); else note(pts[i].v, w / 2); } else if (cz.x > .1) show('world'); return; }
    if (!was) return;
    const a = trail[0], b = trail[trail.length - 1], v = trail.length > 1 && b[0] > a[0] && e.timeStamp - b[0] < 60 ? (b[1] - a[1]) / (b[0] - a[0]) * 1000 * spin() : 0;
    // let go, it keeps turning a little; close in, it comes to rest on the country it was heading for
    const to = cx.x - v * .24; cx.v = -v; cx.to = to; cy.to = cy.x;
    if (cz.x < .45) { show('world'); return; }
    const [i, dist] = around(to, cy.x);
    if (i >= 0 && dist < 20) { const q = pts[i].ll; cx.to = to + turn(q[0] - to); cy.to = q[1]; if (P.say('land', i)) ring(i); } // only when it's close: open sea is a fine place to stop
    run();
  };
  stage.addEventListener('pointerup', lift); stage.addEventListener('pointercancel', lift);
  stage.addEventListener('pointerleave', () => { if (over >= 0) { over = -1; stage.removeAttribute('data-over'); run(); } });
  // a trackpad pinch zooms; plain scrolling is the page's
  stage.addEventListener('wheel', (e) => { if (!e.ctrlKey || !arrived) return; e.preventDefault(); mine(); const [x, y] = xy(e); if (cz.x < .04) cy.snap(back(x, y)?.[1] ?? 0); zoomAt(x, y, cz.x - e.deltaY * .01); light(); run(); }, { passive: false });
  stage.addEventListener('keydown', (e) => {
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (e.key === 'Escape' && P.on.kind !== 'world' && arrived) { mine(); show('world'); return; }
    if (!k || !arrived || !all) return; e.preventDefault(); mine();
    const i = P.on.i < 0 ? (k > 0 ? 0 : all - 1) : (P.on.i + k + all) % all; show('land', i); ring(i);
  });

  // the stars the dots start as: a loose scatter, and a denser drift falling from left to right
  const layStars = () => {
    const f = rand(7), bell = () => (f() + f() + f()) / 1.5 - 1, order = L.map((_, i) => i).sort((a, b) => L[a].c - L[b].c || L[b].r - L[a].r);
    const at = L.map(() => { const x = f(); return f() < .5 ? [x * w, (.55 + bell() * .45) * h] : [x * w, (.06 + x * .42 + bell() * .16 * (.6 + Math.sin(x * 9) * .25)) * h]; }).sort((a, b) => a[0] - b[0]);
    order.forEach((q, n) => { [A.sx[q], A.sy[q]] = at[n]; const b = f(); A.mag[q] = b > .985 ? 2 : b > .82 ? 1 : 0; });
    // and a handful in the sky that breathe
    far.innerHTML = Array.from({ length: phone ? 7 : 12 }, () => { const x = f(), z = 1.4 + f() * 1.3, y = SKY * (.42 + f() * (.34 + Math.abs(x - .5) * .5)); return `<i style="left:${(x * 96 + 2).toFixed(1)}%;top:${y.toFixed(0)}px;width:${(z * 1.25).toFixed(1)}px;height:${(z * 1.25).toFixed(1)}px;animation-delay:-${(f() * 8).toFixed(1)}s;animation-duration:${(4 + f() * 4).toFixed(1)}s"></i>`; }).join('');
  };
  const size = () => {
    const n = stage.clientWidth, t = phone && w === n ? h : tall(), H = heaven.clientHeight; if (!n || (n === w && H === full && t === h)) return; const wide = n !== w || t !== h;
    if (t !== h) { h = t; SKY = Math.round(h * HIGH); stage.parentElement.style.setProperty('--dl-h', h + 'px'); } w = n; full = heaven.clientHeight;
    sky.size(w, full); if (wide) { g = fitCanvas(cv, w, h); chip?.size(w, h, Math.min(2, devicePixelRatio || 1)); nights(); layStars(); }
    if (reduced) run(); else scroll(); paint(); P.globe(L, G.lon, A.l); P.settle();
  };
  stage.parentElement.style.setProperty('--dl-h', h + 'px');
  P.say(reduced ? 'world' : 'sun');
  const ro = new ResizeObserver(size); ro.observe(stage); ro.observe(heaven);
  if (!phone) addEventListener('resize', size);
  const io = new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; P.live(visible); heaven.toggleAttribute('data-live', visible); if (visible) { addEventListener('scroll', scroll, { passive: true }); scroll(); if (arrived) wait(); } else { removeEventListener('scroll', scroll); again(); } }, { rootMargin: '80px 0px' });
  io.observe(stage);
  const mo = new MutationObserver(() => paint()); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const again20 = () => { P.tellTime(); nights(); paint(); P.globe(L, G.lon, A.l); if (SL.x !== SL.to) run(); }, tick = setInterval(again20, 2e4);
  document.fonts?.ready.then(() => paint());
  if (import.meta.env.DEV) stage.still = (m) => { frame.stop(); clearTimeout(timer); touched = true; zoomTo = 0; cz.snap(0); cx.snap(8); P.say(m < 1 ? 'sun' : 'world'); S.snap(1); M.snap(m); par.snap(m); D.snap(m >= 1 ? 1 : 0); paint(); };
  return { refresh: again20, spot: (first) => lonlat(first && you ? lightCell(you) : P.where().at), destroy() { P.destroy(); frame.stop(); clearInterval(tick); clearTimeout(timer); clearTimeout(held0); io.disconnect(); ro.disconnect(); mo.disconnect(); sky.destroy(); chip?.destroy(); removeEventListener('resize', size); removeEventListener('scroll', scroll); } };
}
