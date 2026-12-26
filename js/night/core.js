// night mode · the engine: the clock, the low-res layers, the toggle, day ↔ night. Loaded lazily by js/main.js
// through index.js.
//
// Everything at night is drawn on low-res canvases where 1 unit = 1 garden cell (4.5 css px on a desk, 3.4 on a
// phone) and scaled up with crisp edges, so the night is stitched on the same grid as the flowers.
//
// World coordinates are in cells. y = 0 is the top of the hero at rest, y = N.rows its bottom; the sky is negative y.
// N.cam.y is how far the camera has risen, in cells: a thing at world y shows at screen y = worldY + N.cam.y * k,
// where k is its parallax (1 = moves with the hero, 0 = pinned to the screen).
//
// The flow, run by index.js:
//   toggle → N.begin() captures the flowers off the garden canvas and hides it → variant.enter(plants)
//   toggle → variant.exit() (must bring the camera home) → N.backToDay() restitches the flowers and shows the garden

import { feel } from '../feel.js';

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const now = () => performance.now();
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// a css cubic-bezier as a function of progress
export function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = t => ((ax * t + bx) * t + cx) * t, Y = t => ((ay * t + by) * t + cy) * t, dX = t => (3 * ax * t + 2 * bx) * t + cx;
  return x => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) { const e = X(t) - x, d = dX(t); if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break; t -= e / d; }
    return Y(clamp(t));
  };
}
export const EASE = {
  linear: t => t,
  in: t => t * t * t,
  out: t => 1 - (1 - t) ** 3,
  inOut: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2,
  cine: bezier(.65, 0, .18, 1),     // a crane shot: a slow lift-off, then a long glide in
  back: bezier(.3, 1.4, .5, 1),
};

// ---- colour ------------------------------------------------------------------------------------------------------
export const PAL = {
  deep: '#080b22', night: '#0d1236', navy: '#141a46', indigo: '#232a66', dusk: '#3d3f84', violet: '#6e5592',
  cream: '#f6efd2', moon: '#f8f1cf', moonShade: '#d9cfa8', moonDark: '#b4a983', star: '#fff6d8', starDim: '#8f93c4',
  gold: '#ffd23f', pink: '#f594b8', blue: '#4baff8', orange: '#ff8a3d', mint: '#9cf0c2', firefly: '#e9ff8a', ink: '#05060f',
};
// white paper through a sunset to the bottom of the night ramp
export const DUSK = ['#ffffff', '#fff4e4', '#ffe3c4', '#fcc9a4', '#f2a98f', '#d98a92', '#b07399', '#7d6198', '#54508f'];
// horizon to zenith
export const NIGHT = ['#54508f', '#3d3f84', '#2d3577', '#232a66', '#1a2156', '#141a46', '#0f1439', '#0b0f2c', '#080b22', '#06081a'];
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
export const u32 = h => { const [r, g, b] = rgb(h); return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; };
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
// 4×4 ordered dither: dith(x, y, f) is true on about f of the pixels, in the classic crosshatch
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
export const dith = (x, y, f) => BAYER[((y & 3) << 2) | (x & 3)] < f;

// ---- tiny sprites ------------------------------------------------------------------------------------------------
// rows of characters, '.' is empty, every other character looks itself up in pal
export function sprite(ctx, rows, pal, x, y, { scale = 1, flip = false } = {}) {
  const w = rows[0].length;
  rows.forEach((row, r) => { for (let c = 0; c < row.length; c++) {
    const k = row[c]; if (k === '.' || !pal[k]) continue;
    ctx.fillStyle = pal[k];
    ctx.fillRect(Math.round(x + (flip ? w - 1 - c : c) * scale), Math.round(y + r * scale), scale, scale);
  } });
}
// the garden's own twinkle, frame by frame
export const SPARK = [['X'], ['.X.', 'XXX', '.X.'], ['..X..', '..X..', 'XX.XX', '..X..', '..X..'], ['.X.', 'XXX', '.X.'], ['X']];
export function spark(ctx, x, y, frame, col) {
  const sh = SPARK[clamp(frame | 0, 0, SPARK.length - 1)], o = sh.length >> 1;
  ctx.fillStyle = col;
  sh.forEach((row, r) => { for (let c = 0; c < row.length; c++) if (row[c] === 'X') ctx.fillRect(Math.round(x) + c - o, Math.round(y) + r - o, 1, 1); });
}

// a pixel moon on its own little canvas, lit from the upper right, with craters and an optional dithered glow
export function moonSprite(r, { glow = 3, seed = 4, lit = PAL.moon, shade = PAL.moonShade, dark = PAL.moonDark, halo = 'rgba(246,239,210,.22)' } = {}) {
  const size = 2 * (r + glow) + 1, c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d'), cx = r + glow, rnd = mulberry(seed);
  const craters = Array.from({ length: Math.max(2, Math.round(r / 3)) }, () => {
    const a = rnd() * 6.28, d = rnd() * r * .6;
    return { x: cx + Math.cos(a) * d, y: cx + Math.sin(a) * d, r: 1 + rnd() * r * .18 };
  });
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const d = Math.hypot(i - cx, j - cx);
    if (d <= r + .3) {
      const l = ((i - cx) * .6 - (j - cx) * .8) / r;
      let col = l < -.6 ? dark : l < -.3 ? (dith(i, j, (-.3 - l) / .3) ? dark : shade) : l < 0 ? (dith(i, j, -l / .3) ? shade : lit) : lit;
      for (const k of craters) { const e = Math.hypot(i - k.x, j - k.y); if (e <= k.r) col = e > k.r - 1 && (i - k.x) - (j - k.y) > 0 ? lit : shade; }
      x.fillStyle = col; x.fillRect(i, j, 1, 1);
    } else if (d <= r + glow && dith(i, j, (1 - (d - r) / glow) * .55)) { x.fillStyle = halo; x.fillRect(i, j, 1, 1); }
  }
  return c;
}

