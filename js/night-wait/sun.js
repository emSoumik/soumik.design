// PROTOTYPE · sundown: the button's sun drops out of the top bar, runs west over the name and settles on the night's
// own sun path (NIGHT_SUN), then sinks a little further for as long as the wait lasts. while it crosses, the pixel
// sunflower that is the i of the name turns its face to follow the sun, a cell at a time: faces laid over the name's
// own head, which is never touched. at the hand-off the sun is the night's first frame (handoff()): the night's
// painted sun takes up from the same spot and the faces fade off, leaving the name as it was. it never climbs (see
// js/night-wait/index.js for the contract)
import { css } from '../content.js';
import { mk, due, sstep, lerp, fin, play, EXP } from './kit.js';

css(`
  .nw .nw-sun { position: absolute; left: 0; top: 0; will-change: transform, opacity; }
  .nw .nw-sun-i { position: absolute; inset: 0; transform-origin: 50% 50%; will-change: transform; }
  .nw .nw-sun-i > i { position: absolute; inset: 0; border-radius: 50%; }
  .nw .nw-sun-i > i.end { opacity: 0; will-change: opacity; -webkit-mask-image: radial-gradient(circle closest-side, #000 calc(100% - 1.5px), transparent); mask-image: radial-gradient(circle closest-side, #000 calc(100% - 1.5px), transparent); }
  .nw .nw-sun-i > i.base { will-change: opacity; }
  .nw .nw-sun-px { position: absolute; left: 50%; top: 50%; translate: -50% -50%; will-change: opacity; }
  .nw-gaze { position: absolute; z-index: 2; pointer-events: none; }
  .nw-gaze svg { position: absolute; left: 0; top: 0; width: 100%; height: 100%; overflow: visible; opacity: 0; will-change: opacity; }
  /* the button's disc stays hidden while the take is up and until the night has taken our sun (nw-dusk, which a cancel
     drops at once): never two suns. nw-sunback lets it fade back in over the same 200 ms a cancel fades the sun out */
  html.nw-sun #night svg > path, html.nw-dusk:has(.nw .nw-sun-pure) #night svg > path { opacity: 0; }
  /* the swapped-in icon's first frames are the day's pixel sun: keep them hidden until the take's box goes */
  html.nw-dusk:has(.nw .nw-sun-pure) #night svg rect { opacity: 0; }
  html.nw-sunback #night svg > path { transition: opacity .2s ease-out; }
  /* the page stays pure white while this take is up: no dusk wash */
  html:has(.nw .nw-sun-pure) .nt-dusk-wash { opacity: 0 !important; transition: none !important; }
`);

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const OUT = 'cubic-bezier(.23,1,.32,1)';
const NS = 'http://www.w3.org/2000/svg';
const SUN = '#ffc93c', SUN_END = 'radial-gradient(circle closest-side, rgb(255,236,205), rgb(252,205,150))'; // the night's sun as it reads at the hand-off: light centre, (252,205,150) rim
const TAIL = 11700, TAU = 9000;

// where the night's painted sun is when it first reads as a disc, on its way down to the hills (world-art.js SUNX/SUNY
// at T .45, world.js sunAt's phone shift), its radius (world.js sunR), and where its path is at T .565: a long wait
// sinks the sun that much further along the same path (its disc still clear of the skyline, which is at about y .49H
// on desktop and .48H on a phone at that x)
const NIGHT_SUN = (W, H, mob) => ({ x: W * (.1805 - (mob ? .1 : 0)), y: H * .3182 * (mob ? .88 : 1), r: clamp(Math.min(W, H) * .045, 22, 46) });
const NIGHT_LATE = (W, H, mob) => ({ x: W * (.171 - (mob ? .1 : 0)), y: H * (mob ? .42 * .88 : .43) });

// the sunflower's head, row by row (. empty, P #ffc93c, D #f5ae1f, O #d98a1c, B #9b5a14): the face one cell turned at a
// time. the first is the head as drawn in the name
const INK = { P: '#ffc93c', D: '#f5ae1f', O: '#d98a1c', B: '#9b5a14', G: '#5d8a3e', K: '#8aac4c' };
const FACES = [
  ['.P.D.', 'PPOBO', 'PPPOP', 'DPPPD', '.DPD.'], // sun high right
  ['.P.P.', 'POBOP', 'PPOPP', 'DPPPD', '.DPD.'], // overhead
  ['.P.P.', 'PDPPP', 'OBOPP', 'DOPPD', '.DPD.'], // left, level
  ['.P.P.', 'PPPPP', 'PDPPP', 'OBOPD', '.OPD.'], // bowing, evening
];
// the evening's one beat: the head bows (a face change in place, the night owns the closing). it never moves a cell,
// so the faces always cover exactly the name's own head. it comes when the sun has dropped this far below the head's
// level, so it follows the sun and never the clock
const BOW = FACES[3];

