// the 404: the number stitched out of little flowers, a loose thread hanging off the last one with a needle on the end.
// the needle is a real little body: it hangs and swings on the thread, lags behind your hand while the thread takes the
// strain, and jerks free as each stitch gives. the whole screen is cloth: press anywhere and your hand takes the needle.
// pull the number out and the thread is yours: the screen turns into a sewing basket (basket.js) where the same needle
// sews real stitches you can hoop and keep. the garden's bee is lost over all of it, visits whatever's stitched, and
// leads you home on a tap
import { css } from '../content.js';
import { BEE, BEE_COL } from '../garden/bee.js';
import { loop, rnd, pick } from './pix.js';

// ---- the 404: 5×7 digits, one 3×3 flower per cell
const DIGITS = {
  4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
};
// petal and centre, cycled in this order; each digit starts somewhere different
const PALS = [['#f585ad', '#ffd23a'], ['#ffd23a', '#f56f2a'], ['#2447d8', '#ffd23a'], ['#e8412f', '#ffd23a'], ['#8f62e0', '#ffd23a'], ['#f56f2a', '#fff07a']];
const START = [0, 1, 2];
const CELL = 4; // a flower and a one-pixel gap
const COLS = 17 * CELL - 1; // the number's width in sprite pixels
const TOP = 2; // the number sits this many rows down its space
const NUM_H = TOP + 7 * CELL; // rows down to the first row under the number
const ROOM = 24; // rows kept under the number for the needle to hang in
const STEP = 22; // ms per stitch going in
const WAVE = 42; // ms per cell as a tap's ripple spreads
const OPEN = 130; // how long a flower stays open as the wave passes
const HALF = 40; // a flower closes to its centre for this long on the way out
const UNPICK = 45; // ms per flower when the rest run out by themselves
const LET_GO = 0.2; // pulled this far, letting go lets the rest run out on their own
const LIFT = 26; // css px: on touch the needle's tip rides this far above the finger, so the thumb never hides it

// ---- the thread and needle (sprite units)
const RED = '#e8412f';
const STEEL = { k: '#4a4642', h: '#b5aea8' };
const NEEDLE = ['.k.', 'k.k', 'k.k', 'kkk', '.kh', '.kh', '.kh', '.kh', '.kh', '.k.', '.k.']; // eye up, thread through (1, 1)
const NL = 9; // eye to tip
const HANG = 11; // the loose end's length at rest
const FREE = 14; // thread length once nothing holds it
const KNOTS = 28; // points along the simulated thread
const GRAV = 0.05; // per 60hz step: what makes the slack hang
const DAMP = 0.972; // how quickly the thread's swing dies
const NG = 0.06; // the needle's own gravity
const HAND = 0.3; // how firmly a hand holds the needle
const GIVE = 0.5; // how much a taut thread stretches before it pulls back
const REGAIN = 0.9; // slack freed when a stitch comes out

// presses on these stay theirs; anywhere else is cloth
const SKIP = 'a, button:not(.smp-pull), input, textarea, select, label, summary, dialog, [contenteditable], [data-ui], .rdock';

// ---- the bee
const BEFORE = ['these flowers say 404', 'i checked every petal', 'pull that thread?', 'nothing to pollinate', 'this page flew off'];
const AFTER = ['sew me a flower', 'ooh, french knots', 'hoop that one', 'i like this one', 'the big garden is back home'];
const LINE_MS = 3200;
const GAP = 3; // the bee moves in whole bee-pixels
const ABOVE = 34; // room over the number for the bee to fly

// mix a colour toward black (k < 0) or white (k > 0)
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), t = k < 0 ? 0 : 255, a = Math.abs(k);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (t - v) * a));
  return `rgb(${c.join(',')})`;
};

const rects = (rows, y0) => rows.flatMap((row, r) => [...row].map((k, c) => k === '.' ? '' :
  `<rect x="${c}" y="${y0 + r}" width="1.04" height="1.04" fill="${BEE_COL[k]}"/>`)).join('');
const beeSVG = () => `<svg class="smp-bee-svg" viewBox="0 0 14 9" shape-rendering="crispEdges" aria-hidden="true">
  <g class="smp-wa">${rects(BEE.up, 0)}</g><g class="smp-wd">${rects(BEE.down, 0)}</g>${rects(BEE.body, 4)}</svg>`;

