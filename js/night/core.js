import { feel } from '../feel.js';

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const now = () => performance.now();
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
// 0 at a, 1 at b, eased at both ends
export const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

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
  cine: bezier(.65, 0, .18, 1),
  back: bezier(.3, 1.4, .5, 1),
};

export const PAL = {
  deep: '#080b22', night: '#0d1236', navy: '#141a46', indigo: '#232a66', dusk: '#3d3f84', violet: '#6e5592',
  cream: '#f6efd2', moon: '#f8f1cf', moonShade: '#d9cfa8', moonDark: '#b4a983', star: '#fff6d8', starDim: '#8f93c4',
  gold: '#ffd23f', pink: '#f594b8', blue: '#4baff8', orange: '#ff8a3d', mint: '#9cf0c2', firefly: '#e9ff8a', ink: '#05060f',
};
const DUSK = ['#ffffff', '#fff4e4', '#ffe3c4', '#fcc9a4', '#f2a98f', '#d98a92', '#b07399', '#7d6198', '#54508f'];
export const NIGHT = ['#54508f', '#3d3f84', '#2d3577', '#232a66', '#1a2156', '#141a46', '#0f1439', '#0b0f2c', '#080b22', '#06081a'];

const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
export const dith = (x, y, f) => BAYER[((y & 3) << 2) | (x & 3)] < f;