// ---- sound -------------------------------------------------------------------------------------------------------
// the site's key, D major pentatonic: degree 0 is D5. respects the sound button
const PENTA = [0, 2, 4, 7, 9];
const hz = d => 440 * 2 ** ((74 + PENTA[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5) - 69) / 12);
let ac = null, out = null, verb = null, noiseBuf = null;
function audio() {
  if (feel.muted || feel.away) return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ac) {
    ac = feel.context || new AC();
    // quiet while the page is away (another tab or window), back when it returns
    feel.onAway(v => (v ? ac.suspend() : ac.resume()).catch(() => {}));
    out = ac.createGain(); out.gain.value = .6; out.connect(ac.destination);
    // a soft echo so the night sounds bigger than the day
    const dl = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter();
    dl.delayTime.value = .23; fb.gain.value = .32; lp.type = 'lowpass'; lp.frequency.value = 2400;
    verb = ac.createGain(); verb.gain.value = .35;
    verb.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(out);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
export function note(deg, { type = 'triangle', dur = .6, gain = .06, when = 0, bend = 0, wet = true } = {}) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(hz(deg), t);
  if (bend) o.frequency.exponentialRampToValueAtTime(hz(deg) * 2 ** (bend / 12), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(out); if (wet) g.connect(verb);
  o.start(t); o.stop(t + dur + .05);
}
// a filtered-noise sweep: wind for a crane shot, a rush for a warp
export function whoosh(ms, { up = true, gain = .05, from = 280, to = 2200, q = 1.2 } = {}) {
  const a = audio(); if (!a) return;
  const t = a.currentTime, d = ms / 1000, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = noiseBuf; s.loop = true;
  f.type = 'bandpass'; f.Q.value = q;
  f.frequency.setValueAtTime(up ? from : to, t); f.frequency.exponentialRampToValueAtTime(up ? to : from, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + d * .45); g.gain.linearRampToValueAtTime(0, t + d);
  s.connect(f); f.connect(g); g.connect(out); g.connect(verb);
  s.start(t); s.stop(t + d + .05);
}

// ---- the toggle: a pixel sun that turns into a moon ----------------------------------------------------------------
// the night's face is drawn smooth, mirrored about its 45° line: a cream crescent (a disc of 8.5 with a bite of 7)
// and one small four-point star on that line, in the hollow, that blinks
const MOON = '<svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path class="mn" fill="#f6efd2" stroke="#f6efd2" stroke-width="1.4" stroke-linejoin="round" d="M10.7 3.6A7 7 0 0 0 20.4 13.3A8.5 8.5 0 1 1 10.7 3.6z"/><path class="tw" fill="#fffaf0" d="M17.1 4.2c.63 1.45 1.25 2.07 2.7 2.7-1.45.63-2.07 1.25-2.7 2.7-.63-1.45-1.25-2.07-2.7-2.7 1.45-.63 2.07-1.25 2.7-2.7z"/></svg>';
const TG = 11, C0 = 5;
function toggleFrames() {
  const disc = (r, col, rim) => { const out = []; for (let y = 0; y < TG; y++) for (let x = 0; x < TG; x++) { const d = Math.hypot(x - C0, y - C0); if (d <= r) out.push([x, y, d > r - 1 ? rim : col]); } return out; };
  const sun = n => {
    const f = disc(2.6, '#ffc93c', '#f5ae1f');
    const card = [[0, -1], [0, 1], [-1, 0], [1, 0]], diag = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    if (n > 0) for (const [dx, dy] of card) f.push([C0 + dx * 4, C0 + dy * 4, '#f5ae1f']);
    if (n > 1) for (const [dx, dy] of card) f.push([C0 + dx * 5, C0 + dy * 5, '#ffc93c']);
    if (n > 1) for (const [dx, dy] of diag) f.push([C0 + dx * 3, C0 + dy * 3, '#f5ae1f']);
    return f;
  };
  return [sun(2), sun(1), sun(0), disc(3.1, '#fde9a6', '#d9b45a'), MOON];
}
const FRAMES = toggleFrames();
const svgOf = f => typeof f === 'string' ? f : `<svg viewBox="0 0 ${TG} ${TG}" shape-rendering="crispEdges" aria-hidden="true">${f.map(([x, y, c, k]) => `<rect${k ? ` class="${k}"` : ''} x="${x}" y="${y}" width="1" height="1" fill="${c}"/>`).join('')}</svg>`;

// ---- styles --------------------------------------------------------------------------------------------------------
const CSS = `
.nt-tog svg { width: 22px; height: 22px; display: block; }
.nt-tog .mn { transform-origin: 12px 12px; animation: nt-mn .7s cubic-bezier(.3, 1.5, .5, 1) both; }
@keyframes nt-mn { from { transform: rotate(-60deg) scale(.7); } }
.nt-tog .tw { transform-box: fill-box; transform-origin: center; animation: nt-tw 3.6s ease-in-out infinite; }
@keyframes nt-tw { 0%, 66%, 94%, 100% { opacity: 1; transform: none; } 80% { opacity: .25; transform: scale(.5); } }
@media (prefers-reduced-motion: reduce) { .nt-tog .mn, .nt-tog .tw { animation: none; } }
.nt-tog.pop { animation: nt-pop .42s cubic-bezier(.3, 1.4, .5, 1); }
@keyframes nt-pop { 40% { transform: scale(.82) rotate(-12deg); } }
.nt-layer { position: fixed; left: 0; top: 0; image-rendering: pixelated; pointer-events: none; display: none; }
:root.nt-on .nt-layer { display: block; }
.nt-stage { position: fixed; inset: 0; z-index: 45; display: none; touch-action: none; }
:root.nt-on .nt-stage { display: block; }
.nt-hud { position: fixed; inset: 0; z-index: 60; pointer-events: none; font: 500 14px/1.25 var(--pixel); color: #f6efd2; }
.nt-hud .nt-hit { pointer-events: auto; }
.nt-box { --b: 3px; background: #0d1236; color: #f6efd2; padding: 10px 14px; font: 500 14px/1.35 var(--pixel); letter-spacing: .01em;
  box-shadow: 0 calc(var(--b) * -1) 0 0 #f6efd2, 0 var(--b) 0 0 #f6efd2, calc(var(--b) * -1) 0 0 0 #f6efd2, var(--b) 0 0 0 #f6efd2, 0 calc(var(--b) * 2.4) 0 0 rgba(0, 0, 0, .35); }
.nt-say { position: fixed; max-width: min(320px, calc(100vw - 32px)); }
.nt-say .nt-caret { display: inline-block; margin-left: 6px; animation: nt-caret .8s steps(1) infinite; }
@keyframes nt-caret { 50% { opacity: 0; } }
:root.nt-lock, :root.nt-lock body { overflow: hidden; }
:root.nt-on .hero > .ui { z-index: 50; }
:root.nt-on .hero #garden, :root.nt-on .hero .ui > :not(.top) { transform: translate3d(0, var(--nt-cam, 0px), 0) scale(var(--nt-zoom, 1)); }
:root.nt-on .bee, :root.nt-on .bfs { opacity: 0; pointer-events: none; transition: opacity .5s; }
:root.nt-dark { --paper: #000; --ink: #f6efd2; --ink-2: rgba(246, 239, 210, .66); --ink-3: rgba(246, 239, 210, .5); --line: rgba(246, 239, 210, .16); }
:root.nt-dark body { background: #000; }
:root.nt-on .hero .mark, :root.nt-on .hero .cw, :root.nt-on .hero .top .snd, :root.nt-on .hero .top .clear { transition: color .7s steps(5), background-color .7s steps(5); }
/* the day hint steps out once night begins; the unified clear button stays under scene.js's control */
:root.nt-dark .hero .hint { opacity: 0 !important; visibility: hidden; transition: opacity .35s, visibility 0s .35s !important; }
@media (hover: hover) and (pointer: fine) {
  :root.nt-dark .icons a:hover { background: rgba(246, 239, 210, .08); }
}
`;

// ---- the engine ----------------------------------------------------------------------------------------------------
export function createNight(button) {
  const root = document.documentElement;
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const garden = document.getElementById('garden'), hero = document.querySelector('.hero');
  const movers = () => [garden, ...document.querySelectorAll('.hero .ui > :not(.top)')];

  const N = {
    cell: 4.5, cols: 0, rows: 0, dpr: 1,
    cam: { y: 0, zoom: 1 },
    isNight: false, busy: false, plants: [],
    reduced, EASE, PAL, NIGHT, DUSK,
  };

  // ---- the shared clock: one rAF for everything. a callback returning false unsubscribes itself
  const subs = new Set(); let raf = 0, last = 0;
  function tick(t) {
    raf = 0;
    const dt = Math.min(64, last ? t - last : 16); last = t;
    for (const f of [...subs]) if (f(t, dt) === false) subs.delete(f);
    if (subs.size) raf = requestAnimationFrame(tick); else last = 0;
  }
  N.loop = f => { subs.add(f); if (!raf) raf = requestAnimationFrame(tick); return () => subs.delete(f); };
  N.tween = (ms, ease, fn) => new Promise(res => {
    if (reduced || ms <= 0) { fn(1, 1); return res(); }
    const t0 = now();
    N.loop(t => { const u = clamp((t - t0) / ms); fn(ease(u), u); if (u >= 1) { res(); return false; } });
  });

  // ---- layers. N.layer(z): a low-res canvas, 1 px = 1 cell. negative z sits behind the hero, 40 in front of the
  // flowers but under the type (the hero's ui rises to 50 at night). the stage (45) takes the pointer at night
  const layers = [], resizers = new Set();
  const boxSize = () => ({ w: hero?.clientWidth || innerWidth, h: hero?.clientHeight || innerHeight });
  function measure() {
    // a hidden tab can report a zero-size window; keep the last good grid
    const { w, h } = boxSize();
    if (!w || !h) return;
    N.box = { w, h, t: performance.now() };
    N.dpr = Math.min(devicePixelRatio || 1, 2);
    N.cell = Math.round((w <= 640 ? 3.4 : 4.5) * N.dpr) / N.dpr;
    N.cols = Math.ceil(w / N.cell); N.rows = Math.ceil(h / N.cell);
    N.mobile = w <= 640;
  }
  // the hero's size if it was measured a moment ago (by begin): reading it again after begin's writes would lay the
  // page out a second time
  N.boxNow = () => N.box && performance.now() - N.box.t < 500 ? N.box : null;
  function fit(L) {
    L.canvas.width = N.cols; L.canvas.height = N.rows;
    L.canvas.style.width = N.cols * N.cell + 'px'; L.canvas.style.height = N.rows * N.cell + 'px';
    // whole cells run up to one cell past the hero: clip that sliver, or it shows as a line over the seam
    const b = N.box; if (b) L.canvas.style.clipPath = `inset(0 ${Math.max(0, N.cols * N.cell - b.w)}px ${Math.max(0, N.rows * N.cell - b.h)}px 0)`;
    L.ctx.imageSmoothingEnabled = false;
  }
  N.layer = (z = 40) => {
    const canvas = document.createElement('canvas');
    canvas.className = 'nt-layer'; canvas.style.zIndex = z;
    canvas.setAttribute('aria-hidden', 'true');
    document.body.append(canvas);
    const L = { canvas, ctx: canvas.getContext('2d'), clear() { this.ctx.clearRect(0, 0, N.cols, N.rows); }, remove() { canvas.remove(); layers.splice(layers.indexOf(L), 1); } };
    layers.push(L); fit(L);
    return L;
  };
  N.onResize = f => { resizers.add(f); return () => resizers.delete(f); };
  measure();
  N.sky = N.layer(-1);
  N.fx = N.layer(40);
  N.stage = Object.assign(document.createElement('div'), { className: 'nt-stage' });
  N.hud = Object.assign(document.createElement('div'), { className: 'nt-hud' });
  document.body.append(N.stage, N.hud);
  const coarse = matchMedia('(pointer: coarse)');
  let lastW = boxSize().w, lastH = boxSize().h, rzT = 0;
  addEventListener('resize', () => {
    const { w, h } = boxSize();
    // mobile url bar show/hide changes innerHeight without resizing the hero: ignore it so canvases never clear mid-scroll
    if (w === lastW && (h === lastH || (coarse.matches && Math.abs(h - lastH) < 160))) return;
    clearTimeout(rzT);
    rzT = setTimeout(() => {
      const b = boxSize(); lastW = b.w; lastH = b.h;
      measure(); layers.forEach(fit); resizers.forEach(f => f()); N.setCam(N.cam.y, N.cam.zoom);
    }, 150);
  });
  // client px → cells
  N.toCell = (x, y) => ({ x: x / N.cell, y: y / N.cell });

  // ---- camera: the hero (the type, the nav, the garden) rides at parallax 1
  N.setCam = (y, zoom = 1) => {
    N.cam.y = y; N.cam.zoom = zoom;
    root.style.setProperty('--nt-cam', (y * N.cell).toFixed(2) + 'px');
    root.style.setProperty('--nt-zoom', zoom.toFixed(4));
  };
  // the letterbox bars are gone; kept as a no-op so the variants' calls stay harmless
  N.letterbox = () => {};
  // rise (or sink) to camera y = to, cinematically: a little pull-back zoom on the way, wind
  N.crane = async (to, { ms = 2600, ease = EASE.cine, pull = .05, sound = true } = {}) => {
    const from = N.cam.y;
    if (sound) whoosh(ms * .9, { up: to > from });
    await N.tween(ms, ease, e => N.setCam(lerp(from, to, e), 1 - Math.sin(e * Math.PI) * pull));
  };

  // ---- the sky. paintSky(ctx, { p, span, k }) fills a whole layer with the night ramp for the current camera; p < 1
  // is dusk, the dark coming down from the top while the horizon goes last, through a sunset. the colour runs
  // smooth down the screen and is put through a fine 4×4 ordered dither (steps of Q a channel), so it keeps a pixel
  // grain without the stripes a two-colour dither leaves at every ramp step.
  // span = cells of altitude per ramp step (default: the screen covers five steps); k = how fast it scrolls by
  const DU = DUSK.map(u32), NI = NIGHT.map(u32);
  const chan = v => [v & 255, v >> 8 & 255, v >> 16 & 255];
  const DUc = DU.map(chan), ramps = new WeakMap();
  const blend = (o, a, b, f) => { o[0] = a[0] + (b[0] - a[0]) * f; o[1] = a[1] + (b[1] - a[1]) * f; o[2] = a[2] + (b[2] - a[2]) * f; return o; };

  let img = null, buf = null;
  N.paintSky = (ctx, { p = 1, span, k = .5, ramp = NI, grain: Q = 6 } = {}) => {
    const step = (v, o) => Math.min(255, Math.floor(v / Q + o) * Q);
    const w = ctx.canvas.width, h = ctx.canvas.height;
    if (!w || !h) return;
    if (!img || img.width !== w || img.height !== h) { img = ctx.createImageData(w, h); buf = new Uint32Array(img.data.buffer); }
    let rc = ramps.get(ramp);
    if (!rc) { rc = ramp.map(chan); ramps.set(ramp, rc); }
    span = span || h / 5;
    const cam = N.cam.y * k, top = rc.length - 1.001, c = [0, 0, 0], sun = [0, 0, 0], q4 = new Uint32Array(4);
    for (let y = 0; y < h; y++) {
      const n = Math.min(top, Math.max(0, (h - y + cam) / span)), i = Math.floor(n);
      blend(c, rc[i], rc[i + 1], n - i);
      if (p < 1) {
        const q = clamp(p * 1.5 - (y / h) * .5);
        if (q < .85) { const d = q / .85 * (DUc.length - 1.001), j = Math.floor(d); blend(c, DUc[j], DUc[j + 1], d - j); }
        else { const u = (q - .85) / .15; blend(c, DUc[DUc.length - 1], c.slice(), u * u * (3 - 2 * u)); }
      }
      const row = y * w, br = (y & 3) << 2;
      for (let x = 0; x < 4; x++) { const o = BAYER[br | x]; q4[x] = ((255 << 24) | (step(c[2], o) << 16) | (step(c[1], o) << 8) | step(c[0], o)) >>> 0; }
      for (let x = 0; x < w; x++) buf[row + x] = q4[x & 3];
    }
    ctx.putImageData(img, 0, 0);
  };

  // stars: a seeded scatter over a world rect, in three sizes. drawStars twinkles them in place
  N.starfield = (seed, n, x0, y0, w, h, { big = .04, mid = .14, cols = [PAL.star, '#cfe3ff', '#ffe1c7'] } = {}) => {
    const r = mulberry(seed);
    return Array.from({ length: n }, () => {
      const q = r();
      return { x: x0 + r() * w, y: y0 + r() * h, s: q < big ? 2 : q < big + mid ? 1 : 0, ph: r() * 6.28, sp: .0008 + r() * .0022, col: cols[Math.floor(r() * cols.length)] };
    });
  };
  N.drawStars = (ctx, stars, t, { k = .3, x = 0, alpha = 1 } = {}) => {
    const cy = N.cam.y * k;
    for (const s of stars) {
      const sx = Math.round(s.x - x), sy = Math.round(s.y + cy);
      if (sx < -3 || sy < -3 || sx > N.cols + 3 || sy > N.rows + 3) continue;
      if (alpha < 1 && !dith(sx, sy, alpha * (1 + s.s))) continue;
      const tw = Math.sin(t * s.sp + s.ph);
      if (s.s === 2) {
        // the big ones flare through the garden's twinkle every so often
        const fr = tw > .82 ? Math.floor((tw - .82) / .18 * 4.99) : 0;
        spark(ctx, sx, sy, fr === 0 ? 1 : [1, 2, 2, 3, 1][fr], s.col);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(sx, sy, 1, 1);
      } else if (s.s === 1) {
        ctx.fillStyle = s.col; ctx.fillRect(sx, sy, 1, 1);
        if (tw > .4) { ctx.fillStyle = PAL.starDim; ctx.fillRect(sx - 1, sy, 1, 1); ctx.fillRect(sx + 1, sy, 1, 1); ctx.fillRect(sx, sy - 1, 1, 1); ctx.fillRect(sx, sy + 1, 1, 1); }
      } else {
        ctx.fillStyle = tw > -.2 ? s.col : PAL.starDim; ctx.fillRect(sx, sy, 1, 1);
      }
    }
  };
  // a silhouette of hills along the bottom of the hero, dithering in with p
  N.hills = (ctx, { seed = 2, height = 16, k = 1, col = PAL.deep, p = 1, base = N.rows } = {}) => {
    const cy = N.cam.y * k;
    if (p <= 0) return;
    // they fade in as a whole (a dither this coarse read as a grid of dots coming up the screen)
    ctx.save(); ctx.globalAlpha = p * p * (3 - 2 * p); ctx.fillStyle = col;
    for (let x = 0; x < N.cols; x++) {
      const h = Math.round(height * (.55 + .28 * Math.sin(x * .021 + seed) + .17 * Math.sin(x * .067 + seed * 3) + .06 * Math.sin(x * .19 + seed * 7)));
      const y0 = Math.round(base - h + cy);
      if (y0 > N.rows) continue;
      ctx.fillRect(x, y0, 1, base + cy - y0 + 1);
    }
    ctx.restore();
  };
  N.sprite = sprite; N.spark = spark; N.moonSprite = moonSprite; N.dith = dith; N.mulberry = mulberry;
  N.note = note; N.whoosh = whoosh; N.wait = wait;

  // ---- capture: read the stitched garden back off its canvas, cell by cell, and split it into plants
  function capture() {
    const W = garden.width, H = garden.height;
    if (!W || !H) return [];
    const cd = Math.round(N.cell * N.dpr), gc = Math.ceil(W / cd), gr = Math.ceil(H / cd), grid = new Array(gc * gr);
    // one pixel per cell, from its middle: the garden is scaled down on the gpu (nearest, no smoothing) and only that
    // small copy is read back, not the whole canvas
    const sm = capture.c ||= document.createElement('canvas'), sx = sm.getContext('2d');
    sm.width = gc; sm.height = gr; sx.imageSmoothingEnabled = false;
    sx.drawImage(garden, 0, 0, gc * cd, gr * cd, 0, 0, gc, gr);
    const data = sx.getImageData(0, 0, gc, gr).data;
    for (let gy = 0; gy < gr; gy++) for (let gx = 0; gx < gc; gx++) {
      const i = (gy * gc + gx) * 4;
      if (data[i + 3] < 100) continue;
      const r = data[i], g = data[i + 1], b = data[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const h = mx === mn ? -1 : mx === r ? ((g - b) / (mx - mn) * 60 + 360) % 360 : mx === g ? (2 + (b - r) / (mx - mn)) * 60 : (4 + (r - g) / (mx - mn)) * 60;
      grid[gy * gc + gx] = { x: gx, y: gy, col: '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1), green: h > 72 && h < 178 && (mx - mn) / mx > .2 };
    }
    // 8-connected: a plant is whatever touches
    const plants = [], seen = new Uint8Array(gc * gr);
    for (let i = 0; i < grid.length; i++) {
      if (!grid[i] || seen[i]) continue;
      const cells = [], stack = [i]; seen[i] = 1;
      while (stack.length) {
        const j = stack.pop(), c = grid[j]; cells.push(c);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const x = c.x + dx, y = c.y + dy, k = y * gc + x;
          if ((dx || dy) && x >= 0 && y >= 0 && x < gc && y < gr && grid[k] && !seen[k]) { seen[k] = 1; stack.push(k); }
        }
      }
      const head = cells.filter(c => !c.green), greens = cells.filter(c => c.green);
      const ys = cells.map(c => c.y), xs = cells.map(c => c.x), maxY = Math.max(...ys);
      const avg = (a, k) => a.reduce((s, c) => s + c[k], 0) / a.length;
      const base = greens.length ? greens : cells, by = Math.max(...base.map(c => c.y)), foot = base.filter(c => c.y === by);
      const pk = head.length ? head : cells;
      plants.push({
        cells, minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY,
        hx: avg(pk, 'x'), hy: avg(pk, 'y'), baseX: Math.round(avg(foot, 'x')),
        tint: tintOf(head.length ? head : cells),
      });
    }
    return plants;
  }
  // the colour a plant is known by: the hue it has most of, counting only real colour, so a cosmos reads pink
  // across all its petal shades rather than by its one-colour yellow eye. returns that hue's commonest colour
  function tintOf(cells) {
    const bins = {};
    for (const c of cells) {
      if (sat(c.col) <= .22) continue;
      const b = bins[Math.round(hueOf(c.col) / 30) % 12] ||= { n: 0, cols: {} };
      b.n++; b.cols[c.col] = (b.cols[c.col] || 0) + 1;
    }
    const best = Object.values(bins).sort((a, b) => b.n - a.n)[0];
    return best ? Object.entries(best.cols).sort((a, b) => b[1] - a[1])[0][0] : cells[0].col;
  }
  const hueOf = h => {
    const [r, g, b] = rgb(h), mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
    if (!d) return 0;
    const x = mx === r ? (g - b) / d : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return (x * 60 + 360) % 360;
  };
  const sat = h => { const [r, g, b] = rgb(h), mx = Math.max(r, g, b); return mx ? (mx - Math.min(r, g, b)) / mx : 0; };
  N.capture = capture;
  N.drawPlants = (ctx, plants) => { for (const p of plants) for (const c of p.cells) { ctx.fillStyle = c.col; ctx.fillRect(c.x, c.y, 1, 1); } };

  // where the toggle sits, in cells: the night starts there
  N.toggleCell = () => { const r = tog.getBoundingClientRect(); return N.toCell(r.left + r.width / 2, r.top + r.height / 2); };

  // a rigid piece of a plant (its bloom, or its stem and leaves) that turns about a pivot as it falls. the angle snaps
  // to steps, the way old consoles rotated sprites, and the shape is resampled at each step so it never tears
  function piece(cells, px, py, snap) {
    const R = Math.ceil(Math.max(1, ...cells.map(c => Math.hypot(c.x - px, c.y - py)))) + 1, S = 2 * R + 1, src = new Array(S * S);
    for (const c of cells) src[(c.y - py + R) * S + (c.x - px + R)] = c.col;
    return { cells, px, py, R, S, src, snap, th: 0, dx: 0, dy: 0, vx: 0, vy: 0 };
  }
  function drawPiece(ctx, g, ox = 0) {
    const th = Math.round(g.th / g.snap) * g.snap, x0 = Math.round(g.px + g.dx) + ox, y0 = Math.round(g.py + g.dy);
    if (!th) { for (const c of g.cells) { ctx.fillStyle = c.col; ctx.fillRect(c.x - g.px + x0, c.y - g.py + y0, 1, 1); } return; }
    const co = Math.cos(th), si = Math.sin(th);
    for (let dy = -g.R; dy <= g.R; dy++) for (let dx = -g.R; dx <= g.R; dx++) {
      const sx = Math.round(co * dx + si * dy), sy = Math.round(-si * dx + co * dy);
      if (sx < -g.R || sx > g.R || sy < -g.R || sy > g.R) continue;
      const col = g.src[(sy + g.R) * g.S + sx + g.R];
      if (col) { ctx.fillStyle = col; ctx.fillRect(x0 + dx, y0 + dy, 1, 1); }
    }
  }

  // ---- the fall. each bloom shivers, snaps off and tumbles down in one piece, shedding a few petals that flutter
  // on their own; a beat later the stem tips over on its foot and drops. a wave runs out from `origin` (the moon) so
  // the garden goes in one sweep. resolves when the last stitch is off the screen. hooks: onDetach(plant) as its
  // bloom lets go; onLand(petal) for every stitch of a bloom or loose petal that reaches `floor` (cells), which is
  // then removed so a variant can turn it into something else. a petal is { x, y, c: { col } }
  N.fall = (plants, { origin = N.toggleCell(), wave = 2.6, speed = 1, floor = Infinity, onDetach, onLand, notes = true, layer = N.fx } = {}) => {
    const ctx = layer.ctx, T0 = now(), heads = [], stems = [], loose = [];
    if (reduced) { layer.clear(); return Promise.resolve(); }
    const G = .00013 * speed, HMAX = .12 * speed, PMAX = .06 * speed, SMAX = .17 * speed, SHAKE = 130 / speed, TOPPLE = 460 / speed;
    let maxD = 1;
    for (const p of plants) maxD = Math.max(maxD, Math.hypot(p.hx - origin.x, p.hy - origin.y));
    for (const p of plants) {
      const d = Math.hypot(p.hx - origin.x, p.hy - origin.y), s = T0 + d * wave / speed + Math.random() * 90;
      const dir = p.hx < p.baseX ? -1 : p.hx > p.baseX ? 1 : (Math.random() < .5 ? -1 : 1);
      const head = p.cells.filter(c => !c.green), greens = p.cells.filter(c => c.green);
      const shed = new Set(head.filter(() => Math.random() < .14));
      for (const c of shed) loose.push({ c, x: c.x, y: c.y, shake: s, at: s + SHAKE + Math.random() * 380 / speed, vy: -.01 - Math.random() * .01, vx: (Math.random() - .5) * .008, ph: Math.random() * 6.3, sw: .6 + Math.random() * .9 });
      const keep = head.filter(c => !shed.has(c));
      if (keep.length) heads.push(Object.assign(piece(keep, Math.round(p.hx), Math.round(p.hy), Math.PI / 8),
        { at: s + SHAKE, shake: s, spin: dir * (1.2 + Math.random() * 1.8) / 1000 * speed, vx: dir * (.003 + Math.random() * .006), vy: -.022 }));
      if (greens.length) stems.push(Object.assign(piece(greens, p.baseX, p.maxY, Math.PI / 16), { at: s + SHAKE + 170 / speed, dir }));
      if (notes) setTimeout(() => note(9 - Math.round(d / maxD * 10), { dur: .55, gain: .035 }), s - T0);
      if (onDetach) setTimeout(() => onDetach(p), s + SHAKE - T0);
    }
    const shiver = (t, g) => t < g.at && t > g.shake ? (Math.floor((t - g.shake) / 55) % 2 ? 1 : -1) : 0;
    return new Promise(res => {
      let lastDraw = 0;
      N.loop((t, dt) => {
        for (let i = loose.length - 1; i >= 0; i--) {
          const q = loose[i];
          if (t < q.at) continue;
          q.vy = Math.min(q.vy + G * dt, PMAX); q.y += q.vy * dt; q.x += q.vx * dt;
          if (q.y >= floor) { loose.splice(i, 1); onLand?.(q); continue; }
          if (q.y > N.rows + 2) loose.splice(i, 1);
        }
        for (let i = heads.length - 1; i >= 0; i--) {
          const g = heads[i];
          if (t < g.at) continue;
          g.vy = Math.min(g.vy + G * dt, HMAX); g.dy += g.vy * dt; g.dx += g.vx * dt; g.th += g.spin * dt;
          if (g.py + g.dy >= floor) { heads.splice(i, 1); if (onLand) for (const c of g.cells) onLand({ c, x: c.x + g.dx, y: floor }); continue; }
          if (g.py + g.dy - g.R > N.rows + 2) heads.splice(i, 1);
        }
        for (let i = stems.length - 1; i >= 0; i--) {
          const g = stems[i];
          if (t < g.at) continue;
          const u = (t - g.at) / TOPPLE;
          g.th = g.dir * EASE.in(clamp(u)) * 1.38;
          if (u > .7) { g.vy = Math.min(g.vy + G * 1.5 * dt, SMAX); g.dy += g.vy * dt; }
          if (g.py + g.dy - g.R > N.rows + 2) stems.splice(i, 1);
        }
        // stitches move in steps, like the garden: about forty frames a second is plenty
        const done = !loose.length && !heads.length && !stems.length;
        if (t - lastDraw >= 24 || done) {
          lastDraw = t;
          layer.clear();
          for (const g of stems) drawPiece(ctx, g);
          for (const g of heads) drawPiece(ctx, g, shiver(t, g));
          for (const q of loose) {
            const x = t < q.at ? q.x + shiver(t, q) : q.x + Math.sin((t - q.at) / 170 * q.sw + q.ph) * 1.4;
            ctx.fillStyle = q.c.col; ctx.fillRect(Math.round(x), Math.round(q.y), 1, 1);
          }
        }
        if (done) { layer.clear(); res(); return false; }
      });
    });
  };

  // ---- restitch: the flowers stitch back in, stem first and then the head from its middle out, like they grew
  N.restitch = (plants, ms = 1100, layer = N.fx) => {
    const ctx = layer.ctx, T0 = now();
    if (reduced || !plants.length) return Promise.resolve();
    const jobs = plants.map(p => {
      const g = p.cells.filter(c => c.green).sort((a, b) => b.y - a.y), h = p.cells.filter(c => !c.green).sort((a, b) => Math.hypot(a.x - p.hx, a.y - p.hy) - Math.hypot(b.x - p.hx, b.y - p.hy));
      const cells = [...g, ...h];
      return { cells, at: T0 + (p.hx / N.cols) * ms * .45, step: ms * .55 / Math.max(1, cells.length) };
    });
    return new Promise(res => N.loop(t => {
      layer.clear();
      let done = true;
      for (const j of jobs) {
        const n = Math.min(j.cells.length, Math.max(0, Math.floor((t - j.at) / j.step)));
        if (n < j.cells.length) done = false;
        for (let i = 0; i < n; i++) { ctx.fillStyle = i >= n - 2 && n < j.cells.length ? '#fff3c2' : j.cells[i].col; ctx.fillRect(j.cells[i].x, j.cells[i].y, 1, 1); }
      }
      if (done) { res(); return false; }
    }));
  };

  // ---- dusk: the sky layer runs from white paper to night (dir 1) or back (dir -1). the type flips to cream
  // halfway. over(ctx, p, t) draws anything else on the sky each frame (stars, hills)
  // the shipped page keys its night styles off data-theme, so the projects below go pitch black with it
  // the browser's own chrome follows (theme-color: the address bar on phones)
  const meta = document.querySelector('meta[name="theme-color"]'), day = meta?.content;
  N.dark = on => { root.classList.toggle('nt-dark', on); if (on) root.dataset.theme = 'dark'; else delete root.dataset.theme; if (meta) meta.content = on ? '#000000' : day; };
  N.dusk = ({ dir = 1, ms = 1700, over, span, k } = {}) => {
    let flipped = false;
    return N.tween(ms, EASE.inOut, e => {
      const p = dir > 0 ? e : 1 - e;
      N.paintSky(N.sky.ctx, { p, span, k });
      over?.(N.sky.ctx, p, now());
      if (!flipped && (dir > 0 ? p > .5 : p < .5)) { flipped = true; N.dark(dir > 0); }
    });
  };

  // ---- a retro text box that types itself out, blipping as it goes
  N.say = (text, { x = 16, y, bottom, w, speed = 24, hold = 0, blip = 7, cls = '' } = {}) => {
    const el = document.createElement('div');
    el.className = `nt-box nt-say ${cls}`;
    el.style.left = typeof x === 'number' ? x + 'px' : x;
    if (bottom != null) el.style.bottom = typeof bottom === 'number' ? bottom + 'px' : bottom; else el.style.top = (y ?? 80) + 'px';
    if (w) el.style.width = typeof w === 'number' ? w + 'px' : w;
    el.innerHTML = '<span></span><i class="nt-caret">▾</i>';
    N.hud.append(el);
    const span = el.firstChild;
    let i = 0, alive = true;
    const done = new Promise(res => {
      const step = () => {
        if (!alive) return res();
        span.textContent = text.slice(0, ++i);
        if (blip != null && i % 2 === 0 && text[i] !== ' ') note(blip + (i % 3), { type: 'square', dur: .05, gain: .012, wet: false });
        if (i < text.length) setTimeout(step, reduced ? 0 : speed);
        else res();
      };
      step();
    });
    const close = () => { alive = false; el.remove(); };
    if (hold) done.then(() => setTimeout(close, hold));
    return { el, done, close };
  };
  // anything a variant put in the hud goes when the day comes back
  N.clearHud = () => { N.hud.innerHTML = ''; };

  // ---- day ↔ night ---------------------------------------------------------------------------------------------
  // on: the classes the night keeps from here (a caller that scrolls with the page passes its own instead of the
  // lock), so the page is laid out once, with its final classes, for every read below
  N.begin = async ({ on = ['nt-lock'] } = {}) => {
    if (scrollY > 2) {
      scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      for (let i = 0; i < 60 && scrollY > 2; i++) await wait(20);
    }
    root.classList.add('nt-on', ...on);
    // all the reads, then all the writes (a write between reads would lay the page out again for each one).
    // everything that rides the camera scales towards the middle of the screen, not its own middle
    measure();
    const mv = movers().map(el => [el, el.offsetLeft, el.offsetTop]);
    N.togRect = N.toggleEl?.getBoundingClientRect();
    layers.forEach(fit);
    for (const [el, x, y] of mv) el.style.transformOrigin = `${innerWidth / 2 - x}px ${innerHeight / 2 - y}px`;
    N.setCam(0, 1);
    N.plants = capture();
    N.paintSky(N.sky.ctx, { p: 0 });
    N.fx.clear(); N.drawPlants(N.fx.ctx, N.plants);
    garden.style.visibility = 'hidden';
    N.isNight = true;
    return N.plants;
  };
  N.backToDay = async () => {
    if (Math.abs(N.cam.y) > .5) await N.crane(0, { ms: 1400 });
    N.setCam(0, 1);
    N.clearHud();
    // a variant can leave N.duskOver set so its stars and hills fade out with the sky instead of popping off
    await N.dusk({ dir: -1, ms: 1000, over: N.duskOver });
    N.duskOver = null;
    await N.restitch(N.plants);
    garden.style.visibility = '';
    layers.forEach(L => L.clear());
    root.classList.remove('nt-on', 'nt-lock', 'nt-dark'); delete root.dataset.theme;
    for (const el of movers()) el.style.transformOrigin = '';
    N.isNight = false;
  };

  // ---- the toggle, in the top bar beside the sound: the page's own button (index.astro), or one made here
  let tog = button;
  if (!tog) {
    tog = document.createElement('button');
    tog.className = 'snd nt-tog'; tog.type = 'button';
    tog.setAttribute('aria-pressed', 'false'); tog.setAttribute('aria-label', 'Night mode');
    tog.innerHTML = svgOf(FRAMES[0]);
    document.getElementById('snd').before(tog);
  }
  N.toggleEl = tog;
  // v3 drives the icon itself (it reverses mid-morph), so it needs the frames
  N.iconFrames = FRAMES; N.iconSvg = svgOf;
  const flip = async night => {
    tog.classList.remove('pop'); void tog.offsetWidth; tog.classList.add('pop');
    const order = night ? FRAMES : [...FRAMES].reverse();
    for (let i = 1; i < order.length; i++) { tog.innerHTML = svgOf(order[i]); if (!reduced) await wait(60); }
    tog.setAttribute('aria-pressed', String(night)); tog.setAttribute('aria-label', night ? 'Day mode' : 'Night mode');
  };
  let handler = async () => {};
  N.onToggle = f => { handler = f; };
  N.toggle = async () => {
    if (N.busy) return;
    N.busy = true;
    const night = !N.isNight;
    note(night ? 7 : 2, { type: 'sine', dur: .9, gain: .05, bend: night ? -5 : 5 });
    try { flip(night); await handler(night); }
    catch (e) { console.error('[night]', e); }
    finally { N.busy = false; }
  };
  tog.addEventListener('click', N.toggle);
  return N;
}