const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('');

export default function sun(st, k) {
  const { W, H, mob } = st, { button, hero, reduced } = k;
  const src = button.querySelector('svg'), hr = hero.getBoundingClientRect();
  const wm = hero.querySelector('.mark .wm:not(.nt5-halo)'), mark = hero.querySelector('.mark');
  const rel = el => { const r = el.getBoundingClientRect(); return { x: r.left - hr.left, y: r.top - hr.top, w: r.width, h: r.height }; };
  // the button's disc: the sun starts at its size and place so lift-off is seamless
  let rs = [...src.querySelectorAll('path')].filter(p => !p.closest('.ry')).map(p => p.getBoundingClientRect());
  // an icon drawn some other way: its disc is the middle 5 of its 11 cells
  if (!rs.length) { const b = src.getBoundingClientRect(), c = b.width / 11; rs = [{ left: b.left + 3 * c, top: b.top + 3 * c, right: b.left + 8 * c, bottom: b.top + 8 * c }]; }
  const dl = Math.min(...rs.map(r => r.left)), dt = Math.min(...rs.map(r => r.top)), dr = Math.max(...rs.map(r => r.right)), db = Math.max(...rs.map(r => r.bottom));
  // the press may still be squishing the icon: sizes come from its layout width (the centre doesn't move)
  const still = parseFloat(getComputedStyle(src).width) / (src.getBoundingClientRect().width || 1) || 1;
  const P0 = { x: (dl + dr) / 2 - hr.left, y: (dt + db) / 2 - hr.top }, discW = (dr - dl) * still;
  // the sun ends exactly where the night's own sun reads (on a phone that is behind the name's S, which is drawn over
  // it, as in the night), then sinks further along the night's path for as long as the wait lasts (world.js sunAt
  // holds a hand-off's y until the night's path comes down to it, so it never climbs)
  const ns = NIGHT_SUN(W, H, mob), R = ns.r;
  const E = { x: ns.x, y: ns.y }, E2 = NIGHT_LATE(W, H, mob);
  const ey = Math.hypot(E2.x - E.x, E2.y - E.y), dir = { x: (E2.x - E.x) / ey, y: (E2.y - E.y) / ey };

  // ---- the path: one cubic, from the bar, a long shallow run west over the name, then down onto the night's own
  // path, arriving along its direction. the control points never go up, so neither does the sun
  const P2 = { x: E.x - dir.x * .16 * H, y: E.y - dir.y * .18 * H };
  const P1 = { x: P0.x - .12 * W, y: Math.min(P0.y + (mob ? .05 : .09) * H, P2.y) }; // drops quickly out from under the icons, never below P2
  if (import.meta.env.DEV && !(P0.y <= P1.y && P1.y <= P2.y && P2.y <= E.y)) console.warn('[sundown] the path climbs', P0, P1, P2, E);
  const raw = v => { const w = 1 - v; return { x: w ** 3 * P0.x + 3 * w * w * v * P1.x + 3 * w * v * v * P2.x + v ** 3 * E.x, y: w ** 3 * P0.y + 3 * w * w * v * P1.y + 3 * w * v * v * P2.y + v ** 3 * E.y }; };
  const NT = 128, tab = [{ ...raw(0), l: 0 }];
  for (let i = 1; i <= NT; i++) { const p = raw(i / NT), o = tab[i - 1]; tab.push({ ...p, l: o.l + Math.hypot(p.x - o.x, p.y - o.y) }); }
  const L = tab[NT].l;
  const bez = u => {
    const t = clamp(u, 0, 1) * L; let i = 1;
    while (i < NT && tab[i].l < t) i++;
    const o = tab[i - 1], p = tab[i], r = p.l > o.l ? (t - o.l) / (p.l - o.l) : 0;
    return { x: lerp(o.x, p.x, r), y: lerp(o.y, p.y, r) };
  };

  // ---- time: one expected glide (due), then a long evening that slows without ever stopping dead
  const G = due(1), END = G + TAIL;
  const cOf = d => (1 - Math.exp(-d / TAU)) / (1 - Math.exp(-TAIL / TAU));
  // progress to path: from rest, landing slowly at the speed the evening begins with, so glide and tail are one deceleration
  const b = clamp(ey * EXP / (TAU * (1 - Math.exp(-TAIL / TAU)) * .087 * L), .1, .6);
  const g = f => (b - 2) * f ** 3 + (3 - b) * f * f, dg = f => 3 * (b - 2) * f * f + 2 * (3 - b) * f;
  const fOf = t => Math.min(1, (1 - Math.exp(-t / EXP)) / .92);
  // everything about the sun at t ms on the expected clock
  const at = t => {
    if (t < G) { const f = fOf(t), u = g(f), p = bez(u); return { f, u, c: 0, x: p.x, y: p.y }; }
    const c = cOf(Math.min(TAIL, t - G));
    return { f: 1, u: 1, c, x: lerp(E.x, E2.x, c), y: lerp(E.y, E2.y, c) };
  };

  // the name's box and viewBox (the head's cells are placed in its units)
  const wr = wm ? rel(wm) : { x: W * .3, y: H * .25, w: W * .4, h: H * .18 };
  const vb = (wm?.getAttribute('viewBox') || '-4 -751 2782 781').split(/\s+/).map(Number);

  // ---- the gaze: the sunflower's head in four faces, laid over the name's own, each its own svg so a face fades on the
  // compositor. the head's squares (index 11 to 30 of the name's flower) say where each cell goes
  const rects = wm ? [...wm.querySelectorAll('.wm-f rect')].slice(11, 31) : [];
  const head = rects.length === 20 ? { x: wr.x + (2033 + 2.5 * 62 + 31.4 - vb[0]) / vb[2] * wr.w, y: wr.y + (-722.3 + 2.5 * 62 + 31.4 - vb[1]) / vb[3] * wr.h } : { x: wr.x + wr.w * .6, y: wr.y + wr.h * .3 };
  const angle = s => { const a = Math.atan2(head.y - s.y, s.x - head.x) * 180 / Math.PI; return a < 0 ? a + 360 : a; };
  const faceOf = s => { const a = angle(s); return a < 62 ? 0 : a < 138 ? 1 : 2; };
  let gaze = null, faces = [];
  if (rects.length === 20 && mark) {
    const mr = rel(mark);
    gaze = mk('div', 'nw-gaze', `left:${wr.x - mr.x}px;top:${wr.y - mr.y}px;width:${wr.w}px;height:${wr.h}px`);
    faces = [...FACES.slice(0, 3), BOW].map(rows => {
      const sv = document.createElementNS(NS, 'svg');
      sv.setAttribute('viewBox', vb.join(' ')); sv.setAttribute('shape-rendering', 'crispEdges'); sv.setAttribute('aria-hidden', 'true');
      rows.forEach((row, r) => [...row].forEach((ch, c) => {
        if (ch === '.') return;
        const e = document.createElementNS(NS, 'rect');
        e.setAttribute('x', 2033 + 62 * c); e.setAttribute('y', (-722.3 + 62 * r).toFixed(1)); e.setAttribute('width', 62.8); e.setAttribute('height', 62.8); e.setAttribute('fill', INK[ch]);
        sv.append(e);
      }));
      gaze.append(sv); return sv;
    });
    mark.append(gaze);
  }

  // ---- the elements, behind the day's falling flowers (those were appended first, so prepend)
  st.box.style.zIndex = 5;
  const pure = mk('i', 'nw-sun-pure'); pure.style.display = 'none';
  const sunEl = (r, bg) => { const e = mk('div', 'nw-sun', `width:${2 * r}px;height:${2 * r}px`); const i = mk('div', 'nw-sun-i'); i.append(mk('i', '', `background:${bg}`)); e.append(i); return e; };
  const place = (x, y, r) => `translate(${(x - r).toFixed(2)}px,${(y - r).toFixed(2)}px)`;

  const lives = [], sync = [], gazeA = [], faceAt = [0];
  // the evening's one beat: the head bows, in place, once the sun has sunk a set amount below the head's level. it is on
  // the synced clock, so it keeps pace with the sun, and a short wait never reaches it
  const beats = () => {
    if (!faces[3]) return;
    let tb = null;
    for (let i = 0; i <= 120 && tb == null; i++) { const t = G + TAIL * i / 120; if (at(t).y > head.y + (mob ? .05 : .08) * H) tb = t; }
    if (tb == null) return;
    faceAt[3] = tb; const a = hold(faces[3], tb); gazeA.push(a); sync.push(a);
  };
  let hand = null, release = () => {}, exiting = false, catchT = 0, travel = null, rate = 1;
  const T0 = performance.now();
  const els = {};

  // the face a stop shows, as a held swap
  // the sync rate in four small steps, 70 ms apart (about 280 ms in all)
  const ramp = (to, then) => {
    clearTimeout(catchT);
    const from = rate; let i = 0;
    const step = () => { i++; rate = lerp(from, to, i / 4); sync.forEach(a => a.updatePlaybackRate(rate)); if (i < 4) catchT = setTimeout(step, 70); else then?.(); };
    step();
  };
  // a held swap: `from` until t ms, `to` after (no tween)
  const step = (el, t, from, to, total = END) => { const e = clamp(t / total, 1e-4, 1); return play(el, [{ ...from, offset: 0 }, { ...from, offset: Math.max(0, e - 1e-4) }, { ...to, offset: e }, { ...to, offset: 1 }], { duration: total, fill: 'both' }); };
  const hold = (el, t, total = END) => step(el, t, { opacity: 0 }, { opacity: 1 }, total);

  // what each face shows when, along the expected glide: a face that would hold under .3 s is skipped. the gaze runs on
  // its own wall-clock schedule (never the synced one, whose rate a pull changes), so a face is never a blink
  const plan = () => {
    const start = [Infinity, Infinity, Infinity];
    for (let i = 0; i <= 80; i++) { const t = due(i / 80), f = faceOf(at(t)); for (let j = 0; j <= f; j++) if (start[j] === Infinity) start[j] = t; }
    const out = [];
    for (let j = 0; j < 3; j++) {
      if (start[j] === Infinity) continue;
      const end = j < 2 ? start[j + 1] : Infinity;
      if (end - start[j] < 300 && j < 2) continue;
      out.push([j, Math.max(start[j], 120)]);
    }
    return out;
  };

  if (!reduced) {
    // ---- full motion
    const sunO = mk('div', 'nw-sun', `width:${2 * R}px;height:${2 * R}px`), inner = mk('div', 'nw-sun-i');
    const bg = mk('i', 'base', `background:${SUN}`), end = mk('i', 'end', `background:${SUN_END}`);
    inner.append(bg, end); sunO.append(inner);
    // the button's disc, pixel for pixel, fading at the button's size so nothing pixel is ever scaled
    const sr = src.getBoundingClientRect();
    const px = src.cloneNode(true);
    px.querySelectorAll('.ry').forEach(e => e.remove());
    [px, ...px.querySelectorAll('*')].forEach(e => e.removeAttribute('id'));
    px.setAttribute('class', 'nw-sun-px'); px.style.width = sr.width * still + 'px'; px.style.height = sr.height * still + 'px';
    px.style.marginLeft = (sr.left + sr.width / 2 - hr.left - P0.x).toFixed(2) + 'px'; px.style.marginTop = (sr.top + sr.height / 2 - hr.top - P0.y).toFixed(2) + 'px';
    sunO.append(px);
    st.box.prepend(sunO, pure);
    Object.assign(els, { sunO, inner, bg, end, px });

    // one set of samples drives every synced animation: the glide, then the evening
    const S = [];
    for (let i = 0; i <= 40; i++) { const t = due(i / 40); S.push({ o: t / END, ...at(t) }); }
    for (let j = 1; j <= 24; j++) { const d = TAIL * j / 24; S.push({ o: j === 24 ? 1 : (G + d) / END, ...at(G + d) }); }
    const opts = { duration: END, fill: 'both' };
    travel = play(sunO, S.map(s => ({ transform: place(s.x, s.y, R), offset: s.o })), opts);
    // the flat yellow base gives way to the night's softer disc as it lands, so no yellow rim is left round it
    sync.push(travel,
      play(end, S.map(s => ({ opacity: sstep(.35, .95, s.f), offset: s.o })), opts),
      play(bg, S.map(s => ({ opacity: 1 - sstep(.7, 1, s.f), offset: s.o })), opts));
    // the swell follows the path, not a clock: the disc stays the button's size until its top clears the top bar, then
    // grows to the night sun's by a third of the way along, and lands still
    const sc0 = discW / (2 * R), bar = mob ? 60 : 80;
    let uc = 1; for (let i = 0; i <= 200; i++) { const q = i / 200; if (bez(q).y - R * sc0 > bar) { uc = q; break; } }
    sync.push(play(inner, S.map(s => ({ transform: `scale(${lerp(sc0, 1, sstep(uc, Math.max(.35, uc + .1), s.u)).toFixed(4)})`, offset: s.o })), opts));
    play(px, [{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'both' });
    // the face follows the sun, then bows in the evening
    const pl = plan();
    faces.slice(0, 3).forEach((f, j) => { const e = pl.find(x => x[0] === j); if (e) { faceAt[j] = e[1]; gazeA.push(hold(f, e[1])); } });
    beats();
  }

  if (reduced) {
    // ---- reduced: no travel, no swell. three stops, each a flat disc already in place, trading places by opacity.
    // the first sits straight below the button
    const stops = [
      { u: .12, r: R * .55, bg: SUN, f: 0 },
      { u: .55, r: R, bg: mix(SUN, '#fdce96', .5), f: .4 },
      { u: 1, r: R, bg: SUN_END, f: .85 },
    ].map(s => { const p = s.u === .12 ? { x: P0.x, y: P0.y + (mob ? .07 : .09) * H } : bez(s.u); return { ...s, p, face: faceOf(p) }; });
    const nodes = stops.map(s => { const d = sunEl(s.r, s.bg); d.style.transform = place(s.p.x, s.p.y, s.r); d.style.opacity = 0; return d; });
    st.box.prepend(...nodes, pure);
    els.stops = nodes;
    // one animation per element for its whole life (in, hold, out), so a later one can't hold an earlier one's value
    const life = (el, i) => {
      const a = i ? due(stops[i].f) : 0, o = i < 2 ? due(stops[i + 1].f) : 0, m = i ? 400 : 300, ez = i ? 'ease-in-out' : 'ease-out';
      const kf = [{ t: 0, v: 0, e: 'linear' }, { t: a, v: 0, e: ez }, { t: a + m, v: 1, e: 'linear' }];
      if (i < 2) kf.push({ t: o, v: 1, e: 'ease-in-out' }, { t: o + 400, v: 0 });
      else kf.push({ t: END, v: 1 });
      const T = kf[kf.length - 1].t;
      return play(el, kf.map(x => ({ opacity: x.v, offset: x.t / T, easing: x.e })), { duration: T, fill: 'both' });
    };
    nodes.forEach((d, i) => {
      const s = stops[i];
      lives.push(life(d, i));
      // the face is a one-cell colour step, not motion: it turns with its stop
      if (faces[s.face] && !(i && stops[i - 1].face === s.face)) gazeA.push(hold(faces[s.face], i ? due(s.f) : 1));
    });
  }

  // the take's box can leave without exit() (a cancel): the faces go with it
  const dropGaze = () => { gaze?.remove(); gaze = null; };
  // the button's disc fades back over 200 ms when the take goes (a cancel), once the take has been up a moment
  const root = document.documentElement, backT = setTimeout(() => root.classList.add('nw-sunback'), 300);
  const watch = new MutationObserver(() => { if (!st.box.isConnected) { dropGaze(); watch.disconnect(); cls.disconnect(); clearTimeout(backT); setTimeout(() => root.classList.remove('nw-sunback'), 400); } });
  // a cancel drops the take's class first and fades the box over 200 ms: the faces fade with it, over the name's own
  // head, which was never touched
  const cls = new MutationObserver(() => {
    if (exiting || root.classList.contains('nw-sun')) return;
    cls.disconnect();
    const g = gaze; if (!g) return;
    fin(play(g, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' })).then(dropGaze);
  });
  cls.observe(root, { attributes: true, attributeFilter: ['class'] });
  watch.observe(st.box.parentNode || hero, { childList: true });

  return {
    // real progress only speeds the glide up, gently: never in the first 1.2 s, never past 1.6x, the rate eased in and
    // out in small steps (never one jump), and only while the sun is still on its way (a night that is ready early is
    // landed by exit(), from the speed it has)
    pull(p) {
      if (exiting || reduced) return;
      if (performance.now() - T0 < 1200) return;
      const target = due(Math.min(1, p)), cur = travel.currentTime;
      if (cur >= G || target - cur < 150 || rate > 1) return;
      const gain = target - cur, D = clamp(gain / .6, 450, 2000);
      ramp(1.6, () => { catchT = setTimeout(() => ramp(1), D); });
    },
    // where the sun was handed over, hero px with its disc's radius: the night's sun starts there (world.js sunAt)
    handoff: () => hand,
    // where a visitor can stand: on top of the disc, wherever it shows (hero px)
    perch() { const o = els.sunO; if (!o) return null; const M = new DOMMatrix(getComputedStyle(o).transform); return { x: M.e + R, y: M.f + 3 }; },
    release: () => release(),
    async exit() {
      exiting = true; clearTimeout(catchT);
      const { sunO, inner, bg, end, px } = els;
      let landed = [];
      // one sunset, not two: the sun never stops at the hand-off. it sinks on along the night's path at the speed it
      // has (at least a slow walk), on the wall clock, and the night's sun carries the same line from the same moment
      // (world.js sunAt), so the two discs stay one through the dissolve and the night's own descent picks up from it
      const carry = (p, v) => {
        const k = Math.hypot(v.x, v.y), m = H * .014, sp = Math.max(k, m), d = k > 1e-3 ? { x: v.x / k, y: v.y / k } : dir;
        const u = { x: d.x * sp, y: d.y * sp }, D = 6000;
        sunO.style.transform = place(p.x, p.y, R);
        play(sunO, [{ transform: place(p.x, p.y, R) }, { transform: place(p.x + u.x * D / 1e3, p.y + u.y * D / 1e3, R) }], { duration: D, easing: 'linear', fill: 'forwards' });
        hand = { x: p.x, y: p.y, r: R, vx: u.x, vy: u.y, t0: performance.now() };
      };
      if (reduced) {
        // the last stop is the hand-off: fade to it if it isn't fully in
        const s3 = els.stops[2];
        const ops = els.stops.map(d => [d, +getComputedStyle(d).opacity]);
        els.stops.forEach(d => d.getAnimations().forEach(a => a.cancel()));
        // the face holds go too, and the face for the hand-off is set inline: nothing turns inside the night
        gazeA.forEach(a => a.cancel());
        landed = ops.map(([e, v]) => { e.style.opacity = v; return fin(play(e, [{ opacity: v }, { opacity: e === s3 ? 1 : 0 }], { duration: 300, easing: 'ease-in-out', fill: 'forwards' })); });
        hand = { x: E.x, y: E.y, r: R };
        faces.forEach((f, j) => { f.style.opacity = j === faceOf(E) ? 1 : 0; });
        await Promise.all(landed);
        els.sunLast = s3;
      } else {
        const t = travel.currentTime, rate = travel.playbackRate || 1, s0 = at(t);
        // read what is on screen, then let the animations go and hold it
        const gz = faces.map(f => +getComputedStyle(f).opacity), e0 = +getComputedStyle(end).opacity, b0 = +getComputedStyle(bg).opacity;
        const sm = /matrix\(([^,]+)/.exec(getComputedStyle(inner).transform), sc = sm ? +sm[1] : 1;
        // on the night's path the sun's animations are paused where they are (the value stays on the compositor, no style
        // writes); mid-glide they are cancelled and replaced by the landing below
        const sunA = sync.filter(a => !gazeA.includes(a));
        if (t >= G) sunA.forEach(a => a.pause()); else sunA.forEach(a => a.cancel());
        gazeA.forEach(a => a.cancel()); px.getAnimations().forEach(a => a.cancel());
        px.style.opacity = 0; faces.forEach((f, j) => { f.style.opacity = gz[j]; });
        // the faces only finish their turn, from the face they are on: one held step per face, 300 ms apart on the wall
        // clock, after the hand-off if need be (it lingers). nothing already shown is redone
        if (!gz.slice(3).some(v => v > .5)) {
          let cur = Math.max(0, gz.slice(0, 3).findLastIndex(v => v > .5)), wait = Math.max(0, (faceAt.slice(0, cur + 1).findLast(v => v != null) ?? 0) + 300 - (performance.now() - T0));
          for (let j = cur + 1; j <= faceOf(E); j++) { faces[j].style.opacity = ''; hold(faces[j], wait, wait + 80); wait += 300; }
        }
        if (t >= G) {
          // already on the night's path: it keeps sinking from exactly where it shows (read off the screen, not the
          // curve: the keyframes between samples are straight), at the speed it has
          const M = new DOMMatrix(getComputedStyle(sunO).transform), s1 = at(t + 100);
          travel.cancel();
          carry({ x: M.e + R, y: M.f + R }, { x: (s1.x - s0.x) * 10, y: (s1.y - s0.y) * 10 });
        } else {
          // still gliding: land on the night's sun from the speed it has, and never faster than it. a Hermite that ends
          // at rest with m0 = 1.5 of the remaining distance only ever slows (its speed is 1.5 (1 - tau^2)), so D is
          // that distance over the current speed. it starts a frame ahead so the swap into this animation doesn't stall
          const rt = Math.max(rate, .01), df = 16 * (1 - .92 * s0.f) / (.92 * EXP) * rt, f0 = Math.min(1, s0.f + df), u0 = g(f0);
          const v0 = Math.max(1e-5, dg(f0) * (1 - .92 * f0) / (.92 * EXP) * rt), d0 = 1 - u0;
          // never faster than a walk: a night that is ready early is held for the slow landing a late one would have had
          const D = Math.max(clamp(1.5 * d0 / v0, 300, 1400), 1500 * d0 * L / (mob ? 300 : 750)), m0 = Math.min(v0 * D, 3 * d0);
          const N = 20, A = [];
          for (let i = 0; i <= N; i++) {
            const tau = i / N, t2 = tau * tau, t3 = t2 * tau;
            const u = (2 * t3 - 3 * t2 + 1) * u0 + (t3 - 2 * t2 + tau) * m0 + (-2 * t3 + 3 * t2);
            const p = bez(u);
            A.push({ o: tau, tau, x: p.x, y: p.y });
          }
          const o = { duration: D, fill: 'forwards' }, p0 = bez(u0);
          sunO.style.transform = place(p0.x, p0.y, R); end.style.opacity = e0; bg.style.opacity = b0;
          landed.push(fin(play(sunO, A.map(a => ({ transform: place(a.x, a.y, R), offset: a.o })), o)));
          landed.push(fin(play(end, A.map(a => ({ opacity: lerp(e0, 1, sstep(0, 1, a.tau)), offset: a.o })), o)));
          landed.push(fin(play(bg, A.map(a => ({ opacity: lerp(b0, 0, sstep(0, 1, a.tau)), offset: a.o })), o)));
          if (sc < .999) { inner.style.transform = `scale(${sc})`; landed.push(fin(play(inner, [{ transform: `scale(${sc})` }, { transform: 'scale(1)' }], { duration: D, easing: OUT, fill: 'forwards' }))); } else inner.style.transform = 'scale(1)';
          await Promise.all(landed);
          carry(E, { x: 0, y: 0 });
        }
      }

      // ---- the linger, all after the night has begun: the faces stay until the night takes its sun (or 2 s), the sun
      // stays solid until then too and dissolves into the night's own
      const sunNode = reduced ? els.sunLast : sunO;
      let goSun, goGaze;
      const sunGone = new Promise(r => { goSun = r; }), gazeGone = new Promise(r => { goGaze = r; });
      // the flat disc leaves in about a third of a second, a touch larger as it goes (the night's sun is a few px wider)
      const outSun = () => {
        if (!goSun) return; const r = goSun; goSun = null; clearTimeout(capSun);
        const d = 300;
        if (!reduced) play(inner, [{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }], { duration: d, easing: OUT, fill: 'forwards' });
        fin(play(sunNode, [{ opacity: 1 }, { opacity: 0 }], { duration: d, easing: 'ease-in-out', fill: 'forwards' })).then(r);
      };
      // the faces fade off the name's own head, which was never touched and is already there
      const outGaze = () => {
        if (!goGaze) return; const r = goGaze; goGaze = null; clearTimeout(capGaze);
        if (!gaze) return r();
        fin(play(gaze, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-in-out', fill: 'forwards' })).then(() => { dropGaze(); r(); });
      };
      const capSun = setTimeout(outSun, 2500), capGaze = setTimeout(outGaze, 2000);
      release = () => { outSun(); outGaze(); };
      // wrapped: a bare promise returned from exit() would be awaited, and hold the night up
      // (the observers stay until the box is gone, so they drop nw-sunback after the night as well)
      return { linger: Promise.all([sunGone, gazeGone]) };
    },
  };
}