const PENTA = [0, 2, 4, 7, 9];
const hz = d => 440 * 2 ** ((74 + PENTA[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5) - 69) / 12);
let ac = null, out = null, verb = null;
function audio() {
  if (feel.muted || feel.away) return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ac) {
    ac = feel.context || new AC();
    feel.onAway(v => (v ? ac.suspend() : ac.resume()).catch(() => {}));
    out = ac.createGain(); out.gain.value = .6; out.connect(ac.destination);
    const dl = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter();
    dl.delayTime.value = .23; fb.gain.value = .32; lp.type = 'lowpass'; lp.frequency.value = 2400;
    verb = ac.createGain(); verb.gain.value = .35;
    verb.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(out);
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

const MOON = '<svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path class="mn" fill="#f6efd2" stroke="#f6efd2" stroke-width="1.4" stroke-linejoin="round" d="M10.7 3.6A7 7 0 0 0 20.4 13.3A8.5 8.5 0 1 1 10.7 3.6z"/><path class="tw" fill="#fffaf0" d="M17.1 4.2c.63 1.45 1.25 2.07 2.7 2.7-1.45.63-2.07 1.25-2.7 2.7-.63-1.45-1.25-2.07-2.7-2.7 1.45-.63 2.07-1.25 2.7-2.7z"/></svg>';
const TG = 11, C0 = 5;
function toggleFrames() {
  const disc = (r, col, rim) => { const o = []; for (let y = 0; y < TG; y++) for (let x = 0; x < TG; x++) { const d = Math.hypot(x - C0, y - C0); if (d <= r) o.push([x, y, d > r - 1 ? rim : col]); } return o; };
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
:root.nt-lock, :root.nt-lock body { overflow: hidden; }
:root.nt-on .hero > .ui { z-index: 50; }
:root.nt-on .hero #garden, :root.nt-on .hero .ui > :not(.top) { transform: translate3d(0, var(--nt-cam, 0px), 0) scale(var(--nt-zoom, 1)); }
:root.nt-on .bee, :root.nt-on .bfs { opacity: 0; pointer-events: none; transition: opacity .5s; }
:root.nt-dark { --paper: #000; --ink: #f6efd2; --ink-2: rgba(246, 239, 210, .66); --ink-3: rgba(246, 239, 210, .5); --line: rgba(246, 239, 210, .16); }
:root.nt-dark body { background: #000; }
:root.nt-on .hero .mark, :root.nt-on .hero .cw, :root.nt-on .hero .top .snd, :root.nt-on .hero .top .clear { transition: color .7s steps(5), background-color .7s steps(5); }
:root.nt-dark .hero .hint { opacity: 0 !important; visibility: hidden; transition: opacity .35s, visibility 0s .35s !important; }
@media (hover: hover) and (pointer: fine) {
  :root.nt-dark .icons a:hover { background: rgba(246, 239, 210, .08); }
}
`;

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

  const resizers = new Set();
  const boxSize = () => ({ w: hero?.clientWidth || innerWidth, h: hero?.clientHeight || innerHeight });
  function measure() {
    const { w, h } = boxSize();
    if (!w || !h) return;
    N.box = { w, h, t: performance.now() };
    N.dpr = Math.min(devicePixelRatio || 1, 2);
    N.cell = Math.round((w <= 640 ? 3.4 : 4.5) * N.dpr) / N.dpr;
    N.cols = Math.ceil(w / N.cell); N.rows = Math.ceil(h / N.cell);
    N.mobile = w <= 640;
  }
  N.boxNow = () => N.box && performance.now() - N.box.t < 500 ? N.box : null;
  N.onResize = f => { resizers.add(f); return () => resizers.delete(f); };
  measure();
  N.stage = Object.assign(document.createElement('div'), { className: 'nt-stage' });
  document.body.append(N.stage);

  const coarse = matchMedia('(pointer: coarse)');
  let lastW = boxSize().w, lastH = boxSize().h, rzT = 0;
  addEventListener('resize', () => {
    const { w, h } = boxSize();
    if (w === lastW && (h === lastH || (coarse.matches && Math.abs(h - lastH) < 160))) return;
    clearTimeout(rzT);
    rzT = setTimeout(() => {
      const b = boxSize(); lastW = b.w; lastH = b.h;
      measure(); resizers.forEach(f => f()); N.setCam(N.cam.y, N.cam.zoom);
    }, 150);
  });
  N.toCell = (x, y) => ({ x: x / N.cell, y: y / N.cell });
  N.setCam = (y, zoom = 1) => {
    N.cam.y = y; N.cam.zoom = zoom;
    root.style.setProperty('--nt-cam', (y * N.cell).toFixed(2) + 'px');
    root.style.setProperty('--nt-zoom', zoom.toFixed(4));
  };
  N.note = note; N.wait = wait; N.dith = dith; N.mulberry = mulberry;

  const hueOf = h => {
    const [r, g, b] = rgb(h), mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
    if (!d) return 0;
    const x = mx === r ? (g - b) / d : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return (x * 60 + 360) % 360;
  };
  const sat = h => { const [r, g, b] = rgb(h), mx = Math.max(r, g, b); return mx ? (mx - Math.min(r, g, b)) / mx : 0; };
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
  // kept only for desktop drift takeover; never called inside N.begin()
  function capture() {
    const W = garden.width, H = garden.height;
    if (!W || !H) return [];
    const cd = Math.round(N.cell * N.dpr), gc = Math.ceil(W / cd), gr = Math.ceil(H / cd), grid = new Array(gc * gr);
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
  N.capture = capture;

  const meta = document.querySelector('meta[name="theme-color"]'), day = meta?.content;
  N.dark = on => {
    root.classList.toggle('nt-dark', on);
    if (on) root.dataset.theme = 'dark'; else delete root.dataset.theme;
    if (meta) meta.content = on ? '#000000' : day;
  };

  N.begin = async ({ on = ['nt-lock'] } = {}) => {
    if (scrollY > 2) {
      scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      for (let i = 0; i < 60 && scrollY > 2; i++) await wait(20);
    }
    root.classList.add('nt-on', ...on);
    measure();
    const mv = movers().map(el => [el, el.offsetLeft, el.offsetTop]);
    N.togRect = N.toggleEl?.getBoundingClientRect();
    for (const [el, x, y] of mv) el.style.transformOrigin = `${innerWidth / 2 - x}px ${innerHeight / 2 - y}px`;
    N.setCam(0, 1);
    N.plants = [];
    garden.style.visibility = 'hidden';
    N.isNight = true;
    return N.plants;
  };

  let tog = button;
  if (!tog) {
    tog = document.createElement('button');
    tog.className = 'snd nt-tog'; tog.type = 'button';
    tog.setAttribute('aria-pressed', 'false'); tog.setAttribute('aria-label', 'Night mode');
    tog.innerHTML = svgOf(FRAMES[0]);
    document.getElementById('snd').before(tog);
  }
  N.toggleEl = tog;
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