const CSS = `
/* the whole page is cloth: a drag anywhere is the needle, never a scroll or a text selection */
html.smp-on, html.smp-on body { touch-action: pinch-zoom; overscroll-behavior: none; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
html.smp-on body { cursor: crosshair; }
.smp-world { position: fixed; inset: 0; z-index: 20; pointer-events: none; overflow: hidden; line-height: 0; }
.smp-world canvas { position: absolute; left: 0; top: 0; display: block; }
.smp-pull { position: absolute; left: 0; top: 0; width: 44px; height: 44px; margin: 0; padding: 0; border: 0; border-radius: 50%;
  background: transparent; cursor: grab; pointer-events: auto; touch-action: none; -webkit-tap-highlight-color: transparent; }
.smp-pull:active { cursor: grabbing; }
.smp-pull:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
@media (hover: none) { .smp-pull { width: 60px; height: 60px; } }
.smp-hint { position: absolute; left: 0; top: 0; font: 400 13px/1 var(--pixel); color: var(--ink-2); white-space: nowrap; pointer-events: none;
  opacity: 0; transition: opacity .3s var(--ease); }
.smp-hint.on { opacity: 1; }
.smp-bee { position: absolute; left: 0; top: 0; z-index: 2; width: 42px; height: 27px; padding: 0; margin: 0; border: 0; background: none;
  cursor: pointer; pointer-events: auto; will-change: transform; -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
.smp-bee::before { content: ""; position: absolute; inset: -12px -6px; }
.smp-bee:focus-visible { outline: 2px solid var(--ink); outline-offset: 5px; border-radius: 4px; }
.smp-flip, .smp-jig, .smp-bee-svg { width: 100%; height: 100%; display: block; }
.smp-flip { transition: transform .25s var(--spring); }
.smp-bee.right .smp-flip { transform: scaleX(-1); }
.smp-bee-svg { overflow: visible; }
.smp-bee.hit .smp-jig { animation: smp-jig .42s var(--spring); }
@keyframes smp-jig { 0% { transform: scale(1); } 20% { transform: scale(1.18, .86) rotate(-6deg); } 45% { transform: scale(.94, 1.08) rotate(5deg); } 70% { transform: rotate(-3deg); } 100% { transform: none; } }
.smp-wa { animation: smp-wa 90ms steps(1) infinite; } .smp-wd { animation: smp-wd 90ms steps(1) infinite; }
@keyframes smp-wa { 0% { opacity: 1; } 50% { opacity: 0; } } @keyframes smp-wd { 0% { opacity: 0; } 50% { opacity: 1; } }
.smp-bee.rest .smp-wa { animation: smp-rwa 2.6s steps(1) infinite; } .smp-bee.rest .smp-wd { animation: smp-rwd 2.6s steps(1) infinite; }
@keyframes smp-rwa { 0% { opacity: 1; } 88% { opacity: 0; } 92% { opacity: 1; } 95% { opacity: 0; } 98% { opacity: 1; } }
@keyframes smp-rwd { 0% { opacity: 0; } 88% { opacity: 1; } 92% { opacity: 0; } 95% { opacity: 1; } 98% { opacity: 0; } }
.smp-say { position: absolute; left: 0; top: 0; z-index: 3; pointer-events: none; will-change: transform; line-height: normal; }
.smp-say.off, .smp-say.far { visibility: hidden; }
.smp-bub { position: relative; background: #fff; border: 1px solid var(--ink-3); border-radius: 3px; padding: 6px 10px 5px;
  font: 400 13px/1.15 var(--pixel); color: var(--ink); white-space: nowrap; transform-origin: 50% 100%; }
.smp-say.below .smp-bub { transform-origin: 50% 0; }
.smp-bub.pop { animation: smp-pop 150ms steps(3); }
@keyframes smp-pop { 0% { transform: scale(.82); } 50% { transform: scale(1.07); } 100% { transform: scale(1); } }
.smp-tail { position: absolute; bottom: -5px; left: var(--tx, 12px); width: 8px; height: 8px; background: #fff;
  border: solid var(--ink-3); border-width: 0 1px 1px 0; transform: rotate(45deg); }
.smp-say.below .smp-tail { bottom: auto; top: -5px; border-width: 1px 0 0 1px; }
@media (prefers-reduced-motion: reduce) {
  .smp-wa, .smp-wd, .smp-bee.rest .smp-wa, .smp-bee.rest .smp-wd, .smp-bee.hit .smp-jig, .smp-bub.pop { animation: none; } .smp-wd { opacity: 0; } .smp-flip, .smp-hint { transition: none; }
}`;

