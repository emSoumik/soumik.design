// map: just the map, on the page's own white (or black). every dot is a piece of land in the colour of the light on it right
// now, gold where it's day and blue where it's night. the dots drift in loose, gather outward from bengaluru into the world,
// every country people came from lights up, and then it glides to the one you're in
import { useCss } from '../counter/shared.js';
import { lightCell, W, ROWS, DOTS, sun, land, time, cellOf, lonOf, country, fmt as num, spring, loop, fitCanvas, onTheme, isDark, note } from './world.js';
import { panel, lim, ease, mix, wrap, LEVELS, levelOf, ramp, SIZE } from './panel.js';

const CSS = `
.ft[data-take="2"] { --f-paper: #fff; }
:root[data-theme="dark"] .ft[data-take="2"] { --f-paper: #000; }
.ft[data-take="2"] .dl-stage { overflow: clip; }
/* the one label: how many came from the place it stands on */
.ft[data-take="2"] .dl-tag { padding: 9px 14px 10px; border-radius: 14px; background: var(--f-paper); color: var(--f-ink); box-shadow: 0 0 0 1px rgba(31, 29, 27, .1), 0 2px 5px rgba(31, 29, 27, .06), 0 12px 24px -8px rgba(31, 29, 27, .22); text-align: center; }
:root[data-theme="dark"] .ft[data-take="2"] .dl-tag { background: #15161b; box-shadow: 0 0 0 1px rgba(255, 255, 255, .16); }
.ft[data-take="2"] .dl-tag b { display: block; font: 600 22px/26px var(--f-sans); letter-spacing: -.015em; } .ft[data-take="2"] .dl-tag span { display: block; font: 400 13px/18px var(--f-sans); color: var(--f-ink2); }
`;
const DAY = ramp([[-1, [38, 76, 142]], [-.2, [56, 101, 170]], [-.08, [122, 164, 200]], [0, [214, 200, 158]], [.12, [240, 200, 118]], [.4, [246, 190, 62]], [1, [250, 200, 58]]]);
const DARK = ramp([[-1, [74, 118, 184]], [-.2, [92, 138, 198]], [-.08, [144, 182, 206]], [0, [203, 200, 178]], [.12, [237, 209, 155]], [.4, [249, 208, 112]], [1, [255, 222, 130]]]);

