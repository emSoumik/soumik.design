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
//   after 4.6   the first flowers of light grow in the meadow (flowers.js); s rests at NIGHT (5.1)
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
import { clamp, lerp, EASE, reduced, note } from './core.js';
import { createLight } from './light.js';
import { createWorld } from './world.js';
import { createFireflies } from './fireflies.js';
import { createFlowers } from './flowers.js';
import { createInsects } from './insects.js';
import { createFar } from './far.js';
import { curve } from './world-art.js';
import { TAKE, DRIFT as EVE0 } from './takes.js';

// the drift keeps the first, slow evening: the valley stitched in from REV0 to REV1, its light on lightAt0
const REV0 = EVE0.dev[0], REV1 = EVE0.dev[1];
const lightAt0 = curve(EVE0.light), devAt0 = s => sstep(REV0, REV1, s);
export const sstep = (a, b, v) => { const f = clamp((v - a) / (b - a)); return f * f * (3 - 2 * f); };
const BUZZ = { tick: 6, land: 8, bloom: [6, 40, 10], perch: 12 };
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
/* the type and buttons change colour smoothly with the light, not in steps */
:root.nt5-on .hero .ui, :root.nt5-on .hero .ui * { transition: color .8s ease, background-color .8s ease, border-color .8s ease !important; }
/* the night rides the page natively: absolute at the page's top scrolls on the compositor, where a fixed layer moved
   from a scroll listener lags a frame behind (and restyles the whole page on every scroll) */
:root.nt5-on .nt-layer, :root.nt5-on .nt-stage { position: absolute; }
:root.nt5-on .nt-stage { touch-action: pan-y; -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; -webkit-tap-highlight-color: transparent; }
/* the night's one line of help, set like the day's hint just above the dock; it comes once the night is here and goes at the first plant */
.nt5-hint { position: absolute; left: 50%; bottom: calc(var(--dock, 22px) + 68px); translate: -50% 0; font: 400 12px/1 var(--mono); color: var(--ink-2); white-space: nowrap;
  padding: 8px 12px; pointer-events: none; opacity: 0; transition: opacity 1s ease; }
