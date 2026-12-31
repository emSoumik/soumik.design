// night · the night garden. One clock, s (seconds into the night), runs the evening and the arrival of
// the night, so the toggle can turn it round at any moment and everything plays back the way it came. how the
// evening runs on it is the take in takes.js:
//
//   0 – 2.7 s   the valley develops out of the white page like a print: the meadow first, through thinning mist.
//               the day's flowers shiver, shed a few petals and sink into it, in a wave out from the button (0 – 1.5)
//   .7 – 2.7    the sun comes down the sky in golden hour, slows as it reaches the hills, lingers and sinks behind
//               the left flank; the type turns cream as it goes (2.7 s)
//   2.7 – 4.6   an afterglow, then blue hour to night: the windows light, the stars come out, the moon rises on the
//               right and settles (2.9 – 4.9). the camera stays put
//   after 4.6   the first flowers of light grow in the meadow (blooms.js); s rests at NIGHT (5.1)
//   after       the night garden: the grass sways and parts round the pointer, taps grow more light, and the glass
//               guests arrive as it fills (insects.js). the night's own clock X.t (ms) runs on
//
// Toggle back and s runs home in the take's back seconds: the light sinks, the guests go, the sun comes back up, the
// flowers rise again.
// The drift: after a while of planting in the day garden the world wakes behind the day page (nothing is taken over:
// the day garden stays live and takes the taps), and s slides over DRIFT.ms to HOLD, sunset, and holds. the toggle
// carries the night on from there; back from the night it's plain day again.
// Layers: the world on one WebGL canvas behind the hero, and the light on another screened over it (light.js). They
// ride the page: the night scrolls with the hero and pauses while it's scrolled away.
import { clamp, lerp, reduced, note } from './core.js';
import { createLight } from './light.js';
import { createWorld } from './world.js';
import { createFireflies } from './fireflies.js';
import { createBlooms } from './blooms.js';
import { createFar } from './far.js';
import { curve } from './world-art.js';
import { TAKE, DRIFT as EVE0 } from './takes.js';

// the drift keeps the first, slow evening: the valley stitched in from REV0 to REV1, its light on lightAt0
const REV0 = EVE0.dev[0], REV1 = EVE0.dev[1];
const lightAt0 = curve(EVE0.light), devAt0 = s => sstep(REV0, REV1, s);
export const sstep = (a, b, v) => { const f = clamp((v - a) / (b - a)); return f * f * (3 - 2 * f); };
// the night buzzes for one thing only, a flower you plant, and barely: a buzz for every landing, bloom and bug was far too much
const PLANT_BUZZ = 6;
// the drift: the evening is earned. it starts once the day garden has had a real stretch of planting (a gap over
// DRIFT.gap doesn't count as planting), and takes DRIFT.ms to reach HOLD: the sun on the hills, still light enough
// for the dark type (dark is T > .56)
const DRIFT = {
  taps: 14,       // plants needed, together with act
  act: 30000,     // ms of planting needed, together with taps
  slow: 75000,    // or this much planting, for a slow planter ...
  slowTaps: 6,    // ... with at least this many plants
  gap: 12000,     // a pause longer than this between plants doesn't count as planting
  ms: 110000,     // how long the drift takes to reach HOLD
};
// a night carried on from a drift starts the day flowers' fall at FALL0 on their own clock, so it plays from the top
const HOLD = 5.3, FALL0 = 0;
// the drift's clock (s) against how far it has come (du): the first ~12 s only the faintest stitches at the foot of
// the page, the middle carries the valley in, and it settles gently into the light at HOLD. it starts at REV0, as
// nothing shows before it
const driftAt = curve([[0, REV0], [.11, 1.5], [.36, 2.45], [.64, 3.55], [.84, 4.55], [1, HOLD]]);
// the drift's light and stitching at du: the old evening's, slow and from the ground up, whatever the take
const driftT = du => lightAt0(driftAt(du)), driftDev = du => devAt0(driftAt(du));
// the next frame, painted: what a press shows at once (the icon, its note) reaches the screen before the night is set up
const painted = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

