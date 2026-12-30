// night · the light. One WebGL2 canvas over the pixel night (z 40, under the type), laid onto it with its own alpha:
// light is added in a half-float scene and leaves the alpha alone; the flowers' bodies are painted over with theirs
// (body()), so they hide what's behind them. bloomed, and sent out premultiplied: where nothing is lit or standing the
// night (or the day) below shows through untouched. css px in the hero's own space (the
// canvas rides the page with the other layers). begin(), draw, end().
import { createGL } from './gl.js';
import * as SH from './shaders.js';
import { quality } from './quality.js';

// the blooms (blooms.js), cut out with see-through edges. the first ones of the night come first
export const BLOOMS = ['bloom-lotus', 'bloom-peony', 'bloom-iris', 'bloom-lily-glow', 'bloom-bud', 'bloom-cup', 'bloom-lily-xray', 'bloom-flower-blue', 'bloom-lily-prism', 'bloom-flower-cobalt', 'bloom-lilies-blue'];

export const SOLID = 32;

export function createLight(N) {
  const hero = document.querySelector('.hero');
  const boxSize = () => ({ w: hero?.clientWidth || innerWidth, h: hero?.clientHeight || innerHeight });
  const canvas = document.createElement('canvas');
  canvas.className = 'nt-layer nt5-gl'; canvas.style.zIndex = 40; canvas.style.mixBlendMode = 'normal'; canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const G = createGL(canvas, { bloom: true, alpha: true, premultipliedAlpha: true });
  if (!G) throw new Error('[night] needs WebGL2');
  const gl = G.gl;
  const prog = fs => {
    const P = G.program(SH.QUAD_VS, fs, { ways: [['half', 'light']] }), mats = new Map();
    P.m2 = function (n, m) { if (!mats.has(n)) mats.set(n, gl.getUniformLocation(P.p, n)); gl.uniformMatrix2fv(mats.get(n), false, m); return this; };
    return P;
  };
  const PR = { glow: prog(SH.GLOW_FS), out: G.program(G.FS_VS, SH.OUT_FS, { ways: [['canvas', 0]] }) };
  const ID = new Float32Array([1, 0, 0, 1]);
  // the guests and the falling stars: compiled lazily so they never compete with SKY_FS during startup. on first use,
  // or ahead of it through warm()
  const later = (n, vs = SH.QUAD_VS, first = null) => {
    let P = null, ok = null;
    const make = () => {
      if (P) return;
      P = G.program(vs, SH[n], { optional: true });
      const mats = new Map();
      P.m2 = function (k, m) { if (!mats.has(k)) mats.set(k, gl.getUniformLocation(P.p, k)); gl.uniformMatrix2fv(mats.get(k), false, m); return this; };
    };
    const get = () => {
      if (ok === null) {
        try { make(); P.check(); ok = true; } catch (e) { console.warn(e.message); ok = false; }
      }
      return ok ? P : false;
    };
    // ahead of use: compile in the background, and once the driver is done, draw it once into a 1 x 1 target (some
    // only finish a shader on its first draw). never through place(), which would mark the frame as lit
    get.warm = () => {
      if (P || ok !== null) return;
      try { make(); } catch (e) { console.warn(e.message); ok = false; return; }
      const t0 = performance.now(), poll = () => {
        if (gl.isContextLost() || !canvas.isConnected) return;
        if (!P.done() && performance.now() - t0 < 1500) return setTimeout(poll, 16);
        if (!get()) return;
        const T = G.target(1, 1);
        G.bind(T); gl.enable(gl.BLEND); lightBlend();
        P.use().f('u_view', 1, 1).f('u_c', 0, 0).m2('u_m', ID).f('u_box', 0, 0, 1, 1); if (first) first(); else G.quad();
        G.bind(null); T.free(); gl.flush();
      };
      setTimeout(poll, G.par ? 16 : 100);
    };
    return get;
  };
  // the falling stars' instances: three vec4 each, refilled per draw (a few dozen stars, a couple of KB)
  let fallVao = null, fallBuf = null;
  const instances = data => {
    if (!fallVao) {
      fallVao = gl.createVertexArray(); fallBuf = gl.createBuffer();
      gl.bindVertexArray(fallVao); gl.bindBuffer(gl.ARRAY_BUFFER, fallBuf);
      for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); }
    }
    gl.bindVertexArray(fallVao); gl.bindBuffer(gl.ARRAY_BUFFER, fallBuf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  };
  // (its first draw goes through the instanced layout too, so a driver builds that pipeline ahead of the first star)
  const firstFall = () => { instances(new Float32Array(12)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1); };
  const LATER = { LUX_FS: later('LUX_FS'), FALL_FS: later('FALL_FS', SH.FALL_VS, firstFall), GLINT_FS: later('GLINT_FS') };
  const lux = LATER.LUX_FS;
  const HOLE0 = [0, 0, 0, 0];

  // ---- the photographs: fetched only when the night starts (a day visit never spends data on them), and
  // uploaded with mips. until one arrives its flowers grow without a bloom; a missing one just never blooms
  const IM = {};
  for (const n of BLOOMS) IM[n] = { tex: null, at: 0 };
  let loading = null;
  // where a picture is solid, on a coarse grid: a tap has to land on a petal, not on the empty corner beside it
  let solidCv = null, solidCtx = null;
  const solid = im => {
    if (!solidCv) {
      solidCv = document.createElement('canvas'); solidCv.width = solidCv.height = SOLID;
      solidCtx = solidCv.getContext('2d', { willReadFrequently: true });
    }
    solidCtx.clearRect(0, 0, SOLID, SOLID);
    solidCtx.drawImage(im, 0, 0, SOLID, SOLID);
    const data = solidCtx.getImageData(0, 0, SOLID, SOLID).data, out = new Uint8Array(SOLID * SOLID);
    for (let i = 0; i < out.length; i++) out[i] = data[i * 4 + 3];
    return out;
  };
  // stagger bloom fetches: first 4 immediately, remaining 7 in a second idle wave
  const fetchOne = n => new Promise(res => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => im.decode().catch(() => {}).then(() => { IM[n].tex = G.texture(im); IM[n].solid = solid(im); IM[n].w = im.naturalWidth; IM[n].h = im.naturalHeight; IM[n].at = performance.now(); res(); });
    // a phone or a 1x screen never draws a bloom wider than the -s files, so it fetches those (avif, then webp)
    const small = boxSize().w <= 640 || devicePixelRatio <= 1;
    const urls = (small ? ['-s.avif', '-s.webp', '.webp'] : ['.webp']).map(e => `/assets/night/${n}${e}`);
    im.fetchPriority = 'low';
    im.onerror = () => { if (urls.length) im.src = urls.shift(); else { console.warn('[night] missing', n); res(); } };
    im.src = urls.shift();
  });
  const load = () => loading ||= (() => {
    const first = Promise.all(BLOOMS.slice(0, 4).map(fetchOne));
    first.then(() => setTimeout(() => {
      const rest = () => BLOOMS.slice(4).forEach(fetchOne);
      if (window.requestIdleCallback) window.requestIdleCallback(rest, { timeout: 1200 });
      else rest();
    }, 400));
    return first;
  })();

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
    const bq = T.qual === 0;
    G.bloomSize(bq ? Math.round(cw * .5) : cw, bq ? Math.round(ch * .5) : ch, bq ? 4 : Math.max(3, 6 - T.bloom));
  }
  // sized when the night starts or on first light draw, so a night built ahead holds no big targets
  quality.on(T => { if (sceneT) size(T); });

  // R(rot) · diag(sx, sy), column-major
  const M = new Float32Array(4);
  const aff = (rot, sx, sy) => { const c = Math.cos(rot), s = Math.sin(rot); M[0] = c * sx; M[1] = s * sx; M[2] = -s * sy; M[3] = c * sy; return M; };
  // nothing lit this frame: no scene pass, no bloom, no output pass. the target is bound on the first light drawn
  // shown: the canvas starts visible, so the first frame with nothing lit hides it
  let lit = false, shown = true;
  const lightBlend = () => gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
  const open = () => {
    if (lit) return; lit = true;
    if (!sceneT) size();
    G.bind(sceneT); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); lightBlend();
  };
  const place = (P, x, y, m, box) => { open(); return P.f('u_view', W, H).f('u_c', x, y).m2('u_m', m).f('u_box', ...box); };
  const U = [-1, -1, 1, 1], SB = new Float32Array(16), SK = new Float32Array(4);
  let ULoc = null;

  const L = {
    canvas, gl, G, img: n => IM[n], size, load,
    // every program built and drawn once (a promise), and whether they're built yet (never waits)
    settle: () => G.settle(), built: () => G.ready(),
    // every picture in (it starts them loading if they haven't yet)
    get ready() { return load(); },
    get W() { return W; }, get H() { return H; }, get dpr() { return dpr; },
    begin() { lit = false; },
    // bk: how much bloom; fade: the whole light, 0 … 1; shade: up to four [x0, y0, x1, y1, k] boxes (css px) the light
    // keeps off, by k, with a soft edge, so the buttons never sit in a glare
    end({ bk = .9, fade = 1, thresh = .45, knee = .25, shade = [] } = {}) {
      // a dark frame has nothing in it: the canvas is hidden rather than blended over the page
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
      gl.enable(gl.BLEND); lightBlend();
    },
    // nothing lit: the canvas goes clear
    clear() { if (!canvas.width || !canvas.height) return; G.bind(null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); },

    // what fn draws is solid: painted over what's there by its own alpha (premultiplied), not added to it
    body(fn) { open(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); fn(place); gl.enable(gl.BLEND); lightBlend(); },
    // the same for a program of one's own that only adds light
    light(fn) { open(); fn(place); },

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
        .f('u_ring', ...(o.ring || [0, 0, 1])).f('u_lean', o.lean || 0).f('u_beat', o.beat?.[0] || 0, o.beat?.[1] || 0).f('u_openH', o.openH ?? o.open)
        .f('u_qual', quality.T.qual);
      G.quad();
    },
    // falling stars: data holds 12 floats a star (FALL_VS says which), all on one way. T: the second they're seen at;
    // cut: none that would appear after it; dir, bend: the way; ridge: 33 skyline heights across the sky (px); moon
    // [x, y, r]; hole: a box [x0, y0, x1, y1] (px) they dim inside, by holeK
    falls(data, { T, cut = 1e9, k = 1, dir, bend, ridge, moon = [-999, -999, 1], hole = HOLE0, holeK = 0 }) {
      const n = data.length / 12;
      if (k <= .001 || !n) return;
      const P = LATER.FALL_FS(); if (!P) return;
      open(); P.use().f('u_view', W, H).f('u_dpr', dpr).f('u_T', T).f('u_cut', cut).f('u_k', k).f('u_dir', ...dir).f('u_bend', bend)
        .f('u_moon', ...moon).f('u_hole', ...hole).f('u_holeK', holeK);
      gl.uniform1fv(P.ridge ??= gl.getUniformLocation(P.p, 'u_ridge'), ridge);
      instances(data);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    },
    // the glint on the river under x, between the water's far edge (yw) and the bank (shore); w: its half-width
    glint(x, { yw, shore, w, k, time }) {
      if (k <= .002 || shore - yw < 4) return;
      const P = LATER.GLINT_FS(); if (!P) return;
      place(P.use(), 0, 0, ID, [x - w * 4, yw, x + w * 4, shore]);
      P.f('u_dpr', dpr).f('u_time', time).f('u_k', k).f('u_x', x).f('u_yw', yw).f('u_shore', shore).f('u_w', w);
      G.quad();
    },
    warmFall() { LATER.LUX_FS.warm(); LATER.FALL_FS.warm(); LATER.GLINT_FS.warm(); },
    aff,
    // the targets and the canvas's own store, until size() makes them again
    free() { G.free(); sceneT?.free(); sceneT = null; canvas.width = canvas.height = 1; },
    remove() { G.free(); sceneT?.free(); canvas.remove(); },
  };
  return L;
}
