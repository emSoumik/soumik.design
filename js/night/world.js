import { EASE, clamp, lerp, dith, mulberry } from './core.js';
import { prep, drawGarden } from './kit.js';
import { createGL } from './gl.js';
import { quality } from './quality.js';
import { K, TAB, NUM, SUNY, SUNX, R1, FT, TRK, BU, LAY, LAND_FS, SKY_FS, WATER_FS, GRASS_VS, GRASS_FS, GARD_FS, STITCH_FS, setGO, go, skyUniforms } from './world-art.js';

const FOG = new URLSearchParams(location.search).get('reveal') === 'fog';
const sstep = (a, b, v) => { const f = clamp((v - a) / (b - a)); return f * f * (3 - 2 * f); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

const F0 = .03, FSPAN = .55, SHAKE = .13, TOPPLE = .46, GRAV = 130, HMAX = 120, PMAX = 60, SMAX = 170, SINK = .85;
const drop = (u, v0, g, vm) => { if (u <= 0) return 0; const tc = (vm - v0) / g; return u < tc ? v0 * u + .5 * g * u * u : v0 * tc + .5 * g * tc * tc + vm * (u - tc); };
const fadeOut = (u, a, b) => 1 - clamp((u - a) / (b - a));

const IMP = 10, NX = 96, NY = 10, KS = 38, CD = 4.4, KC = 22;

const BLIT_FS = `#version 300 es
precision highp float;
in vec2 v_uv; out vec4 o;
uniform sampler2D u_src;
void main() { o = texture(u_src, v_uv); }`;

export function createWorld(N, X) {
  const garden = document.getElementById('garden'), hero = document.querySelector('.hero');
  const boxSize = () => ({ w: hero?.clientWidth || innerWidth, h: hero?.clientHeight || innerHeight });
  const canvas = document.createElement('canvas');
  canvas.className = 'nt-layer nt5-world'; canvas.style.zIndex = -1; canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const G = createGL(canvas, { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!G) throw new Error('[night] needs WebGL2');
  const gl = G.gl;
  quality.probe(gl);

  const LAND = G.program(G.FS_VS, LAND_FS, { ways: [['byte', 0]] });
  const SKY = G.program(G.FS_VS, SKY_FS, { ways: [['byte', 0]] });
  const WATER = G.program(G.FS_VS, WATER_FS, { ways: [['canvas', 'over'], ['byte', 'over']] });
  const BLIT = G.program(G.FS_VS, BLIT_FS, { ways: [['canvas', 0], ['byte', 0]] });
  const GARD = G.program(G.FS_VS, GARD_FS, { ways: [['canvas', 'over']] });
  let STITCH = null;

  const STRIDE = 40, ibo = gl.createBuffer();
  const makeBladeVao = seg => {
    const vao = gl.createVertexArray(), vbo = gl.createBuffer();
    gl.bindVertexArray(vao);
    const strip = new Float32Array((seg + 1) * 4);
    for (let i = 0; i <= seg; i++) strip.set([i / seg, -1, i / seg, 1], i * 4);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, strip, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, ibo);
    for (const [loc, n, o] of [[1, 4, 0], [2, 4, 16], [3, 2, 32]]) {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, n, gl.FLOAT, false, STRIDE, o);
      gl.vertexAttribDivisor(loc, 1);
    }
    gl.bindVertexArray(null);
    return { vao, seg };
  };
  // even segment counts so a_v.x = 0.5 lands cleanly at wildflower stem/head boundary
  const bladeFar = makeBladeVao(4);
  const bladeNear = makeBladeVao(6);
  const bladeMobile = makeBladeVao(4);
  const bindInst = off => {
    gl.bindBuffer(gl.ARRAY_BUFFER, ibo);
    for (const [loc, n, o] of [[1, 4, 0], [2, 4, 16], [3, 2, 32]]) {
      gl.vertexAttribPointer(loc, n, gl.FLOAT, false, STRIDE, off * STRIDE + o);
    }
  };
  const GRASS = G.program(GRASS_VS, GRASS_FS, {
    ways: [['canvas', 'over']],
    draw: () => {
      gl.bindVertexArray(bladeFar.vao);
      bindInst(0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (bladeFar.seg + 1) * 2, 1);
      gl.bindVertexArray(null);
    },
  });

  const push = new Float32Array(NX * NY), pv = new Float32Array(NX * NY), ptex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, ptex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, NX, NY, 0, gl.RED, gl.FLOAT, push);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  let { w: W, h: H } = boxSize(), dpr = 1, nBlades = 0, split = 0, farSplit = 0, box = [0, 0, 1, 1];
  let gc = null, gx = null, gtex = null, gDirty = false;
  let P = null, lastT = -1, fl = [], maxFallEnd = 0, fc = null, fimg = null, fbuf = null, lastS = 0, cut = new Map(), mounted = false, last = { x: 0, y: 0 };
  let pushAwake = false, gardCleared = true;
  const C = {}, Wd = { plants: [] };
  let PAPER = [1, 1, 1], drift = 0, tOff = 0;
  const TR = 75, TWAIT = 3.2;
  const tFirst = () => (X.NIGHT || 6.8) + TWAIT;
  const paper = () => { const m = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g); return m ? '#' + m.slice(0, 3).map(v => (+v | 0).toString(16).padStart(2, '0')).join('') : '#ffffff'; };
  let dayPaper = document.documentElement.dataset.theme === 'dark' ? null : hex(paper());
  for (const k in TAB) C[k] = TAB[k].map(hex);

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

  let landT = null, landDirty = true, landT_T = -9, landT_m = -9;
  let skyT = null, skyAt = -1e9, skyS = -1, skyC = '', skyDirty = true, blades0 = 1;
  let compT = null, skyDev = 0, devV = 0, devL = 0;
  const SKY_MS = 1000 / 12, SKY_TRAIN_MS = 1000 / 30;
  const fullDpr = () => Math.min(devicePixelRatio || 1, W * H > 1.2e6 ? 1.5 : 2);
  function size(b = boxSize()) {
    if (!b.w || !b.h) return;
    W = b.w; H = b.h;
    const full = quality.base.world = fullDpr();
    dpr = Math.min(full, quality.T.world);
    const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    const ldpr = Math.max(1, full);
    const lw = Math.round(W * ldpr), lh = Math.round(H * ldpr);
    const sc = quality.T.skyScale || 1;
    const sw = Math.max(1, Math.round(cw * sc)), sh = Math.max(1, Math.round(ch * sc));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; compT?.free(); compT = null; }
    if (!landT || landT.w !== lw || landT.h !== lh) { landT?.free(); landT = G.target(lw, lh, { byte: true }); landDirty = true; landT_T = -9; landT_m = -9; }
    if (!skyT || skyT.w !== sw || skyT.h !== sh) { skyT?.free(); skyT = G.target(sw, sh, { byte: true }); skyDirty = true; }
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    setGO(X.mobile);
    box = [0, H * (X.mobile ? .5 : .6), W, H];
  }

  function train() {
    const B = BU(H), car = B * (X.mobile ? 4 : 6), len = car * 5, cross = (W + len) / (X.mobile ? 30 : 52), t = X.t / 1000 - tFirst() - tOff, u = t < 0 ? -1 : (t % TR) / cross;
    const x = lerp(W + len + 4, -4, u), nose = x - len, on = u >= 0 && u <= 1 && !X.reduced;
    const lamp = on && nose > 0 && nose < W ? Math.min(1, nose / 30, (W - nose) / 30) : 0;
    return { x: on ? x : -1e4, nose, len, car, lamp, y: TRK(clamp(nose / W), H) - B * .95, on, u, cross };
  }

  function sow() {
    const r = mulberry(55), n = Math.round(clamp(4600 * W / 1440, X.mobile ? 2600 : 1500, 7200) * (H < 700 ? .85 : 1)), list = [];
    const driftF = (x, y) => .5 + .3 * Math.sin(x * .013 + y * .021 + 2.1) + .2 * Math.sin(x * .031 - y * .017 + .7);
    const keep = blades0 = quality.T.blades;
    for (let i = 0; i < n; i++) {
      const x = r() * (W + 40) - 20, z = r() ** 1.55, top = FT(x / W) * H, y = lerp(top + 1, H + 36, z ** 1.25);
      const stalk = z > .22 && r() < .055, fr = r();
      const flower = !stalk && z > .06 && fr < (X.mobile ? .05 + .14 * z : .022) * Math.max(0, driftF(x, y) - .35) * 2.4;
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
    const cutY = H * .8; split = list.findIndex(b => b[1] > cutY); if (split < 0) split = nBlades;
    const topMid = FT(.5) * H - 10, farCutY = topMid + (H + 36 - topMid) * .35;
    farSplit = list.findIndex(b => b[1] > farCutY); if (farSplit < 0) farSplit = nBlades;
  }

  function piece(cells, px, py, snap) {
    const R = Math.ceil(Math.max(1, ...cells.map(c => Math.hypot(c.x - px, c.y - py)))) + 1, S = 2 * R + 1, src = new Array(S * S);
    for (const c of cells) src[(c.y - py + R) * S + (c.x - px + R)] = c;
    return { cells, px, py, R, S, src, snap };
  }
  function arrange() {
    const t0 = (N.boxNow() && N.togRect) || N.toggleEl?.getBoundingClientRect(), ox = (t0 ? t0.left + t0.width / 2 : W) / N.cell, oy = (t0 ? t0.top : 0) / N.cell;
    let maxD = 1;
    for (const p of Wd.plants) maxD = Math.max(maxD, Math.hypot(p.hx - ox, p.hy - oy));
    maxFallEnd = 0;
    fl = Wd.plants.map(p => {
      const r = mulberry(7001 + p.n * 31), d = Math.hypot(p.hx - ox, p.hy - oy);
      const ts = F0 + d / maxD * FSPAN + r() * .1;
      const dir = p.hx < p.baseX ? -1 : p.hx > p.baseX ? 1 : (r() < .5 ? -1 : 1);
      const head = p.cells.filter(c => !c.green), greens = p.cells.filter(c => c.green);
      const shed = new Set(head.filter(() => r() < .14)), keep = head.filter(c => !shed.has(c));
      const f = { ts, td: ts + SHAKE, dir, size: clamp(head.length / 70), end: ts + SHAKE + 1.15, p, shed };
      if (f.end > maxFallEnd) maxFallEnd = f.end;
      f.loose = [...shed].map(c => ({ c, at: r() * .38, vy: -10 - r() * 10, vx: (r() - .5) * 8, ph: r() * 6.3, sw: .6 + r() * .9 }));
      f.head = keep.length ? Object.assign(piece(keep, Math.round(p.hx), Math.round(p.hy), Math.PI / 8), { spin: dir * (1.2 + r() * 1.8), vx: dir * (3 + r() * 6) }) : null;
      f.stem = greens.length ? piece(greens, p.baseX, p.maxY, Math.PI / 16) : null;
      return f;
    });
  }
  function build() {
    const Cc = N.cols, R = N.rows;
    arrange(); sow(); P = null; lastT = -1; gardCleared = fl.length === 0;
    if (fl.length > 0) {
      gc = document.createElement('canvas'); gc.width = Cc; gc.height = R; gx = { canvas: gc, ctx: gc.getContext('2d') };
      gl.deleteTexture(gtex); gtex = G.texture(gc, { nearest: true });
      fc = document.createElement('canvas'); fc.width = Cc; fc.height = R; fc.x = fc.getContext('2d'); fimg = fc.x.createImageData(Cc, R); fbuf = new Uint32Array(fimg.data.buffer);
    } else {
      gc = gx = fc = fimg = fbuf = null;
      if (gtex) { gl.deleteTexture(gtex); gtex = null; }
    }
    cut.clear();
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
    const soft = !!X.take?.soft;
    const put = (x, y, c, a) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      if (soft) { if (a > .004) fbuf[y * w + x] = ((Math.round(a * a * (3 - 2 * a) * 255) << 24) | (c.L.dayU & 0xffffff)) >>> 0; return; }
      if (a < 1 && !dith(x, y, a)) return;
      fbuf[y * w + x] = c.L.dayU;
    };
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
        const sh = !red && s < f.td ? (Math.floor((s - f.ts) / .055) % 2 ? 1 : -1) : 0;
        const dy = red ? 0 : Math.round(t * t * (f.h ??= p.maxY - Math.min(...p.cells.map(c => c.y)) + 1));
        for (const c of p.cells) if ((red || !f.shed.has(c)) && c.y + dy <= p.maxY) put(c.x + sh, c.y + dy, c, a);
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

  const sunR = () => clamp(Math.min(W, H) * .045, 22, 46), moonR = () => clamp(Math.min(W, H) * (X.mobile ? .045 : .034), 15, 32);
  const sunAt0 = T => ({ x: W * (SUNX(T) - (X.mobile ? .1 : 0)), y: H * SUNY(T) * (X.mobile ? .88 : 1), r: sunR() * (1 + (X.take?.big || 0) * sstep(.25, .52, T)) });
  function sunAt(T) {
    const b = sunAt0(T);
    const f = X.sunFrom; if (!f || X.drift) return b;
    if (f.btn) {
      const T0 = f.T0 ??= T, TJ = .5;
      if (T >= TJ) return b;
      const q = clamp((T - T0) / (TJ - T0)), e = q * q * (2 - q);
      const pj = sunAt0(TJ), pk = sunAt0(TJ - .03), tl = Math.hypot(pj.x - pk.x, pj.y - pk.y) || 1;
      const p1 = { x: f.x - W * .12, y: f.y + H * (X.mobile ? .05 : .08) };
      const p2 = { x: pj.x - (pj.x - pk.x) / tl * H * .16, y: Math.max(p1.y, pj.y - (pj.y - pk.y) / tl * H * .16) };
      const w = 1 - e, c = { x: w ** 3 * f.x + 3 * w * w * e * p1.x + 3 * w * e * e * p2.x + e ** 3 * pj.x, y: w ** 3 * f.y + 3 * w * w * e * p1.y + 3 * w * e * e * p2.y + e ** 3 * pj.y };
      const k = sstep(.75, 1, q);
      return { x: lerp(c.x, b.x, k), y: lerp(c.y, b.y, k), r: lerp(f.r, b.r, sstep(0, .45, q)) };
    }
    if (f.t0 == null) return { x: Math.min(f.x, b.x), y: Math.max(f.y, b.y), r: lerp(f.r, b.r, sstep(.08, .45, T)) };
    const el = Math.max(0, (performance.now() - (f.t0 ?? performance.now())) / 1e3);
    const ec = Math.min(el, 3), ay = f.y + (f.vy || 0) * ec, ax = f.x + (f.vx || 0) * ec;
    const wy = H * .16, wx = W * .02;
    const smax = (a, c, w) => (a + c + Math.hypot(a - c, w)) / 2, smin = (a, c, w) => (a + c - Math.hypot(a - c, w)) / 2;
    if (f.dy == null) { f.dy = ay > b.y ? wy * wy / (4 * (ay - b.y)) : 0; f.dx = b.x > ax ? wx * wx / (4 * (b.x - ax)) : 0; }
    const g = sstep(1.3, 2.6, el);
    const y = ay + g * Math.max(0, (f.dy ? smax(ay - f.dy, b.y, wy) : Math.max(ay, b.y)) - ay);
    const x = ax - g * Math.max(0, ax - (f.dx ? smin(ax + f.dx, b.x, wx) : Math.min(ax, b.x)));
    return { x, y, r: lerp(f.r, b.r, sstep(.08, .45, T)) };
  }
  function moonAt(s) {
    const EVE = X.EVE || 8.4, NIGHT = X.NIGHT || EVE + 1.6, [s0, s1] = X.take?.moon || [EVE * .64, NIGHT], m = EASE.inOut(clamp((s - s0) / (s1 - s0))), r = moonR() * (1 + (X.take?.big || 0) * (1 - clamp(m / .6)) ** 2);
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

  const WIPE = { even: 1, top: 2, ground: 3, sun: 4, horizon: 5 };
  const wipe = () => { const k = X.take || {}, m = X.ground || X.drift ? 'ground' : k.reveal; return [WIPE[m] || 0, k.feather ?? 1.4]; };
  const wipeAt = sun => X.take?.reveal !== 'sun' || X.ground || X.drift ? [0, 0, 0] : [sun.x, sun.y, 1 / Math.max(1, Math.hypot(Math.max(sun.x, W - sun.x), Math.max(sun.y, H - sun.y)))];

  // spring field sleeps when pointer is outside the meadow and displacement/velocity decay below 1e-4
  function stepPush(dt) {
    const p = X.pointer, live = X.active && X.night > .2 && p.over, bx = box, cw = (bx[2] - bx[0]) / NX, ch = (bx[3] - bx[1]) / NY;
    const dx = p.x - last.x, dy = p.y - last.y;
    const vx = clamp(dx / Math.max(dt, 1) * 1000, -2400, 2400), moved = Math.hypot(dx, dy);
    last.x = p.x; last.y = p.y;
    const inMeadow = live && p.y > FT(p.x / W) * H - 60;
    if (inMeadow) pushAwake = true;
    if (!pushAwake) return;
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
          const dx2 = cx - p.x, dy2 = cy - p.y, g = Math.exp(-(dx2 * dx2) / 3600 - (dy2 * dy2) / 2800);
          if (g > .01) F = vx * .0016 * g * KS * .5 + Math.sign(dx2) * Math.exp(-(dx2 * dx2) / 2400 - (dy2 * dy2) / 2200) * 15;
        }
        const l = i > 0 ? push[k - 1] : push[k], r = i < NX - 1 ? push[k + 1] : push[k];
        pv[k] += (-KS * push[k] - CD * pv[k] + KC * (l + r - 2 * push[k]) + F) * h;
      }
      for (let k = 0; k < push.length; k++) push[k] = clamp(push[k] + pv[k] * h, -1.1, 1.1);
    }
    if (!inMeadow) {
      let maxAbs = 0;
      for (let k = 0; k < push.length; k++) {
        const a = Math.abs(push[k]), b = Math.abs(pv[k]);
        if (a > maxAbs) maxAbs = a;
        if (b > maxAbs) maxAbs = b;
      }
      if (maxAbs < 1e-4) {
        push.fill(0); pv.fill(0); pushAwake = false;
      }
    }
    gl.bindTexture(gl.TEXTURE_2D, ptex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NX, NY, gl.RED, gl.FLOAT, push);
  }
  function lean(x, y) {
    const i = clamp(Math.floor((x - box[0]) / (box[2] - box[0]) * NX), 0, NX - 1), j = clamp(Math.floor((y - box[1]) / (box[3] - box[1]) * NY), 0, NY - 1);
    const t = X.t / 1000, ph = x * .009;
    return push[j * NX + i] + num('wind', X.T) * (.065 * Math.sin(t * 1.05 + ph) + .03 * Math.sin(t * 2.3 + x * .023));
  }

  const loc = (prog, n) => { const L = prog.locs ??= {}; return n in L ? L[n] : (L[n] = gl.getUniformLocation(prog.p, n)); };
  const lerpC = (a, b, f) => [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
  const lin = h => { const v = typeof h === 'string' ? hex(h) : (h || [1, .9, .7]); return v.map(x => x ** 2.2); };

  function renderLand(X, T, sun, moon) {
    G.bind(landT); gl.disable(gl.BLEND);
    LAND.use().f('u_view', W, H).f('u_go', go()).f('u_mob', X.mobile ? 1 : 0)
      .f('u_hor', ...pick('hor', T)).f('u_glow', ...pick('glow', T)).f('u_fA', ...pick('fA', T)).f('u_fB', ...pick('fB', T))
      .f('u_rim', .62, .74, .92).f('u_gTip', ...pick('gTip', T))
      .f('u_pk3', ...pick('pk3', T)).f('u_pk2', ...pick('pk2', T)).f('u_flank', ...pick('flank', T)).f('u_hill', ...pick('hill', T))
      .f('u_mead', ...pick('mead', T)).f('u_house', ...pick('house', T)).f('u_roof', ...pick('roof', T)).f('u_win', ...pick('win', T))
      .f('u_mistC', ...pick('mistC', T)).f('u_bridge', ...pick('bridge', T)).f('u_wf', ...pick('wf', T))
      .f('u_sunCol', ...lerpC([1, .72, .34], [.97, .5, .2], sstep(.25, .58, T))).f('u_sunCore', ...lerpC([1, .96, .84], [1, .92, .72], sstep(.25, .58, T)))
      .f('u_sun', sun.x, sun.y, sun.r).f('u_moon', moon.x, moon.y, moon.r)
      .f('u_glowK', num('glowK', T)).f('u_sunA', X.sunFrom && !X.drift ? 1 : sstep(.03, .16, T))
      .f('u_rimK', sstep(.72, 1, T) * .32).f('u_lw', sstep(...(X.take?.winT ? X.take.winT.map(v => v + .02) : [.62, .8]), T))
      .f('u_lit', sstep(...(X.take?.winT || [.6, .78]), T)).f('u_lake', num('lake', T))
      .f('u_sunRim', Math.abs(R1(sun.x / W) * H - sun.y) < sun.r * 3.5 && num('glowK', T) > 0 ? 1 : 0);
    G.fullscreen();
    landDirty = false; landT_T = T; landT_m = moon.m;
  }

  function renderSky(X, T, t, s, sun, moon, tr, P = SKY) {
    G.bind(skyT); gl.disable(gl.BLEND);
    P.use().tex('u_land', 0, landT.t)
      .f('u_view', W, H).f('u_go', go()).f('u_time', X.reduced ? 0 : t).f('u_T', T).f('u_dith', X.dev).f('u_qual', quality.T.qual)
      .f('u_stitch', stitching(X) ? 1 : 0).f('u_cell', N.cell).f('u_wipe', ...(X.reduced ? [0, 0] : wipe())).f('u_wipeAt', ...wipeAt(sun))
      .f('u_dev', X.reduced ? Math.min(1, X.dev * 1.15) : X.dev).f('u_paper', ...PAPER).f('u_ft', X.reduced ? 0 : t)
      .f('u_top', ...pick('top', T)).f('u_mid', ...pick('mid', T)).f('u_hor', ...pick('hor', T)).f('u_glow', ...pick('glow', T)).f('u_glowK', num('glowK', T))
      .f('u_cLit', ...pick('cLit', T)).f('u_cDark', ...pick('cDark', T)).f('u_cloudA', num('cloudA', T))
      .f('u_stars', sstep(...(X.take?.starsT || [.6, .97]), T))
      .f('u_sun', sun.x, sun.y, sun.r).f('u_sunA', X.sunFrom && !X.drift ? 1 : sstep(.03, .16, T)).f('u_squash', 1 - .13 * sstep(.4, .6, T))
      .f('u_sunCol', ...lerpC([1, .72, .34], [.97, .5, .2], sstep(.25, .58, T))).f('u_sunCore', ...lerpC([1, .96, .84], [1, .92, .72], sstep(.25, .58, T)))
      .f('u_sunLow', clamp(1 - (R1(sun.x / W) * H - sun.y) / (sun.r * 5)))
      .f('u_moon', moon.x, moon.y, moon.r).f('u_moonA', sstep(0, .08, moon.m) * sstep(...(X.take?.moonT || [.55, .7]), T)).f('u_moonCol', ...lerpC([1, .84, .62], [.95, .94, .89], sstep(.1, .7, moon.m)))
      .f('u_rim', .62, .74, .92).f('u_rimK', sstep(.72, 1, T) * .32)
      .f('u_drift', drift).f('u_lw', sstep(...(X.take?.winT ? X.take.winT.map(v => v + .02) : [.62, .8]), T)).f('u_lit', sstep(...(X.take?.winT || [.6, .78]), T))
      .f('u_train', tr.x).f('u_tlen', tr.len).f('u_car', tr.car);
    skyUniforms(P, { W, H, T, s, t, X, sun, moon, pick, num });
    G.fullscreen();
  }

  function blitSky() {
    if (skyT.w === canvas.width && skyT.h === canvas.height) { G.copy(skyT); return; }
    gl.disable(gl.BLEND);
    BLIT.use().tex('u_src', 0, skyT.t);
    G.fullscreen();
  }

  function renderWater(X, T, t, moon, stitch) {
    const cw = canvas.width, ch = canvas.height, yW = LAY().Wl * H;
    const shoreMax = Math.max(FT(0), FT(.5), FT(1)) * H + 12;
    const yTop = Math.max(0, yW - H * .075), yBot = Math.min(H, shoreMax + 12);
    const sy0 = Math.max(0, Math.floor((H - yBot) * ch / H));
    const sy1 = Math.min(ch, Math.ceil((H - yTop) * ch / H));
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, sy0, cw, Math.max(0, sy1 - sy0));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    WATER.use().tex('u_sky', 0, skyT.t).tex('u_land', 1, landT.t)
      .f('u_view', W, H).f('u_mob', X.mobile ? 1 : 0).f('u_time', X.reduced ? 0 : t).f('u_dith', X.dev)
      .f('u_stitch', stitch ? 1 : 0).f('u_cell', N.cell).f('u_wipe', ...(X.reduced ? [0, 0] : wipe())).f('u_wipeAt', ...wipeAt(P.sunPx))
      .f('u_dev', X.reduced ? Math.min(1, X.dev * 1.15) : X.dev).f('u_paper', ...PAPER).f('u_ft', X.reduced ? 0 : t)
      .f('u_water', ...pick('water', T)).f('u_hor', ...pick('hor', T)).f('u_glow', ...pick('glow', T))
      .f('u_rim', .62, .74, .92).f('u_mistC', ...pick('mistC', T)).f('u_hill', ...pick('hill', T)).f('u_bridge', ...pick('bridge', T))
      .f('u_moon', moon.x, moon.y, moon.r).f('u_moonA', sstep(0, .08, moon.m) * sstep(...(X.take?.moonT || [.55, .7]), T)).f('u_moonCol', ...lerpC([1, .84, .62], [.95, .94, .89], sstep(.1, .7, moon.m)))
      .f('u_lake', num('lake', T)).f('u_lw', sstep(...(X.take?.winT ? X.take.winT.map(v => v + .02) : [.62, .8]), T))
      .f('u_rimK', sstep(.72, 1, T) * .32).f('u_glowK', num('glowK', T));
    G.fullscreen();
    gl.disable(gl.SCISSOR_TEST);
  }

  const LB = new Float32Array(48), LC = new Float32Array(36);
  const hasGard = () => fl.length > 0 && gtex && ((P?.fallen ?? 0) < 1 || lastS < maxFallEnd);
  let lastGardOp = '';

  function draw(X) {
    if (!mounted || !P) return;
    const T = X.T, t = X.t / 1000, s = X.s, sun = P.sunPx, moon = P.moonPx;
    if (!X.reduced) { stepPush(X.dt); drift += X.dt / 1000 * 5.5; }
    const tr = train();
    if (gDirty && gtex) { G.update(gtex, gc); gDirty = false; }
    const gardOp = s * (X.take?.fall || 1) > .04 ? '0' : '1';
    if (gardOp !== lastGardOp) { lastGardOp = gardOp; garden.style.opacity = gardOp; }
    quality.tick(X.dt, !quality.low || X.night >= 1);

    const landEps = quality.tier ? .012 : .006;
    const landStale = landDirty || Math.abs(T - landT_T) > landEps || (T === 1 && landT_T !== 1) || (T === 0 && landT_T !== 0) || Math.abs(moon.m - landT_m) > .015;
    if (landStale) {
      const mustSky = landDirty || T === 1 || T === 0;
      renderLand(X, T, sun, moon);
      if (mustSky) skyDirty = true;
    }

    const clr = X.clear?.length ? X.clear.map(g => (g.k ?? 1).toFixed(2)).join() : '';
    const due = X.t - skyAt >= (tr.on ? SKY_TRAIN_MS : SKY_MS) && (!X.reduced || clr !== skyC);
    const stitch = stitching(X);
    if (skyDirty || (Math.abs(s - skyS) > .003 && (!quality.tier || X.frame % 2 === 0)) || due || Wd.skyEvery) {
      skyDirty = false; skyS = s; skyAt = X.t; skyC = clr; skyDev = X.dev;
      renderSky(X, T, t, s, sun, moon, tr);
    }
    if (X.dt > 0) devV = lerp(devV, Math.abs(X.dev - devL) / (X.dt / 1000), .15);
    devL = X.dev;
    if (!stitch) {
      G.bind(null);
      blitSky();
      renderWater(X, T, t, moon, false);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      drawRest(X, T, t, s, sun, moon);
      return;
    }
    compT ??= G.target(canvas.width, canvas.height, { byte: true });
    G.bind(compT);
    blitSky();
    renderWater(X, T, t, moon, true);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    drawRest(X, T, t, s, sun, moon, true);
    G.bind(null); gl.disable(gl.BLEND);
    STITCH ||= G.program(G.FS_VS, STITCH_FS, { optional: true, ways: [['canvas', 0]] });
    STITCH.use().tex('u_src', 0, compT.t).f('u_view', W, H).f('u_size', canvas.width, canvas.height).f('u_cell', N.cell)
      .f('u_dev', skyDev).f('u_fw', clamp(devV * .16, .002, .03)).f('u_paper', ...PAPER);
    G.fullscreen();
    if (hasGard()) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gard(T);
    }
  }
  const stitching = X => !FOG && !X.reduced && X.dev < 1 && X.take?.reveal === 'stitch';
  let ALT = null, altSrc = null;

  function gard(T) {
    if (!gtex) return;
    GARD.use().tex('u_tex', 0, gtex).f('u_view', W, H).f('u_size', N.cols * N.cell, N.rows * N.cell).f('u_tint', ...lerpC([1, 1, 1], pick('fall', T), X.dev));
    G.fullscreen();
  }

  function drawRest(X, T, t, s, sun, moon, stitched = false) {
    const ls = X.lights ? X.lights().filter(l => l.k > .02).sort((a, b) => b.k - a.k).slice(0, 12) : [], c = N.cell;
    ls.forEach((l, i) => { LB.set([l.x * c, l.y * c, (l.r || 10) * c * .9, Math.min(1.2, l.k) * (X.mobile ? .2 : .32)], i * 4); LC.set(lin(l.tint), i * 3); });
    const nearObj = quality.low ? bladeMobile : bladeNear;
    const setGrassUniforms = () => {
      GRASS.use().f('u_wipe', ...(X.reduced ? [0, 0] : wipe())).f('u_wipeAt', ...wipeAt(sun)).f('u_view', W, H).f('u_time', t).f('u_ft', X.reduced ? 0 : t).f('u_dev', X.reduced ? Math.min(1, X.dev * 1.15) : X.dev).f('u_stitch', stitched ? 1 : 0).f('u_cell', N.cell).f('u_paper', ...PAPER).f('u_wind', X.reduced ? 0 : num('wind', T)).f('u_top', FT(.5) * H - 10).f('u_bot', H + 36)
        .tex('u_push', 0, ptex).f('u_box', ...box)
        .f('u_base', ...pick('gBase', T)).f('u_tip', ...pick('gTip', T)).f('u_trans', ...pick('gTrans', T)).f('u_seed', ...pick('gSeed', T)).f('u_wf', ...pick('wf', T)).f('u_fog', ...pick('fA', T))
        .f('u_transK', num('transK', T)).f('u_fogK', num('fogK', T)).f('u_rim', .55, .7, .9).f('u_rimK', sstep(.75, 1, T) * .45)
        .f('u_sunX', sun.x).f('u_moonX', moon.x);
      gl.uniform4fv(loc(GRASS, 'u_L'), LB); gl.uniform3fv(loc(GRASS, 'u_Lc'), LC); gl.uniform1i(loc(GRASS, 'u_nL'), ls.length);
    };
    const drawSlice = (a, b, obj) => {
      if (b <= a) return;
      gl.bindVertexArray(obj.vao); bindInst(a);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (obj.seg + 1) * 2, b - a);
    };
    const blades = (a, b) => {
      if (b <= a) return;
      drawSlice(a, Math.min(b, farSplit), bladeFar);
      drawSlice(Math.max(a, farSplit), b, nearObj);
      gl.bindVertexArray(null);
    };
    setGrassUniforms();
    if (stitched || !hasGard()) { blades(0, nBlades); return; }
    blades(0, split);
    gard(T);
    setGrassUniforms();
    blades(split, nBlades);
  }

  quality.on(T => { if (!mounted) return; size(); if (T.blades !== blades0) sow(); });

  gl.bindBuffer(gl.ARRAY_BUFFER, ibo); gl.bufferData(gl.ARRAY_BUFFER, STRIDE, gl.STATIC_DRAW);
  Object.assign(Wd, {
    canvas,
    settle: () => G.settle(), built: () => G.ready(), progress: () => G.progress(), parallel: G.par,
    mount(X, raw) {
      Wd.plants = prep(raw);
      PAPER = dayPaper ||= hex(paper());
      quality.base.world = fullDpr(); quality.reset();
      size(N.boxNow() || boxSize()); build(); lastS = X.s; mounted = true; push.fill(0); pv.fill(0); pushAwake = false;
      gl.bindTexture(gl.TEXTURE_2D, ptex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NX, NY, gl.RED, gl.FLOAT, push);
      last.x = X.pointer.x; last.y = X.pointer.y;
      garden.style.visibility = '';
    },
    unmount() {
      mounted = false; Wd.plants = []; fl = []; maxFallEnd = 0; P = null; cut.clear();
      garden.style.opacity = '';
      G.bind(null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      // mount() sizes them again
      landT?.free(); skyT?.free(); compT?.free(); landT = skyT = compT = null; canvas.width = canvas.height = 1;
    },
    resize() { if (mounted) { size(); build(); } },
    quality,
    update(T) { if (P && T === lastT && P.moonPx.m === moonAt(X.s).m) return P; lastT = T; return P = params(T); },
    paint(X) {
      if (!mounted) return;
      Wd.update(X.T);
      if (fl.length === 0) { P.fallen = 1; lastS = X.s * (X.take?.fall || 1); return; }
      const sn = X.s * (X.take?.fall || 1);
      // stop painting/uploading once all day flowers have fallen and clock is not reversing
      if (sn >= maxFallEnd && gardCleared && lastS >= maxFallEnd) { P.fallen = 1; lastS = sn; return; }
      const list = [], red = X.reduced, soft = !!X.take?.soft;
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
      lastS = sn; P.fallen = gone / fl.length;
      gardCleared = P.fallen >= 1;
    },
    draw,
    lean,
    ground: x => FT(x / W) * H,
    depth: y => clamp((y - FT(.5) * H) / (H - FT(.5) * H)),
    train: () => train(),
    sendTrain(u0 = .02) {
      if (import.meta.env.DEV || import.meta.env.PUBLIC_PREVIEW) {
        const c = (W + BU(H) * (X.mobile ? 4 : 6) * 5) / (X.mobile ? 30 : 52);
        tOff = X.t / 1000 - tFirst() - u0 * c;
        skyDirty = true;
      }
    },
    sun: () => P?.sunPx,
    nudge(x, y, k = 1, r = 60) {
      if (X.reduced) return;
      pushAwake = true;
      const cw = (box[2] - box[0]) / NX, ch = (box[3] - box[1]) / NY;
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        const cx = box[0] + (i + .5) * cw, cy = box[1] + (j + .5) * ch, dx = cx - x, dy = cy - y, d2 = dx * dx + dy * dy;
        if (d2 < 4 * r * r) pv[j * NX + i] += Math.sign(dx) * k * IMP * Math.exp(-d2 / (r * r));
      }
    },
    skyEvery: false,
    benchSky(n = 20, alt) {
      if (!P) return 0;
      if (landDirty) renderLand(X, X.T, P.sunPx, P.moonPx);
      if (alt && alt !== altSrc) { ALT = G.program(G.FS_VS, alt); altSrc = alt; }
      const px = new Uint8Array(4), a = performance.now();
      for (let i = 0; i < n; i++) { renderSky(X, X.T, X.t / 1000, X.s, P.sunPx, P.moonPx, train(), alt ? ALT : SKY); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
      skyDirty = true;
      G.bind(null);
      return +((performance.now() - a) / n).toFixed(2);
    },
    benchLand(n = 20) {
      if (!P) return 0;
      const px = new Uint8Array(4), a = performance.now();
      for (let i = 0; i < n; i++) { renderLand(X, X.T, P.sunPx, P.moonPx); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
      landDirty = true;
      G.bind(null);
      return +((performance.now() - a) / n).toFixed(2);
    },
    benchWater(n = 20) {
      if (!P) return 0;
      if (landDirty) renderLand(X, X.T, P.sunPx, P.moonPx);
      if (skyDirty) renderSky(X, X.T, X.t / 1000, X.s, P.sunPx, P.moonPx, train());
      const px = new Uint8Array(4), a = performance.now();
      G.bind(null);
      for (let i = 0; i < n; i++) { renderWater(X, X.T, X.t / 1000, P.moonPx, false); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
      return +((performance.now() - a) / n).toFixed(2);
    },
    pushMax: () => Math.max(...push.map(Math.abs)),
    remove() { G.free(); landT?.free(); skyT?.free(); compT?.free(); canvas.remove(); },
  });
  return Wd;
}