.nt5-hint.on { opacity: .85; }
@media (max-width: 640px) { .nt5-hint { bottom: calc(var(--dock, 22px) + 60px); font-size: 11.5px; } }
/* the dock at night: dark glass, the about half clear, the work half lit cream (outranks core.js's old pixel-button colours) */
:root.nt-dark .hero .ui .nav { background: rgba(12, 17, 46, .62); box-shadow: inset 0 0 0 1px rgba(246, 239, 210, .14), inset 0 1px 0 rgba(255, 255, 255, .08), 0 18px 40px -16px rgba(0, 0, 0, .7); }
:root.nt-dark .hero .ui .nav button[data-about] { background: transparent; }
:root.nt-dark .hero .ui .nav .ic { background: #f2c94c; }
:root.nt-dark .hero .ui .nav button[data-work] { background: #f6efd2; color: #0d1236; }
@media (hover: hover) and (pointer: fine) {
  :root.nt-dark .hero .ui .nav button[data-about]:hover { background: rgba(246, 239, 210, .1); }
  :root.nt-dark .hero .ui .nav button[data-work]:hover { background: #fff; }
}
/* clear, at night: in the top bar beside the toggle (the day's sits at the foot), once you've planted something */
.nt5-clear { position: relative; height: 32px; padding: 0; max-width: 0; overflow: hidden; border-radius: 10px; display: inline-flex; align-items: center; gap: 7px; font: 400 11px/1 var(--mono); color: var(--ink-2); white-space: nowrap;
  opacity: 0; visibility: hidden; translate: 0 -4px; transition: opacity .3s ease, translate .5s cubic-bezier(.2, 1.3, .4, 1), max-width .4s cubic-bezier(.2, .8, .2, 1), padding .4s cubic-bezier(.2, .8, .2, 1), visibility 0s .4s, color .2s, background .2s, transform .16s ease; touch-action: manipulation; }
.nt5-clear::before { content: ''; position: absolute; inset: -6px -2px; }
.nt5-clear.on { max-width: 90px; padding: 0 9px; opacity: 1; visibility: visible; translate: 0 0; overflow: visible; transition: opacity .4s ease .1s, translate .5s cubic-bezier(.2, 1.3, .4, 1) .1s, max-width .4s cubic-bezier(.2, .8, .2, 1), padding .4s cubic-bezier(.2, .8, .2, 1), visibility 0s, color .2s, background .2s, transform .16s ease; }
.nt5-clear svg { width: 7px; height: 17px; shape-rendering: crispEdges; overflow: visible; transform-origin: 50% 100%; transition: transform .3s cubic-bezier(.2, 1.4, .4, 1); }
.nt5-clear svg path:nth-child(1) { fill: #b98a52; } .nt5-clear svg path:nth-child(2) { fill: #e0b072; }
.nt5-clear:active { transform: scale(.96); }
.nt5-clear.dig svg { animation: nt5-dig .5s steps(4) 1; }
@keyframes nt5-dig { 30% { transform: rotate(-22deg) translateY(-2px); } 70% { transform: rotate(10deg); } }
@media (hover: hover) and (pointer: fine) { .nt5-clear:hover { color: var(--ink); background: rgba(246, 239, 210, .08); } .nt5-clear:hover svg { transform: rotate(-14deg) translateY(-1px); } }
@media (max-width: 640px) { .nt5-clear.on { max-width: 32px; width: 32px; padding: 0; justify-content: center; } .nt5-clear span { display: none; } .nt5-clear::before { inset: -6px; } }
/* hidden, it gives back the bar's gap too, so the toggle never shifts */
.nt5-clear:not(.on) { margin-right: calc(-1 * var(--tgap, 4px)); }
@media (prefers-reduced-motion: reduce) { .nt5-clear, .nt5-clear.on { translate: none; transition: opacity .2s, visibility 0s; } .nt5-clear.dig svg { animation: none; } }
/* the i of the name: the sunflower shuts into a bud as the light goes, and opens at night as a moonflower */
:root.nt5-on .wm-f rect { transition: fill .45s steps(3), opacity .3s steps(2); transition-delay: calc(var(--k) * 26ms); }
:root.nt5-shut .wm-f rect.o { opacity: 0; }
:root.nt5-shut .wm-f rect.i { fill: #5d8a3e; } :root.nt5-shut .wm-f rect.c { fill: #8aac4c; }
:root.nt5-moon .wm-f rect.o, :root.nt5-moon .wm-f rect.i { fill: #eef1ff; } :root.nt5-moon .wm-f rect.o2 { fill: #c3cff7; }
:root.nt5-moon .wm-f rect.r { fill: #dce4ff; } :root.nt5-moon .wm-f rect.c { fill: #fff0b8; }
:root.nt5-moon .wm-f rect.s { fill: #2f7a70; } :root.nt5-moon .wm-f rect.s2 { fill: #24605a; } :root.nt5-moon .wm-f rect.l { fill: #3d9584; }
.nt5-halo { opacity: 0; transition: opacity 1.6s ease; pointer-events: none; }
:root.nt5-moon .nt5-halo { opacity: .85; }
@media (prefers-reduced-motion: reduce) { :root.nt5-on .wm-f rect { transition-delay: 0s; } }
/* the drift: the world and its light come in behind the day page, which keeps the pointer */
:root.nt5-drift .nt5-world, :root.nt5-drift .nt5-gl { display: block; position: absolute; }
/* the day's hint and clear sit low, where the meadow comes up: a veil of paper behind them, as thick as the evening
   is deep, keeps the small type readable until the ink turns (the night hides them then) */
:root.nt5-drift .hero :is(.hint, .clear), :root.nt5-on:not(.nt-dark) .hero :is(.hint, .clear) { border-radius: 99px; color: var(--ink);
  background: rgba(255, 250, 242, calc(.84 * var(--nt-veil, 0))); -webkit-backdrop-filter: blur(calc(6px * var(--nt-veil, 0))); backdrop-filter: blur(calc(6px * var(--nt-veil, 0))); }
/* while the night crosses, the day's clear and hint would act on a garden you can't see */
:root.nt-on .hero .clear, :root.nt-on .hero .hint { pointer-events: none; }
`;

export function createScene(N, cfg = {}) {
  const root = document.documentElement, garden = document.getElementById('garden');
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const light = createLight(N), sound = cfg.sound;

  // ---- the shared state every part reads. positions are css px in the hero's own space (the page at scroll 0);
  // cells (for the pixel world's lights) are those px / N.cell
  let boxes = [], navBoxes = [], boxesAt = -1;
  const X = {
    N, light, sound, cfg, reduced, EVE: 0, NIGHT: 0, take: null, ground: false,
    s: 0, T: 0, dev: 0, night: 0, t: 0, dt: 16, on: false, active: false,
    W: innerWidth, H: innerHeight, mobile: innerWidth <= 640, P: null,
    // downAt: X.t (ms) the current press began, or -1. stillAt: X.t of the last move over 3 px. hold: a press that has
    // stayed put for 450 ms (touch only); it never plants on release
    pointer: { x: -1e4, y: -1e4, vx: 0, speed: 0, over: false, down: false, type: 'mouse', at: 0, downAt: -1, stillAt: 0, hold: false },
    // a short buzz where the browser allows it (android); no-op elsewhere
    haptic(kind) { const p = BUZZ[kind]; if (p) sound?.haptic?.(p); },
    // the name with its little labels, the buttons (every .nav there is, a layout may split them) and the top bar, as
    // [x0, y0, x1, y1] in hero px (read from the page once per frame; hidden ones left out)
    avoid(pad = 8) {
      if (boxesAt !== X.frame) {
        boxesAt = X.frame;
        const els = [...document.querySelectorAll('.hero .mark, body > .nav, .hero .top')].map(el => [el, el.getBoundingClientRect()]).filter(([, r]) => r.width && r.height);
        boxes = els.map(([, r]) => [r.left, r.top + scrollY, r.right, r.bottom + scrollY]);
        navBoxes = boxes.filter((_, i) => els[i][0].classList.contains('nav'));
      }
      return boxes.map(([a, b, c, d]) => [a - pad, b - pad, c + pad, d + pad]);
    },
    // the buttons' boxes, for the light to keep off
    nav() { X.avoid(); return navBoxes; },
    frame: 0,
    free(x, y, pad = 8) { return !X.avoid(pad).some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d); },
    dirty: true,
  };
  const world = createWorld(N, X), flies = createFireflies(N, X), flowers = createFlowers(X), insects = createInsects(X), far = createFar(X);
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
  // gl: the programs are built and drawn once (settled in index.js); until then the clock waits at the press
  let gl = false;
  // the pointer's own light. a mouse over the meadow carries a faint warm glow low in the grass that fades when it
  // rests; a finger lights the grass under it at once, a little brighter once it's a hold
  // the hint is only in the page while the night is
  const hintEl = document.createElement('div'); hintEl.className = 'nt5-hint'; hintEl.setAttribute('aria-hidden', 'true');
  let hintDone = false;
  // clear, for the night: the day's trowel, in the top bar
  const clearEl = document.createElement('button');
  clearEl.type = 'button'; clearEl.className = 'nt5-clear'; clearEl.tabIndex = -1; clearEl.setAttribute('aria-label', 'Clear the garden');
  clearEl.innerHTML = (document.querySelector('#clear svg')?.outerHTML || '') + '<span>clear</span>';
  clearEl.addEventListener('click', () => {
    if (!live()) return;
    const r = clearEl.getBoundingClientRect(), n = flowers.clear(r.left + r.width / 2, r.bottom + scrollY);
    if (!n) return;
    clearEl.classList.remove('dig'); void clearEl.offsetWidth; clearEl.classList.add('dig');
    X.haptic('land'); hintDone = false; X.dirty = true;
  });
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
      // a soft halo behind the head at night: a blurred copy of it
      const svg = rects[0].ownerSVGElement, NS = 'http://www.w3.org/2000/svg';
      svg.insertAdjacentHTML('afterbegin', '<defs><filter id="nt5-blur" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="46"/></filter></defs>');
      const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'nt5-halo'); g.setAttribute('filter', 'url(#nt5-blur)'); g.setAttribute('aria-hidden', 'true');
      for (const r of rects) if (!/^(l|s|s2)$/.test(r.getAttribute('class').split(' ')[0])) { const c = r.cloneNode(); c.removeAttribute('style'); c.removeAttribute('class'); c.setAttribute('fill', '#b9c8ff'); g.append(c); }
      rects[0].parentNode.before(g); logo.halo = g;
    },
    tick(X) {
      // shut through blue hour, open once the first light is up; back the other way as the night goes
      const want = X.night > .35 ? 2 : X.T > .6 ? 1 : 0;
      if (want === logo.at) return;
      logo.at = want; root.classList.toggle('nt5-shut', want === 1); root.classList.toggle('nt5-moon', want === 2);
    },
    unmount() {
      logo.at = 0; root.classList.remove('nt5-shut', 'nt5-moon');
      logo.halo?.ownerSVGElement?.querySelector('#nt5-blur')?.parentNode.remove(); logo.halo?.remove(); logo.halo = null;
    },
  };
  const glow = { g: 0, px: 0, py: 0,
    touch: () => X.pointer.type !== 'mouse',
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
      else L.glow(P.x, P.y + 3, 40, [1, .78, .46], { halo: .7, k: .07 * glow.g, sx: 1.6 });
    },
    lights() {
      if (!glow.g) return [];
      const P = X.pointer, c = N.cell, tc = glow.touch();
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
  let du = 0, fallOff = 0, drifted = [], veil = -1;
  // a night carried on from the drift keeps the stitches it had (floor, at floorS), easing off only on the way home
  let floor = 0, floorS = 1, ever = false;
  // and eases from the drift's light and valley into the take's over half a second of its clock, where the take is ahead;
  // turned home before that, the valley thins out from where the drift had it
  let ease = null;
  const D = { freeze: false };
  let frameMs = 16;
  const away = () => scrollY > innerHeight * .95;
  // while the page scrolls, the scroll gets the gpu: the meadow and the light draw every other frame (their canvases
  // ride the page on their own), and at display rate again once it stops
  let scrollAt = -1e9;
  addEventListener('scroll', () => { scrollAt = performance.now(); }, { passive: true });

  function frame(t) {
    if (!active) return false;
    const dt = Math.min(250, lastT ? t - lastT : 16); lastT = t;
    const gone = away();
    // the programs aren't built yet: the press has shown (the icon turns), the night waits for them (or, turned back
    // meanwhile, never comes)
    if (!gl) { if (!target && !X.drift) { finish(); return false; } return; }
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
    // scrolled away (or the tab hidden): nothing draws, and the night's clock stands still
    if (gone) return;
    X.dt = dt; X.t += D.freeze ? 0 : dt; X.frame++;
    X.s = s; X.night = clamp((s - EVE) / (NIGHT - EVE));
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
    if (press && !P.hold && P.type !== 'mouse' && X.t - P.downAt >= 450 && !flowers.pressing?.()) { P.hold = true; X.haptic('tick'); X.dirty = true; }
    for (const p of parts) p.tick?.(X);
    const showClear = target && X.night >= .98 && hintDone && flowers.count() > 0;
    if (showClear !== clearEl.classList.contains('on')) {
      if (!showClear && document.activeElement === clearEl) N.toggleEl.focus();
      clearEl.classList.toggle('on', showClear); clearEl.tabIndex = showClear ? 0 : -1;
    }
    const vq = Math.round(sstep(.05, .5, X.dev) * 20) / 20;
    if (vq !== veil) { veil = vq; root.style.setProperty('--nt-veil', vq); }
    const showHint = target && X.night >= .98 && !hintDone;
    if (showHint !== hintEl.classList.contains('on')) {
      if (showHint) hintEl.textContent = X.mobile || matchMedia('(hover: none)').matches ? 'tap to plant light · hold still for a visitor' : 'click anywhere to plant light';
      hintEl.classList.toggle('on', showHint);
    }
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
    light.begin();
    glow.draw(light);
    far.draw(light);
    flowers.draw(light, X);
    insects.draw(light, X);
    flies.light?.(light, X);
    light.end({ bk: .95, fade: 1, shade: X.nav().map(nb => [nb[0] - 6, nb[1] - 6, nb[2] + 6, nb[3] + 10, .62]) });
  }

  // what the world paints the day's flowers from: hidden and still while the day garden shows; falling from FALL0 when
  // the night carries on from a drift
  const fallX = () => fallOff == null ? Object.create(X, { s: { value: -1 }, flowers: { value: { presence: () => 0 } } })
    : fallOff ? Object.create(X, { s: { value: s - fallOff } }) : X;

  async function start() {
    active = true; X.active = true; X.drift = false; fallOff = 0; floor = 0; ease = null; X.ground = false;
    use();
    // the press paints first; the night is set up in the frame after it
    await painted();
    // turned back before it began
    if (!target) { active = false; X.active = false; sound?.stop(); return; }
    ever = true;
    if (!N.isNight) await N.begin();
    // lost (or halted) while the page scrolled up to the night: undo what begin did
    if (X.dead || !active) { finish(); return; }
    // the page keeps scrolling at night: the layers ride with it
    root.classList.remove('nt-lock'); root.classList.add('nt5-on');
    N.fx.clear();
    // the evening is drawn, not loaded: it starts now, and the flowers' pictures arrive while it plays
    light.load();
    light.size();
    X.W = innerWidth; X.H = innerHeight; X.mobile = innerWidth <= 640;
    document.querySelector('.hero .ui')?.append(hintEl);
    N.toggleEl.before(clearEl);
    // a fresh pointer: the clock starts again at 0
    Object.assign(P, { down: false, hold: false, downAt: -1, stillAt: 0, at: 0, speed: 0, vx: 0 }); press = still = brush = null;
    X.t = 0; s = 0; X.s = 0; hintDone = false; hintEl.classList.remove('on'); lastT = 0; lastWorld = -1e9; lastTq = -1; darkOn = false; X.dirty = true;
    for (const p of parts) p.mount?.(X, N.plants);
    sound?.start(X);
    stopLoop = N.loop(frame);
  }
  // the drift: the world wakes behind the day page. no capture into the night, no stage, no lock: the day garden stays
  // live. its flowers as they stand now seed the meadow's first patches
  function startDrift() {
    if (X.dead) return;
    active = true; X.active = true; X.drift = true; fallOff = null; du = 0; floor = 0; X.ground = true; ever = true;
    use();
    root.classList.add('nt5-drift');
    light.size();
    X.W = innerWidth; X.H = innerHeight; X.mobile = innerWidth <= 640;
    Object.assign(P, { down: false, hold: false, downAt: -1, stillAt: 0, at: 0, speed: 0, vx: 0 }); press = still = brush = null;
    X.t = 0; s = 0; X.s = 0; hintDone = false; lastT = 0; lastWorld = -1e9; lastTq = -1; darkOn = false; X.dirty = true;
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
    await N.begin();
    // turned back and finished while the page scrolled up: undo the takeover
    if (!active) { root.classList.remove('nt-on', 'nt-lock'); garden.style.visibility = ''; N.isNight = false; return; }
    root.classList.remove('nt-lock', 'nt5-drift'); root.classList.add('nt5-on');
    N.fx.clear();
    world.canvas.style.opacity = '';
    light.load();
    document.querySelector('.hero .ui')?.append(hintEl);
    N.toggleEl.before(clearEl);
    world.mount(X, rooted(N.plants, drifted));
    fallOff = Math.max(0, s - FALL0); X.dirty = true;
    sound?.start(X);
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
    active = false; X.active = false; stopLoop = null;
    // back to plain day: another drift needs another long stretch of planting
    X.drift = false; fallOff = 0; drifted = []; world.canvas.style.opacity = '';
    taps = 0; act = 0; lastTap = 0; again = true;
    for (const p of parts) p.unmount?.(X);
    sound?.stop();
    light.clear();
    N.sky.clear(); N.fx.clear();
    root.classList.remove('nt5-on', 'nt5-drift', 'nt-on', 'nt-lock', 'nt-dark');
    root.style.removeProperty('--nt-veil'); veil = -1; hintEl.classList.remove('on'); hintEl.remove();
    clearEl.classList.remove('on', 'dig'); clearEl.tabIndex = -1; clearEl.remove();
    garden.style.visibility = '';
    N.setCam(0, 1);
    for (const el of [garden, ...document.querySelectorAll('.hero .ui > :not(.top)')]) el.style.transformOrigin = '';
    N.stage.style.cursor = '';
    N.isNight = false;
  }
  addEventListener('resize', () => {
    if (!active) return;
    X.W = innerWidth; X.H = innerHeight; X.mobile = innerWidth <= 640;
    light.size(); for (const p of parts) p.resize?.(X); X.dirty = true;
  });

  // ---- the pointer. taps commit on release within 10 px (a scroll or a drag never plants); a press shows intent at
  // once. positions in hero px
  const st = N.stage, P = X.pointer;
  let press = null, still = null, brush = null;
  const at = e => ({ x: e.clientX, y: e.clientY + scrollY });
  const live = () => active && target && X.night >= .5;
  st.addEventListener('pointermove', e => {
    const q = at(e), now = performance.now(), dtm = Math.max(8, now - (P.mt || now - 16));
    if (P.over) { const dx = q.x - P.x; P.speed = lerp(P.speed, Math.hypot(dx, q.y - P.y) / dtm, .35); if (P.type === 'mouse' || P.down) { P.vx = clamp(dx / dtm * 1000, -900, 900); P.at = X.t; } }
    P.mt = now; P.x = q.x; P.y = q.y; P.over = true; P.type = e.pointerType;
    if (!still || Math.hypot(q.x - still.x, q.y - still.y) > 3) { still = q; P.stillAt = X.t; }
    // a sideways drag of a finger brushes the grass: blades part along the path
    if (P.down && e.pointerType !== 'mouse' && live() && (!brush || Math.hypot(q.x - brush.x, q.y - brush.y) > 12)) { brush = q; world.nudge?.(q.x, q.y + 6, .4, 38); }
    if (press && Math.hypot(q.x - press.x, q.y - press.y) > 10) { flowers.cancel?.(X); press = null; }
    if (live()) st.style.cursor = flowers.hover(q.x, q.y, X) ? 'pointer' : '';
  });
  st.addEventListener('pointerdown', e => {
    if (e.button) return;
    const q = at(e); P.x = q.x; P.y = q.y; P.down = true; P.over = true; P.type = e.pointerType; still = q; brush = null; P.stillAt = X.t;
    // released over the name or a button, the press still ends here
    try { st.setPointerCapture(e.pointerId); } catch {}
    if (!live()) return;
    P.downAt = X.t; P.hold = false;
    press = { x: q.x, y: q.y, t: performance.now() };
    flowers.press(q.x, q.y, X);
    X.dirty = true;
  });
  const up = e => {
    P.down = false; P.downAt = -1; brush = null;
    if (e.pointerType !== 'mouse') P.over = false;
    const p = press, held = P.hold; press = null; P.hold = false;
    if (!p || !live()) return;
    // a hold is a visit, not a plant
    if (held) { flowers.cancel?.(X); return; }
    if (e.type === 'pointercancel') { flowers.cancel?.(X); return; }
    const q = at(e);
    if (Math.hypot(q.x - p.x, q.y - p.y) > 10) { flowers.cancel?.(X); return; }
    flowers.tap(q.x, q.y, X);
    hintDone = true; X.dirty = true;
  };
  st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  st.addEventListener('pointerleave', () => { P.over = false; P.speed = 0; flowers.hover(-1e4, -1e4, X); });

  // ---- the toggle: works at any moment, and turns the clock round
  const tog = N.toggleEl, frames = N.iconFrames;
  let icon = 0, iconTo = 0, iconT = 0;
  const stepIcon = () => {
    if (icon === iconTo) { iconT = 0; return; }
    icon += Math.sign(iconTo - icon); tog.innerHTML = N.iconSvg(frames[icon]);
    iconT = setTimeout(stepIcon, reduced ? 0 : 55);
  };
  tog.removeEventListener('click', N.toggle);
  const toggle = (want = !target) => {
    if (X.dead) return;
    if (want === target) return;
    target = want; X.on = want;
    iconTo = want ? frames.length - 1 : 0; clearTimeout(iconT); stepIcon();
    tog.setAttribute('aria-pressed', String(want)); tog.setAttribute('aria-label', want ? 'Day mode' : 'Night mode');
    if (want) sound?.unlock();
    if (sound?.toggle) sound.toggle(want); else note(want ? 4 : 2, { type: 'sine', dur: .7, gain: .022 });
    if (want) { if (!active) start(); else if (X.drift) cont(); }
    if (!want) { hintEl.classList.remove('on'); leftAt = X.t; }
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
    // index.js: the programs are built (the clock may run), and whether a night has ever begun here
    ready() { gl = true; },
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
      star() { far.fire(); }, comet: () => far.comet?.(), shower: () => far.shower?.(),
      // a tap at hero px, as if it came from a finger
      tap(x, y) { if (!live()) return false; flowers.tap(x, y, X); hintDone = true; X.dirty = true; return true; },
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