export function mount(el, o) {
  useCss('ft-css-map', CSS);
  const { reduced, phone } = o;
  const P = panel(el, { ...o, pick: (k, i) => { mine(); M.to = 1; if (!arrived) { arrived = true; D.to = 1; } if (k === 'you') goYou(); else show(k, i); } });
  const { pts, all, home, you, stage, sel, say, name, lightAt } = P, $ = (s) => el.querySelector(s), cv = $('.dl-stage canvas'), avatar = $('.dl-me'), tag = $('.dl-tag');

  // ---- the dots: a place on the map, and a place under today's sun
  const L = land(), N = L.length, SX = new Float32Array(N), SY = new Float32Array(N), LAG = new Float32Array(N), ML = new Float32Array(N), FAR = new Float32Array(N), TURN = new Float32Array(N), PX = new Float32Array(N), PY = new Float32Array(N);
  // the sea carries only the light: a faint pool of it wherever the sun is up
  const wet = new Set(L.map((c) => c.r * W + c.c)), sea = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < W; c++) if (!wet.has(r * W + c)) { const la = (84 - (r + .5) * 2.88) * Math.PI / 180; sea.push({ c, r, sl: Math.sin(la), cl: Math.cos(la), lo: lonOf(c) * Math.PI / 180, l: 0 }); }
  const span = (c, r) => Math.hypot(wrap(c - home[0]), r - home[1]);
  const order = L.map((_, i) => i).sort((a, b) => L[a].c - L[b].c || L[b].r - L[a].r);
  order.forEach((i, n) => { const j = ((n * 7919) % 97) / 97; FAR[i] = span(L[i].c, L[i].r); LAG[i] = Math.min(1, FAR[i] / 62) * .56 + j * .16; TURN[i] = j - .5; }); // the world grows outward from bengaluru
  const nights = () => { const s = sun(time()); const sd = Math.sin(s.dec), cd = Math.cos(s.dec), at0 = s.lon * Math.PI / 180, lit = (c) => c.sl * sd + c.cl * cd * Math.cos(c.lo - at0); L.forEach((c, i) => { ML[i] = lit(c); }); for (const c of sea) c.l = lit(c); sunAt = cellOf(s.dec * 180 / Math.PI, s.lon); };
  let sunAt = home;
  let g, w = 0, h = phone ? 236 : 400, fit = 3;
  // the same sky every time: loose stars, and a denser drift of them falling from left to right
  const rand = (n) => { let a = n; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const MAG = new Float32Array(N), GLOW = new Float32Array(N);
  const layStars = () => {
    const f = rand(7), bell = () => (f() + f() + f()) / 1.5 - 1;
    const at = Array.from({ length: N }, () => { const x = f(); return f() < .5 ? [x * w, (.5 + bell() * .5) * h] : [x * w, (.24 + x * .5 + bell() * .2 * (.6 + Math.sin(x * 9) * .25)) * h]; }).sort((a, b) => a[0] - b[0]);
    order.forEach((q, n) => { [SX[q], SY[q]] = at[n]; const b = f(); MAG[q] = b > .985 ? 1.5 : b > .9 ? 1 : b > .6 ? .72 : .5; GLOW[q] = b > .9 ? 1 : .28 + f() * .5; });
  };
  // ---- the camera: a column, a row, and how many px a dot's cell is
  const cx = spring(W / 2 - .5, 5.2), cy = spring(ROWS / 2 - .5, 5.2), cz = spring(0, 5.2), M = spring(reduced ? 1 : 0, 2.9), S = spring(reduced ? 1 : 0, 9), D = spring(reduced ? 1 : 0, 2.6);
  cx.rest = cy.rest = .01; cz.rest = .001;
  let zoomTo = 0; // log of the zoom over the whole-world view that we're heading for
  const Z = { close: () => (phone ? 8.6 : 17) / fit, max: () => (phone ? 17 : 34) / fit };
  const pitch = () => fit * Math.exp(cz.x);
  const rowLim = (r, p) => { const half = h / 2 / p, lo = half - 2.5, hi = ROWS + 1.5 - half; return lo > hi ? ROWS / 2 - .5 : lim(r, lo, hi); };
  const aimAt = (c, r, z) => { cx.w = cy.w = 5.2; cx.to = cx.x + wrap(c - cx.x); zoomTo = Math.log(z); cy.to = z < 1.15 ? ROWS / 2 - .5 : rowLim(r, fit * z); run(); };
  const at = (c, r, p = pitch()) => [w / 2 + wrap(c - cx.x) * p, h / 2 + (r - cy.x) * p];

  let over = -1, touched = false, arrived = false, timer = 0, visible = false;
  // a place answers in the dots round it: a ring runs out through them and is gone
  const rings = [];
  const drop = (c, r) => { if (reduced) return; const x = spring(0, 3.4); x.to = 1; rings.push({ c, r, x }); if (rings.length > 3) rings.shift(); };
  const ring = (i) => { const p = pts[i]; if (p) drop(...p.at); note(p ? p.v : .5, w / 2); };
  // a dot in a crowd (europe) is shown closer than one with room round it
  const closeOn = (a) => Z.close() * (pts.some((q) => q.at !== a && Math.hypot(q.at[0] - a[0], q.at[1] - a[1]) < 3.2) ? 1.45 : 1);
  const show = (kind, i = -1) => {
    say(kind, i);
    if (kind === 'world') aimAt(W / 2 - .5, ROWS / 2 - .5, 1);
    else { const a = kind === 'me' ? home : kind === 'you' ? DOTS[you] : pts[i].at; if (kind !== 'land') drop(a[0], a[1]); aimAt(a[0], a[1], closeOn(a)); }
  };
  const goYou = () => show('you', pts.findIndex((p) => p.code === you));

  // ---- drawing. dots are gathered by light, swell and weight, so a frame is a few hundred small fills at most
  const SW = 5, AB = 8, bins = Array.from({ length: (LEVELS + 1) * SW * (AB + 1) }, () => []), pool = Array.from({ length: AB + 1 }, () => []), hits = [];
  const streaks = Array.from({ length: LEVELS + 1 }, () => []);
  stage.hits = hits;
  const stars = Array.from({ length: 4 * (AB + 1) }, () => []), BIG = [.5, .72, 1, 1.5];
  // cuts a clean gap in the dots, down to the sky behind
  const hole = (draw) => { g.globalCompositeOperation = 'destination-out'; g.beginPath(); draw(); g.fill(); g.globalCompositeOperation = 'source-over'; };
  let lastM = -1;
  const paint = () => {
    if (!g) return;
    const night = isDark(), RAMP = night ? DARK : DAY, p = pitch(), z = p / fit, m = M.x, R0 = Math.min(p * .36, lim(fit * .29, .92, 2.35) * z ** .74), rs = phone ? .88 : 1.95;
    g.clearRect(0, 0, w, h); for (const b of bins) b.length = 0; for (const b of pool) b.length = 0; for (const b of stars) b.length = 0; for (const b of streaks) b.length = 0;
    const fade = phone ? 26 : Math.min(140, w * .1), seam = 4 * p, full = W * p, r0 = mix(rs, R0, ease(m)) * (1 - .24 * Math.sin(Math.PI * m)), flying = m > .001 && m < .999, moving = flying && lastM >= 0 && Math.abs(m - lastM) > 1e-4, amp = phone ? 36 : 74;
    lastM = m;
    // the map thins out toward the sides and where the world meets itself, so nothing is ever cut or pops
    const edge = (q, x, y) => { const e = z > 1.04 ? Math.min(1, x / fade, (w - x) / fade) : 1, j = full < w ? Math.min(1, (full / 2 - Math.abs(q)) / seam + (z < 1.04 ? 1 : 0)) : 1, t = z > 1.04 ? Math.min(1, (y + 6) / 22, (h - y + 6) / 22) : 1; return Math.max(0, e * j * t); };
    // the wave that lights the countries on arrival, and the ones each place sends out
    const front = D.x * 92 - 4, gust = arrived ? 1 - D.x : 0;
    const swell = (c, r, far) => { let v = 0; if (gust > .02) { const d = (far - front) / 4.2; v = Math.exp(-d * d) * Math.min(1, gust * 2.2); } for (const q of rings) { const reach = phone ? 11 : 13, d = (Math.hypot(wrap(c - q.c), r - q.r) - q.x.x * reach) / 1.5; v = Math.max(v, Math.exp(-d * d) * (1 - q.x.x) * 1.15); } if (P.surge) { const q = P.surge, d = (Math.hypot(wrap(c - q.c), r - q.r) - q.d) / 3.4; v = Math.max(v, Math.exp(-d * d) * q.amp); } return Math.min(1, v); }; // surge: tops.js sends a wave through the whole map
    const seaA = S.x * ease((m - .62) / .38);
    if (seaA > .01) for (const c of sea) {
      if (c.l < .02) continue; const q = wrap(c.c - cx.x) * p, x = w / 2 + q, y = h / 2 + (c.r - cy.x) * p; if (x < -4 || x > w + 4 || y < -4 || y > h + 4) continue;
      const a = Math.round(seaA * edge(q, x, y) * ease(c.l / .75) * AB); if (a > 0) pool[a].push(x, y);
    }
    g.fillStyle = night ? '#7fb2d6' : '#8fbce0'; const rw = lim(r0 * .42, .42, .8); // little squares: at this size they look round, and thousands of arcs cost ten times as much
    for (let a = 1; a <= AB; a++) { const b = pool[a]; if (!b.length) continue; g.globalAlpha = a / AB * .5; g.beginPath(); for (let i = 0; i < b.length; i += 2) g.rect(b[i] - rw, b[i + 1] - rw, rw * 2, rw * 2); g.fill(); }
    for (let i = 0; i < N; i++) {
      const raw = lim(m * 1.72 - LAG[i], 0, 1), k = ease(raw), c = L[i], q = wrap(c.c - cx.x) * p, mx = w / 2 + q, my = h / 2 + (c.r - cy.x) * p;
      let x = mx, y = my, lift = 0;
      if (k < 1) {
        x = mix(SX[i], mx, k); y = mix(SY[i], my, k);
        if (k > 0) {
          // they leave as streams, not one by one: neighbours share a current that bends as they go
          lift = Math.sin(Math.PI * k); const turn = Math.sin(SX[i] * .011 + k * 2.4) * 1.9 + Math.cos(SY[i] * .026 - k * 1.7) * 1.3 + TURN[i] * .7, far = amp * lift * (.75 + TURN[i] * .7);
          x += Math.cos(turn) * far; y += Math.sin(turn) * far * .62;
        }
      }
      const px = PX[i], py = PY[i]; PX[i] = x; PY[i] = y;
      if (x < -4 || x > w + 4 || y < -4 || y > h + 4) continue;
      const a = S.x * Math.min(1, k * 2.2) * mix(1, edge(q, mx, my), k), ai = Math.round(a * AB);
      // a star until it's on its way, then the light of the place it's going to
      const lit = Math.min(1, k * 2.2); if (lit < 1) { const v = BIG.indexOf(MAG[i] === 1.5 ? 1.5 : MAG[i] === 1 ? 1 : MAG[i] > .6 ? .72 : .5), b = Math.round(S.x * GLOW[i] * (1 - lit) * AB); if (b > 0) stars[v * (AB + 1) + b].push(x, y); }
      const lv = levelOf(ML[i]), sw = k === 1 ? Math.round(swell(c.c, c.r, FAR[i]) * (SW - 1)) : 0;
      if (ai > 0) bins[(lv * SW + sw) * (AB + 1) + ai].push(x, y);
      if (moving && lift > .06) { const dx = px - x, dy = py - y, d = Math.hypot(dx, dy); if (d > 1.2 && d < 90) { const f = Math.min(1.5, (phone ? 9 : 16) / d); streaks[lv].push(x, y, x + dx * f, y + dy * f); } }
    }
    g.fillStyle = night ? '#b9cce4' : '#8ea9cc'; for (let v = 0; v < 4; v++) { const r = BIG[v] * (phone ? .95 : 1.2); for (let a = 1; a <= AB; a++) { const b = stars[v * (AB + 1) + a]; if (!b.length) continue; g.globalAlpha = a / AB; g.beginPath(); for (let i = 0; i < b.length; i += 2) { g.moveTo(b[i] + r, b[i + 1]); g.arc(b[i], b[i + 1], r, 0, 6.2832); } g.fill(); } }
    g.lineCap = 'round'; g.globalAlpha = .34 * S.x;
    for (let c = 0; c <= LEVELS; c++) { const b = streaks[c]; if (!b.length) continue; g.strokeStyle = RAMP[c]; g.lineWidth = r0 * SIZE[c] * 1.05; g.beginPath(); for (let i = 0; i < b.length; i += 4) { g.moveTo(b[i], b[i + 1]); g.lineTo(b[i + 2], b[i + 3]); } g.stroke(); }
    for (let c = 0; c <= LEVELS; c++) { g.fillStyle = RAMP[c]; for (let v = 0; v < SW; v++) { const r = Math.min(r0 * SIZE[c] * (1 + v / (SW - 1) * .75), Math.max(p * .47, rs)); for (let a = 1; a <= AB; a++) { const b = bins[(c * SW + v) * (AB + 1) + a]; if (!b.length) continue; g.globalAlpha = a / AB; g.beginPath(); for (let i = 0; i < b.length; i += 2) { g.moveTo(b[i] + r, b[i + 1]); g.arc(b[i], b[i + 1], r, 0, 6.2832); } g.fill(); } } }
    const ink = night ? '#fff' : '#1f1d1b';
    // the sun, where it stands overhead this minute
    const up = ease((m - .74) / .26);
    if (up > 0) {
      const [x, y] = at(sunAt[0], sunAt[1], p), r = (phone ? 3.9 : 7) * z ** .3 * (.5 + .5 * up), e = z > 1.04 ? lim(Math.min(x, w - x, y + 10, h - y + 10) / 30, 0, 1) : 1;
      if (x > -30 && x < w + 30 && y < h + 30) {
        g.globalAlpha = up * e; hole(() => g.arc(x, y, r * 2.2, 0, 6.2832));
        g.fillStyle = night ? '#ffe9ae' : '#f2a516'; g.beginPath(); g.arc(x, y, r, 0, 6.2832); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832 + up * .8, q = r * 1.65, d = Math.max(.6, r * .15); g.moveTo(x + Math.cos(a) * q + d, y + Math.sin(a) * q); g.arc(x + Math.cos(a) * q, y + Math.sin(a) * q, d, 0, 6.2832); } g.fill();
      }
    }
    hits.length = 0;
    const names = lim((z - 1.3) / .3, 0, 1), [ax, ay] = at(...home, p), boxes = [[ax - 16, ay - 16, ax + 16, ay + 16]]; // the avatar keeps its place
    if (P.on?.kind === 'you') { const [x, y] = at(...DOTS[you], p); boxes.push([x - 105, y - 82, x + 105, y - 12]); } else if (P.on?.i >= 0) { const [x, y] = at(...pts[P.on.i].at, p); boxes.push([x - 90, y - 82, x + 90, y - 12]); } // so does "you're here"
    pts.forEach((q, i) => {
      const s = lim((front - span(...q.at) + 3) / 10, 0, 1); if (!s) return; // each lights as the wave reaches it
      const [x, y] = at(...q.at, p); if (x < -30 || x > w + 30) return;
      const e = z > 1.04 ? lim(Math.min(x, w - x) / 30, 0, 1) : 1, rr = (phone ? 1.9 : 3) * z ** .42 * (.6 + .4 * ease(s)) + q.big.x * 2 + (i === over ? 1.5 : 0) + (P.surge ? swell(...q.at, 1e3) * 3 : 0);
      const b = lim(q.big.x, 0, 1), pop = 1 + .28 * Math.sin(Math.PI * s);
      g.globalAlpha = Math.min(1, s * 2) * e; hole(() => g.arc(x, y, rr * pop + 1.8 + b * 1.4, 0, 6.2832));
      g.fillStyle = ink; g.beginPath(); g.arc(x, y, rr * pop, 0, 6.2832); g.fill();
      // the one you're on opens, and shows whether it's day or night in there
      if (b > .02) { hole(() => g.arc(x, y, rr * .7 * b, 0, 6.2832)); g.fillStyle = lightAt(q.sky) > 0 ? '#fbbf2d' : night ? '#7fb2d6' : '#3f6fae'; g.beginPath(); g.arc(x, y, rr * .4 * b, 0, 6.2832); g.fill(); }
      hits.push({ i, x, y, r: rr, code: q.code });
    });
    // you, from somewhere too new to have a dot: a ring marks the spot
    if (P.on?.kind === 'you' && P.on.i < 0) { const [x, y] = at(...DOTS[you], p); g.globalAlpha = sel.x; hole(() => g.arc(x, y, 7, 0, 6.2832)); g.strokeStyle = ink; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 5, 0, 6.2832); g.stroke(); }
    // close in, countries carry their names, biggest first, where there's room
    if (names > 0) {
      g.font = `500 ${phone ? 12 : 13}px Allo, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'top'; g.lineJoin = 'round';
      for (const q of [...hits].sort((a, b) => (b.i === P.on?.i) - (a.i === P.on?.i) || a.i - b.i)) {
        if (q.i === P.on?.i) continue; // its label says it
        const t = name(pts[q.i].code), tw = g.measureText(t).width / 2 + 3, gap = q.r + 6 + pts[q.i].big.x * 4;
        // under its dot; beside it when something is in the way
        for (const [x, y] of [[q.x, q.y + gap], [q.x + gap + tw, q.y - 7], [q.x - gap - tw, q.y - 7]]) {
          const b = [x - tw, y - 2, x + tw, y + 15];
          if (b[0] < 4 || b[2] > w - 4 || b[1] < 0 || b[3] > h || boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]) || hits.some((o) => o !== q && o.x > b[0] - o.r && o.x < b[2] + o.r && o.y > b[1] - o.r && o.y < b[3] + o.r)) continue;
          boxes.push(b); g.globalAlpha = names; hole(() => g.roundRect(x - tw - 2, y - 4, tw * 2 + 4, 20, 6)); g.fillStyle = ink; g.fillText(t, x, y); break;
        }
      }
    }
    g.globalAlpha = 1;
    const [hx, hy] = at(...home, p), hs = mix(phone ? .5 : .72, 1, lim((z - 1) / 1.2, 0, 1));
    avatar.style.transform = `translate3d(${hx.toFixed(1)}px, ${hy.toFixed(1)}px, 0) scale(${hs.toFixed(3)})`; avatar.style.opacity = String(ease(D.x * 2 - .6) * (z > 1.04 ? lim(Math.min(hx - 8, w - hx - 8, hy - 8, h - hy - 8) / 16, 0, 1) : 1));
    // one label at a time: the dot under the pointer, or the place you're on
    const mineAt = P.on?.kind === 'you', onto = over >= 0 ? over : z > 1.6 && P.on ? P.on.i : -1, t = onto >= 0 ? hits.find((q) => q.i === onto) : null, y0 = !t && mineAt && z > 1.6 ? at(...DOTS[you], p) : null;
    if (t || y0) {
      const q = pts[onto], self = (q ? q.code : you) === you, text = q ? `<b>${num(q.n)}</b><span>${q.n === 1 ? 'person' : 'people'} from ${country(q.code)}${self && q.n > 1 ? ', like you' : ''}</span>` : `<b>You</b><span>An early visitor from ${country(you)}</span>`;
      if (tag.was !== text) { tag.innerHTML = tag.was = text; tag.w = tag.offsetWidth; tag.h = tag.offsetHeight; }
      const [x, y, rr] = t ? [t.x, t.y, t.r] : [...y0, 13], tx = lim(x - tag.w / 2, 8, w - tag.w - 8);
      tag.style.transform = `translate3d(${tx.toFixed(1)}px, ${(y - rr - tag.h - 10 < 0 ? y + rr + 12 : y - rr - tag.h - 10).toFixed(1)}px, 0)`;
    }
    tag.toggleAttribute('data-on', !!(t || y0));
  };
  const ball = () => { P.day = isDark() ? '#fbd274' : '#f0ae2a'; P.night = isDark() ? '#6fa0cc' : '#5c82b8'; P.globe(L, lonOf(cx.x), ML); };

  const frame = loop((dt) => {
    // a long flight rises a little on the way and comes down as it nears
    const far = Math.min(1, Math.abs(cx.x - cx.to) / 45); cz.to = Math.max(0, zoomTo - (zoomTo > .3 ? far * .55 : 0));
    let more = false;
    for (const s of held ? [cz, M, S, D, sel] : [cx, cy, cz, M, S, D, sel]) if (s.step(dt)) more = true; else s.x = s.to;
    pts.forEach((p) => { if (p.big.step(dt)) more = true; else p.big.x = p.big.to; });
    for (let i = rings.length; i--;) if (rings[i].x.step(dt)) more = true; else rings.splice(i, 1);
    if (M.to > .98 && M.x > .97 && !arrived) arrive();
    paint(); ball();
    return more;
  });
  const run = () => { if (!w) return; if (reduced) { for (const s of [cx, cy, M, S, D, sel]) s.snap(s.to); cz.snap(zoomTo); pts.forEach((p) => p.big.snap(p.big.to)); if (!arrived) arrive(); paint(); ball(); } else frame.go(); };

  P.redraw = run;

  // ---- the arrival: scroll carries the dots from the sun to the world, then it finds you
  const arrive = () => { arrived = true; D.to = 1; if (P.on.kind === 'sun') say('world'); if (reduced) return; wait(); run(); };
  const wait = () => { clearTimeout(timer); if (touched || !you || reduced) return; timer = setTimeout(() => { if (visible && !touched && P.on.kind === 'world') goYou(); }, 3800); };
  const mine = () => { touched = true; clearTimeout(timer); };
  // out of sight it goes back to the start, so coming down again plays the whole arrival
  const again = () => { if (reduced || !(arrived || touched)) return; clearTimeout(timer); frame.stop(); arrived = touched = held = false; over = -1; zoomTo = 0; rings.length = 0; for (const q of [M, D, S, cz]) q.snap(0); cx.snap(W / 2 - .5); cy.snap(ROWS / 2 - .5); say('sun'); pts.forEach((q) => q.big.snap(0)); paint(); };
  const scroll = () => {
    if (reduced || !w) return;
    const b = stage.getBoundingClientRect(), seen = (innerHeight - 84 - b.top) / b.height; // the dock covers the last 84px
    S.to = lim(seen / .3, 0, 1);
    // the sun holds for the first half of the way in, and the world is whole before it's all on screen. once it has
    // landed it stays landed until the map is out of sight
    M.to = arrived || touched ? 1 : ease((seen - .5) / .45); if (M.to > .98) M.to = 1;
    run();
  };

  // ---- hands
  let held = false, p1 = null, p2 = null, trail = [], start = null, moved = false, lit = -1;
  const fingers = new Map();
  const xy = (e) => { const b = stage.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const near = (x, y, reach) => { let best = -1, dist = reach; for (const q of hits) { const k = Math.hypot(q.x - x, q.y - y) - q.r; if (k < dist) { dist = k; best = q.i; } } return best; };
  const zoomAt = (x, y, z) => { // keeps the place under the fingers under the fingers
    z = lim(z, 0, Math.log(Z.max())); const a = pitch(); cz.snap(z); zoomTo = z; const b = pitch();
    cx.snap(cx.x + (x - w / 2) * (1 / a - 1 / b)); cy.snap(rowLim(cy.x + (y - h / 2) * (1 / a - 1 / b), b));
  };
  // moving the map lights whichever country you're nearest, once you're close enough to mean it
  const light = () => { if (cz.x < Math.log(1.6)) { if (P.on.kind !== 'world') say('world'); return; } const i = near(w / 2, h / 2, w); if (i >= 0 && i !== lit) { lit = i; if (say('land', i)) ring(i); } };
  stage.addEventListener('pointerdown', (e) => {
    if (e.button || !arrived) return; fingers.set(e.pointerId, xy(e)); mine();
    if (fingers.size === 1) { start = xy(e); moved = false; trail = [[e.timeStamp, start[0]]]; cx.w = cy.w = 6; if (e.pointerType === 'mouse') { try { stage.setPointerCapture(e.pointerId); } catch {} } }
    else if (fingers.size === 2) { held = true; moved = true; const [a, b] = [...fingers.values()]; p2 = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: cz.x }; }
  });
  stage.addEventListener('pointermove', (e) => {
    const [x, y] = xy(e);
    if (!fingers.has(e.pointerId)) { if (e.pointerType === 'mouse' && arrived) { const i = near(x, y, 12); if (i !== over) { over = i; stage.toggleAttribute('data-over', i >= 0); run(); } } return; }
    const was = fingers.get(e.pointerId); fingers.set(e.pointerId, [x, y]);
    if (fingers.size === 2 && p2) { const [a, b] = [...fingers.values()]; zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, p2.z + Math.log(Math.max(.05, Math.hypot(a[0] - b[0], a[1] - b[1]) / p2.d))); light(); run(); return; }
    // on a touch screen a mostly vertical move is the page scrolling, not the map
    if (!moved) { if (Math.hypot(x - start[0], y - start[1]) < 6 || (e.pointerType !== 'mouse' && Math.abs(y - start[1]) > Math.abs(x - start[0]))) return; moved = held = true; over = -1; lit = P.on.i; stage.setAttribute('data-held', ''); zoomTo = cz.x; cz.snap(cz.x); try { stage.setPointerCapture(e.pointerId); } catch {} fingers.set(e.pointerId, [x, y]); return; }
    const p = pitch(); cx.snap(cx.x - (x - was[0]) / p); cy.snap(rowLim(cy.x - (y - was[1]) / p, p));
    trail.push([e.timeStamp, x]); while (trail.length > 2 && e.timeStamp - trail[0][0] > 80) trail.shift();
    light(); run();
  });
  const lift = (e) => {
    if (!fingers.delete(e.pointerId)) return;
    if (fingers.size) { p2 = null; trail = []; return; }
    p2 = null; const was = held; held = false; stage.removeAttribute('data-held');
    if (e.type === 'pointercancel') { run(); return; }
    if (!moved) { const i = near(...xy(e), e.pointerType === 'mouse' ? 14 : 24); if (i >= 0) { const mineToo = pts[i].code === you; show(mineToo ? 'you' : 'land', i); if (!mineToo) ring(i); else note(pts[i].v, w / 2); } else if (cz.x > .1) show('world'); return; }
    if (!was) return;
    const a = trail[0], b = trail[trail.length - 1], v = trail.length > 1 && b[0] > a[0] && e.timeStamp - b[0] < 60 ? (b[1] - a[1]) / (b[0] - a[0]) * 1000 / pitch() : 0;
    // let go, it glides on; if it was let go close in, it comes to rest on the country it was heading for
    const to = cx.x - v * .24; cx.v = -v; cx.to = to;
    if (cz.x < Math.log(1.6)) { if (cz.x < Math.log(1.25)) show('world'); else run(); return; }
    let best = -1, dist = 1e9; const reach = w / 2 / pitch();
    pts.forEach((q, i) => { const k = Math.hypot(wrap(q.at[0] - to), q.at[1] - cy.x); if (k < dist) { dist = k; best = i; } });
    if (best >= 0 && dist < Math.min(reach, 7)) { // only when it's close: open sea is a fine place to stop
      const q = pts[best]; cx.to = to + wrap(q.at[0] - to); cy.to = rowLim(q.at[1], pitch()); if (say('land', best)) ring(best); }
    run();
  };
  stage.addEventListener('pointerup', lift); stage.addEventListener('pointercancel', lift);
  stage.addEventListener('pointerleave', () => { if (over >= 0) { over = -1; stage.removeAttribute('data-over'); run(); } });
  // a trackpad pinch zooms; plain scrolling is the page's
  stage.addEventListener('wheel', (e) => { if (!e.ctrlKey || !arrived) return; e.preventDefault(); mine(); zoomAt(...xy(e), cz.x - e.deltaY * .012); light(); run(); }, { passive: false });
  stage.addEventListener('keydown', (e) => {
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (e.key === 'Escape' && P.on.kind !== 'world' && arrived) { mine(); show('world'); return; }
    if (!k || !arrived || !all) return; e.preventDefault(); mine();
    const i = P.on.i < 0 ? (k > 0 ? 0 : all - 1) : (P.on.i + k + all) % all; show('land', i); ring(i);
  });
  const size = () => {
    const n = stage.clientWidth; if (!n || n === w) return; const was = w; w = n;
    stage.parentElement.style.setProperty('--dl-h', h + 'px'); g = fitCanvas(cv, w, h);
    const keep = was ? pitch() : 0; fit = Math.min(w / (W + 2), (h - 14) / (ROWS + 1)); if (keep && zoomTo > .1) { zoomTo = Math.log(keep / fit); cz.snap(zoomTo); }
    nights(); layStars(); if (reduced) run(); else scroll(); paint(); ball(); P.settle();
  };
  stage.parentElement.style.setProperty('--dl-h', h + 'px');
  say(reduced ? 'world' : 'sun');
  const ro = new ResizeObserver(size); ro.observe(stage);
  const io = new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; P.live(visible); if (visible) { addEventListener('scroll', scroll, { passive: true }); scroll(); if (arrived) wait(); } else { removeEventListener('scroll', scroll); again(); } }, { rootMargin: '80px 0px' });
  io.observe(stage);
  const tick = setInterval(() => { P.tellTime(); nights(); if (visible) run(); }, 2e4);
  document.fonts?.ready.then(() => paint());
  const offT = onTheme(() => { paint(); ball(); });
  if (import.meta.env.DEV) stage.still = (m) => { frame.stop(); clearTimeout(timer); touched = true; zoomTo = 0; cz.snap(0); cx.snap(W / 2 - .5); P.say(m < 1 ? 'sun' : 'world'); S.snap(1); M.snap(m); D.snap(m >= 1 ? 1 : 0); paint(); };
  return { refresh() { P.tellTime(); nights(); paint(); ball(); }, spot: (first) => { const a = first && you ? lightCell(you) : P.where().at; return [lonOf(a[0]), 84 - (a[1] + .5) * 2.88]; }, destroy() { P.destroy(); offT(); frame.stop(); clearInterval(tick); clearTimeout(timer); io.disconnect(); ro.disconnect(); removeEventListener('scroll', scroll); } };
}
