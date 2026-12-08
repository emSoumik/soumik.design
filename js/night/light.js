// night · the light. One WebGL2 canvas over the pixel night (z 40, under the type), screened onto it:
// everything drawn here is light added onto black in a half-float scene, bloomed, and sent out opaque on black, so
// where nothing is lit the night (or the day) below shows through untouched. css px in the hero's own space (the
// canvas rides the page with the other layers). begin(), draw, end().
import { createGL } from './gl.js';
import * as SH from './shaders.js';
import { quality } from './quality.js';

// the moodboard, cut out on black (public/assets/night), as webp sized to the largest they're drawn at dpr 2 (the full-size
// pngs are in lum/png). a: where the bloom's heart sits in the picture; fade: how much of the bottom the stem lets go
// over. aspect and avg (each one's average light, linear, for the haze behind it) were measured off the pngs, so a
// flower can grow its stem and bud before its picture arrives
export const IMGS = {
  'lily-glow': { a: [.52, .5], fade: .14, aspect: .9632, avg: [.94, .682, 1] },
  'lily-prism': { a: [.5, .44], fade: .1, aspect: 1.0435, avg: [1, .875, .619] },
  'lily-xray': { a: [.5, .5], fade: .06, aspect: 1.2093, avg: [.601, .778, 1] },
  'flower-blue': { a: [.5, .17], fade: .08, aspect: .4892, avg: [.136, .516, 1] },
  'flower-cobalt': { a: [.5, .11], fade: .1, aspect: .4138, avg: [.004, .282, 1] },
  'lilies-blue': { a: [.5, .38], fade: .08, aspect: .675, avg: [.081, .467, 1] },
};
// the night's first two flowers come first
const ORDER = ['lilies-blue', 'flower-blue', 'flower-cobalt', 'lily-xray', 'lily-glow', 'lily-prism'];

