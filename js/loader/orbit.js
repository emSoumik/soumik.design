// orbit: six letters, six squares, five ink and one gold, in a loose orbit under the name's place. as files land one
// peels off, drops, and at impact is its letter, heavy and low, then springs up and thins. the last two or three swing
// round each other. the gold goes last: stem, bloom, and that sets the word hopping.
// they're made of the garden's pixels, so they shed them: a square drops a tail of crumbs the faster it goes, a landing
// kicks a few up off the line, and the bloom throws its own colours. a cursor pulls the whole ring its way, a press jolts it.
window.__boot.take({ mount({ root, svg, NS, B }) {
  const clamp = B.clamp, R = B.reduced, INK = '#1f1d1b', GOLD = '#ffc93c', TAU = Math.PI * 2, say = B.kit.whisper(root);
  const cv = root.appendChild(document.createElement('canvas')); cv.className = 'b-full'; cv.setAttribute('aria-hidden', 'true');   // over the word: a square in the air is in front
  const x = cv.getContext('2d');

  // ---- the wordmark, in svg from the moment each letter hits: no swap at the end, nothing shifts
  const el = (tag, p, a = {}) => { const e = p.appendChild(document.createElementNS(NS, tag)); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const set = (e, k, v) => { const c = e.was || (e.was = {}); if (c[k] !== v) { c[k] = v; v === null ? e.removeAttribute(k) : e.setAttribute(k, v); } };
  const show = (e, on) => set(e, 'display', on ? null : 'none');
  const word = el('g', svg), glyphs = B.glyphs.map(g => el('path', word, { d: g.d, fill: 'currentColor', 'stroke-linejoin': 'round', display: 'none' }));
  const flo = el('g', word, { 'shape-rendering': 'crispEdges' }), head = el('g', flo);
  const cells = B.cells.map(c => {
    const stem = c.x === 2157 && c.y > -420, leaf = c.x !== 2157 && c.y > -200;
    return { e: el('rect', stem || leaf ? flo : head, { x: c.x, y: c.y, width: c.s, height: c.s, fill: c.fill, display: 'none' }), y: c.y, stem, leaf,
      far: Math.round(Math.abs(c.x - 2157) / 62 + Math.abs(c.y + 598.3) / 62) };
  });
  const lift = el('rect', flo, { x: 2157, width: 62.8, fill: '#1f8a3a', display: 'none' }), seed = el('rect', flo, { fill: GOLD, display: 'none' });

  // ---- where each letter's weight sits
  const MASS = [[238, -359, 286, 6, 446], [615, -253, 260, 430, 802], [1058, -242, 301, 826, 1294], [1671, -269, 366, 1318, 2022], [2188, -120, 240, 2033, 2343], [2550, -318, 316, 2354, 2770]]
    .map(([cx, cy, side, x0, x1]) => ({ cx, cy, side, x0, x1 }));
  const GLYPH = [0, 1, 2, 3, -1, 4];                       // letter slot → glyph; 4 is the flower
  const ORDER = [0, 1, 2, 3, 5, 4];                        // who leaves when: the gold is kept for last

  // ---- the squares, on whole device pixels
  let box, d = 1, u = 1;
  const block = (cx, cy, w, h = w) => { if (w * u > .5) { const a = Math.round(d * w * u), b = Math.round(d * h * u); x.fillRect(Math.round(d * (box.x + (cx + 4) * u) - a / 2), Math.round(d * (box.y + (cy + 751) * u) - b / 2), a, b); } };
  // stretched the way it's going. v in units per ms
  const stretch = (vx, vy, max, from) => { const sp = Math.hypot(vx, vy) * u; return Math.max(0, Math.min(max, (sp - from) * .2)) * (Math.abs(vx) - Math.abs(vy)) / (Math.abs(vx) + Math.abs(vy) + 1e-6); };

  // ---- the ring. geometry in wordmark units, refreshed each frame
  let cx = 0, cy = 0, rad = 1, side = 260;
  const JIT = [.2, -.2, .06, -.22, .17, -.01];
  const q = JIT.map((j, i) => ({ i, born: 50 + i * 110, in: false, T: null, L: -1, a: 0, va: 0, r: .35, vr: 0, s: 0, vs: 0, x: 0, y: 0, vx: 0, vy: 0 }));
  const ring = [], byL = [];                               // squares in orbit, in order round it; squares that have left, by letter
  let theta = -1.9, spin = 0, aim = 0, beat = 0, flat = .9, sm = 0, lastT = -1e9, trade = 0, mine = 0;
  const wrap = a => a - TAU * Math.round(a / TAU);

  // ---- crumbs. each square remembers where it was (a spot every 26 ms); the faster it goes, the bigger what it leaves
  const GAP = 26, TAILS = [[1, .46], [2, .34], [3, .24], [4, .16], [5, .1]];
  const remember = (k, m, px, py) => { const h = k.h || (k.h = []); if (m - (k.hm ?? -1e9) >= GAP) { k.hm = m; h.unshift(px, py); if (h.length > 12) h.length = 12; } };
  function tail(k, px, py, size) {
    const h = k.h; if (!h || h.length < 4) return;
    const go = clamp((Math.hypot(px - h[2], py - h[3]) * u / GAP - .1) / .5);          // standing still, nothing trails
    if (go > .04) for (const [i, f] of TAILS) if (h.length > i * 2 + 1) block(h[i * 2], h[i * 2 + 1], size * f * go);
  }
  // what a landing kicks up: out along the line and back down onto it, gone in a third of a second
  const KICK = [[-.62, -.95], [-.98, -.5], [-.3, -.62], [.34, -.7], [.66, -1.02], [1.02, -.46]];
  function kick(cx, half, t) {
    if (t > 380) return;
    const o = t / 380, s = 58 * (1 - o * o);
    for (const [kx, ky] of KICK) block(cx + kx * (half + 1.05 * t * (1 - o * .35)), Math.min(-8, ky * 1.5 * t + .0042 * t * t), s * (.7 + .3 * Math.abs(kx)));
  }
  const PETAL = ['#ffc93c', '#f08c1a', '#ffc93c', '#1f8a3a'];
  function petals(cx, cy, t) {
    if (t < 0 || t > 520) return;
    const o = t / 520, r = 190 + 330 * (1 - (1 - o) ** 3), s = 66 * (1 - o) ** 1.2;
    for (let i = 0; i < 8; i++) { const a = TAU * (i + .5) / 8, far = i % 2 ? .8 : 1; x.fillStyle = PETAL[i % 4]; block(cx + Math.cos(a) * r * far, cy + Math.sin(a) * r * far, s * (i % 2 ? .7 : 1)); }
  }
  // the cursor: the ring leans to it on a soft spring, and a press jolts every square outward
  let mx = null, my = 0, lx = 0, ly = 0, lvx = 0, lvy = 0;
  root.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX; my = e.clientY; } });
  root.addEventListener('pointerdown', () => { spin += 5; for (const k of ring) { k.vr += 2.6; k.vs += 5; } });

  function join(k) {
    if (k.in) return; k.in = true;
    let j = 0, gap = -1;                                   // into the widest gap
    for (let i = 0; i < ring.length; i++) { const g = ((ring[(i + 1) % ring.length].a - ring[i].a) % TAU + TAU) % TAU || TAU; if (g > gap) { gap = g; j = i; } }
    k.a = ring.length ? ring[j].a + gap / 2 : .3; ring.splice(j + 1, 0, k);
    place(k);
  }
  const place = k => { const a = theta + k.a; k.x = cx + Math.cos(a) * rad * k.r; k.y = cy + Math.sin(a) * rad * k.r * flat; };

  function orbit(m, h) {
    const n = ring.length; if (!n) return;
    const few = byL.n && n < 4;                       // the last ones: in close, and swinging rather than circling
    if (!few) { spin = TAU / 2.5 * (1 + .42 * Math.sin(m / 390) + .2 * Math.sin(m / 610 + 1)); beat = 0; }
    else {
      if (!beat) { aim = theta; beat = m + 120; }
      if (m >= beat) {                                     // half a turn for two, a third for three, coming to rest corner to corner
        aim += n === 2 ? Math.PI : TAU / 3;
        if (n === 2) { const want = Math.PI * .75 - ring[0].a; aim = want + Math.PI * Math.round((aim - want) / Math.PI); }
        beat = m + 640;
      }
      spin += (95 * (aim - theta) - 12.5 * spin) * h;
      if (beat - m < 130) spin -= 26 * h;                   // it winds back before it goes
    }
    theta += spin * h; flat += ((few ? 1 : .9) - flat) * 6 * h;
    // every so often two neighbours trade places, one swinging wide and one cutting in
    if (m > 2600 && n > 3 && m >= trade) {
      if (trade) { const i = Math.floor(m / 997) % n, j = (i + 1) % n, A = ring[i], C = ring[j]; ring[i] = C; ring[j] = A; A.vr += 2.4; C.vr -= 1.8; }
      trade = m + 2300;
    }
    let sx = 0, sy = 0, jm = 0;
    ring.forEach((k, j) => { const o = k.a - TAU * j / n; sx += Math.cos(o); sy += Math.sin(o); jm += JIT[k.i]; });
    const off = Math.atan2(sy, sx), loose = few || n < 4 ? 0 : 1;
    jm /= n;
    ring.forEach((k, j) => {
      const to = off + TAU * j / n + (JIT[k.i] - jm) * loose + .14 * Math.sin(m / (330 + k.i * 70) + k.i * 2.1) * loose;
      k.va += (55 * wrap(to - k.a) - 10 * k.va) * h; k.a += k.va * h;
      const close = !few ? 1 : n === 3 ? 1.35 * side / rad : n === 2 ? .84 * side / rad : 0;
      const tr = close * (few ? 1 + Math.min(.3, Math.abs(spin) * .03) : 1 + .075 * Math.sin(m / (300 + k.i * 37) + k.i * 1.7) + .085 * Math.sin(m / 440));   // it breathes, or swings wide
      k.vr += (100 * (tr - k.r) - 10 * k.vr) * h; k.r += k.vr * h;
      k.vs += (400 * ((few ? 1.14 : 1) - k.s) - 17 * k.vs) * h; k.s += k.vs * h;                                    // the pop
      const px = k.x, py = k.y; place(k); k.vx = (k.x - px) / (h * 1000); k.vy = (k.y - py) / (h * 1000);
    });
  }

  // ---- leaving the ring
  const DROP = 110, SQUAT = .3, OUT = 1900, TAIL = 1695;    // TAIL: from the gold leaving to the word at rest
  function leave(m, L) {
    const to = MASS[L];
    let k = L === 4 ? q[4] : null;
    if (!k) {                                              // the best placed ink square
      const gx = cx + clamp(to.cx - cx, -rad, rad) * .8, gy = cy - rad;
      let best = 1e18;
      for (const c of q) if (c.T === null && c.i !== 4) { const v = c.in ? (c.x + c.vx * 120 - gx) ** 2 + (c.y + c.vy * 120 - gy) ** 2 : 1e16 + c.i; if (v < best) { best = v; k = c; } }
    }
    if (!k.in) { join(k); k.r = 1; k.s = 1; place(k); }
    ring.splice(ring.indexOf(k), 1);
    k.T = m; k.L = L; k.wind = L === 4 ? 180 : 80; k.fly = L === 4 ? 480 : 440; k.land = k.wind + k.fly; byL[L] = k; byL.n = (byL.n || 0) + 1; lastT = m;
  }
  // where a square that has left is, `a` ms after leaving
  function flight(k, a) {
    const to = MASS[k.L], gold = k.L === 4, tx = to.cx, ty = gold ? -to.side * .3 : to.cy * (1 - SQUAT) + DROP;   // straight into the squat
    const W = k.wind, w = Math.min(a, 80), x0 = k.x + k.vx * w * (1 - w / 160), y0 = k.y + k.vy * w * (1 - w / 160);
    const s0 = side * k.s;
    if (a < W) { const c = Math.sin(Math.PI / 2 * a / W), f = gold ? 1.5 : 1; return { x: x0, y: y0 + (gold ? side * .45 * c : 0), w: s0 * (1 + .24 * f * c), h: s0 * (1 - .2 * f * c) }; }
    const t = (a - W) / k.fly, e = t + .36 * Math.sin(TAU * t) / TAU;      // quick off, a hang at the top, quick down
    // out to the empty side, then down from above. the gold goes up through the gap left for it
    const P = gold ? [x0, y0 + side * .45, tx, y0 + side * .45, tx, -1650, tx, ty]
      : [x0, y0, Math.max(x0 + k.vx * 60, tx + 440), y0 - side * 1.1 + k.vy * 60, tx + Math.max(90, (x0 - tx) * .14), Math.min(ty, -250) - 900, tx, ty];
    const bz = (o, v) => { const i = 1 - v; return i * i * i * P[o] + 3 * i * i * v * P[o + 2] + 3 * i * v * v * P[o + 4] + v * v * v * P[o + 6]; };
    const e0 = Math.max(0, e - .02), e1 = Math.min(1, e + .02), rate = (1 + .36 * Math.cos(TAU * t)) / k.fly / (e1 - e0);
    const size = s0 + ((gold ? to.side : to.side * 1.08) - s0) * clamp((t - .3) / .6);
    const pull = Math.min(1, t * 6) * stretch((bz(0, e1) - bz(0, e0)) * rate, (bz(1, e1) - bz(1, e0)) * rate, .3, .15);
    return { x: bz(0, e), y: bz(1, e), w: size * (1 + pull), h: size * (1 - pull) };
  }

  // the hop that runs out through the word from the flower
  function hop(t) {
    if (t <= 0 || t >= 390) return [0, 1, 1];
    if (t < 60) { const v = Math.sin(Math.PI * t / 60); return [0, 1 + .06 * v, 1 - .09 * v]; }
    if (t < 290) { const v = Math.sin(Math.PI * (t - 60) / 230); return [-135 * v, 1 - .05 * v, 1 + .07 * v]; }
    const v = Math.sin(Math.PI * (t - 290) / 100); return [0, 1 + .08 * v, 1 - .1 * v];
  }

  // a letter from the instant it hits: at its heaviest and lowest, then up past the line, thinning as it settles
  function letter(L, t, wave) {
    const e = glyphs[GLYPH[L]], m = MASS[L], [wy, wx, wz] = hop(wave), live = t < 700;
    const squash = live ? Math.exp(-t / 150) * Math.cos(TAU * t / 330) : 0;
    const dy = (live ? DROP * Math.exp(-t / 190) * Math.cos(TAU * t / 370) : 0) + wy;
    const sx = (1 + .13 * squash) * wx, sy = (1 - SQUAT * squash) * wz, ax = (m.x0 + m.x1) / 2;
    const weight = t < 420 ? 92 * Math.exp(-t / 125) : 0;
    show(e, true);
    set(e, 'transform', live || wy || wx !== 1 || wz !== 1 ? `translate(${ax} ${dy.toFixed(1)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-ax} 0)` : null);
    set(e, 'stroke', weight > 3 ? 'currentColor' : null); set(e, 'stroke-width', weight > 3 ? weight.toFixed(1) : null);
  }

  // the gold: flat on the line and pressing lower, then up on its stem, past the mark and back, and it opens
  const HX = 2188, HY = -567;
  const gold = (cx, cy, w, h) => { show(seed, true); set(seed, 'x', (cx - w / 2).toFixed(1)); set(seed, 'y', (cy - h / 2).toFixed(1)); set(seed, 'width', w.toFixed(1)); set(seed, 'height', h.toFixed(1)); };
  function flower(t) {
    const s0 = MASS[4].side, up = clamp((t - 110) / 280), e = 1 + 3.4 * (up - 1) ** 3 + 2.4 * (up - 1) ** 2;
    const gy = -s0 * .3 + (HY + s0 * .3) * e, open = t < 390 ? 0 : t < 435 ? 1 : t < 480 ? 2 : 99;
    if (t < 110) { const v = Math.sin(Math.PI / 2 * t / 110), h = s0 * (.66 - .1 * v); gold(HX, -h / 2, s0 * (1.42 + .14 * v), h); }
    else if (!open) { const w = s0 - (s0 - 126) * up, tall = 1 + .6 * Math.sin(Math.PI * Math.min(1, up * 1.6)); gold(HX, gy, w / tall, w * tall); }
    else show(seed, false);
    const top = gy + (open ? 90 : 50);
    show(lift, t >= 110 && open < 2 && top < -410); if (top < -410) { set(lift, 'y', top.toFixed(1)); set(lift, 'height', (-410 - top).toFixed(1)); }
    for (const c of cells) show(c.e, c.stem ? t >= 110 && (open > 0 || c.y + 31 > gy) : c.leaf ? t >= 110 && gy < c.y - 90 : open > 0 && c.far <= open);
    const pop = t > 480 && t < 900 ? .36 * Math.exp(-(t - 480) / 90) * Math.cos((t - 480) / 48) : 0;
    set(head, 'transform', pop ? `translate(${HX} ${HY}) scale(${(1 + pop).toFixed(3)}) translate(${-HX} ${-HY})` : null);
  }

  function draw(m) {
    const g = byL[4], waveAt = g ? g.T + g.land + 480 : 1e12;
    for (let L = 0; L < 6; L++) {
      const k = byL[L]; if (!k || m - k.T < k.land) continue;
      const t = m - k.T - k.land;
      if (L === 4) flower(t); else letter(L, t, m - waveAt - (Math.abs(L - 4) - 1) * 55);
    }
    for (let L = 0; L < 6; L++) {
      const k = byL[L], t = k ? m - k.T - k.land : -1; if (t < 0) continue;
      x.fillStyle = L === 4 ? GOLD : INK; kick(MASS[L].cx, (MASS[L].x1 - MASS[L].x0) * .3, t);
      if (L === 4) petals(HX, HY, t - 440);
    }
    for (const k of q) {
      if (!k.in || (k.T !== null && m - k.T >= k.land)) continue;
      x.fillStyle = k.i === 4 ? GOLD : INK;
      if (k.T === null) { const s = side * Math.max(0, k.s), p = stretch(k.vx, k.vy, .16, .3); remember(k, m, k.x, k.y); tail(k, k.x, k.y, s); block(k.x, k.y, s * (1 + p), s * (1 - p)); continue; }
      const f = flight(k, m - k.T); remember(k, m, f.x, f.y); tail(k, f.x, f.y, side); block(f.x, f.y, f.w, f.h);
    }
  }

  // the word at rest: nothing but the real elements
  function rest() {
    for (const e of glyphs) { show(e, true); for (const a of ['transform', 'stroke', 'stroke-width', 'opacity']) set(e, a, null); }
    for (const c of cells) show(c.e, true); set(head, 'transform', null); set(flo, 'opacity', null); show(seed, false); show(lift, false);
  }

  // ---- reduced motion: the ring stands still, and each square gives way to its letter by opacity alone
  const since = [];
  function calm(s, landed) {
    const end = s.done ? clamp(s.since / 220) : 0, inn = clamp(s.t / 300);
    for (let L = 0; L < 6; L++) {
      if (since[L] == null && L < landed) since[L] = s.t;
      const k = Math.max(end, since[L] == null ? 0 : clamp((s.t - since[L]) / 300)), a = -2.2 + TAU * L / 6 + JIT[L] * .7;
      x.globalAlpha = inn * (1 - k); x.fillStyle = L === 4 ? GOLD : INK; block(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * .9, side);
      if (L === 4) { set(flo, 'opacity', k.toFixed(3)); for (const c of cells) show(c.e, k > 0); }
      else { const e = glyphs[GLYPH[L]]; show(e, k > 0); set(e, 'opacity', k.toFixed(3)); }
    }
    x.globalAlpha = 1;
  }

  let prevT = 0, mDone = null;
  const outroMs = B.outroMs || OUT, outScale = OUT / outroMs, earlyGo = Math.min(B.minMs || 1000, 420);
  return { render(s) {
    say(s);
    d = Math.min(devicePixelRatio || 1, B.lowEnd ? 2 : 3); box = s.box; u = box.unit;
    const w = Math.round(s.W * d), h = Math.round(s.H * d);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h);

    const sidePx = clamp(262 * u, 28, 56), base = box.y + 751 * u;
    const radPx = Math.min(sidePx * 2.6, (s.H - base - sidePx - 30) / 2.1);          // short screens: a tighter ring, never cut off
    const mid = Math.min(Math.max(s.H * .57, base + radPx * 1.06 + sidePx / 2 + 24), s.H - radPx * 1.05 - sidePx / 2 - 14);
    side = sidePx / u; rad = radPx / u; cx = (s.W / 2 - box.x) / u - 4; cy = (mid - box.y) / u - 751;

    if (!R && mx !== null) {                                // as far as a third of its own size, no further
      const h = Math.min(32, Math.max(0, s.t - prevT)) / 1000, dx = mx - s.W / 2, dy = my - mid, far = Math.hypot(dx, dy) || 1, reach = Math.min(radPx * .34, far * .22);
      lvx += (46 * (dx / far * reach - lx) - 9 * lvx) * h; lvy += (46 * (dy / far * reach - ly) - 9 * lvy) * h; lx += lvx * h; ly += lvy * h;
      cx += lx / u; cy += ly / u;
    }

    // my own clock: scaled so the full landing + bloom finishes cleanly right before core lifts
    const dt = Math.max(0, s.t - prevT); prevT = s.t;
    if (s.done && mDone === null) mDone = mine;
    mine = s.done ? mDone + s.since * outScale : mine + Math.min(dt, 400) * (s.quick ? 1.5 : 1);

    const final = s.done && s.since >= (R ? 230 : outroMs - 40);
    cv.style.opacity = final ? 0 : 1;
    if (final) return rest();
    // on the way, a letter for every file that lands; the gold and the k wait for the last one
    const landed = Math.min(4, s.files.filter(f => f.done).length);
    if (R) return calm(s, landed);

    const step = 1000 / 120;
    while (sm + step <= mine) {
      sm += step;
      for (const k of q) if (!k.in && k.T === null && sm >= k.born) join(k);
      orbit(sm, step / 1000);
      const n = byL.n || 0;
      if (n >= 6) continue;
      const done = mDone !== null && sm >= mDone;
      // fast visit, or all in: an even cascade, tightened only if the clock needs it
      const go = done || s.quick && sm >= earlyGo
        ? (!done || sm >= mDone) && sm >= lastT + (done ? clamp((mDone + OUT - TAIL - lastT) / (6 - n), 50, 150) : 150) - 1
        : !s.done && n < landed && sm >= 1250 && sm - lastT >= 260;
      if (go) leave(sm, ORDER[n]);
    }
    draw(mine);
  } };
} });
