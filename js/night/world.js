// night · the world, drawn smooth on one WebGL canvas behind the hero (where the pixel sky was).
// first the day's flowers fall, in a wave from the toggle, while the page is still paper. then the whole valley is
// stitched in on the day garden's grid (X.dev; the stitch pass, STITCH_FS): pale coarse stitches, the meadow before
// the hills and the sky last, refining to paint. nothing grows in. then the
// light runs as a time lapse: the sun sets behind the left flank, gold → rose → blue hour → night, the windows in
// the villages light one by one, the stars come out and the moon comes up on the right. the meadow is a few thousand
// blades (instanced) that sway in a slow wind, part around the pointer (a small spring field, so it ripples and
// settles) and catch the light of the flowers. the fall is a pure function of the clock, so it plays back
import { EASE, clamp, lerp, dith, mulberry } from './core.js';
import { prep, drawGarden } from './kit.js';
import { createGL } from './gl.js';
import { quality } from './quality.js';
import { K, TAB, NUM, SUNY, SUNX, R1, FT, TRK, BU, SKY_FS, GRASS_VS, GRASS_FS, GARD_FS, STITCH_FS, setGO, go, skyUniforms } from './world-art.js';

// the reveal: stitched in by default; ?reveal=fog keeps the old fog to compare. reduced motion always takes the fog,
// as a plain quick fade
const FOG = new URLSearchParams(location.search).get('reveal') === 'fog';