export function createLight(N) {
  const hero = document.querySelector('.hero');
  const boxSize = () => ({ w: hero?.clientWidth || innerWidth, h: hero?.clientHeight || innerHeight });
  const canvas = document.createElement('canvas');
  canvas.className = 'nt-layer nt5-gl'; canvas.style.zIndex = 40; canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const G = createGL(canvas, { bloom: true });
  if (!G) throw new Error('[night] needs WebGL2');
  const gl = G.gl;
  const prog = fs => {
    const P = G.program(SH.QUAD_VS, fs, { ways: [['half', 'add']] }), mats = new Map();
    P.m2 = function (n, m) { if (!mats.has(n)) mats.set(n, gl.getUniformLocation(P.p, n)); gl.uniformMatrix2fv(mats.get(n), false, m); return this; };
    return P;
  };
  const PR = { sprite: prog(SH.SPRITE_FS), glow: prog(SH.GLOW_FS), star: prog(SH.STAR_FS), stem: prog(SH.STEM_FS), out: G.program(G.FS_VS, SH.OUT_FS, { ways: [['canvas', 0]] }) };
  const ID = new Float32Array([1, 0, 0, 1]);
  // the guests and the sky's rare lights (meteors, the comet): compiled lazily on first use so they never compete with
  // SKY_FS during startup
  const later = n => {
    let P = null, ok = null;
    return () => {
      if (ok === null) {
        try {
          P = G.program(SH.QUAD_VS, SH[n], { optional: true });
          const mats = new Map();
          P.m2 = function (k, m) { if (!mats.has(k)) mats.set(k, gl.getUniformLocation(P.p, k)); gl.uniformMatrix2fv(mats.get(k), false, m); return this; };
          P.check();
          ok = true;
        } catch (e) { console.warn(e.message); ok = false; }
      }
      return ok ? P : false;
    };
  };
  const LATER = { LUX_FS: later('LUX_FS'), STREAK_FS: later('STREAK_FS'), METEOR_FS: later('METEOR_FS'), COMET_FS: later('COMET_FS') };
  const lux = LATER.LUX_FS;
  const HOLE0 = [0, 0, 0, 0];
  const sky = n => LATER[n]();

  // ---- the photographs: fetched only when the night starts (a day visit never spends data on them), and
  // uploaded with mips. until one arrives its flowers grow without a bloom; a missing one just never blooms
  const IM = {};
  for (const n in IMGS) IM[n] = { tex: null, at: 0, ...IMGS[n] };
  let loading = null;
  const load = () => loading ||= Promise.all(ORDER.map(n => new Promise(res => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => im.decode().catch(() => {}).then(() => { IM[n].tex = G.texture(im); IM[n].at = performance.now(); res(); });
    im.onerror = () => { console.warn('[night] missing', n); res(); };
    im.src = `/assets/night/${n}.webp`;
  })));

  // the governor may draw the light below the screen's own density; the bloom chain stays sized from the full one, so
  // the halo keeps its reach (the governor's last rung drops its widest level)
  let W = 0, H = 0, dpr = 1, sceneT = null;
  function size() {
    const b = boxSize();
    if (!b.w || !b.h) return;
    W = b.w; H = b.h;
    const full = quality.base.light = Math.min(devicePixelRatio || 1, 2), T = quality.T;
    dpr = Math.min(full, T.light);
    const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (canvas.width !== cw || canvas.height !== ch || !sceneT) {
      canvas.width = cw; canvas.height = ch;
      sceneT?.free(); sceneT = G.target(cw, ch);
    }
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    G.bloomSize(Math.round(W * full), Math.round(H * full), 6 - T.bloom);
  }
  // sized when the night starts or on first light draw, so a night built ahead holds no big targets
  quality.on(T => { if (sceneT) size(T); });

  // R(rot) · diag(sx, sy), column-major
  const M = new Float32Array(4);
  const aff = (rot, sx, sy) => { const c = Math.cos(rot), s = Math.sin(rot); M[0] = c * sx; M[1] = s * sx; M[2] = -s * sy; M[3] = c * sy; return M; };
  // nothing lit this frame: no scene pass, no bloom, no output pass. the target is bound on the first light drawn
  // shown: the canvas starts visible, so the first frame with nothing lit hides it
  let lit = false, shown = true;
  const open = () => {
    if (lit) return; lit = true;
    if (!sceneT) size();
    G.bind(sceneT); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  };
  const place = (P, x, y, m, box) => { open(); return P.f('u_view', W, H).f('u_c', x, y).m2('u_m', m).f('u_box', ...box); };
  const U = [-1, -1, 1, 1], SB = new Float32Array(16), SK = new Float32Array(4);
  let ULoc = null;

  const L = {
    canvas, gl, img: n => IM[n], size, load,
    // every program built and drawn once (a promise), and whether they're built yet (never waits)
    settle: () => G.settle(), built: () => G.ready(),
    // every picture in (it starts them loading if they haven't yet)
    get ready() { return load(); },
    get W() { return W; }, get H() { return H; },
    begin() { lit = false; },
    // bk: how much bloom; fade: the whole light, 0 … 1; shade: up to four [x0, y0, x1, y1, k] boxes (css px) the light
    // keeps off, by k, with a soft edge, so the buttons never sit in a glare
    end({ bk = .9, fade = 1, thresh = .45, knee = .25, shade = [] } = {}) {
      // a dark frame screens to nothing: the canvas is hidden rather than blended over the page
      if (!lit) { if (shown) { shown = false; L.clear(); canvas.style.visibility = 'hidden'; } return; }
      if (!shown) { shown = true; canvas.style.visibility = ''; }
      const bloom = G.bloom(sceneT, { thresh, knee });
      G.bind(null); gl.disable(gl.BLEND);
      SB.fill(0); SK.fill(0);
      shade.slice(0, 4).forEach(([x0, y0, x1, y1, k], i) => { SB.set([x0 * dpr, (H - y1) * dpr, x1 * dpr, (H - y0) * dpr], i * 4); SK[i] = k; });
      PR.out.use().tex('u_scene', 0, sceneT.t).tex('u_bloom', 1, bloom.t).f('u_bk', bk).f('u_fade', fade);
      ULoc ??= ['u_shade', 'u_shadeK', 'u_dpr'].map(n => gl.getUniformLocation(PR.out.p, n));
      gl.uniform4fv(ULoc[0], SB); gl.uniform4fv(ULoc[1], SK); gl.uniform1f(ULoc[2], dpr);
      G.fullscreen();
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    },
    // nothing lit: the canvas goes black, which screens to nothing
    clear() { if (!canvas.width || !canvas.height) return; G.bind(null); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); },

    // a photograph h px tall with its anchor (default: the bloom's heart) at x, y
    // hold: deep colour eased under this (0: off); hot: the brightest parts lifted; core: a lift round the picture's
    // heart (im.a), hr its radius in picture heights
    sprite(name, x, y, w, h, { rot = 0, flip = 1, gain = 1, lod = 0, amt = 0, tint = [1, 1, 1], a, reveal = 1, edge = 0, edgeCol = [1, 1, 1], cut = 0, hold = 0, hot = 0, core = 0, hr = .15 } = {}) {
      const im = IM[name]; if (!im?.tex || gain <= .001 || reveal <= 0) return;
      // a picture that arrives while its flower is already out fades in rather than popping
      gain *= Math.min(1, (performance.now() - im.at) / 400);
      const [ax, ay] = a || im.a;
      place(PR.sprite.use(), x, y, aff(rot, w * flip, h), [-ax, -ay, 1 - ax, 1 - ay]);
      PR.sprite.tex('u_tex', 0, im.tex).f('u_amt', amt).f('u_tint', ...tint).f('u_gain', gain).f('u_lod', lod).f('u_fade', im.fade)
        .f('u_reveal', reveal).f('u_edge', edge).f('u_edgeCol', ...edgeCol).f('u_cut', cut)
        .f('u_hold', hold).f('u_hot', hot).f('u_core', core).f('u_hr', hr).f('u_aspect', im.aspect).f('u_heart', ...im.a);
      G.quad();
    },
    glow(x, y, r, col, { core = 0, halo = 1, k = 1, sx = 1, rot = 0 } = {}) {
      if (k <= .001 || r <= 0) return;
      place(PR.glow.use(), x, y, aff(rot, r * sx, r), U).f('u_col', ...col).f('u_core', core).f('u_halo', halo).f('u_k', k);
      G.quad();
    },
    star(x, y, r, col, { k = 1, rot = 0 } = {}) {
      if (k <= .001) return;
      place(PR.star.use(), x, y, aff(rot, r, r), U).f('u_col', ...col).f('u_k', k);
      G.quad();
    },
    // a stem of light from a (the foot) through b to c. w: core width px; rev: how much of it has grown
    stem(a, b, c, { w = 1.6, k = 1, rev = 1, front = 0, col = [1, 1, 1], hot = [1, 1, 1], time = 0, tail = 0 } = {}) {
      if (k <= .001 || rev <= 0) return;
      const pad = w * 22;
      const box = [Math.min(a[0], b[0], c[0]) - pad, Math.min(a[1], b[1], c[1]) - pad, Math.max(a[0], b[0], c[0]) + pad, Math.max(a[1], b[1], c[1]) + pad];
      const P = PR.stem.use(); place(P, 0, 0, ID, box);
      P.f('u_p0', ...a).f('u_p1', ...b).f('u_p2', ...c).f('u_w', w).f('u_k', k).f('u_rev', rev).f('u_front', front).f('u_time', time).f('u_tail', tail).f('u_col', ...col).f('u_hot', ...hot);
      G.quad();
    },
    // a butterfly of light: r is half its box (px), rot turns it (0: head up). o: the species and its pose
    lux(x, y, r, o) {
      const P = lux(); if (!P || o.k <= .001) return;
      place(P.use(), x, y, aff(o.rot || 0, r, r), U);
      P.f('u_time', o.time).f('u_seed', o.seed).f('u_open', o.open).f('u_k', o.k).f('u_flare', o.flare || 0).f('u_grow', o.grow ?? 1)
        .f('u_disp', o.disp).f('u_lobe', o.lobe).f('u_rays', o.rays).f('u_streak', o.streak).f('u_reach', o.reach || .72)
        .f('u_tint', ...o.tint).f('u_fore', ...o.fore).f('u_hind', ...o.hind)
        .f('u_ring', ...(o.ring || [0, 0, 1])).f('u_lean', o.lean || 0).f('u_openH', o.openH ?? o.open);
      G.quad();
    },
    // a meteor from its tail a to its head b (px). w: core width; head: how bright the head burns; hole: a box
    // [x0, y0, x1, y1] (px) it dims inside, by holeK
    streak(a, b, { w = 1, k = 1, head = 1, col = [.4, .6, 1], hot = [.9, .95, 1], hole = HOLE0, holeK = 0 } = {}) {
      const P = sky('STREAK_FS'), dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
      if (!P || k <= .001 || len < .5) return;
      const pad = w * 14;
      place(P.use(), a[0], a[1], aff(Math.atan2(dy, dx), 1, 1), [-pad, -pad, len + pad, pad]);
      P.f('u_len', len).f('u_w', w).f('u_k', k).f('u_head', head).f('u_col', ...col).f('u_hot', ...hot).f('u_hole', ...hole).f('u_holeK', holeK);
      G.quad();
    },
    // a shooting star on an arc a → b → c (px), burning from t0 (its tail) to t1 (its head) along it
    meteor(a, b, c, { t0 = 0, t1 = 1, w = .8, k = 1, head = .5, col = [.3, .5, 1], hot = [.9, .95, 1], hole = HOLE0, holeK = 0 } = {}) {
      const P = sky('METEOR_FS'); if (!P || k <= .001 || t1 - t0 < .002) return;
      const pad = w * 10 + 6;
      const box = [Math.min(a[0], b[0], c[0]) - pad, Math.min(a[1], b[1], c[1]) - pad, Math.max(a[0], b[0], c[0]) + pad, Math.max(a[1], b[1], c[1]) + pad];
      box[0] = Math.max(box[0], -8); box[1] = Math.max(box[1], -8); box[2] = Math.min(box[2], W + 8); box[3] = Math.min(box[3], H + 8);
      if (box[2] <= box[0] || box[3] <= box[1]) return;
      place(P.use(), 0, 0, ID, box);
      P.f('u_p0', ...a).f('u_p1', ...b).f('u_p2', ...c).f('u_t0', t0).f('u_t1', t1).f('u_w', w).f('u_k', k).f('u_head', head).f('u_col', ...col).f('u_hot', ...hot).f('u_hole', ...hole).f('u_holeK', holeK);
      G.quad();
    },
    // the comet's tail from its head a through b to c (px). wh, wt: half its width at the head and at the end;
    // side: which side of the curve carries the heavier dust; clip: above this y (px) it dims, to keep off the top bar;
    // hole, holeK: as for streak()
    comet(a, b, c, { wh = 3, wt = 80, core = 1.2, k = 1, time = 0, spark = 1, side = 1, clip = -1e4, hole = HOLE0, holeK = 0 } = {}) {
      const P = sky('COMET_FS'); if (!P || k <= .001) return;
      const pad = wt * 1.7 + 12;
      const box = [Math.min(a[0], b[0], c[0]) - pad, Math.min(a[1], b[1], c[1]) - pad, Math.max(a[0], b[0], c[0]) + pad, Math.max(a[1], b[1], c[1]) + pad];
      box[0] = Math.max(box[0], -8); box[1] = Math.max(box[1], -8); box[2] = Math.min(box[2], W + 8); box[3] = Math.min(box[3], H + 8);
      if (box[2] <= box[0] || box[3] <= box[1]) return;
      place(P.use(), 0, 0, ID, box);
      P.f('u_p0', ...a).f('u_p1', ...b).f('u_p2', ...c).f('u_wh', wh).f('u_wt', wt).f('u_core', core).f('u_k', k).f('u_time', time).f('u_spark', spark).f('u_side', side).f('u_clip', clip).f('u_hole', ...hole).f('u_holeK', holeK);
      G.quad();
    },
    aff,
    remove() { G.free(); sceneT?.free(); canvas.remove(); },
  };
  return L;
}
