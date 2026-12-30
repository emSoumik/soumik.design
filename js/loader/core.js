// the first visit's loader: real progress, a clock, the white sheet, the hand-off to the page under it. inlined first
// (src/components/Loader.astro), so it can't import anything
(() => {
const D = window.__bootData;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const conn = navigator.connection;
const slowNet = !!conn && (conn.saveData === true || /^(slow-2g|2g|3g)$/.test(conn.effectiveType || ''));
const mobile = innerWidth <= 640 || matchMedia('(pointer: coarse)').matches;
const mem = navigator.deviceMemory || 8, cpu = navigator.hardwareConcurrency || 8;
const lowEnd = mobile && (mem <= 2 || (/Android/i.test(navigator.userAgent || '') && mem <= 4 && cpu <= 4));
// whoever has already waited this long for the first byte gets the short version too, whatever their phone says
const late = performance.now() > 1200;
const lean = slowNet || lowEnd || late;
const MIN_MS = lean ? 280 : 650;
const OUTRO_MS = lean ? 520 : 700;
const LIFT = lean ? 160 : 240;

const html = document.documentElement;
html.classList.add('boot-hold', 'booted');
const style = document.createElement('style');
style.textContent = `
html.boot-hold{overflow:hidden}
html.boot-hold .in{animation-play-state:paused!important}
html.booted .mark.in{animation:none!important;opacity:1!important;translate:-50% 0;filter:none}
html.booted .load .wm-l path,html.booted .load .wm-f rect{animation:none!important}
html.booted .wait{display:none!important}
html.boot-hold .cw{opacity:0}
/* the sheet's own fade is what brings the hint in. a second one from nothing would only hide it for longer */
html.boot-hold .hint{visibility:hidden}
html.booted .hint.in{animation:none!important;opacity:1!important}
html.booted:not(.boot-hold) .cw{animation:boot-cw .7s cubic-bezier(.23,1,.32,1) .12s both}
@keyframes boot-cw{from{opacity:0;translate:0 6px}to{opacity:1;translate:0 0}}
#boot{position:fixed;inset:0;z-index:1000;overflow:hidden;background:#fff;color:#1f1d1b;touch-action:none;cursor:default;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
#boot>svg.b-full,#boot>canvas.b-full{position:absolute;inset:0;width:100%;height:100%;display:block}
/* the same box as the real .mark / .wm, so the hand-off doesn't move a pixel */
#boot .b-mark{position:absolute;left:50%;top:25svh;translate:-50% 0;width:clamp(320px,40vw,600px);line-height:0}
#boot .b-mark>svg{width:100%;height:auto;display:block;overflow:visible}
@media(max-width:640px){#boot .b-mark{top:21svh;width:min(84vw,360px)}}
@media(max-height:640px) and (min-width:641px){#boot .b-mark{top:20svh}}
.b-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}`;
document.head.appendChild(style);

const files = D.files.map(f => ({ ...f, done: false, at: null }));
let total = files.reduce((a, f) => a + f.bytes, 0);
let arrived = false, liftDone = null;
const lift = new Promise(r => liftDone = r);

const B = window.__boot = {
  glyphs: D.glyphs, cells: D.cells, reduced, lowEnd, clamp, lift, minMs: MIN_MS, outroMs: OUTRO_MS,
  arrived() { arrived = true; },
  take(def) { mount(def); },
  skip() { skipping = true; },
};

let skipping = false, def, view, root, mark, live, raf = 0, t0 = 0, last = 0;
let quick = false, v = 0, p = 0, doneAt = null, lastGain = 0, seenDone = 0, rate = 0, lifting = false, gone = false;
let po = null, onKey = null, onResize = null;

function dispose() {
  cancelAnimationFrame(raf);
  if (po) { try { po.disconnect(); } catch {} po = null; }
  if (onKey) { removeEventListener('keydown', onKey); onKey = null; }
  if (onResize) { removeEventListener('resize', onResize); onResize = null; }
  view = null;
  try { delete window.__bootData; } catch {}
}

function groups() {
  const out = [];
  for (const f of files) {
    let g = out.find(o => o.name === f.group);
    if (!g) out.push(g = { name: f.group, bytes: 0, got: 0, at: null });
    g.bytes += f.bytes; if (f.done) { g.got += f.bytes; g.at = Math.max(g.at ?? 0, f.at); }
  }
  for (const g of out) { g.done = g.got >= g.bytes; if (!g.done) g.at = null; }
  return out;
}

// real progress: bytes that have landed, plus a creep toward the next file while it's in the air, so it never sits dead
function measure(t) {
  // the page under the sheet is real html: once it's all here and its lettering is too, it's worth more than the wait for
  // its scripts. the garden plants itself when they land, and a tap before that is kept (index.astro)
  if (!arrived && document.readyState !== 'loading' && files.some(f => f.done && f.m === 'pixelify')) arrived = true;
  if (arrived) for (const f of files) if (!f.done) { f.done = true; f.at = t; }
  let got = 0, next = null;
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    if (f.done) got += f.bytes;
    else if (!next || f.bytes < next.bytes) next = f;
  }
  if (got > seenDone) { seenDone = got; lastGain = t; rate = got / Math.max(t, 300); }
  if (arrived || skipping) return 1;                 // a tap means "just show me": the page under the sheet is real html
  const tau = next ? clamp(next.bytes / (rate || 25), 600, 5000) : 2500;
  const creep = ((next?.bytes || total * .06) / total) * .8 * (1 - Math.exp(-(t - lastGain) / tau));
  return Math.min(.96, got / total * .96 + creep);
}

function step(t) {
  const dt = Math.min(64, Math.max(0, t - last)); last = t;
  p = Math.max(p, measure(t));
  if (t > 20000) p = 1;                                  // never trap anyone behind a loader
  // v: what's shown. it never runs faster than the take's natural pace, never jumps, never goes back
  // the page is ready: nobody should sit through the long version, however long the files took
  if (arrived) quick = true;
  const pace = (skipping ? 5 : quick ? 2 : 1) / def.minMs;
  const dv = Math.min(pace * dt, (p - v) * (1 - Math.exp(-dt / 220)) + (p >= 1 ? pace * dt : 0));
  v = Math.min(p, v + Math.max(0, dv));
  if (v > .9995 && p >= 1) v = 1;
  if (v >= 1 && doneAt === null) { doneAt = t; live.textContent = 'ready'; }
}

// derive wordmark box from viewport dimensions to avoid forced synchronous reflow on frame 0
function calcBox(W, H) {
  const mob = W <= 640;
  const w = mob ? Math.min(W * 0.84, 360) : Math.max(320, Math.min(W * 0.4, 600));
  const h = w * 781 / 2782;
  const y = H * (mob ? 0.21 : H <= 640 ? 0.2 : 0.25);
  return { x: (W - w) / 2, y, w, h, unit: w / 2782 };
}
let vw = innerWidth, vh = innerHeight, cachedBox = calcBox(vw, vh);

function state(t) {
  const r = cachedBox, unit = r.unit;
  return { t, v, p, quick: quick || skipping, done: doneAt !== null, since: doneAt === null ? 0 : (t - doneAt) * (skipping ? 2.5 : quick ? 1.5 : 1), stalled: p >= 1 ? 0 : t - lastGain,
    files: groups(), total, got: v * total, landed: files.reduce((a, f) => a + (f.done ? f.bytes : 0), 0), W: vw, H: vh, phone: vw <= 640, reduced,
    box: { x: r.x, y: r.y, w: r.w, h: r.h, unit }, toScreen: (x, y) => [r.x + (x + 4) * unit, r.y + (y + 751) * unit] };
}

function draw(t) {
  step(t);
  const s = state(t);
  view.render(s);
  const over = doneAt === null ? -1 : s.since - (reduced ? 250 : def.outroMs);
  if (over >= 0 && !lifting) { lifting = true; html.classList.remove('boot-hold'); window.scrollTo(0, 0); liftDone(); }
  if (lifting) {
    const k = clamp(over / LIFT);
    root.style.opacity = String(1 - k * k * (3 - 2 * k));
    root.style.pointerEvents = 'none';
    if (k >= 1) { gone = true; root.remove(); dispose(); }
  }
}
// a loader must never be what breaks the page: any error drops the sheet and lets the page carry on
function bail(e) { console.warn('loader', e); gone = true; html.classList.remove('boot-hold'); root?.remove(); dispose(); liftDone(); }
const loop = ts => { try { draw(Math.max(last, ts - t0))   /* a frame can be stamped just before t0 */; } catch (e) { return bail(e); } if (!gone) raf = requestAnimationFrame(loop); };

function mount(d) {
  def = { minMs: MIN_MS, outroMs: OUTRO_MS, ...d };
  root = document.createElement('div'); root.id = 'boot';
  mark = document.createElement('div'); mark.className = 'b-mark';
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '-4 -751 2782 781'); svg.setAttribute('aria-hidden', 'true');
  mark.appendChild(svg);
  live = document.createElement('p'); live.className = 'b-sr'; live.setAttribute('role', 'status'); live.textContent = 'Loading Soumik’s portfolio';
  root.append(mark, live); document.body.prepend(root);
  root.addEventListener('pointerdown', () => { skipping = true; });
  onKey = e => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') skipping = true; };
  addEventListener('keydown', onKey);
  try { view = def.mount({ root, mark, svg, NS, B }); } catch (e) { return bail(e); }
  onResize = () => { vw = innerWidth; vh = innerHeight; cachedBox = calcBox(vw, vh); view?.resize?.(); };
  addEventListener('resize', onResize);
  const re = files.map(f => (f.url ? null : new RegExp(f.m)));
  try { po = new PerformanceObserver(list => { for (const e of list.getEntries()) { const path = new URL(e.name).pathname;
      const idx = files.findIndex((f, i) => !f.done && (f.url ? f.url === path : re[i].test(path)));
      if (idx >= 0) { const f = files[idx]; f.done = true; f.at = Math.max(0, e.responseEnd - t0); if (e.encodedBodySize && D.real) f.bytes = e.encodedBodySize; total = files.reduce((a, x) => a + x.bytes, 0); } } });
      po.observe({ type: 'resource', buffered: true }); } catch {}
  t0 = performance.now(); draw(0); raf = requestAnimationFrame(loop);
}
})();
