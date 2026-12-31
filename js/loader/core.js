// the first visit's loader: real progress, a clock, the white sheet, the hand-off to the page under it. inlined first
// (src/components/Loader.astro), so it can't import anything
(() => {
const D = window.__bootData, html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const conn = navigator.connection, coarse = matchMedia('(pointer: coarse)').matches;
const slowNet = !!conn && (conn.saveData === true || /^(slow-2g|2g|3g)$/.test(conn.effectiveType || ''));
const mem = navigator.deviceMemory || 8, cpu = navigator.hardwareConcurrency || 8;
const lowEnd = (innerWidth <= 640 || coarse) && (mem <= 2 || (/Android/i.test(navigator.userAgent || '') && mem <= 4 && cpu <= 4));
// whoever has already waited this long for the first byte gets the short version, whatever their phone says
const lean = slowNet || lowEnd || performance.now() > 1200;
const SWEEP = 720, OPEN = 900;                               // the quickest it ever fills; how long the page takes to open

html.classList.add('boot-hold', 'boot-name', 'booted');
const style = document.createElement('style');
style.textContent = `
html.boot-hold{overflow:hidden}
html.boot-hold .in{animation-play-state:paused!important}
html.booted .mark.in{animation:none!important;opacity:1!important;translate:-50% 0;filter:none}
html.booted .load .wm-l path,html.booted .load .wm-f rect{animation:none!important}
html.booted .wait{display:none!important}
/* the real name waits under this one, and takes over once it has come to rest */
html.boot-name .mark .wm{visibility:hidden}
/* the sheet's own fade is what brings the hint in. a second one from nothing would only hide it for longer */
html.boot-hold .hint{visibility:hidden}
html.booted .hint.in{animation:none!important;opacity:1!important}
#boot{position:fixed;inset:0;z-index:1000;overflow:hidden;color:#1f1d1b;touch-action:none;cursor:default;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
#boot .b-bg{position:absolute;inset:0;background:#fff}
#boot canvas{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}
/* the same box as the real .mark / .wm, so the hand-off doesn't move a pixel */
#boot .b-mark{position:absolute;left:50%;top:25svh;translate:-50% 0;width:clamp(320px,40vw,600px);line-height:0}
#boot .b-mark>svg{width:100%;height:auto;display:block;overflow:visible}
@media(max-width:640px){#boot .b-mark{top:21svh;width:min(84vw,360px)}}
@media(max-height:640px) and (min-width:641px){#boot .b-mark{top:20svh}}
#boot .b-say{position:absolute;left:0;right:0;bottom:max(9svh,44px);margin:0;text-align:center;font:500 15px/1.3 system-ui,sans-serif;color:#6b6763;opacity:0;transition:opacity .4s}
#boot .b-say.on{opacity:1}
.b-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}`;
document.head.appendChild(style);

const files = D.files.map(f => ({ bytes: f.bytes, re: new RegExp(f.m), type: f.type, done: false }));
let total = files.reduce((a, f) => a + f.bytes, 0);
let arrived = false, skipping = false, gone = false, lifting = false, liftDone;
const lift = new Promise(r => liftDone = r);
let def, view, root, bg, live, say, box, raf = 0, t0 = 0, last = 0;
let v = 0, vel = 0, p = 0, gained = 0, best = 0, rate = 0, doneAt = null, fadeAt = 0, po = null;

const NS = 'http://www.w3.org/2000/svg';
window.__boot = {
  el(tag, p, a) { const e = p.appendChild(document.createElementNS(NS, tag)); for (const k in a) e.setAttribute(k, a[k]); return e; },
  // set an attribute only when it changes; null takes it away
  put(e, k, v) { const c = e.was ||= {}; if (c[k] !== v) { c[k] = v; if (v === null) e.removeAttribute(k); else e.setAttribute(k, v); } },
  glyphs: D.glyphs, cells: D.cells, reduced, lowEnd, clamp, lift,
  arrived() { arrived = true; },
  take(d) { mount(d); },
  skip() { skipping = true; },
};

function dispose() {
  cancelAnimationFrame(raf);
  po?.disconnect(); po = null;
  removeEventListener('keydown', onKey); removeEventListener('resize', onResize);
  view?.dispose?.(); view = null;
  delete window.__bootData;
}
const onKey = e => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') skipping = true; };

// real progress: bytes that have landed, plus a creep toward the next file at the speed the last ones came in. it can only
// ever cover part of that file, so a dead network brings it to a stop
function measure(t) {
  // the page under the sheet is real html: once it's all here and its lettering is too, it's worth more than the wait for
  // its scripts. the garden plants itself when they land, and a tap before that is kept (index.astro)
  if (!arrived && document.readyState !== 'loading' && files.some(f => f.done && f.type)) arrived = true;
  if (arrived || skipping) return 1;
  let got = 0, next = null;
  for (const f of files) if (f.done) got += f.bytes; else if (!next || f.bytes < next.bytes) next = f;
  if (got > best) { best = got; gained = t; rate = got / Math.max(t, 300); }
  const n = next ? next.bytes : total * .06, tau = clamp(n / (rate || 25), 600, 5000);
  return Math.min(.96, got / total * .96 + n / total * .8 * (1 - Math.exp(-(t - gained) / tau)));
}

// v is what's shown. it has weight: it gathers speed and gives it up, never jumps, never goes back
function step(t) {
  const dt = clamp(t - last, 0, 64); last = t;
  p = Math.max(p, t > 20000 ? 1 : measure(t));               // 20 s: never trap anyone behind a loader
  // after a real wait the rest fills slower than on a quick visit: a rush at the end would undo the calm
  const top = skipping ? 4 / SWEEP : 1 / (t > 2000 ? SWEEP * 1.6 : SWEEP), want = Math.min(top, Math.max((p - v) / 340, p >= 1 ? top * .3 : 0));
  vel += (want - vel) * (1 - Math.exp(-dt / (skipping ? 30 : want > vel ? 130 : 200)));
  v = Math.min(p, v + vel * dt);
  if (v >= p) vel = 0;
  if (v >= 1 && doneAt === null) { doneAt = t; live.textContent = 'Ready'; }
}

// the box of .wm, worked out rather than measured: no layout is forced on the first frame
function onResize() {
  const W = innerWidth, H = innerHeight, phone = W <= 640;
  const w = phone ? Math.min(W * .84, 360) : clamp(W * .4, 320, 600);
  box = { x: (W - w) / 2, y: H * (phone ? .21 : H <= 640 ? .2 : .25), w, u: w / 2782, W, H };
  view?.resize(box);
}

function draw(t) {
  step(t);
  const stalled = p >= 1 ? 0 : t - gained;
  view.render({ t, v, p, stalled, fast: skipping });
  // the only words it says, and only when it's really stuck
  const talk = t > 4000 && stalled > 2500;
  if (talk && !say.style.fontFamily) say.style.fontFamily = document.fonts?.check('500 15px Allo') ? 'Allo,system-ui,sans-serif' : 'system-ui,sans-serif';
  say.classList.toggle('on', talk);
  // the page opens outward from the flower while the name is still settling
  const from = doneAt !== null && !lifting && view.open(t);
  if (from) { lifting = from; fadeAt = t; html.classList.remove('boot-hold'); scrollTo(0, 0); root.style.pointerEvents = 'none'; liftDone(); }
  if (lifting) {
    const k = clamp((t - fadeAt) / (skipping || lean ? OPEN * .6 : OPEN));
    if (reduced || lowEnd) bg.style.opacity = 1 - k;
    else {
      const [x, y] = lifting, soft = innerWidth > 640 ? 170 : 110, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + soft;
      const m = far * (1 - (1 - k ** 1.7) ** 2.6);
      bg.style.webkitMaskImage = bg.style.maskImage = `radial-gradient(circle at ${x.toFixed(1)}px ${y.toFixed(1)}px,transparent ${Math.max(0, m - soft).toFixed(1)}px,#000 ${m.toFixed(1)}px)`;
    }
    if (k >= 1 && view.still(t)) { gone = true; html.classList.remove('boot-name'); root.remove(); dispose(); }
  }
}
// a loader must never be what breaks the page: any error drops the sheet and lets the page carry on
function bail(e) { console.warn('loader', e); gone = true; html.classList.remove('boot-hold', 'boot-name'); root?.remove(); try { dispose(); } catch {} liftDone(); }
const loop = ts => { try { draw(Math.max(last, ts - t0));   /* a frame can be stamped just before t0 */ } catch (e) { return bail(e); } if (!gone) raf = requestAnimationFrame(loop); };

function mount(d) {
  def = d;
  root = document.createElement('div'); root.id = 'boot';
  root.innerHTML = `<div class="b-bg"></div><div class="b-mark"><svg viewBox="-4 -751 2782 781" aria-hidden="true"></svg></div><p class="b-say" aria-hidden="true">Slow connection. ${coarse ? 'Tap' : 'Click'} to skip.</p><p class="b-sr" role="status">Loading Soumik’s portfolio</p>`;
  bg = root.children[0]; say = root.children[2]; live = root.children[3];
  document.body.prepend(root);
  root.addEventListener('pointerdown', () => { skipping = true; });
  addEventListener('keydown', onKey); addEventListener('resize', onResize);
  try { onResize(); view = def.mount({ root, svg: root.querySelector('svg'), B: window.__boot }); view.resize(box); } catch (e) { return bail(e); }
  try {
    po = new PerformanceObserver(list => {
      for (const e of list.getEntries()) {
        const path = new URL(e.name).pathname, f = files.find(f => !f.done && f.re.test(path));
        if (!f) continue;
        f.done = true; if (e.encodedBodySize && D.real) f.bytes = e.encodedBodySize;
      }
      total = files.reduce((a, f) => a + f.bytes, 0);
    });
    po.observe({ type: 'resource', buffered: true });
  } catch {}
  t0 = performance.now(); loop(t0);
}
})();