const sstep = (a, b, v) => { const f = clamp((v - a) / (b - a)); return f * f * (3 - 2 * f); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

// the fall, in seconds and cells: a wave out from where the sun goes down; each head shivers then lets go, the stem
// tips and drops, a few petals flutter off on their own
const F0 = .03, FSPAN = .55, SHAKE = .13, TOPPLE = .46, GRAV = 130, HMAX = 120, PMAX = 60, SMAX = 170, SINK = .85;
const drop = (u, v0, g, vm) => { if (u <= 0) return 0; const tc = (vm - v0) / g; return u < tc ? v0 * u + .5 * g * u * u : v0 * tc + .5 * g * tc * tc + vm * (u - tc); };
const fadeOut = (u, a, b) => 1 - clamp((u - a) / (b - a));

// the pointer's spring field over the meadow: lean per cell, rippling to its neighbours
const IMP = 10, NX = 96, NY = 10, KS = 38, CD = 4.4, KC = 22;

export function createWorld(N, X) {
  const garden = document.getElementById('garden'), hero = document.querySelector('.hero');
  const boxSize = () => ({ w: hero?.clientWidth || innerWidth, h: hero?.clientHeight || innerHeight });
  const canvas = document.createElement('canvas');
  canvas.className = 'nt-layer nt5-world'; canvas.style.zIndex = -1; canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const G = createGL(canvas, { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!G) throw new Error('[night] needs WebGL2');
  const gl = G.gl;
  quality.probe(gl);
  // ways: how each is drawn (settle draws them so once, ahead). STITCH only runs during desktop drift, so compile on demand
  const SKY = G.program(G.FS_VS, SKY_FS, { ways: [['byte', 0]] }), GARD = G.program(G.FS_VS, GARD_FS, { ways: [['canvas', 'over']] });
  let STITCH = null;
  const GRASS = G.program(GRASS_VS, GRASS_FS, { ways: [['canvas', 'over']], draw: () => { gl.bindVertexArray(vao); point(0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, 1); gl.bindVertexArray(null); } });

  // the blade: a strip from foot (t 0) to tip (t 1), two sides
  const SEG = 8, vao = gl.createVertexArray(), vbo = gl.createBuffer(), ibo = gl.createBuffer(), STRIDE = 40;
  gl.bindVertexArray(vao);
  const strip = new Float32Array((SEG + 1) * 4);
  for (let i = 0; i <= SEG; i++) strip.set([i / SEG, -1, i / SEG, 1], i * 4);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, strip, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const point = off => {
    gl.bindBuffer(gl.ARRAY_BUFFER, ibo);
    for (const [loc, n, o] of [[1, 4, 0], [2, 4, 16], [3, 2, 32]]) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, STRIDE, off * STRIDE + o); gl.vertexAttribDivisor(loc, 1); }
  };
  gl.bindVertexArray(null);

  // the push field's texture
  const push = new Float32Array(NX * NY), pv = new Float32Array(NX * NY), ptex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, ptex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, NX, NY, 0, gl.RED, gl.FLOAT, push);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  let { w: W, h: H } = boxSize(), dpr = 1, nBlades = 0, split = 0, box = [0, 0, 1, 1], gc = null, gx = null, gtex = null, gDirty = false;
  let P = null, lastT = -1, fl = [], fc = null, fimg = null, fbuf = null, lastS = 0, cut = new Map(), mounted = false, last = { x: 0, y: 0 };
  const C = {}, Wd = { plants: [] };
  // the page's paper: the colour the valley develops out of
  let PAPER = [1, 1, 1];
  // the clouds' drift (px), and the train: enters ~3.2 s after night settles, then every TR seconds
  let drift = 0;
  const TR = 75, TWAIT = 3.2;
  const tFirst = () => (X.NIGHT || 6.8) + TWAIT;
  let tOff = 0;  // dev: sendTrain() shifts the timetable so one sets off now
  const paper = () => { const m = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g); return m ? '#' + m.slice(0, 3).map(v => (+v | 0).toString(16).padStart(2, '0')).join('') : '#ffffff'; };
  let dayPaper = document.documentElement.dataset.theme === 'dark' ? null : hex(paper());
  for (const k in TAB) C[k] = TAB[k].map(hex);
  // every colour channel and number runs along a monotone cubic through its keys (harmonic-mean slopes, so it never
  // overshoots), so the light keeps an even pace through a key; a smoothstep per stretch stopped them all at every key
  const mono = ys => {
    const n = K.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (K[i + 1] - K[i]);
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    return T => {
      let i = 0; while (i < n - 2 && T > K[i + 1]) i++;
      const h = K[i + 1] - K[i], t = clamp((T - K[i]) / h), t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
    };
  };
  const PF = {}, NF = {};
  for (const k in C) PF[k] = [0, 1, 2].map(ch => mono(C[k].map(c => c[ch])));
  for (const k in NUM) NF[k] = mono(NUM[k]);
  const pick = (k, T) => [PF[k][0](T), PF[k][1](T), PF[k][2](T)];
  const num = (k, T) => NF[k](T);

  // the sky is costly per pixel, so it's drawn into skyT and only redrawn while the clock moves, on a resize, and a
  // dozen times a second at night (clouds, stars and the train all move slowly); every frame just copies it
  let skyT = null, skyAt = -1e9, skyS = -1, skyC = "", skyDirty = true, blades0 = 1;
  // while the valley is being stitched in, the world is drawn into compT and the stitch pass reads it; skyDev is the
  // dev the sky was last drawn at (the stitch pass must agree with it), devV how fast dev is moving (per second)
  let compT = null, skyDev = 0, devV = 0, devL = 0;
  const SKY_MS = 1000 / 12, SKY_TRAIN_MS = 1000 / 30;
  const fullDpr = () => Math.min(devicePixelRatio || 1, W * H > 1.2e6 ? 1.5 : 2);
  function size(b = boxSize()) {
    if (!b.w || !b.h) return;
    W = b.w; H = b.h;
    dpr = Math.min(quality.base.world = fullDpr(), quality.T.world);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    skyT?.free(); skyT = G.target(canvas.width, canvas.height, { byte: true }); skyDirty = true;
    compT?.free(); compT = null;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    setGO(X.mobile);
    box = [0, H * (X.mobile ? .5 : .6), W, H];
  }
  const BR = [0, 0, 0, 0];
  // where the train's nose is (px; it runs right to left), how long it is, one car's length, and whether it's showing
  function train() {
    // five cars across the bridge, in at the right edge and out at the left, at an unhurried pace
    const B = BU(H), car = B * (X.mobile ? 4 : 6), len = car * 5, cross = (W + len) / (X.mobile ? 30 : 52), t = X.t / 1000 - tFirst() - tOff, u = t < 0 ? -1 : (t % TR) / cross;
    const x = lerp(W + len + 4, -4, u), nose = x - len, on = u >= 0 && u <= 1 && !X.reduced;
    // the lamp shows while the nose is on screen, fading in and out at the edges
    const lamp = on && nose > 0 && nose < W ? Math.min(1, nose / 30, (W - nose) / 30) : 0;
    // u: how far across (0..1 while it shows), cross: seconds to cross, for the sound to schedule its pass
    return { x: on ? x : -1e4, nose, len, car, lamp, y: TRK(clamp(nose / W), H) - B * .95, on, u, cross };
  }

  // ---- the meadow: blades sorted far to near; the far ones dense and small in the haze, the near ones few and tall
  function sow() {
    const r = mulberry(55), n = Math.round(clamp(4600 * W / 1440, X.mobile ? 2600 : 1500, 7200) * (H < 700 ? .85 : 1)), list = [];
    // white wildflowers grow in drifts: a few on desktop, more on a phone and most toward the front
    const drift = (x, y) => .5 + .3 * Math.sin(x * .013 + y * .021 + 2.1) + .2 * Math.sin(x * .031 - y * .017 + .7);
    // the governor may thin the meadow: an even, fixed share of the blades is left out
    const keep = blades0 = quality.T.blades;
    for (let i = 0; i < n; i++) {
      const x = r() * (W + 40) - 20, z = r() ** 1.55, top = FT(x / W) * H, y = lerp(top + 1, H + 36, z ** 1.25);
      const stalk = z > .22 && r() < .055, fr = r();
      const flower = !stalk && z > .06 && fr < (X.mobile ? .05 + .14 * z : .022) * Math.max(0, drift(x, y) - .35) * 2.4;
      let h = lerp(6, X.mobile ? 86 : 150, z ** 1.45) * (.55 + .85 * r() * r() + .2 * r()), w = lerp(1, 6.5, z ** 1.15) * (.7 + .6 * r());
      if (stalk) { h *= 1.5; w *= .55; }
      if (flower) { h *= 1.05; w = Math.max(w * .8, 1.4); }
      const lean = ((r() - .5) * .55 + .12 * Math.sin(x * .004)) * (flower ? .4 : 1);
      const b = [x, y, h, w, lean, r() * 6.283, r(), flower ? 2 : stalk ? 1 : 0, 0, 0];
      if (keep >= 1 || ((i * 2654435761) >>> 0) / 4294967296 < keep) list.push(b);
    }
    list.sort((a, b) => a[1] - b[1]);
    const data = new Float32Array(list.length * 10);
    list.forEach((b, i) => data.set(b, i * 10));
    gl.bindBuffer(gl.ARRAY_BUFFER, ibo); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    nBlades = list.length;
    // the day's flowers fall between the far grass and the near
    const cutY = H * .8; split = list.findIndex(b => b[1] > cutY); if (split < 0) split = nBlades;
  }

  // ---- the fall: every plant split once into a bloom, a few loose petals and a stem, each with its own seeded motion
  function piece(cells, px, py, snap) {
    const R = Math.ceil(Math.max(1, ...cells.map(c => Math.hypot(c.x - px, c.y - py)))) + 1, S = 2 * R + 1, src = new Array(S * S);
    for (const c of cells) src[(c.y - py + R) * S + (c.x - px + R)] = c;
    return { cells, px, py, R, S, src, snap };
  }
  function arrange() {
    // a wave out from the toggle (top right): the nearest let go first
    const t0 = (N.boxNow() && N.togRect) || N.toggleEl?.getBoundingClientRect(), ox = (t0 ? t0.left + t0.width / 2 : W) / N.cell, oy = (t0 ? t0.top : 0) / N.cell;
    let maxD = 1;
    for (const p of Wd.plants) maxD = Math.max(maxD, Math.hypot(p.hx - ox, p.hy - oy));
    fl = Wd.plants.map(p => {
      const r = mulberry(7001 + p.n * 31), d = Math.hypot(p.hx - ox, p.hy - oy);
      const ts = F0 + d / maxD * FSPAN + r() * .1;
      const dir = p.hx < p.baseX ? -1 : p.hx > p.baseX ? 1 : (r() < .5 ? -1 : 1);
      const head = p.cells.filter(c => !c.green), greens = p.cells.filter(c => c.green);
      const shed = new Set(head.filter(() => r() < .14)), keep = head.filter(c => !shed.has(c));
      const f = { ts, td: ts + SHAKE, dir, size: clamp(head.length / 70), end: ts + SHAKE + 1.15, p, shed };
      f.loose = [...shed].map(c => ({ c, at: r() * .38, vy: -10 - r() * 10, vx: (r() - .5) * 8, ph: r() * 6.3, sw: .6 + r() * .9 }));
      f.head = keep.length ? Object.assign(piece(keep, Math.round(p.hx), Math.round(p.hy), Math.PI / 8), { spin: dir * (1.2 + r() * 1.8), vx: dir * (3 + r() * 6) }) : null;
      f.stem = greens.length ? piece(greens, p.baseX, p.maxY, Math.PI / 16) : null;
      return f;
    });
  }
  function build() {
    const Cc = N.cols, R = N.rows;
    gc = document.createElement('canvas'); gc.width = Cc; gc.height = R; gx = { canvas: gc, ctx: gc.getContext('2d') };
    gl.deleteTexture(gtex); gtex = G.texture(gc, { nearest: true });
    fc = document.createElement('canvas'); fc.width = Cc; fc.height = R; fc.x = fc.getContext('2d'); fimg = fc.x.createImageData(Cc, R); fbuf = new Uint32Array(fimg.data.buffer);
    cut.clear(); arrange(); sow(); P = null; lastT = -1;
  }
  const shown = (p, pr) => {
    const q = Math.round(pr * 16), c = cut.get(p.n);
    if (c && c.q === q) return c.p;
    const f = q / 16, np = { ...p, cells: p.cells.filter(c => dith(c.x, c.y, f)), bud: p.bud.filter(b => dith(b.x, b.y, f)) };
    cut.set(p.n, { q, p: np }); return np;
  };
  function fall(s) {
    const w = fc.width, h = fc.height;
    let any = false;
    // a soft take (takes.js) lets each plant shiver, shed its loose petals and sink into its foot as it fades, with real
    // alpha, rather than topple and scatter in dither (reduced motion: the fade alone)
    const soft = !!X.take?.soft;
    const put = (x, y, c, a) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      if (soft) { if (a > .004) fbuf[y * w + x] = ((Math.round(a * a * (3 - 2 * a) * 255) << 24) | (c.L.dayU & 0xffffff)) >>> 0; return; }
      if (a < 1 && !dith(x, y, a)) return;
      fbuf[y * w + x] = c.L.dayU;
    };
    // fades with time, and once it has dropped into the meadow
    const alpha = u => fadeOut(u, .42, 1);
    const draw = (g, th, x0, y0, a) => {
      th = Math.round(th / g.snap) * g.snap;
      if (!th) { for (const c of g.cells) put(c.x - g.px + x0, c.y - g.py + y0, c, a); return; }
      const co = Math.cos(th), si = Math.sin(th);
      for (let dy = -g.R; dy <= g.R; dy++) for (let dx = -g.R; dx <= g.R; dx++) {
        const sx = Math.round(co * dx + si * dy), sy = Math.round(-si * dx + co * dy);
        if (sx < -g.R || sx > g.R || sy < -g.R || sy > g.R) continue;
        const c = g.src[(sy + g.R) * g.S + sx + g.R];
        if (c) put(x0 + dx, y0 + dy, c, a);
      }
    };
    fbuf.fill(0);
    for (const f of fl) {
      if (s < f.ts || s >= f.end) continue;
      any = true;
      if (soft) {
        const red = X.reduced, p = f.p, t = clamp((s - (red ? f.ts : f.td)) / SINK), a = 1 - sstep(.2, 1, t);
        // a pixel's shiver as it lets go, then it sinks into the meadow, its foot first under the grass
        const sh = !red && s < f.td ? (Math.floor((s - f.ts) / .055) % 2 ? 1 : -1) : 0;
        const dy = red ? 0 : Math.round(t * t * (f.h ??= p.maxY - Math.min(...p.cells.map(c => c.y)) + 1));
        for (const c of p.cells) if ((red || !f.shed.has(c)) && c.y + dy <= p.maxY) put(c.x + sh, c.y + dy, c, a);
        // the loose petals pop off as it goes and flutter down past it
        if (!red) for (const q of f.loose) {
          const ul = s - f.td - q.at * .7, c = q.c;
          if (ul < 0) { put(c.x + sh, c.y, c, 1); continue; }
          put(Math.round(c.x + q.vx * ul + Math.sin(ul / .17 * q.sw + q.ph) * 1.4 - Math.sin(q.ph) * 1.4), Math.round(c.y + drop(ul, q.vy, GRAV, PMAX)), c, fadeOut(ul, .3, .75));
        }
        continue;
      }
      const sh = s < f.td && !soft ? (Math.floor((s - f.ts) / .055) % 2 ? 1 : -1) : 0, u = s - f.td;
      if (f.stem) {
        const g = f.stem, us = u - .17, t = clamp(us / TOPPLE), dy = us > TOPPLE * .7 ? drop(us - TOPPLE * .7, 0, GRAV * 1.5, SMAX) : 0;
        draw(g, f.dir * EASE.in(t) * 1.38, g.px, Math.round(g.py + dy), fadeOut(us, .45, .95));
      }
      if (f.head) {
        const g = f.head, dy = drop(u, -12, GRAV, HMAX), y = g.py + dy;
        draw(g, g.spin * Math.max(0, u), Math.round(g.px + g.vx * Math.max(0, u)) + sh, Math.round(y), alpha(u));
      }
      for (const q of f.loose) {
        const ul = u - q.at, c = q.c;
        if (ul < 0) { put(c.x + sh, c.y, c, 1); continue; }
        put(Math.round(c.x + q.vx * ul + Math.sin(ul / .17 * q.sw + q.ph) * 1.4 - Math.sin(q.ph) * 1.4), Math.round(c.y + drop(ul, q.vy, GRAV, PMAX)), c, fadeOut(ul, .4, .9));
      }
    }
    if (any) { fc.x.putImageData(fimg, 0, 0); gx.ctx.drawImage(fc, 0, 0); }
  }

  // ---- where things are at T (px), and what the other parts read (cells, as before)
  const sunR = () => clamp(Math.min(W, H) * .045, 22, 46), moonR = () => clamp(Math.min(W, H) * (X.mobile ? .045 : .034), 15, 32);
  // a take may swell it near the hills with big (the low sun looks larger)
  const sunAt0 = T => ({ x: W * (SUNX(T) - (X.mobile ? .1 : 0)), y: H * SUNY(T) * (X.mobile ? .88 : 1), r: sunR() * (1 + (X.take?.big || 0) * sstep(.25, .52, T)) });
  function sunAt(T) {
    const b = sunAt0(T);
    // the sundown wait (night-wait/sun.js) handed its sun over at f, still sinking at (vx, vy) px/s from t0 (the wall
    // clock its own disc runs on). one sunset: the sun carries on along that line, and the night's path takes it over
    // with a smooth max (down) and min (west), so it never stops, never climbs, never drifts east, and the night's
    // descent grows out of the wait's slow sink instead of starting again
    const f = X.sunFrom; if (!f || X.drift) return b;
    // a night ready at once (no wait): the sun leaves the button and glides down onto its own path, joining it at T .5
    // with the path's own pace (the last quarter blends into it). one cubic whose control points never climb; turned
    // back, it goes the same way home into the button
    if (f.btn) {
      const T0 = f.T0 ??= T, TJ = .5;
      if (T >= TJ) return b;
      const q = clamp((T - T0) / (TJ - T0)), e = q * q * (2 - q); // from rest at the button, arriving with pace
      const pj = sunAt0(TJ), pk = sunAt0(TJ - .03), tl = Math.hypot(pj.x - pk.x, pj.y - pk.y) || 1;
      const p1 = { x: f.x - W * .12, y: f.y + H * (X.mobile ? .05 : .08) };
      const p2 = { x: pj.x - (pj.x - pk.x) / tl * H * .16, y: Math.max(p1.y, pj.y - (pj.y - pk.y) / tl * H * .16) };
      const w = 1 - e, c = { x: w ** 3 * f.x + 3 * w * w * e * p1.x + 3 * w * e * e * p2.x + e ** 3 * pj.x, y: w ** 3 * f.y + 3 * w * w * e * p1.y + 3 * w * e * e * p2.y + e ** 3 * pj.y };
      const k = sstep(.75, 1, q);
      return { x: lerp(c.x, b.x, k), y: lerp(c.y, b.y, k), r: lerp(f.r, b.r, sstep(0, .45, q)) };
    }
    // reduced motion hands over a still disc: it holds until the path comes down to it
    if (f.t0 == null) return { x: Math.min(f.x, b.x), y: Math.max(f.y, b.y), r: lerp(f.r, b.r, sstep(.08, .45, T)) };
    const el = Math.max(0, (performance.now() - (f.t0 ?? performance.now())) / 1e3);
    const ec = Math.min(el, 3), ay = f.y + (f.vy || 0) * ec, ax = f.x + (f.vx || 0) * ec; // the carried sink stops once the night's path has it
    const wy = H * .16, wx = W * .02;
    const smax = (a, c, w) => (a + c + Math.hypot(a - c, w)) / 2, smin = (a, c, w) => (a + c - Math.hypot(a - c, w)) / 2;
    // offsets so the blend equals the carried line exactly where it starts
    if (f.dy == null) { f.dy = ay > b.y ? wy * wy / (4 * (ay - b.y)) : 0; f.dx = b.x > ax ? wx * wx / (4 * (b.x - ax)) : 0; }
    // exactly on the carried line while the wait's disc dissolves into this one (scene.js sunTaken, s > 1.1), then
    // the night's path takes over (both terms only ever add: down, west)
    const g = sstep(1.3, 2.6, el);
    const y = ay + g * Math.max(0, (f.dy ? smax(ay - f.dy, b.y, wy) : Math.max(ay, b.y)) - ay);
    const x = ax - g * Math.max(0, ax - (f.dx ? smin(ax + f.dx, b.x, wx) : Math.min(ax, b.x)));
    return { x, y, r: lerp(f.r, b.r, sstep(.08, .45, T)) };
  }
  // the moon comes up from behind the right flank and eases to rest high, a little right of the middle (a take may time
  // it with moon: [from, to] seconds, and say at which light it shows with moonT: [from, to])
  function moonAt(s) {
    const EVE = X.EVE || 8.4, NIGHT = X.NIGHT || EVE + 1.6, [s0, s1] = X.take?.moon || [EVE * .64, NIGHT], m = EASE.inOut(clamp((s - s0) / (s1 - s0))), r = moonR() * (1 + (X.take?.big || 0) * (1 - clamp(m / .6)) ** 2);
    // it rises out at the side, clear of the name, and only drifts in over the middle once it's above it
    const x1 = W * (X.mobile ? .66 : .6), x0 = W * (X.mobile ? .93 : .79), y0 = R1(x0 / W) * H + r + 3;
    return { x: lerp(x0, x1, m * m), y: lerp(y0, H * (X.mobile ? .135 : .155), 1 - (1 - m) ** 2), r, m };
  }
  function params(T) {
    const sun = sunAt(T), moon = moonAt(X.s), c = N.cell;
    return {
      T, sun, moon: { x: moon.x / c, y: moon.y / c, r: moon.r / c }, sunPx: sun, moonPx: moon,
      dark: T > (X.take?.darkT ?? .56), night: sstep(.7, 1, T), fallen: P?.fallen || 0, bandTop: H * .72, scot: 0,
    };
  }

  // ---- how the valley comes up out of the paper (takes.js): stitched (the old evening), or smoothly, everywhere at
  // once, from the top or from the ground (u_wipe in world-art.js). the drift, behind the day page, comes up from the
  // ground; so does a night carried on from it. reduced motion always takes the fog, as a plain quick fade
  const WIPE = { even: 1, top: 2, ground: 3, sun: 4, horizon: 5 };
  const wipe = () => { const k = X.take || {}, m = X.ground || X.drift ? 'ground' : k.reveal; return [WIPE[m] || 0, k.feather ?? 1.4]; };
  // where a 'sun' reveal spreads from: the sun (px), and 1 over its distance to the farthest corner. zeros for the rest
  const wipeAt = sun => X.take?.reveal !== 'sun' || X.ground || X.drift ? [0, 0, 0] : [sun.x, sun.y, 1 / Math.max(1, Math.hypot(Math.max(sun.x, W - sun.x), Math.max(sun.y, H - sun.y)))];

  // ---- the pointer's field: a resting cursor leans the grass away; a moving one sweeps it, and it ripples back
  function stepPush(dt) {
    const p = X.pointer, live = X.active && X.night > .2 && p.over, bx = box, cw = (bx[2] - bx[0]) / NX, ch = (bx[3] - bx[1]) / NY;
    const dx = p.x - last.x, dy = p.y - last.y;
    const vx = clamp(dx / Math.max(dt, 1) * 1000, -2400, 2400), moved = Math.hypot(dx, dy);
    last.x = p.x; last.y = p.y;
    // never rustle during vertical page scrolls or touch scroll swipes
    if (live && !X.scrolling && moved > .5 && (p.type === 'mouse' || Math.abs(dx) > Math.abs(dy) * 1.2)) {
      const gy = FT(p.x / W) * H - 30;
      if (p.y > gy) X.sound?.rustle?.(clamp(moved / Math.max(dt, 1), 0, 3), p.x / W);
    }
    const n = Math.max(1, Math.ceil(dt / 8.33)), h = Math.min(dt, 50) / 1000 / n;
    for (let s = 0; s < n; s++) {
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        const k = j * NX + i, cx = bx[0] + (i + .5) * cw, cy = bx[1] + (j + .5) * ch;
        let F = 0;
        if (live) {
          const dx = cx - p.x, dy = cy - p.y, g = Math.exp(-(dx * dx) / 3600 - (dy * dy) / 2800);
          if (g > .01) F = vx * .0016 * g * KS * .5 + Math.sign(dx) * Math.exp(-(dx * dx) / 2400 - (dy * dy) / 2200) * 15;
        }
        const l = i > 0 ? push[k - 1] : push[k], r = i < NX - 1 ? push[k + 1] : push[k];
        pv[k] += (-KS * push[k] - CD * pv[k] + KC * (l + r - 2 * push[k]) + F) * h;
      }
      for (let k = 0; k < push.length; k++) push[k] = clamp(push[k] + pv[k] * h, -1.1, 1.1);
    }
    gl.bindTexture(gl.TEXTURE_2D, ptex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NX, NY, gl.RED, gl.FLOAT, push);
  }
  // the lean of the grass at a point (radians-ish), for anything that should sway with it
  function lean(x, y) {
    const i = clamp(Math.floor((x - box[0]) / (box[2] - box[0]) * NX), 0, NX - 1), j = clamp(Math.floor((y - box[1]) / (box[3] - box[1]) * NY), 0, NY - 1);
    const t = X.t / 1000, ph = x * .009;
    return push[j * NX + i] + num('wind', X.T) * (.065 * Math.sin(t * 1.05 + ph) + .03 * Math.sin(t * 2.3 + x * .023));
  }

  // uniform locations, looked up once per program
  const loc = (prog, n) => { const L = prog.locs ??= {}; return n in L ? L[n] : (L[n] = gl.getUniformLocation(prog.p, n)); };

  // ---- drawing, every frame
  const LB = new Float32Array(48), LC = new Float32Array(36);
  function draw(X) {
    if (!mounted || !P) return;
    const T = X.T, t = X.t / 1000, s = X.s, sun = P.sunPx, moon = P.moonPx;
    if (!X.reduced) { stepPush(X.dt); drift += X.dt / 1000 * 5.5; }
    const tr = train();
    if (gDirty) { G.update(gtex, gc); gDirty = false; }
    // the day's garden hands over to its copy (the same pixels) before the first flower lets go
    garden.style.opacity = s * (X.take?.fall || 1) > .04 ? '0' : '1';
    quality.tick(X.dt);
    // a clearing opening for a falling star counts as the sky moving, reduced motion too
    const clr = (X.clear || []).map(g => (g.k ?? 1).toFixed(2)).join();
    const due = X.t - skyAt >= (tr.on ? SKY_TRAIN_MS : SKY_MS) && (!X.reduced || clr !== skyC);
    const stitch = stitching(X);
    // while the evening moves the sky is redrawn every frame; a phone (or any machine the governor has stepped down)
    // takes every other frame, as the light changes too little in one to see
    if (skyDirty || (Math.abs(s - skyS) > .003 && (!quality.tier || X.frame % 2 === 0)) || due || Wd.skyEvery) {
      skyDirty = false; skyS = s; skyAt = X.t; skyC = clr; skyDev = X.dev;
      G.bind(skyT); gl.disable(gl.BLEND);
      sky(X, T, t, s, sun, moon, tr);
    }
    // how fast the stitches are coming, so a fresh one's flash lasts about the same moment in a slow drift or a toggle
    if (X.dt > 0) devV = lerp(devV, Math.abs(X.dev - devL) / (X.dt / 1000), .15);
    devL = X.dev;
    if (!stitch) {
      G.bind(null); G.copy(skyT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      drawRest(X, T, t, s, sun, moon);
      return;
    }
    // stitching: the sky and the whole meadow into compT, the stitch pass onto the canvas, then the day's falling
    // flowers over it, crisp (they are pixels already)
    compT ??= G.target(canvas.width, canvas.height, { byte: true });
    G.bind(compT); G.copy(skyT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    drawRest(X, T, t, s, sun, moon, true);
    G.bind(null); gl.disable(gl.BLEND);
    STITCH ||= G.program(G.FS_VS, STITCH_FS, { optional: true, ways: [['canvas', 0]] });
    STITCH.use().tex('u_src', 0, compT.t).f('u_view', W, H).f('u_size', canvas.width, canvas.height).f('u_cell', N.cell)
      .f('u_dev', skyDev).f('u_fw', clamp(devV * .16, .002, .03)).f('u_paper', ...PAPER);
    G.fullscreen();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gard(T);
  }
  // the stitched reveal runs while dev < 1; past it (and with the fog) there is no extra pass at all
  const stitching = X => !FOG && !X.reduced && X.dev < 1 && X.take?.reveal === 'stitch';
  // debug: another sky shader to time against this one (benchSky's alt)
  let ALT = null, altSrc = null;
  function sky(X, T, t, s, sun, moon, tr, P = SKY) {
    P.use().f('u_view', W, H).f('u_go', go()).f('u_time', X.reduced ? 0 : t).f('u_T', T).f('u_dith', X.dev)
      .f('u_stitch', stitching(X) ? 1 : 0).f('u_cell', N.cell).f('u_wipe', ...(X.reduced ? [0, 0] : wipe())).f('u_wipeAt', ...wipeAt(sun))
      .f('u_dev', X.reduced ? Math.min(1, X.dev * 1.15) : X.dev).f('u_paper', ...PAPER).f('u_ft', X.reduced ? 0 : t)
      .f('u_top', ...pick('top', T)).f('u_mid', ...pick('mid', T)).f('u_hor', ...pick('hor', T)).f('u_glow', ...pick('glow', T)).f('u_glowK', num('glowK', T))
      .f('u_far', ...pick('far', T)).f('u_near', ...pick('near', T)).f('u_fA', ...pick('fA', T)).f('u_fB', ...pick('fB', T))
      .f('u_cLit', ...pick('cLit', T)).f('u_cDark', ...pick('cDark', T)).f('u_cloudA', num('cloudA', T)).f('u_mist', num('mist', T))
      .f('u_hillA', 1).f('u_hillB', 1).f('u_stars', sstep(...(X.take?.starsT || [.6, .97]), T))
      .f('u_sun', sun.x, sun.y, sun.r).f('u_sunA', X.sunFrom && !X.drift ? 1 : sstep(.03, .16, T)).f('u_squash', 1 - .13 * sstep(.4, .6, T))
      .f('u_sunCol', ...lerpC([1, .72, .34], [.97, .5, .2], sstep(.25, .58, T))).f('u_sunCore', ...lerpC([1, .96, .84], [1, .92, .72], sstep(.25, .58, T)))
      .f('u_sunLow', clamp(1 - (R1(sun.x / W) * H - sun.y) / (sun.r * 5))).f('u_sunRim', Math.abs(R1(sun.x / W) * H - sun.y) < sun.r * 3.5 && num('glowK', T) > 0 ? 1 : 0)
      .f('u_moon', moon.x, moon.y, moon.r).f('u_moonA', sstep(0, .08, moon.m) * sstep(...(X.take?.moonT || [.55, .7]), T)).f('u_moonCol', ...lerpC([1, .84, .62], [.95, .94, .89], sstep(.1, .7, moon.m)))
      .f('u_rim', .62, .74, .92).f('u_rimK', sstep(.72, 1, T) * .32)
      .f('u_drift', drift).f('u_lw', sstep(...(X.take?.winT ? X.take.winT.map(v => v + .02) : [.62, .8]), T)).f('u_lit', sstep(...(X.take?.winT || [.6, .78]), T))
      .f('u_train', tr.x).f('u_tlen', tr.len).f('u_car', tr.car).f('u_br', ...BR);
    // anything more the look needs, set by world-art.js
    skyUniforms(P, { W, H, T, s, t, X, sun, moon, pick, num });
    G.fullscreen();
  }
  function gard(T) {
    GARD.use().tex('u_tex', 0, gtex).f('u_view', W, H).f('u_size', N.cols * N.cell, N.rows * N.cell).f('u_tint', ...lerpC([1, 1, 1], pick('fall', T), X.dev));
    G.fullscreen();
  }
  // stitched: all the blades in one go, and the day's flowers are left to draw over the stitch pass
  function drawRest(X, T, t, s, sun, moon, stitched = false) {
    // the grass, far rows first
    const ls = X.lights ? X.lights().filter(l => l.k > .02).sort((a, b) => b.k - a.k).slice(0, 12) : [], c = N.cell;
    ls.forEach((l, i) => { LB.set([l.x * c, l.y * c, (l.r || 10) * c * .9, Math.min(1.2, l.k) * (X.mobile ? .2 : .32)], i * 4); LC.set(lin(l.tint), i * 3); });
    const blades = (a, b) => {
      if (b <= a) return;
      gl.bindVertexArray(vao); point(a);
      GRASS.use().f('u_wipe', ...(X.reduced ? [0, 0] : wipe())).f('u_wipeAt', ...wipeAt(sun)).f('u_view', W, H).f('u_time', t).f('u_ft', X.reduced ? 0 : t).f('u_dev', X.reduced ? Math.min(1, X.dev * 1.15) : X.dev).f('u_stitch', stitched ? 1 : 0).f('u_paper', ...PAPER).f('u_wind', X.reduced ? 0 : num('wind', T)).f('u_top', FT(.5) * H - 10).f('u_bot', H + 36)
        .tex('u_push', 0, ptex).f('u_box', ...box)
        .f('u_base', ...pick('gBase', T)).f('u_tip', ...pick('gTip', T)).f('u_trans', ...pick('gTrans', T)).f('u_seed', ...pick('gSeed', T)).f('u_wf', ...pick('wf', T)).f('u_fog', ...pick('fA', T))
        .f('u_transK', num('transK', T)).f('u_fogK', num('fogK', T)).f('u_rim', .55, .7, .9).f('u_rimK', sstep(.75, 1, T) * .45)
        .f('u_sunX', sun.x).f('u_moonX', moon.x);
      gl.uniform4fv(loc(GRASS, 'u_L'), LB); gl.uniform3fv(loc(GRASS, 'u_Lc'), LC); gl.uniform1i(loc(GRASS, 'u_nL'), ls.length);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, b - a);
      gl.bindVertexArray(null);
    };
    if (stitched) { blades(0, nBlades); return; }
    blades(0, split);
    gard(T);
    blades(split, nBlades);
  }
  const lerpC = (a, b, f) => [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
  const lin = h => { const v = typeof h === 'string' ? hex(h) : (h || [1, .9, .7]); return v.map(x => x ** 2.2); };

  // a new rung: the canvas takes its new size, and the meadow is sown again only if its share of blades changed
  quality.on(T => { if (!mounted) return; size(); if (T.blades !== blades0) sow(); });

  // a blade's worth of instance data, so every program can be drawn once before the meadow is sown (G.settle)
  gl.bindBuffer(gl.ARRAY_BUFFER, ibo); gl.bufferData(gl.ARRAY_BUFFER, STRIDE, gl.STATIC_DRAW);
  Object.assign(Wd, {
    canvas,
    settle: () => G.settle(), built: () => G.ready(), progress: () => G.progress(), parallel: G.par,
    mount(X, raw) {
      Wd.plants = prep(raw);
      // the day's paper, read when the night was built: read here it would restyle the page a second time
      PAPER = dayPaper ||= hex(paper());
      quality.base.world = fullDpr(); quality.reset();
      size(N.boxNow() || boxSize()); build(); lastS = X.s; mounted = true; push.fill(0); pv.fill(0);
      last.x = X.pointer.x; last.y = X.pointer.y;
      garden.style.visibility = '';
    },
    unmount() {
      mounted = false; Wd.plants = []; fl = []; P = null; cut.clear();
      garden.style.opacity = '';
      G.bind(null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    },
    resize() { if (mounted) { size(); build(); } },
    quality,
    update(T) { if (P && T === lastT && P.moonPx.m === moonAt(X.s).m) return P; lastT = T; return P = params(T); },
    // the day's flowers: standing, then falling. stepped by the scene; the meadow itself draws in draw()
    paint(X) {
      if (!mounted) return;
      Wd.update(X.T);
      // the day flowers' fall runs on its own clock: a quicker take drops them quicker
      const list = [], sn = X.s * (X.take?.fall || 1), red = X.reduced, soft = !!X.take?.soft;
      for (const p of Wd.plants) {
        const f = fl[p.n], pr = X.flowers.presence?.(p.n) ?? 1;
        if (f && sn >= f.ts) {
          if (red && !soft) { const q = Math.min(pr, 1 - clamp((sn - f.ts) / .6)); if (q > 0) list.push(shown(p, q)); }
          continue;
        }
        if (pr >= 1) list.push(p); else if (pr > 0) list.push(shown(p, pr));
      }
      drawGarden(gx, list, { scot: 0, fold: 0 });
      if (!red || soft) fall(sn);
      gDirty = true;
      let gone = 0;
      fl.forEach((f, i) => {
        if (sn >= f.end) gone++;
        if (lastS < f.td && sn >= f.td && sn - lastS < .6) X.sound?.chime?.('fall', { x: Wd.plants[i].hx * N.cell / innerWidth, size: f.size });
      });
      lastS = sn; P.fallen = fl.length ? gone / fl.length : 0;
    },
    draw,
    lean,
    // the top of the field at x (px), and how near a point in the meadow is (0 at its far edge, 1 at the foot of the frame)
    ground: x => FT(x / W) * H,
    depth: y => clamp((y - FT(.5) * H) / (H - FT(.5) * H)),
    // the train on the viaduct, for its lamp
    train: () => train(),
    sendTrain(u0 = .02) {
      if ((import.meta.env.DEV || import.meta.env.PUBLIC_PREVIEW)) {
        const c = (W + BU(H) * (X.mobile ? 4 : 6) * 5) / (X.mobile ? 30 : 52);
        tOff = X.t / 1000 - tFirst() - u0 * c;
        skyDirty = true;
      }
    },
    // where the sun is now, in hero px ({ x, y, r }), for the light layer's flare
    sun: () => P?.sunPx,
    // a push into the grass field at (x, y): blades bow away from it and ripple back
    nudge(x, y, k = 1, r = 60) {
      if (X.reduced) return;
      const cw = (box[2] - box[0]) / NX, ch = (box[3] - box[1]) / NY;
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        const cx = box[0] + (i + .5) * cw, cy = box[1] + (j + .5) * ch, dx = cx - x, dy = cy - y, d2 = dx * dx + dy * dy;
        if (d2 < 4 * r * r) pv[j * NX + i] += Math.sign(dx) * k * IMP * Math.exp(-d2 / (r * r));
      }
    },
    // debug: skyEvery redraws the sky every frame (as before the cache), benchSky(n) times one sky pass (ms)
    skyEvery: false,
    // alt: another SKY_FS source to time in its place (an older look, say)
    benchSky(n = 20, alt) {
      if (!P) return 0;
      if (alt && alt !== altSrc) { ALT = G.program(G.FS_VS, alt); altSrc = alt; }
      const px = new Uint8Array(4), a = performance.now();
      for (let i = 0; i < n; i++) { G.bind(skyT); gl.disable(gl.BLEND); sky(X, X.T, X.t / 1000, X.s, P.sunPx, P.moonPx, train(), alt ? ALT : SKY); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
      skyDirty = true;
      G.bind(null);
      return +((performance.now() - a) / n).toFixed(2);
    },
    // debug: the strongest lean in the pointer's field
    pushMax: () => Math.max(...push.map(Math.abs)),
    remove() { G.free(); skyT?.free(); compT?.free(); canvas.remove(); },
  });
  return Wd;
}