const CSS = `
.nt5-gl { image-rendering: auto; mix-blend-mode: screen; }
.nt5-world { image-rendering: auto; }
/* the type and top controls shift colour smoothly with the light (never blanket-overriding * with !important) */
:root.nt5-on .hero .mark, :root.nt5-on .hero .cw, :root.nt5-on .hero .top .snd, :root.nt5-on .hero .top .clear {
  transition: color .8s ease, background-color .8s ease, border-color .8s ease; }
/* the night rides the page natively: absolute at the page's top, locked to the hero's height so mobile url bars never shift it */
:root.nt5-on .nt-layer, :root.nt5-on .nt-stage { position: absolute; }
:root.nt5-on .nt-stage { inset: 0 0 auto 0; touch-action: pan-y; -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; -webkit-tap-highlight-color: transparent; }
/* the night's one line of help, set like the day's hint just above the dock; it comes once the night is here and goes at the first plant */
.nt5-hint { --ink: #f6efd2; position: absolute; left: 50%; bottom: calc(var(--dock, 22px) + 64px); translate: -50% 0; font: 500 15px/1.2 var(--pixel); letter-spacing: .01em; color: var(--ink); white-space: nowrap;
  text-shadow: 0 0 14px rgba(4, 14, 32, .9), 0 1px 3px rgba(4, 14, 32, .7); padding: 6px 12px; pointer-events: none; opacity: 0; transform: translateY(6px); filter: blur(4px); transition: opacity .4s ease, transform .4s ease, filter .4s ease; }
.nt5-hint.on { opacity: 1; transform: none; filter: none; transition-duration: .7s; transition-timing-function: cubic-bezier(.22, 1, .36, 1); }
/* the day's stitched flower over the words, in hues that hold on the dark */
.nt5-hint { display: flex; flex-direction: column; align-items: center; gap: 10px; }
@media (prefers-reduced-motion: no-preference) { .nt5-hint .pf { animation-name: nt-pf-hue; } }
@keyframes nt-pf-hue { 0% { color: #ff7a66; } 25% { color: #ff9cc4; } 50% { color: #8ea6ff; } 75% { color: #ffa25e; } }
.nt5-hint:not(.on) .pf, .nt5-hint:not(.on) .pf * { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) { .nt5-hint { transform: none; filter: none; } }
@media (max-width: 640px) { .nt5-hint { bottom: calc(var(--dock, 22px) + 58px); } }
/* the dock at night: dark glass, the about half clear, the work half lit cream (outranks core.js's old pixel-button colours) */
:root.nt-dark .hero .ui .nav { background: rgba(12, 17, 46, .62); box-shadow: inset 0 0 0 1px rgba(246, 239, 210, .14), inset 0 1px 0 rgba(255, 255, 255, .08), 0 18px 40px -16px rgba(0, 0, 0, .7); }
:root.nt-dark .hero .ui .nav button[data-about] { background: transparent; }
:root.nt-dark .hero .ui .nav .ic { background: #f2c94c; }
:root.nt-dark .hero .ui .nav button[data-work] { background: #f6efd2; color: #0d1236; }
@media (hover: hover) and (pointer: fine) {
  :root.nt-dark .hero .ui .nav button[data-about]:hover { background: rgba(246, 239, 210, .1); }
  :root.nt-dark .hero .ui .nav button[data-work]:hover { background: #fff; }
}
/* the i of the name: the sunflower shuts into a bud as the light goes, and opens at night as a moonflower */
:root.nt5-on .wm-f rect { transition: fill .45s steps(3), opacity .3s steps(2); transition-delay: calc(var(--k) * 26ms); }
:root.nt5-shut .wm-f rect.o { opacity: 0; }
:root.nt5-shut .wm-f rect.i { fill: #5d8a3e; } :root.nt5-shut .wm-f rect.c { fill: #8aac4c; }
:root.nt5-moon .wm-f rect.o, :root.nt5-moon .wm-f rect.i { fill: #eef1ff; } :root.nt5-moon .wm-f rect.o2 { fill: #c3cff7; }
:root.nt5-moon .wm-f rect.r { fill: #dce4ff; } :root.nt5-moon .wm-f rect.c { fill: #fff0b8; }
:root.nt5-moon .wm-f rect.s { fill: #2f7a70; } :root.nt5-moon .wm-f rect.s2 { fill: #24605a; } :root.nt5-moon .wm-f rect.l { fill: #3d9584; }
.nt5-halo { position: absolute; left: 0; top: 0; z-index: 0; opacity: 0; transition: opacity 1.6s ease; pointer-events: none; will-change: opacity; }
:root.nt5-on .mark h1 { position: relative; }
:root.nt5-on .mark h1 > .wm:not(.nt5-halo) { position: relative; z-index: 1; }
:root.nt5-moon .nt5-halo { opacity: .85; }
@media (prefers-reduced-motion: reduce) { :root.nt5-on .wm-f rect { transition-delay: 0s; } }
/* the drift: the world and its light come in behind the day page, which keeps the pointer */
:root.nt5-drift .nt5-world, :root.nt5-drift .nt5-gl { display: block; position: absolute; }
/* stay transparent over the emerging meadow,soft contrast shadow during desktop drift, never an opaque cream pill */
:root.nt5-drift .hero :is(.hint, .clear) { text-shadow: 0 1px 10px rgba(255, 252, 246, .75); }
/* the day hint fades out immediately when toggling into night instead of flashing a dead pill */
:root.nt-on .hero .hint { opacity: 0 !important; visibility: hidden; pointer-events: none; transition: opacity .26s ease, visibility 0s .26s !important; }
`;

// the guests (and their wings) come only once the night is here, so their code follows it in. until it lands there are
// none; a night already running takes them up as they arrive
function laterInsects(X) {
  let real = null, on = false;
  const idle = { mount() { on = true; }, unmount() { on = false; }, hover: () => false, pick: () => null, poke() {}, tap: () => false, state: () => [], lights: () => [] };
  import('./insects.js').then(m => { real = m.createInsects(X); if (on) real.mount(X); }, e => console.warn('[night] no guests', e));
  return new Proxy({}, { get: (_, k) => (real || idle)[k] });
}