export default function mount(stage, { feel, home, reduced, touch, say, open, quiet }) {
  css(CSS);
  // the sewing basket comes in its own chunk; fetch it once pulling starts so quick visits never download 36 KB
  let basket = null;
  const loadBasket = () => (basket ||= import('./basket.js'));
  let studio = null;
  let kept = 0;
  try { kept = JSON.parse(localStorage.getItem('soumik.basket.v1'))?.pieces?.length || 0; } catch {}
  document.documentElement.classList.add('smp-on');
  // the stage only holds the number's place in the layout; everything is drawn on one layer over the whole screen
  stage.style.display = 'block';
  stage.style.marginTop = `${ABOVE}px`;

  const world = document.createElement('div');
  world.className = 'smp-world';
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const thr = document.createElement('canvas');
  thr.setAttribute('aria-hidden', 'true');
  const pull = document.createElement('button');
  pull.type = 'button';
  pull.className = 'smp-pull';
  pull.setAttribute('aria-label', 'pull the loose thread');
  const hint = document.createElement('span');
  hint.className = 'smp-hint';
  hint.setAttribute('aria-hidden', 'true');
  hint.textContent = (touch ? 'pull the thread' : 'pull the needle') + (kept ? ', your basket’s inside' : '');

  const bee = document.createElement('button');
  bee.type = 'button';
  bee.className = 'smp-bee';
  bee.setAttribute('aria-label', 'ask the bee the way home');
  bee.innerHTML = `<span class="smp-flip"><span class="smp-jig">${beeSVG()}</span></span>`;
  const sayEl = document.createElement('div');
  sayEl.className = 'smp-say off';
  sayEl.setAttribute('aria-hidden', 'true');
  sayEl.innerHTML = '<div class="smp-bub"><span></span><i class="smp-tail"></i></div>';
  const bub = sayEl.firstChild, txt = bub.firstChild;
  world.append(canvas, thr, hint, pull, bee, sayEl);
  document.body.prepend(world); // first in the tab order, as the number is first on the page

  // ---- the cloth: sprite pixels of s css px, measured from the number's top-left (O, in sprite units from the
  // viewport's corner). box is the screen in those units: its edges are walls, the dock's top is the floor
  const ctx = canvas.getContext('2d'), tctx = thr.getContext('2d');
  let s = 1, dpr = 1, vw = 0, vh = 0, O = { x: 0, y: 0 }, box = { l: 0, r: COLS, t: 0, floor: NUM_H + ROOM };
  const dock = document.querySelector('.rdock');
  const anchor = () => {
    const r = stage.getBoundingClientRect();
    const snap = (v) => Math.round(v * dpr) / dpr / s;
    O = { x: snap(r.left + (r.width - COLS * s) / 2), y: snap(r.top) };
    // the floor is the top of the dock, or once you're sewing, of the basket's tray
    const d = (studio?.on() ? studio.floor() : dock)?.getBoundingClientRect();
    const low = d && d.height ? Math.min(vh, d.top - 6) : vh;
    box = { l: -O.x, r: vw / s - O.x, t: -O.y, floor: low / s - O.y - 0.4 };
  };
  const fit = () => {
    s = Math.max(1, Math.min(7, Math.floor(Math.min(stage.clientWidth, 540) / COLS)));
    dpr = Math.min(3, devicePixelRatio || 1);
    vw = document.documentElement.clientWidth; vh = innerHeight;
    for (const c of [canvas, thr]) {
      c.style.width = `${vw}px`; c.style.height = `${vh}px`;
      c.width = Math.round(vw * dpr); c.height = Math.round(vh * dpr);
    }
    stage.style.height = `${(NUM_H + ROOM) * s}px`;
    anchor();
  };
  fit();
  const view = (x, y) => ({ x: (O.x + x) * s, y: (O.y + y) * s });
  const at = (e) => ({ x: e.clientX / s - O.x, y: e.clientY / s - O.y });
  const sx = (x) => view(x, 0).x;

  // ================= the number =================

  const flowers = [];
  [4, 0, 4].forEach((d, i) => DIGITS[d].forEach((row, y) => [...row].forEach((k, x) => {
    if (k === '#') flowers.push({ cx: i * 6 + x, cy: y, pal: START[i], next: START[i], at: 0, open: 0, shown: reduced, bud: false, off: Infinity, rang: false, grip: rnd(0.8, 1.5) });
  })));
  const COUNT = flowers.length;
  const fx = (f) => f.cx * CELL, fy = (f) => TOP + f.cy * CELL;
  const holdOf = (f) => ({ x: fx(f) + 1.5, y: fy(f) + 1.5 });
  const last = flowers[flowers.length - 1];
  const rest = { x: holdOf(last).x, y: holdOf(last).y + HANG };
  const onNumber = (p) => p.x > -1 && p.x < COLS + 1 && p.y > TOP - 1 && p.y < NUM_H;

  let mode = reduced ? 'ready' : 'sew'; // sew → ready → pull/auto → yours
  let sewn = reduced ? flowers.length : 0, hover = null, t0 = performance.now(), buzzAt = 0, settle = 0;
  const out = (f, now) => !f.shown || now >= f.off;
  const pulled = () => flowers.filter((f) => f.off !== Infinity).length / COUNT;
  const buzz = (now) => { if (touch && !feel.muted && now - buzzAt > 35) { buzzAt = now; navigator.vibrate?.(4); } };

  // the stitch the thread runs from: the newest one still in
  const holder = (now) => {
    if (mode === 'sew') return last;
    for (let i = flowers.length - 1; i >= 0; i--) { const f = flowers[i]; if (f.shown && now < f.off - HALF) return f; }
    return null;
  };
  // where the thread comes out: the newest stitch of the number still in, or once it's yours, the end of what you last sewed
  const anchorOf = (now) => {
    if (mode === 'yours') {
      const a = studio?.anchor();
      return a ? { key: studio.key(), at: { x: a.x / s - O.x, y: a.y / s - O.y } } : null;
    }
    const h = holder(now);
    return h ? { key: h, at: holdOf(h), f: h } : null;
  };

  // ---- the thread: a little verlet rope, drawn smooth over the pixels
  const rope = { pts: [], slide: 0 };
  // a resting curve from a to z; with no a, it hangs straight down from z
  const lay = (a, z, L) => {
    const st = a ?? { x: z.x, y: Math.min(box.floor, z.y + L) };
    const d = Math.hypot(z.x - st.x, z.y - st.y), sag = a ? 0.5 * Math.sqrt(Math.max(0, L * L - d * d)) : 0;
    rope.pts = Array.from({ length: KNOTS }, (_, i) => {
      const t = i / (KNOTS - 1), u = 1 - t;
      const x = u * st.x + t * z.x, y = Math.min(box.floor, u * st.y + t * z.y + 4 * t * u * sag);
      return { x, y, px: x, py: y };
    });
  };
  const step = (a, z, L) => {
    const p = rope.pts, n = p.length, seg = L / (n - 1);
    let moving = 0;
    for (const q of p) {
      const vx = (q.x - q.px) * DAMP, vy = (q.y - q.py) * DAMP;
      q.px = q.x; q.py = q.y;
      q.x += vx; q.y += vy + GRAV;
      moving = Math.max(moving, Math.abs(vx) + Math.abs(vy));
    }
    // a thread can be stretched straight but never pushed: only pull knots together
    for (let k = 0; k < 14; k++) {
      if (a) { p[0].x = a.x; p[0].y = a.y; }
      p[n - 1].x = z.x; p[n - 1].y = z.y;
      for (let i = 0; i < n - 1; i++) {
        const u = p[i], v = p[i + 1], dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy) || 1e-6;
        if (d <= seg) continue;
        const c = (d - seg) / d / 2;
        u.x += dx * c; u.y += dy * c; v.x -= dx * c; v.y -= dy * c;
      }
    }
    // it lands on the floor and drags along it
    for (const q of p) {
      if (q.y > box.floor) { q.y = box.floor; q.px = q.x - (q.x - q.px) * 0.5; }
      q.x = Math.max(box.l, Math.min(box.r, q.x));
    }
    if (a) { p[0].x = a.x; p[0].y = a.y; }
    p[n - 1].x = z.x; p[n - 1].y = z.y;
    return moving;
  };

  // ---- the needle: its eye, velocity, tilt (0 = tip down) and spin
  const N = { x: rest.x, y: rest.y, vx: 0, vy: 0, a: 0, va: 0 };
  let len = HANG, strain = 0, heldBy = last, heldKey = last, contact = false, lying = false;
  let grab = null, pend = null, dragged = false, dragEnd = 0, drift = null;
  const tipOf = () => ({ x: N.x - NL * Math.sin(N.a), y: N.y + NL * Math.cos(N.a) });
  // where something wants the needle's tip: a hand, or a keyboard/click run
  const handTip = (now) => {
    if (grab?.tip) return grab.tip;
    if (!drift) return null;
    const u = (now - drift.t0) / drift.per, i = Math.floor(u);
    if (i >= drift.pts.length - 1) { drift = null; return null; }
    const a = drift.pts[i], z = drift.pts[i + 1], k = u - i;
    return { x: a.x + (z.x - a.x) * k, y: a.y + (z.y - a.y) * k };
  };

  // one 60hz step of the needle
  const physics = (now) => {
    const want = handTip(now);
    let { x, y, vx, vy } = N;
    if (want) {
      // a hand is a stiff spring on the tip, not a teleport: the needle lags when the thread holds it back
      const ex = want.x + NL * Math.sin(N.a), ey = want.y - NL * Math.cos(N.a);
      if (reduced) { vx = ex - x; vy = ey - y; }
      else { const k = mode === 'yours' ? HAND * 1.8 : HAND; vx += ((ex - x) * k - vx) * 0.55; vy += ((ey - y) * k - vy) * 0.55; }
    } else if (reduced) { vx = 0; vy = 0; }
    else { vx *= 0.99; vy = vy * 0.99 + NG; }
    x += vx; y += vy;

    const an = anchorOf(now), h = an?.f ?? null, sewing = mode === 'yours' && want;
    if ((an?.key ?? null) !== heldKey) { heldKey = an?.key ?? null; heldBy = h; if (an) len = Math.hypot(x - an.at.x, y - an.at.y) + REGAIN; }
    strain = 0;
    if (an) {
      const a = an.at, dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy) || 1e-6, over = d - len;
      // sewing, the thread feeds through freely; otherwise it's a fixed length that takes the strain
      if (sewing || reduced) len = Math.min(Math.max(len, d), d + 5);
      else if (over > 0) {
        // the tension is the stretch plus how hard the hand is pulling away along the thread
        const tug = want ? Math.max(0, ((want.x - tipOf().x) * dx + (want.y - tipOf().y) * dy) / d) : 0;
        strain = over + tug * 0.25;
        // the stitch gives; the first one to go is when the pulling starts
        if (h && strain > h.grip && want && mode !== 'auto') { if (mode !== 'pull') begin(); h.off = now + HALF; }
        else {
          x -= (dx / d) * over * GIVE; y -= (dy / d) * over * GIVE;
          const vr = (vx * dx + vy * dy) / d;
          if (vr > 0) { vx -= (vr * dx) / d; vy -= (vr * dy) / d; rope.slide += vr * 0.6; }
        }
      }
    }

    // the floor and the screen's edges; how low the eye can go depends on how the needle's tilted
    const reach = NL * Math.max(0, Math.cos(N.a)) + 0.7;
    contact = false;
    if (y > box.floor - reach - 0.05) { if (y > box.floor - reach) y = box.floor - reach; if (vy > 0) vy *= -0.25; vx *= 0.8; contact = true; }
    // the walls count the whole needle, so a tilted or fallen one never pokes off the screen
    const lean = NL * Math.sin(N.a), wl = box.l + 1 + Math.max(0, lean), wr = box.r - 1 + Math.min(0, lean);
    if (x < wl) { x = wl; vx = Math.abs(vx) * 0.3; } else if (x > wr) { x = wr; vx = -Math.abs(vx) * 0.3; }
    if (y < box.t + 1) { y = box.t + 1; vy = Math.abs(vy) * 0.3; }

    // tilt: sewing, it leans with the stroke; tugged, it lines up with the thread; hanging, tip down; dropped, flat
    let aim = 0;
    if (sewing) aim = Math.max(-0.5, Math.min(0.5, vx * 0.35));
    else if (an && strain > 0.05) { const q = an.at; aim = Math.atan2(-(x - q.x), y - q.y); }
    else if (lying || (contact && !want)) { lying = true; aim = N.a >= 0 ? Math.PI / 2 : -Math.PI / 2; } // it tips over and lies flat
    if (want || (an && strain > 0.05)) lying = false;
    let da = aim - N.a;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    if (reduced) { N.a = aim; N.va = 0; } else { N.va = N.va * 0.8 + da * 0.07; N.a += N.va; }
    Object.assign(N, { x, y, vx, vy });
    return Math.abs(vx) + Math.abs(vy) + Math.abs(N.va);
  };

  // ---- sewing: once it's yours, the stitches go exactly where your hand goes, and the needle follows close behind
  // (it's stiffer while sewing). the basket hears begin, trace and end
  let sewingNow = false;
  const sewAt = (now) => {
    if (mode !== 'yours' || !studio) return;
    const want = handTip(now);
    if (!want) { if (sewingNow) { sewingNow = false; studio.end(); } return; }
    if (!sewingNow) {
      sewingNow = true;
      if (grab) grab.sewn = true;
      studio.begin(view(want.x, want.y));
      if (drift?.one) drift = null; // a tap that ended before the first frame: one stitch there, then let go
      return;
    }
    studio.trace(view(want.x, want.y));
  };

  // ---- drawing
  const toWorld = (g) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, g.canvas.width, g.canvas.height);
    g.setTransform(dpr * s, 0, 0, dpr * s, O.x * s * dpr, O.y * s * dpr);
    g.imageSmoothingEnabled = false;
  };
  // a hair over one cell so fractional dpr never leaves seams between pixels
  const px = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, 1.03, 1.03); };
  const drawThread = () => {
    const g = tctx, p = rope.pts, w = Math.max(1.5, s * 0.38) / s;
    const col = mode === 'yours' ? studio?.color() ?? RED : RED;
    toWorld(g);
    if (!p.length) return;
    g.beginPath();
    g.moveTo(p[0].x, p[0].y);
    for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2);
    g.lineTo(p[p.length - 1].x, p[p.length - 1].y);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = shade(col, -0.3); g.lineWidth = w * 1.35; g.stroke();
    g.strokeStyle = col; g.lineWidth = w; g.stroke();
    // a lighter ply twisted round it; it slides along as the thread runs, so you see it move
    g.setLineDash([w * 1.4, w * 1.6]); g.lineDashOffset = -rope.slide;
    g.strokeStyle = shade(col, 0.4); g.lineWidth = w * 0.42; g.stroke();
    g.setLineDash([]);
  };
  // the needle rides over the thread (it goes through the eye), turned about its eye
  const drawNeedle = () => {
    tctx.save();
    tctx.translate(N.x, N.y);
    tctx.rotate(N.a);
    NEEDLE.forEach((row, r) => [...row].forEach((k, c) => { if (k === '.') return; tctx.fillStyle = STEEL[k]; tctx.fillRect(c - 1.5, r - 1.5, 1.02, 1.02); }));
    tctx.restore();
  };

  // bits of petal flung off a flower as it's pulled out, toward the needle
  const bits = [];
  const fling = (f, now) => {
    if (reduced) return;
    const [P, C] = PALS[f.pal], a = holdOf(f);
    const d = Math.hypot(N.x - a.x, N.y - a.y) || 1, ux = (N.x - a.x) / d, uy = (N.y - a.y) / d;
    for (let k = 0; k < 4; k++) bits.push({ x: a.x - 0.5 + rnd(-1, 1), y: a.y - 0.5 + rnd(-1, 1), vx: ux * rnd(0.15, 0.5) + rnd(-0.25, 0.25), vy: uy * rnd(0.15, 0.5) - rnd(0.2, 0.5), col: k ? P : C, die: now + rnd(380, 640) });
  };

  const draw = (now) => {
    toWorld(ctx);
    for (const f of flowers) {
      if (out(f, now)) continue;
      const [P, C] = PALS[f.pal];
      let x = fx(f), y = fy(f);
      // the stitch taking the strain leans a pixel toward the needle
      if (f === heldBy && strain > 0.25) { const a = holdOf(f); x += Math.sign(Math.round((N.x - a.x) / 8)); y += Math.sign(Math.round((N.y - a.y) / 8)); }
      if (f.bud || now >= f.off - HALF) { px(x + 1, y + 1, C); continue; }
      px(x + 1, y, P); px(x, y + 1, P); px(x + 2, y + 1, P); px(x + 1, y + 2, P); px(x + 1, y + 1, C);
      if (f.open > now || f === hover) { px(x, y, P); px(x + 2, y, P); px(x, y + 2, P); px(x + 2, y + 2, P); }
    }
    for (const p of bits) px(Math.round(p.x), Math.round(p.y), p.col);
    drawThread();
    drawNeedle();
  };

  const place = () => {
    const w = pull.offsetWidth || 44, g = view(N.x - 4.5 * Math.sin(N.a), N.y + 4.5 * Math.cos(N.a));
    pull.style.transform = `translate(${g.x - w / 2}px, ${g.y - w / 2}px)`;
    if (mode !== 'yours') { const c = view(rest.x - 3, rest.y + 2); hint.style.transform = `translate(calc(${c.x}px - 100%), ${c.y}px)`; }
  };

  // the number's out: the thread drops, the words come up, and the needle's yours
  const yours = (now) => {
    mode = 'yours';
    pull.setAttribute('aria-label', 'sew with the needle');
    hint.classList.remove('on');
    open();
    settle = now + 900; // the words open and the number's space moves; keep drawing while it does
    beeAfter();
    // the screen becomes the sewing basket; its cloth goes between the number's pixels and the thread
    loadBasket().then((m) => {
      studio = m.default({ feel, touch, reduced, layer: world, before: thr, quiet, center: () => view(COLS / 2, TOP + 3.5 * CELL) });
      studio.open();
      run.wake();
    }, () => {});
  };

  let tick = 0;
  const run = loop((now) => {
    let busy = now < settle;
    anchor();
    // physics runs in 60hz steps of real time, so a 120hz phone or a dropped frame plays at the same speed
    const steps = tick ? Math.min(4, Math.max(1, Math.round((now - tick) / 16.7))) : 1;
    tick = now;
    // stitch in: each flower shows as a bud for one step, then its petals
    if (sewn < flowers.length && mode === 'sew') {
      busy = true;
      const due = Math.floor((now - t0) / STEP);
      while (sewn < due && sewn < flowers.length) {
        const f = flowers[sewn];
        if (f.bud) { f.bud = false; sewn++; } else { f.shown = true; f.bud = true; break; }
      }
      if (sewn === flowers.length) { mode = 'ready'; hint.classList.add('on'); invite(); }
    }
    for (const f of flowers) {
      if (f.at && now >= f.at) { f.pal = f.next; f.open = now + OPEN; f.at = 0; }
      if (f.budTill && f.bud && now >= f.budTill) f.bud = false;
      if (f.at || f.open > now || (f.budTill && f.bud)) busy = true;
      // each flower coming out ticks, flings a few bits, and on a phone taps the hand
      if (f.off !== Infinity && !f.rang && now >= f.off - HALF) {
        f.rang = true;
        fling(f, now);
        feel.stitch({ x: sx(fx(f) + 1) });
        buzz(now);
      }
      if (f.off !== Infinity && now < f.off) busy = true;
    }
    if ((mode === 'pull' || mode === 'auto') && !holder(now)) yours(now);

    for (let k = 0; k < steps; k++) {
      if (physics(now) > 0.004) busy = true;
      sewAt(now);
    }
    if (grab || drift || sewingNow) busy = true;
    for (let i = bits.length - 1; i >= 0; i--) {
      const p = bits[i];
      if (now >= p.die) { bits.splice(i, 1); continue; }
      for (let k = 0; k < steps; k++) { p.x += p.vx; p.y += p.vy; p.vy += 0.06; }
      busy = true;
    }
    // the thread follows; it sleeps once it stops swinging
    const an = anchorOf(now), z = { x: N.x, y: N.y };
    const a = an ? an.at : null, L = a ? Math.max(len, Math.hypot(z.x - a.x, z.y - a.y)) : FREE;
    if (!rope.pts.length || reduced) lay(a, z, L);
    else {
      let moving = 0;
      for (let k = 0; k < steps; k++) moving = step(a, z, L);
      if (moving > 0.004) busy = true;
    }
    // forget flowers long gone
    if (flowers.length > 150) for (let i = flowers.length - 1; i >= 0; i--) if (flowers[i].off < now - 200) flowers.splice(i, 1);
    if (!busy) tick = 0;
    draw(now);
    place();
    return busy;
  });

  // ---- pulling the number out

  const begin = () => {
    if (mode === 'pull' || mode === 'auto') return;
    mode = 'pull';
    loadBasket();
    // still stitching in? finish that first, so there's a whole number to unpick
    flowers.forEach((f) => { f.shown = true; f.bud = false; });
    sewn = flowers.length;
    hint.classList.remove('on');
    clearTimeout(inviting);
    talkNow('uh oh');
  };
  // a press on the needle without a drag, or letting go far enough in: the rest runs out by itself, the needle swinging on it
  const auto = () => {
    if (mode !== 'sew' && mode !== 'ready' && mode !== 'pull') return;
    begin();
    mode = 'auto';
    const now = performance.now(), left = flowers.filter((f) => f.off === Infinity).reverse();
    left.forEach((f, i) => { f.off = reduced ? now : now + i * UNPICK + HALF; if (reduced) f.rang = true; });
    if (!reduced) N.vy += 0.5;
    run.wake();
  };
  // a click or enter on the needle once it's yours: it sews a little wandering run by itself
  const autoSew = () => {
    const now = performance.now();
    const inside = (p) => p.x >= box.l + 2 && p.x <= box.r - 2 && p.y >= box.t + 2 && p.y <= box.floor - 3;
    let t = tipOf();
    t = { x: Math.max(box.l + 2, Math.min(box.r - 2, t.x)), y: Math.max(box.t + 2, Math.min(box.floor - 3, t.y)) };
    const pts = [t];
    let ang = rnd(0, Math.PI * 2);
    for (let i = 0; i < 8; i++) {
      ang += rnd(-0.7, 0.7);
      let nt = { x: t.x + Math.cos(ang) * CELL, y: t.y + Math.sin(ang) * CELL };
      if (!inside(nt)) { ang += Math.PI; nt = { x: t.x + Math.cos(ang) * CELL, y: t.y + Math.sin(ang) * CELL }; }
      t = nt;
      pts.push(t);
    }
    drift = { pts, t0: now, per: 130 };
    run.wake();
  };
  const grabbable = () => mode === 'sew' || mode === 'ready' || mode === 'pull' || mode === 'auto' || mode === 'yours';

  // a tap on the number sends a ripple through it, each flower opening into its next colour
  const ripple = (p, clientX) => {
    const now = performance.now();
    for (const f of flowers) {
      if (!f.shown) { f.shown = true; f.bud = false; }
      const d = Math.hypot(fx(f) + 1.5 - p.x, fy(f) + 1.5 - p.y) / CELL;
      f.next = (f.next + 1) % PALS.length;
      f.at = reduced ? now : now + d * WAVE;
    }
    sewn = flowers.length;
    if (mode === 'sew') { mode = 'ready'; hint.classList.add('on'); invite(); }
    feel.morph('ripple', clientX, { kind: 'mini' });
    run.wake();
  };

  // a hand on the needle, from wherever you pressed: the tip flies to it on the spring, the thread holding it back
  const take = (e) => {
    if (reduced && mode !== 'yours') { auto(); return; }
    const p = at(e), touchy = e.pointerType !== 'mouse', t = tipOf(), onNeedle = e.target === pull;
    // touch: the tip rides above the thumb. mouse: on the needle it keeps where you took hold; anywhere else, the tip is the cursor
    const off = touchy ? { x: 0, y: -LIFT / s } : onNeedle ? { x: t.x - p.x, y: t.y - p.y } : { x: 0, y: 0 };
    grab = { id: e.pointerId, touch: touchy, sx: e.clientX, sy: e.clientY, off, tip: { x: p.x + off.x, y: p.y + off.y }, onNeedle, sewn: false };
    dragged = false; drift = null; hover = null;
    run.wake();
  };
  const far = (e, o) => Math.hypot(e.clientX - o.sx, e.clientY - o.sy) >= (e.pointerType === 'mouse' ? 3 : 6);

  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || grab || pend || !grabbable()) return;
    if (e.target.closest?.(SKIP)) return;
    if (e.pointerType === 'mouse') e.preventDefault(); // no text selection, no focus jump
    // on the number, a tap ripples it and a drag takes the needle; anywhere else the needle comes straight away
    if ((mode === 'sew' || mode === 'ready') && e.target !== pull && onNumber(at(e))) { pend = { e, sx: e.clientX, sy: e.clientY }; return; }
    take(e);
  });
  document.addEventListener('pointermove', (e) => {
    if (pend && e.pointerId === pend.e.pointerId) {
      if (!far(e, pend)) return;
      const d = pend.e;
      pend = null;
      take(d);
      if (!grab) return;
    }
    if (!grab) { if (e.pointerType === 'mouse') hoverAt(e); return; }
    if (e.pointerId !== grab.id) return;
    if (!grabbable()) { grab = null; return; }
    if (!dragged && !far(e, grab)) return;
    dragged = true;
    const p = at(e);
    grab.tip = { x: p.x + grab.off.x, y: p.y + grab.off.y };
    run.wake();
  });
  const end = (e) => {
    if (pend && e.pointerId === pend.e.pointerId) { const d = pend.e; pend = null; if (e.type === 'pointerup') ripple(at(d), d.clientX); return; }
    if (!grab || e.pointerId !== grab.id) return;
    const g = grab;
    grab = null;
    dragEnd = dragged ? performance.now() : 0;
    // a tap off the needle once it's yours: it finishes the trip and puts one stitch where you tapped
    if (mode === 'yours' && !dragged && !g.onNeedle && !g.sewn && e.type === 'pointerup') drift = { pts: [g.tip, g.tip], t0: performance.now(), per: 700, one: true };
    // pulled far enough: let go and the thread keeps running out on its own
    if (mode === 'pull' && pulled() >= LET_GO) auto();
    run.wake();
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);

  // a click (or enter/space) on the needle that wasn't the end of a drag
  pull.addEventListener('click', () => {
    if (performance.now() - dragEnd < 250) return; // the click that ends a drag
    if (mode === 'yours') autoSew(); else auto();
  });
  // keyboard: the arrows tug the needle (or sew) a step that way
  const DIRS = { ArrowDown: [0, 1], ArrowUp: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  pull.addEventListener('keydown', (e) => {
    const d = DIRS[e.key];
    if (!d || !grabbable()) return;
    e.preventDefault();
    if (reduced && mode !== 'yours') return auto();
    if (mode !== 'yours') begin();
    const t = tipOf();
    drift = { pts: [t, { x: t.x + d[0] * CELL, y: t.y + d[1] * CELL }], t0: performance.now(), per: 160 };
    if (mode === 'pull' && pulled() >= 0.9) auto();
    run.wake();
  });

  // the needle swings a little to say it can be picked up: a few times after the number's in, and when the cursor finds it
  let inviting = 0;
  const sway = () => { if (mode !== 'ready' || grab || reduced) return; N.vx += 0.35; run.wake(); };
  const invite = () => { if (reduced) return; let n = 0; const go = () => { sway(); if (++n < 3) inviting = setTimeout(go, 2600); }; inviting = setTimeout(go, 800); };
  if (!touch) pull.addEventListener('pointerenter', sway);

  // the cursor over the number opens the flower under it
  const hoverAt = (e) => {
    if (mode !== 'sew' && mode !== 'ready') { if (hover) { hover = null; run.wake(); } return; }
    const p = at(e);
    let best = null, bd = 9;
    for (const f of flowers) {
      const d = (fx(f) + 1.5 - p.x) ** 2 + (fy(f) + 1.5 - p.y) ** 2;
      if (d < bd && f.shown) { bd = d; best = f; }
    }
    if (best === hover) return;
    hover = best;
    if (best) feel.stitch({ x: e.clientX });
    run.wake();
  };

  if (reduced) hint.classList.add('on');
  lay(holdOf(last), { x: N.x, y: N.y }, HANG);
  run.wake();

  // ================= the bee =================
  // it flies on the same full-screen layer, in viewport px

  let W = 0, H = 0, bw = 42, bh = 27;
  const layout = () => {
    W = vw; H = vh;
    const small = W < 480;
    bw = small ? 36 : 42; bh = small ? 23 : 27;
    bee.style.width = `${bw}px`; bee.style.height = `${bh}px`;
  };
  layout();

  // where the bee lands: on top of any flower that's stitched in and on screen, the number's or yours
  const spot = () => {
    const live = [...flowers.filter((f) => f.shown && f.off === Infinity).map((f) => view(fx(f) + 1.5, fy(f))), ...(studio?.spots() ?? [])]
      .filter((v) => v.x > 10 && v.x < W - 10 && v.y > bh && v.y < H - bh);
    if (!live.length) return null;
    const v = pick(live);
    return { x: v.x, y: v.y - bh / 2 + 3 };
  };
  // the way home: the words' garden link, or once you're sewing, the one at the top
  const homeEl = () => (studio?.on() ? studio.home() : home);
  const homeSpot = () => {
    const r = homeEl().getBoundingClientRect();
    return { x: r.left + r.width * 0.78, y: r.top - bh / 2 + 3 };
  };

  let lines = BEFORE, line = 0, bsz = { w: 0, h: 0 };
  const talk = (str, pop = true) => {
    txt.textContent = str;
    bsz = { w: bub.offsetWidth, h: bub.offsetHeight };
    if (pop && !reduced) { bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop'); }
    if (shown) place2(shown.x, shown.y);
  };
  const place2 = (x, y) => {
    const gone = y > H + bh || y < -bh;
    const bx = Math.max(4, Math.min(W - bsz.w - 4, x - bsz.w / 2));
    let by = y - bh / 2 - bsz.h - 9, below = false;
    if (by < 4) { by = y + bh / 2 + 9; below = true; }
    sayEl.classList.toggle('below', below);
    sayEl.classList.toggle('far', gone);
    sayEl.style.transform = `translate3d(${Math.round(bx)}px, ${Math.round(by)}px, 0)`;
    bub.style.setProperty('--tx', `${Math.round(Math.max(8, Math.min(bsz.w - 18, x - bx - 4)))}px`);
  };

  let x = W * 0.15, y = view(0, 0).y - ABOVE / 2, bmode = 'wander', right = false, lastT = 0, nextDip = 0, hoverEnd = 0, nextLine = 0, target = null, nudged = false, shown = null;
  const drawBee = (nx, ny) => {
    shown = { x: Math.round(nx / GAP) * GAP, y: Math.round(ny / GAP) * GAP };
    bee.style.transform = `translate3d(${shown.x - bw / 2}px, ${shown.y - bh / 2}px, 0)`;
    if (!sayEl.classList.contains('off')) place2(shown.x, shown.y);
  };
  const face = (dx) => { if (Math.abs(dx) > 6 && right !== dx > 0) { right = dx > 0; bee.classList.toggle('right', right); } };
  const rest2 = (on) => bee.classList.toggle('rest', on);
  const show = (on) => sayEl.classList.toggle('off', !on);
  const atHome = () => shown && Math.hypot(shown.x - homeSpot().x, shown.y - homeSpot().y) < 30;
  const talkNow = (str) => { if (bmode === 'home' || (bmode === 'perch' && atHome())) return; talk(str); nextLine = performance.now() + LINE_MS; };

  // it drifts around the number; once the number's gone it has the whole top of the screen
  const wander = (t) => {
    const m = 30;
    const u = (Math.sin(t * 0.00037 + 1) + 0.5 * Math.sin(t * 0.00091 + 2)) / 1.5 + 0.06 * Math.sin(t * 0.0031);
    const v = (Math.sin(t * 0.00029 + 4) + 0.5 * Math.sin(t * 0.00077)) / 1.5 + 0.06 * Math.sin(t * 0.0027);
    const top = view(0, 0).y, lo = Math.max(16, top - ABOVE / 2), hi = mode === 'yours' ? Math.max(lo + 40, H * 0.6) : Math.max(lo + 40, view(0, NUM_H).y);
    return { x: W / 2 + Math.max(-1, Math.min(1, u)) * (W / 2 - m), y: lo + (Math.max(-1, Math.min(1, v)) * 0.5 + 0.5) * (hi - lo) };
  };

  const fly = loop((now) => {
    const dt = lastT ? Math.min(50, now - lastT) : 16;
    lastT = now;
    if (document.hidden) { lastT = 0; return false; }
    if (!nextDip) { nextDip = now + 3200; nextLine = now + LINE_MS; }
    let tg, rate = 700;
    if (bmode === 'wander') {
      tg = wander(now);
      if (now >= nextDip) { target = spot(); if (target) bmode = 'dip'; else nextDip = now + 2500; }
    }
    if (bmode === 'dip' || bmode === 'hover') {
      tg = target; rate = 380;
      if (bmode === 'dip' && Math.hypot(tg.x - x, tg.y - y) < 5) { bmode = 'hover'; hoverEnd = now + 1100; feel.stitch({ x }); }
      if (bmode === 'hover') {
        if (now >= hoverEnd) { bmode = 'wander'; nextDip = now + rnd(4500, 8000); }
        else tg = { x: tg.x + ((Math.floor(now / 500) % 3) - 1) * GAP, y: tg.y + (Math.floor(now / 220) % 2) * GAP };
      }
    }
    if (bmode === 'home') {
      tg = homeSpot(); rate = 380;
      if (Math.hypot(tg.x - x, tg.y - y) < 3) {
        bmode = 'perch'; x = tg.x; y = tg.y; rest2(true); show(false); drawBee(x, y);
        feel.stitch({ x });
        if (!nudged) {
          nudged = true;
          homeEl().animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-2px)' }, { transform: 'translateY(0)' }, { transform: 'translateY(2px)' }, { transform: 'translateY(0)' }], { duration: 480, easing: 'steps(1)' });
        }
        lastT = 0; return false;
      }
    }
    if (bmode === 'perch') { lastT = 0; return false; }
    face(tg.x - x);
    const k = 1 - Math.exp(-dt / rate), dx = (tg.x - x) * k, dy = (tg.y - y) * k, cap = 14 * dt / 16, d = Math.hypot(dx, dy);
    const f = d > cap ? cap / d : 1;
    x += dx * f; y += dy * f;
    drawBee(x, y);
    if (bmode !== 'home' && now >= nextLine) { line = (line + 1) % lines.length; talk(lines[line]); nextLine = now + LINE_MS; }
    return true;
  });

  const perchOn = (p) => { x = p.x; y = p.y; bmode = 'perch'; rest2(true); drawBee(x, y); };
  const perchSpot = () => spot() ?? { x: W / 2, y: view(0, 0).y - bh };

  // the number's gone: new things to say
  function beeAfter() { lines = AFTER; line = 0; talkNow(AFTER[0]); }

  let before = '';
  const goHome = () => {
    open(); // the way home is in the words: bring them up if they aren't yet
    bee.classList.remove('hit'); void bee.offsetWidth; bee.classList.add('hit');
    feel.buzz();
    talk('follow me!');
    before = stage.parentElement?.querySelector('.nf-p')?.textContent || '';
    say('the bee knows the way. follow it home.');
    show(true);
    if (reduced) { perchOn(homeSpot()); place2(shown.x, shown.y); } else { bmode = 'home'; rest2(false); fly.wake(); }
  };
  const leaveHome = () => {
    if (before) say(before);
    talk(lines[line]); show(true);
    if (reduced) { perchOn(perchSpot()); place2(shown.x, shown.y); return; }
    bmode = 'wander'; rest2(false); nextDip = performance.now() + rnd(4500, 8000); lastT = 0; fly.wake();
  };
  bee.addEventListener('animationend', () => bee.classList.remove('hit'));
  bee.addEventListener('click', () => { if (bmode === 'home') return; if (bmode === 'perch' && atHome()) leaveHome(); else goHome(); });

  if (reduced) {
    perchOn(perchSpot()); talk(lines[0], false); show(true); place2(shown.x, shown.y);
    setInterval(() => {
      if (document.hidden || atHome()) return;
      line = (line + 1) % lines.length; talk(lines[line], false);
    }, LINE_MS);
  } else {
    drawBee(x, y); talk(lines[0], false); show(true);
    fly.wake();
    document.addEventListener('visibilitychange', () => { if (document.hidden) fly.stop(); else if (bmode !== 'perch') { lastT = 0; fly.wake(); } });
  }

  // a resize or a scroll moves the number's place; everything is measured from it, so it all moves together
  let raf = 0;
  const refit = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      fit();
      layout();
      x = Math.min(x, W - 20);
      if (bmode === 'perch') perchOn(atHome() ? homeSpot() : perchSpot());
      drawBee(x, y);
      run.wake();
      if (bmode !== 'perch') fly.wake();
    });
  };
  addEventListener('resize', refit);
  addEventListener('scroll', () => { run.wake(); if (bmode === 'perch' && atHome()) perchOn(homeSpot()); }, { passive: true });
}