export function createScene(N, cfg = {}) {
  const root = document.documentElement, garden = document.getElementById('garden'), hero = document.querySelector('.hero');
  const viewSize = () => ({ w: hero?.clientWidth || innerWidth, h: hero?.clientHeight || innerHeight });
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const light = createLight(N), sound = cfg.sound, clearCtrl = cfg.clear;

  // ---- the shared state every part reads. positions are css px in the hero's own space (the page at scroll 0);
  // .hero .mark and .hero .top are in hero flow (constant across scroll), only fixed body > .nav shifts by scrollY
  let heroBoxes = [], navFixed = null, boxes = [], navBoxes = [], boxesStale = true, lastBoxY = -1;
  const refreshAvoidEls = () => { boxesStale = true; };
  addEventListener('resize', refreshAvoidEls, { passive: true });
  addEventListener('animationend', e => { if (e.target?.classList?.contains?.('in')) boxesStale = true; }, true);
  new MutationObserver(refreshAvoidEls).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  const syncAvoid = () => {
    const sy = scrollY;
    if (boxesStale) {
      boxesStale = false;
      heroBoxes = [];
      for (const el of document.querySelectorAll('.hero .mark, .hero .top')) {
        const r = el.getBoundingClientRect();
        if (r.width && r.height) heroBoxes.push([r.left, r.top + sy, r.right, r.bottom + sy]);
      }
      const nav = document.querySelector('body > .nav');
      const nr = nav?.getBoundingClientRect();
      navFixed = nr && nr.width && nr.height ? [nr.left, nr.top, nr.right, nr.bottom] : null;
      lastBoxY = -1;
    }
    if (sy !== lastBoxY) {
      lastBoxY = sy;
      if (navFixed) {
        const nb = [navFixed[0], navFixed[1] + sy, navFixed[2], navFixed[3] + sy];
        navBoxes = [nb];
        boxes = [...heroBoxes, nb];
      } else {
        navBoxes = [];
        boxes = heroBoxes;
      }
    }
  };
  const v0 = viewSize();
  const X = {
    N, light, sound, cfg, reduced, EVE: 0, NIGHT: 0, take: null, ground: false,
    s: 0, T: 0, dev: 0, night: 0, t: 0, dt: 16, on: false, active: false,
    W: v0.w, H: v0.h, mobile: v0.w <= 640, P: null,
    pointer: { x: -1e4, y: -1e4, vx: 0, speed: 0, over: false, down: false, type: 'mouse', at: 0, downAt: -1, stillAt: 0, hold: false, cx: null, cy: null, vcx: 0, vcy: 0, pred: null },
    plantBuzz() { sound?.haptic?.(PLANT_BUZZ); },
    avoid(pad = 8) {
      syncAvoid();
      return pad ? boxes.map(([a, b, c, d]) => [a - pad, b - pad, c + pad, d + pad]) : boxes;
    },
    nav() { syncAvoid(); return navBoxes; },
    frame: 0,
    free(x, y, pad = 8) {
      syncAvoid();
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (x >= b[0] - pad && x <= b[2] + pad && y >= b[1] - pad && y <= b[3] + pad) return false;
      }
      return true;
    },
    dirty: true,
  };
  const world = createWorld(N, X), flies = createFireflies(N, X), flowers = createBlooms(X), insects = laterInsects(X), far = createFar(X);
  X.world = world;
  Object.assign(X, { world, flies, flowers, insects });
  // the take this night plays (takes.js)
  let lightAt, devAt, EVE, NIGHT, BACK;
  const use = () => {
    const tk = TAKE;
    // devOut: the valley comes in fastest at the press and settles (ease-out), still 0 at s 0 so the way home ends on the page
    const [d0, d1] = tk.dev, out = s => 1 - (1 - clamp((s - d0) / (d1 - d0))) ** 2;
    X.take = tk; lightAt = curve(tk.light); devAt = tk.devOut ? out : s => sstep(d0, d1, s);
    X.EVE = EVE = tk.EVE; X.NIGHT = NIGHT = tk.NIGHT; BACK = NIGHT / tk.back;
  };
  use();
  // the take's s for a light T: the last moment it's still that light (so a flat stretch at the start picks its end)
  const sAt = T => { let lo = 0, hi = EVE; if (lightAt(hi) <= T) return hi; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (lightAt(m) <= T) lo = m; else hi = m; } return lo; };
  // gl: world's core programs are built and drawn once; lightOk: light layer settled (runs in parallel during sunset)
  // glReady(): resolves once gl is
  let glRes = null, glWait = null;
  const glReady = () => gl ? Promise.resolve() : (glWait ||= new Promise(r => { glRes = r; }));
  let gl = false, lightOk = false, lightSized = false, loadingShown = false, nightClearShown = false;
  // the hint is only in the page while the night is
  const hintEl = document.createElement('div'); hintEl.className = 'nt5-hint'; hintEl.setAttribute('aria-hidden', 'true');
  const hintWords = document.createElement('span'), pf = document.querySelector('#hint .pf');
  if (pf) hintEl.append(pf.cloneNode(true));
  hintEl.append(hintWords);
  let hintDone = false, nightPlants = 0;
  let fullSaid = false;
  // unified top-left clear handler (claims index.astro's #clear while night is active)
  const handleNightClear = (btn) => {
    if (!live()) return;
    const r = btn.getBoundingClientRect(), n = flowers.clear(r.left + r.width / 2, r.bottom + scrollY);
    if (!n) return;
    btn.classList.remove('dig'); void btn.offsetWidth; btn.classList.add('dig');
    hintDone = false; hintStep = hintMore = 0; nightPlants = 0; nightClearShown = false; fullSaid = false;
    dockAway(false);
    clearCtrl?.resetHint?.(); clearCtrl?.show?.(false); X.dirty = true;
  };
  // the i of the name: each square of the sunflower knows its part, so it can shut into a bud and open as a moonflower
  const logo = { at: 0, halo: null,
    mount() {
      // its intro (ink, then stitches) would hold the squares' colours: let it finish, then let go of it
      const h1 = document.querySelector('.mark h1');
      if (h1?.classList.contains('load')) Promise.all(h1.getAnimations({ subtree: true }).map(a => a.finished)).then(() => h1.classList.remove('load'), () => {});
      const rects = [...document.querySelectorAll('.wm-f rect')];
      if (!rects.length || logo.halo) return;
      const col = r => Math.round((+r.getAttribute('x') - 2033) / 62), row = r => Math.round((+r.getAttribute('y') + 722) / 62);
      const OUTER = new Set(['0,1', '0,3', '1,0', '1,4', '2,0', '2,4', '3,0', '3,4', '4,1', '4,3']);
      for (const r of rects) {
        const f = r.getAttribute('fill'), k = row(r) + ',' + col(r);
        r.classList.add(f === '#35a64b' ? 'l' : f === '#16702d' ? 's2' : f === '#1f8a3a' ? 's' : f === '#9b5a14' ? 'c' : f === '#d98a1c' ? 'r' : OUTER.has(k) ? (f === '#f5ae1f' ? 'o2' : 'o') : 'i');
        if (f === '#d98a1c') r.classList.add('i');
      }
      // a soft halo behind the head at night: a blurred copy of it, in its own svg laid under the name's, so its fade
      // runs on the compositor and the blur is drawn once (inside the name's svg it repainted with every square's step)
      const svg = rects[0].ownerSVGElement, NS = 'http://www.w3.org/2000/svg';
      const hs = document.createElementNS(NS, 'svg'); hs.setAttribute('class', 'wm nt5-halo'); hs.setAttribute('viewBox', svg.getAttribute('viewBox')); hs.setAttribute('aria-hidden', 'true');
      hs.innerHTML = '<defs><filter id="nt5-blur" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="46"/></filter></defs>';
      const g = document.createElementNS(NS, 'g'); g.setAttribute('filter', 'url(#nt5-blur)');
      for (const r of rects) if (!/^(l|s|s2)$/.test(r.getAttribute('class').split(' ')[0])) { const c = r.cloneNode(); c.removeAttribute('style'); c.removeAttribute('class'); c.setAttribute('fill', '#b9c8ff'); g.append(c); }
      hs.append(g); svg.before(hs); logo.halo = hs;
    },
    tick(X) {
      // shut through blue hour, open once the first light is up; back the other way as the night goes
      const want = X.night > .35 ? 2 : X.T > .6 ? 1 : 0;
      if (want === logo.at) return;
      logo.at = want; root.classList.toggle('nt5-shut', want === 1); root.classList.toggle('nt5-moon', want === 2);
    },
    unmount() {
      logo.at = 0; root.classList.remove('nt5-shut', 'nt5-moon');
      logo.halo?.remove(); logo.halo = null;
    },
  };
  const glow = { g: 0, px: 0, py: 0,
    touch: () => X.pointer.type !== 'mouse',
    // where the light sits this frame: under the cursor where it will be when this frame shows, not where the last
    // event left it. chrome predicts the path (getPredictedEvents); elsewhere the cursor's own velocity carries it one
    // frame on. a cursor that has stopped gets no lead, so it never overshoots a still pointer
    aim() {
      const P = X.pointer;
      if (glow.touch() || !P.over) return P;
      const age = performance.now() - (P.mt || 0);
      let x = P.cx, y = P.cy;
      if (age < 40) {
        if (P.pred) { x = P.pred.x; y = P.pred.y; }
        else { const lead = Math.min(frameMs, 24); x += clamp(P.vcx * lead, -32, 32); y += clamp(P.vcy * lead, -32, 32); }
      }
      return { x, y: y + scrollY };
    },
    tick(X) {
      const P = X.pointer, dt = Math.min(.05, X.dt / 1000), tc = glow.touch();
      let want = 0;
      if (X.night > .3 && P.over) want = tc ? (P.down ? (P.hold ? 1.5 : 1) : 0) : (P.y > world.ground(P.x) - 10 && X.t - P.stillAt < 2000 ? 1 : 0);
      glow.g += (want - glow.g) * Math.min(1, dt * (want > glow.g ? (tc ? 18 : 6) : (tc ? 6 : 1.6)));
      if (glow.g < .004) glow.g = 0;
      if (glow.g && (P.x !== glow.px || P.y !== glow.py || Math.abs(want - glow.g) > .02)) X.dirty = true;
      glow.px = P.x; glow.py = P.y;
    },
    unmount() { glow.g = 0; },
    draw(L) {
      if (!glow.g) return;
      const P = X.pointer;
      if (glow.touch()) L.glow(P.x, P.y + 12, 54, [1, .8, .5], { halo: .6, k: .12 * glow.g, sx: 1.1 });
      else { const a = glow.aim(); L.glow(a.x, a.y + 3, 40, [1, .78, .46], { halo: .7, k: .07 * glow.g, sx: 1.6 }); }
    },
    lights() {
      if (!glow.g) return [];
      const P = glow.aim(), c = N.cell, tc = glow.touch();
      return [{ x: P.x / c, y: (P.y + (tc ? 10 : 0)) / c, r: (tc ? 90 : 70) / c, k: (tc ? .5 : .32) * glow.g, tint: '#ffcf8a', warm: 0 }];
    },
  };
  const parts = [world, flies, flowers, insects, glow, logo, far];

  // every light the pixel world should catch, in screen cells: { x, y, r, k, tint, warm }
  X.lights = () => [...flowers.lights(), ...insects.lights(), ...flies.lights(), ...glow.lights()];

  // ---- the clock
  let s = 0, target = false, active = false, stopLoop = null, lastT = 0, lastWorld = -1e9, lastTq = -1, darkOn = false, leftAt = 0;
  // du: how far the drift has come (0..1). fallOff: the day flowers' fall runs at s - fallOff; null while the day garden
  // itself still shows, so the world's copy of it stays hidden. drifted: the day's flowers as the drift found them
  let du = 0, fallOff = 0, drifted = [];
  // a night carried on from the drift keeps the stitches it had (floor, at floorS), easing off only on the way home
  let floor = 0, floorS = 1, ever = false, needResize = false;
  // and eases from the drift's light and valley into the take's over half a second of its clock, where the take is ahead;
  // turned home before that, the valley thins out from where the drift had it
  let ease = null;
  const D = { freeze: false };
  let frameMs = 16;
  // the hero's height, kept by a ResizeObserver: read in every frame, it would force a layout whenever styles changed
  let heroH = hero?.offsetHeight || innerHeight;
  if (hero && 'ResizeObserver' in window) new ResizeObserver(() => { heroH = hero.offsetHeight; }).observe(hero);
  const away = () => scrollY > (heroH || innerHeight) * .95 || root.hasAttribute('data-night-paused');
  // perceptual fade-out curve as the hero leaves the viewport (1 at top, 0 before projects take the screen)
  const scrollLevel = () => {
    const h = X.H || hero?.clientHeight || innerHeight;
    const u = clamp((scrollY / h - .1) / .68);
    const k = u * u * (3 - 2 * u);
    return (1 - k) * (1 - k);
  };
  const syncScrollAudio = () => { if (active) sound?.scroll?.(scrollLevel()); };
  // while the page scrolls, the scroll gets the gpu: the meadow and the light draw every other frame (their canvases
  // ride the page on their own), and at display rate again once it stops
  let scrollAt = -1e9, paused = false;
  const resumeLoop = () => {
    if (!paused || !active || away() || document.hidden) return;
    paused = false; lastT = 0;
    stopLoop = N.loop(frame);
  };
  document.addEventListener('visibilitychange', resumeLoop);
  addEventListener('night:sync', resumeLoop);
  addEventListener('scroll', () => {
    scrollAt = performance.now(); syncScrollAudio();
    resumeLoop();
    const P = X.pointer;
    if (P.over && P.type === 'mouse' && P.cy != null) { P.y = P.cy + scrollY; P.pred = null; X.dirty = true; }
  }, { passive: true });
  const applyResize = () => {
    const b = viewSize();
    X.W = b.w; X.H = b.h; X.mobile = b.w <= 640;
    N.stage.style.height = b.h + 'px';
    if (lightSized) light.size();
    for (const p of parts) p.resize?.(X);
    syncScrollAudio();
    X.dirty = true;
  };

  function frame(t) {
    if (!active) return false;
    const dt = Math.min(250, lastT ? t - lastT : 16); lastT = t;
    const gone = away();
    // the programs aren't built yet: the press has shown (the icon turns), the night waits for them (or, turned back
    // meanwhile, never comes)
    if (!gl) { if (!target && !X.drift) { finish(); return false; } return; }
    if (loadingShown) { loadingShown = false; cfg.onLoading?.(false, true); }
    if (icon !== iconTo && !iconT) stepIcon();
    if (!D.freeze) {
      // the story never leaps: a frame far longer than this device's usual (the press's first work, a stall) moves it
      // no further than two usual frames, so a slow phone still runs at its own pace and only the hitch is absorbed
      const st = Math.min(dt, Math.max(34, 2 * frameMs)); frameMs += (Math.min(dt, 100) - frameMs) * .08;
      if (target) { if (!gone) s = Math.min(NIGHT, s + st / 1000 * (reduced ? X.take.rm : 1)); }
      // drifting: the evening comes on slowly behind the day, and holds
      else if (X.drift) { if (!gone) { du = Math.min(1, du + st / DRIFT.ms); s = sAt(driftT(du)); } }
      // going back: the night holds while the flowers go back into the soil (a moment at most), then the sky turns.
      // scrolled away, nothing would play, so it doesn't wait
      else s = Math.max(!gone && flowers.leaving?.() && X.t - leftAt < X.take.hold * 1000 ? Math.min(s, NIGHT - .25) : 0, s - st / 1000 * BACK * (reduced ? 1.6 : 1));
    }
    if (!target && !X.drift && s <= 0) { finish(); return false; }
    // scrolled away (or tab hidden): actually stop N.loop instead of spinning 60/120Hz forever
    if (gone || document.hidden) {
      if (target || X.drift) { paused = true; lastT = 0; return false; }
      return;
    }
    if (needResize) { needResize = false; applyResize(); }
    X.dt = dt; X.t += D.freeze ? 0 : dt; X.frame++;
    X.scrolling = performance.now() - scrollAt < 220;
    X.s = s; X.night = clamp((s - EVE) / (NIGHT - EVE));
    // the night's sun has developed where the sundown wait left its own: that one can go now
    if (X.sunFrom && !X.sunTaken && s > 1.1) { X.sunTaken = true; cfg.sunTaken?.(); }
    if (X.drift) { X.T = driftT(du); X.dev = driftDev(du); }
    else {
      X.T = lightAt(s); X.dev = Math.max(devAt(s), floor * clamp(s / floorS));
      if (ease && s < ease.s) X.dev = Math.min(X.dev, ease.dev * clamp(s / ease.s));
      else if (ease) { const k = sstep(ease.s, ease.s + .5, s); X.T = lerp(ease.T, X.T, k); X.dev = lerp(Math.min(ease.dev, X.dev), X.dev, k); if (k >= 1) ease = null; }
    }
    X.P = world.update(X.T);
    if (!X.drift && X.P.dark !== darkOn) { darkOn = X.P.dark; N.dark(darkOn); }
    if (X.t - X.pointer.at > 80) X.pointer.vx *= .85;
    X.pointer.speed *= .9;
    // during the drift it only sets the evening mood on the day's audio
    sound?.update(X);
    // a finger that has stayed put on bare ground becomes a hold
    // (with nobody out there's no visit to be had: it stays a tap, and plants on release)
    if (press && !press.bug && !P.hold && P.type !== 'mouse' && X.t - P.downAt >= 450 && !flowers.pressing?.() && insects.state().length) { P.hold = true; X.dirty = true; }
    for (const p of parts) p.tick?.(X);
    // the pixel butterfly flies under a still cursor, and away from it
    // and blooms come and go under it, so the cursor is asked again a few times a second
    if (P.over && P.type === 'mouse' && live() && X.frame % 8 === 0 && insects.hover(P.x, P.y) !== overBug) point(P.x, P.y);
    const showClear = target && X.night >= .98 && nightPlants >= 2 && flowers.count() > 0;
    if (showClear !== nightClearShown) {
      nightClearShown = showClear;
      if (!showClear && document.activeElement?.id === 'clear') N.toggleEl.focus();
      clearCtrl?.show?.(showClear);
    }
    if (showClear && flowers.count() >= flowers.cap()) clearCtrl?.hint?.('meadow’s full:clear to plant fresh');
    hint();
    // the pixel world steps: it repaints when the evening moves, eight times a second for its own life, or at once
    // after input
    const Tq = Math.round(X.T * 2000 + X.dev * 1000);
    if (X.dirty || Tq !== lastTq || X.t - lastWorld >= 125) { lastTq = Tq; lastWorld = X.t; X.dirty = false; world.paint(fallX()); }
    // the meadow and the light run at display rate (half of it while the page scrolls)
    if (t - scrollAt < 150 && X.frame & 1) return;
    world.draw(X);
    // the world fades the day garden over to its copy as the evening starts; while the day garden is the one showing,
    // it stays. reduced motion: the drift comes in as a slow fade of the whole world, so nothing grows
    if (fallOff == null) garden.style.opacity = '';
    if (X.drift && reduced) world.canvas.style.opacity = String(sstep(0, .6, du));
    // lazily allocate light's half-float FBOs once settled and close to night, never blocking the press
    if (lightOk && !lightSized && (s >= EVE - 1.4 || X.drift)) { light.size(); lightSized = true; }
    if (!lightOk || !lightSized) return;
    light.begin();
    glow.draw(light);
    far.draw(light);
    flowers.draw(light, X);
    insects.draw(light, X);
    flies.light?.(light, X);
    light.end({ bk: .95, fade: 1, shade: X.nav().map(nb => [nb[0] - 6, nb[1] - 6, nb[2] + 6, nb[3] + 10, .62]) });
  }

  // the dock leaves the meadow to them once they're playing in it (js/dock/aside.js)
  const dockAway = on => dispatchEvent(new CustomEvent('night:play', { detail: on }));

  // one line at a time: plant one; once that flower has opened, burst it; then it leaves them to it
  let hintStep = 0, hintLine = '', hintT = 0, hintMore = 0;
  function hint() {
    if (hintStep === 1 && flowers.ready?.()) hintStep = 2;
    const tap = X.mobile || noHover.matches ? 'tap' : 'click', here = target && X.night >= .98;
    const line = !here || hintDone ? '' : hintStep === 0 ? `${tap} anywhere to plant light` : hintStep === 2 ? `${tap} the flower to burst it` : '';
    flowers.call?.(!!line && hintStep === 2);
    if (line === hintLine) return;
    const was = hintLine; hintLine = line;
    clearTimeout(hintT); hintEl.classList.remove('on');
    // the one before has gone by the time the next comes
    if (line) hintT = setTimeout(() => { hintWords.textContent = line; hintEl.dataset.step = hintStep; hintEl.classList.add('on'); }, was ? 420 : 0);
  }

  // what the world paints the day's flowers from: hidden and still while the day garden shows; falling from FALL0 when
  // the night carries on from a drift
  const fallX = () => fallOff == null ? Object.create(X, { s: { value: -1 }, flowers: { value: { presence: () => 0 } } })
    : fallOff ? Object.create(X, { s: { value: s - fallOff } }) : X;

  async function start() {
    // the press's wait (night-wait/) already dropped the day's flowers: the world's copy starts long fallen
    // and the sundown wait handed its sun over: the night's sun takes up from where it is (world.js sunAt)
    X.sunFrom = cfg.sunFrom?.() || null; X.sunTaken = false;
    active = true; X.active = true; X.drift = false; fallOff = cfg.fallen?.() ? -60 : 0; floor = 0; ease = null; X.ground = false;
    use();
    // the press paints first; the night is set up in the frame after it
    await painted();
    // turned back before it began
    if (!target) { active = false; X.active = false; sound?.stop(); return; }
    ever = true;
    // the page keeps scrolling at night (nt5-on, never the lock): the layers ride with it
    if (!N.isNight) await N.begin({ on: ['nt5-on'] });
    // lost (or halted) while the page scrolled up to the night: undo what begin did
    if (X.dead || !active) { finish(); return; }
    root.classList.remove('nt-lock'); root.classList.add('nt5-on');
    refreshAvoidEls();
    // the evening is drawn, not loaded: it starts now, and the flowers' pictures arrive while it plays
    light.load();
    // the size begin just measured with these same classes (measuring again would lay the page out a second time)
    const b = N.boxNow() || viewSize();
    X.W = b.w; X.H = b.h; X.mobile = b.w <= 640;
    N.stage.style.height = b.h + 'px';
    document.querySelector('.hero .ui')?.append(hintEl);
    clearCtrl?.claim?.(handleNightClear);
    // a fresh pointer: the clock starts again at 0
    Object.assign(P, { down: false, hold: false, downAt: -1, stillAt: 0, at: 0, speed: 0, vx: 0 }); press = still = brush = null;
    X.t = 0; s = 0; X.s = 0; hintDone = false; hintStep = hintMore = 0; hintLine = ''; clearTimeout(hintT); hintEl.classList.remove('on'); nightPlants = 0; nightClearShown = false; lastT = 0; lastWorld = -1e9; lastTq = -1; darkOn = false; X.dirty = true;
    fullSaid = false; poked = null;
    for (const p of parts) p.mount?.(X, N.plants);
    sound?.start(X);
    syncScrollAudio();
    stopLoop = N.loop(frame);
  }
  // the drift: the world wakes behind the day page. no capture into the night, no stage, no lock: the day garden stays
  // live. its flowers as they stand now seed the meadow's first patches
  function startDrift() {
    if (X.dead) return;
    X.sunFrom = null;
    active = true; X.active = true; X.drift = true; fallOff = null; du = 0; floor = 0; X.ground = true; ever = true;
    use();
    root.classList.add('nt5-drift');
    const b = viewSize();
    X.W = b.w; X.H = b.h; X.mobile = b.w <= 640;
    Object.assign(P, { down: false, hold: false, downAt: -1, stillAt: 0, at: 0, speed: 0, vx: 0 }); press = still = brush = null;
    X.t = 0; s = 0; X.s = 0; hintDone = false; hintStep = hintMore = 0; hintLine = ''; clearTimeout(hintT); hintEl.classList.remove('on'); lastT = 0; lastWorld = -1e9; lastTq = -1; darkOn = false; X.dirty = true;
    drifted = N.capture();
    for (const p of parts) p.mount?.(X, drifted);
    stopLoop = N.loop(frame);
  }
  // the toggle during a drift: the night takes the page over from where the evening has got to. the day's flowers are
  // read off now and fall from the top, and the meadow is sown round the same roots as the drift's, so no grass jumps
  async function cont() {
    // the take carries on from the drift's light, and keeps the stitches the drift had sewn
    s = sAt(driftT(du)); floor = driftDev(du); floorS = Math.max(s, .01);
    ease = { s, T: driftT(du), dev: driftDev(du) };
    X.drift = false;
    await N.begin({ on: ['nt5-on'] });
    // turned back and finished while the page scrolled up: undo the takeover
    if (!active) { root.classList.remove('nt-on', 'nt-lock', 'nt5-on'); garden.style.visibility = ''; N.isNight = false; return; }
    root.classList.remove('nt-lock', 'nt5-drift'); root.classList.add('nt5-on');
    refreshAvoidEls();
    world.canvas.style.opacity = '';
    light.load();
    N.stage.style.height = X.H + 'px';
    document.querySelector('.hero .ui')?.append(hintEl);
    clearCtrl?.claim?.(handleNightClear);
    nightPlants = 0; nightClearShown = false; fullSaid = false; poked = null;
    world.mount(X, rooted(N.plants.length ? N.plants : drifted, drifted));
    fallOff = Math.max(0, s - FALL0); X.dirty = true;
    sound?.start(X);
    syncScrollAudio();
  }
  // the world sows its meadow round every (n / 12)th plant: put the fresh plant nearest each of old's roots in that slot
  function rooted(fresh, old) {
    const slots = list => { const st = Math.max(1, list.length / 12), o = []; for (let i = 0; i < 12 && Math.floor(i * st) < list.length; i++) o.push(Math.floor(i * st)); return o; };
    const want = slots(old).map(i => old[i]), left = [...fresh], out = new Array(fresh.length);
    slots(fresh).forEach((k, j) => {
      const w = want[j]; if (!w) return;
      let bi = -1, bd = Infinity;
      left.forEach((p, i) => { const d = (p.baseX - w.baseX) ** 2 + (p.maxY - w.maxY) ** 2; if (d < bd) { bd = d; bi = i; } });
      if (bi >= 0) out[k] = left.splice(bi, 1)[0];
    });
    for (let k = 0; k < out.length; k++) out[k] ??= left.shift();
    return out;
  }
  function finish() {
    dockAway(false);
    active = false; X.active = false; stopLoop = null;
    // back to plain day: another drift needs another long stretch of planting
    X.drift = false; fallOff = 0; drifted = []; world.canvas.style.opacity = '';
    taps = 0; act = 0; lastTap = 0; again = true; needResize = false; nightPlants = 0; nightClearShown = false;
    if (loadingShown) { loadingShown = false; cfg.onLoading?.(false, false); }
    for (const p of parts) p.unmount?.(X);
    sound?.stop();
    // back in the day nothing of the night is on screen: its big buffers go (a phone's memory), and are made again at
    // the next press
    light.clear(); light.free(); lightSized = false;
    root.classList.remove('nt5-on', 'nt5-drift', 'nt-on', 'nt-lock', 'nt-dark');
    hintEl.classList.remove('on'); hintEl.remove();
    clearCtrl?.release?.();
    garden.style.visibility = '';
    N.setCam(0, 1);
    for (const el of [garden, ...document.querySelectorAll('.hero .ui > :not(.top)')]) el.style.transformOrigin = '';
    N.stage.style.cursor = ''; N.stage.style.height = '';
    N.isNight = false;
  }
  const coarse = matchMedia('(pointer: coarse)'), noHover = matchMedia('(hover: none)');
  let lastW = v0.w, lastH = v0.h, rzT = 0;
  addEventListener('resize', () => {
    if (!active) return;
    const b = viewSize();
    // mobile url bar show/hide never resizes .hero (100svh); ignore height jitter so scroll never clears or re-sows WebGL
    if (b.w === lastW && (b.h === lastH || (coarse.matches && Math.abs(b.h - lastH) < 160))) return;
    clearTimeout(rzT);
    rzT = setTimeout(() => {
      if (!active) return;
      const cur = viewSize(); lastW = cur.w; lastH = cur.h;
      if (away()) { needResize = true; return; }
      applyResize();
    }, 150);
  });

  // ---- the pointer. taps commit on release within 10 px (a scroll or a drag never plants); a press shows intent at
  // once. positions in hero px
  const st = N.stage, P = X.pointer;
  let press = null, still = null, brush = null, poked = null;
  // the second tap of a double one, where something has just come apart (poked, at the tap, not the flower's heart):
  // nothing should be planted in its wake
  const echo = (x, y) => !!poked && performance.now() - poked.t < 500 && Math.hypot(x - poked.x, y - poked.y) < 48;
  // a near miss on the dock or a top button (screen px): meant for the button, not the grass
  const beside = (x, y, pad = 10) => [...document.querySelectorAll('.hero .top :is(a, button), body > .nav')].some(el => {
    if (el.id === 'clear' ? !el.classList.contains('on') : el.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) === false) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad;
  });
  const at = e => ({ x: e.clientX, y: e.clientY + scrollY });
  const live = () => active && target && X.night >= .5;
  // the cursor over what a tap would take: the pixel butterfly before the flower behind it
  let overBug = false;
  const point = (x, y) => {
    overBug = insects.hover(x, y);
    if (overBug) flowers.hover(-1e4, -1e4, X);
    const cur = overBug || flowers.hover(x, y, X) ? 'pointer' : '';
    if (st.style.cursor !== cur) st.style.cursor = cur;
  };
  st.addEventListener('pointermove', e => {
    // one finger at a time: a second one, or a resting palm, is left alone
    if (!e.isPrimary) return;
    const q = at(e), now = performance.now(), dtm = Math.max(8, now - (P.mt || now - 16));
    if (P.over) { const dx = q.x - P.x; P.speed = lerp(P.speed, Math.hypot(dx, q.y - P.y) / dtm, .35); if (P.type === 'mouse' || P.down) { P.vx = clamp(dx / dtm * 1000, -900, 900); P.at = X.t; } }
    // screen position, its velocity over the coalesced moves (px/ms), and chrome's prediction of where it's headed
    const co = e.getCoalescedEvents?.() || [], a = co.length > 1 ? co[0] : null, ct = a ? e.timeStamp - a.timeStamp : 0;
    if (a && ct > 0) { P.vcx = (e.clientX - a.clientX) / ct; P.vcy = (e.clientY - a.clientY) / ct; }
    else if (P.cx != null) { P.vcx = (e.clientX - P.cx) / dtm; P.vcy = (e.clientY - P.cy) / dtm; }
    else P.vcx = P.vcy = 0;
    const pr = e.getPredictedEvents?.(), pe = pr && pr[pr.length - 1];
    P.pred = pe ? { x: pe.clientX, y: pe.clientY } : null;
    P.cx = e.clientX; P.cy = e.clientY;
    P.mt = now; P.x = q.x; P.y = q.y; P.over = true; P.type = e.pointerType;
    if (!still || Math.hypot(q.x - still.x, q.y - still.y) > 3) { still = q; P.stillAt = X.t; }
    // a sideways drag of a finger brushes the grass: blades part along the path
    if (P.down && e.pointerType !== 'mouse' && live() && (!brush || Math.hypot(q.x - brush.x, q.y - brush.y) > 12)) { brush = q; world.nudge?.(q.x, q.y + 6, .4, 38); }
    if (press && Math.hypot(q.x - press.x, q.y - press.y) > 10) { flowers.cancel?.(X); press = null; }
    if (live()) point(q.x, q.y);
  });
  st.addEventListener('pointerdown', e => {
    if (e.button || !e.isPrimary) return;
    const q = at(e); P.x = q.x; P.y = q.y; P.down = true; P.over = true; P.type = e.pointerType; still = q; brush = null; P.stillAt = X.t;
    // released over the name or a button, the press still ends here
    try { st.setPointerCapture(e.pointerId); } catch {}
    press = null; P.hold = false;
    // a finger put down to stop a fling is only that
    if (!live() || (e.pointerType !== 'mouse' && performance.now() - scrollAt < 120)) return;
    const bug = insects.pick(q.x, q.y);
    // after a butterfly the flower behind is left too; after a flower, the next flower may still be tapped
    if (!bug) { const after = echo(q.x, q.y); if ((after && poked.bug) || ((after || beside(e.clientX, e.clientY)) && !flowers.at?.(q.x, q.y))) return; }
    P.downAt = X.t;
    press = { x: q.x, y: q.y, sy: scrollY, bug };
    if (!bug) flowers.press(q.x, q.y, X);
    X.dirty = true;
  });
  const up = e => {
    if (!e.isPrimary) return;
    P.down = false; P.downAt = -1; brush = null;
    if (e.pointerType !== 'mouse') P.over = false;
    const p = press, held = P.hold; press = null; P.hold = false;
    if (!p || !live()) return;
    // a hold is a visit, not a plant
    if (held) { flowers.cancel?.(X); return; }
    if (e.type === 'pointercancel') { flowers.cancel?.(X); return; }
    const q = at(e);
    // the finger moved, or the page did under it: a drag or a scroll, never a plant
    if (Math.hypot(q.x - p.x, q.y - p.y) > 10 || Math.abs(scrollY - p.sy) > 2) { flowers.cancel?.(X); return; }
    // the pixel butterfly takes a tap before the flower behind it (the one under the press: it has moved on since),
    // and that's no planting
    // (the butterfly buzzes for itself: it may not break, just after gathering)
    if (p.bug) { insects.poke(p.bug); poked = { x: q.x, y: q.y, t: performance.now(), bug: true }; }
    else {
      const burst = flowers.at?.(q.x, q.y), n = flowers.count();
      if (burst) poked = { x: q.x, y: q.y, t: performance.now() };
      flowers.tap(q.x, q.y, X); nightPlants++;
      dockAway(true);
      // the line moves on with what they do. a few more planted instead of bursting one: they've got it
      if (burst) hintDone = true; else if (hintStep === 0) hintStep = 1; else if (++hintMore > 3) hintDone = true;
      // the planting that fills the meadow says so, once until it's cleared
      if (!burst && !fullSaid && flowers.count() >= flowers.cap()) { fullSaid = true; X.sound?.chime?.('full', { x: q.x / X.W }); }
      else if (!burst && flowers.count() > n) X.plantBuzz();
    }
    X.dirty = true;
  };
  st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  st.addEventListener('pointerleave', e => {
    if (!e.isPrimary) return;
    P.over = false; P.speed = 0; flowers.hover(-1e4, -1e4, X); overBug = false; st.style.cursor = '';
  });
  // a long press calls a visitor, not the browser's menu
  st.addEventListener('contextmenu', e => { if (P.type !== 'mouse') e.preventDefault(); });

  // ---- the toggle: works at any moment, and turns the clock round
  const tog = N.toggleEl, frames = N.iconFrames;
  let icon = 0, iconTo = 0, iconT = 0;
  // the day's icon is the page's own (index.astro: paths, the rays in .ry groups), and it comes back as the same node:
  // main.js keeps its rays for the loading cue and the sundown wait lifts its disc off it, so a later press finds it
  const dayIcon = tog.querySelector('svg');
  const stepIcon = () => {
    if (icon === iconTo) { iconT = 0; return; }
    icon += Math.sign(iconTo - icon);
    if (icon === 0 && dayIcon) tog.replaceChildren(dayIcon); else tog.innerHTML = N.iconSvg(frames[icon]);
    iconT = setTimeout(stepIcon, reduced ? 0 : 55);
  };
  tog.removeEventListener('click', N.toggle);
  const toggle = (want = !target) => {
    if (X.dead) return;
    if (want === target) return;
    target = want; X.on = want;
    // while the night can't start yet the sun stays up (main.js lights its rays as the cue); it sets once it can
    // a slow night (not built yet, or the press's wait still showing: cfg.hold, night-wait/): the wait plays out and
    // clears, and only then does the night start. a night that's ready starts at once
    const held = want && cfg.hold && !active && !X.drift && (!gl || cfg.waiting?.());
    iconTo = want ? frames.length - 1 : 0; clearTimeout(iconT); iconT = 0; if ((gl && !held) || !want) stepIcon();
    if (!want) dockAway(false);
    tog.setAttribute('aria-pressed', String(want)); tog.setAttribute('aria-label', want ? 'Day mode' : 'Night mode');
    if (want) sound?.unlock();
    if (sound?.toggle) sound.toggle(want); else note(want ? 4 : 2, { type: 'sine', dur: .7, gain: .022 });
    if (want) {
      if ((!gl || held) && !loadingShown) { loadingShown = true; cfg.onLoading?.(true); }
      if (held) glReady().then(() => target && cfg.hold()).then(() => { if (target && !active) { loadingShown = false; start(); } });
      else if (!active) start(); else if (X.drift) cont();
    }
    if (!want) {
      hintEl.classList.remove('on'); st.style.cursor = ''; leftAt = X.t;
      if (loadingShown) { loadingShown = false; cfg.onLoading?.(false, false); }
    }
    sound?.turn?.(want, X);
    for (const p of parts) p.turn?.(want, X);
  };
  // on click, for every pointer: a finger's pointerdown isn't a user activation, so sound started there stays silent on phones
  tog.addEventListener('click', () => toggle());

  // ---- planting in the day garden, counted for the drift: a tap on its canvas (a mouse as it goes down, a finger as
  // it lifts without having moved, the way the garden itself plants) or the hint's plant-for-me
  let taps = 0, act = 0, lastTap = 0, again = false, tapDown = null;
  const planted = () => {
    if (active || cfg.drift === false) return;
    const t = performance.now();
    if (lastTap) act += Math.min(t - lastTap, DRIFT.gap);
    lastTap = t; taps++;
    // both together, or a long slow stretch; after a night, only with both
    const both = taps >= DRIFT.taps && act >= DRIFT.act, slow = act >= DRIFT.slow && taps >= DRIFT.slowTaps;
    if (again ? both : both || slow) startDrift();
  };
  addEventListener('pointerdown', e => {
    if (e.target !== garden || !e.isPrimary || e.button) return;
    if (e.pointerType === 'mouse') planted(); else tapDown = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }, true);
  addEventListener('pointerup', e => {
    const d = tapDown; tapDown = null;
    if (d?.id === e.pointerId && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 12) planted();
  }, true);
  document.getElementById('hint')?.addEventListener('click', planted);

  return {
    toggle, X,
    // index.js: world's core programs are built (sunset may run); light finishes in parallel during the evening
    ready() { gl = true; glRes?.(); },
    lightReady() { lightOk = true; },
    isReady: () => gl,
    started: () => ever,
    get s() { return s; },
    // the gpu context is gone: stop drawing (the world would keep hiding the day's garden) and give the day back at once
    halt() { X.dead = true; stopLoop?.(); if (active) finish(); target = false; s = 0; darkOn = false; N.dark(false); garden.style.opacity = ''; },
    debug: {
      // dev: the turn again from the day, at once
      replay() {
        if (X.dead) return;
        if (active) { toggle(false); finish(); s = 0; darkOn = false; N.dark(false); }
        setTimeout(() => toggle(true), 80);
      },
      // hold the clock at s seconds (for screenshots); go() lets it run again
      async set(v, freeze = true) { D.freeze = freeze; if (!target) toggle(true); for (let i = 0; i < 100 && !X.P; i++) await new Promise(r => setTimeout(r, 30)); s = v; X.dirty = true; },
      go() { D.freeze = false; },
      // start the drift now, at u of the way (0..1) to its hold
      drift(u = 0) { if (!active) startDrift(); if (X.drift) du = clamp(u); },
      star() { far.fire(); }, comet: () => far.comet?.(), shower: () => far.shower?.(), dream: () => far.dream?.(), hold: (n, u) => far.hold(n, u),
      // a tap at hero px, as if it came from a finger
      tap(x, y) { if (!live()) return false; if (!insects.tap(x, y)) flowers.tap(x, y, X); hintDone = true; X.dirty = true; return true; },
      plant: (x, y, fam, grown = true) => flowers.plantAt(x, y, fam, grown),
      clear: (x = X.W, y = 0) => flowers.clear(x, y),
      state: () => ({ s: +s.toFixed(2), T: +X.T.toFixed(3), dev: +X.dev.toFixed(3), night: +X.night.toFixed(2), t: Math.round(X.t), flowers: flowers.count?.(), guests: insects.state?.(), drift: X.drift ? +du.toFixed(3) : null, taps, act: Math.round(act), active }),
      bench(n = 30) {
        const px = new Uint8Array(4), a = performance.now();
        for (let i = 0; i < n; i++) { light.begin(); flowers.draw(light, X); insects.draw(light, X); light.end({ bk: .95 }); light.gl.readPixels(0, 0, 1, 1, light.gl.RGBA, light.gl.UNSIGNED_BYTE, px); }
        return +((performance.now() - a) / n).toFixed(2);
      },
    },
  };
}
