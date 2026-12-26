// PROTOTYPE · night mode's wait: what a press shows while a cold night is put together. two takes on the home page, one per
// file in js/night-wait/: the sundown (the default) and the last train, chosen per press by pick(); in dev ?ntload=<take>
// and the dev dock bar override it (▶ plays a slow press: the take, then the night). the pull cord is kept, unwired,
// in _drafts/night-wait/cord.js.
//
// only for a slow night (a poor network fetching it, a phone compiling its shaders): a night that's ready starts at
// once with its own fall. a slow press drops the day's flowers (each plant cut off the garden canvas into its own small
// pixel canvas: the bloom shivers, snaps off and falls, the stem after it), and a take plays while the night loads.
// once it's loaded the take plays its way out and clears, and only then does the night start (scene.js holds it,
// main.js hold()).
//
// everything that moves while the night loads is a waapi animation of transform or opacity, started inside the press:
// a cold night builds and compiles its shaders on the main thread, and only the compositor keeps animating through
// that. so the wait is scheduled up front on an expected curve (kit.js due()), and real progress, when the page can
// hear it, only pulls things forward. a take is (st, k) => ({ pull(p), exit() }): every animation it needs is made
// inside the call (by delay, never from a callback), it keeps something moving for as long as the wait lasts, and
// once exit() resolves nothing of it shows. done() plays the take out; cancel() gives the day back.
import { css } from './content.js';
import { mk, rnd, GRAV, play } from './night-wait/kit.js';
import sun from './night-wait/sun.js';
import train from './night-wait/train.js';

const T = { sun, train };
const TAKES = Object.keys(T);
const NAMES = { sun: 'sundown', train: 'last train' };
// which take a press plays. the sundown is the signature: it is the first thing anyone sees, and the usual one. the last
// train is a late-evening visit on a slow line: only after the visitor has seen the sundown once (a flag in this
// browser, nothing sent anywhere), when it is after 8 pm or before 5 am where they are, and the wait is a long one (a
// slow or data-saving connection, or a phone with little memory or few cores). a quiet failure of any of it is the sundown
const SEEN = 'nw-seen-sun';
const store = { get: () => { try { return localStorage.getItem(SEEN); } catch { return '1'; } }, set: () => { try { localStorage.setItem(SEEN, '1'); } catch {} } };
const late = h => h >= 20 || h < 5;
const slow = () => {
  const c = navigator.connection || {};
  return !!c.saveData || /^(slow-2g|2g|3g)$/.test(c.effectiveType || '') || (c.rtt || 0) > 400 || (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4;
};
export function pick() {
  let h = new Date().getHours(), s = slow();
  if (import.meta.env.DEV) { // ?nthour=22 and ?ntslow=1 play the rule's other branches
    const q = new URLSearchParams(location.search);
    if (q.has('nthour')) h = +q.get('nthour');
    if (q.get('ntslow') === '1') s = true;
  }
  return store.get() && late(h) && s ? 'train' : 'sun';
}

css(`
  .nw { position: absolute; inset: 0; z-index: 41; pointer-events: none; overflow: hidden; contain: strict; }
  .nw canvas { position: absolute; left: 0; top: 0; image-rendering: pixelated; will-change: transform; transform-origin: 50% 50%; }
  html.nw-took #garden { visibility: hidden !important; }
  /* a take that hands over into the night keeps the dusk wash up until the night has come through it */
  html.nw-dusk .nt-dusk-wash { opacity: 1; }
`);

// ---- the day's flowers, cut off the garden canvas: one small canvas per bloom and per stem, 1 px a cell
function cut(canvas, cell) {
  const W = canvas.width, H = canvas.height, cw = canvas.clientWidth;
  if (!W || !H || !cw || !cell) return [];
  const cd = Math.round(cell * W / cw), gc = Math.ceil(W / cd), gr = Math.ceil(H / cd);
  const sm = mk('canvas'); sm.width = gc; sm.height = gr;
  const sx = sm.getContext('2d', { willReadFrequently: true }); sx.imageSmoothingEnabled = false;
  sx.drawImage(canvas, 0, 0, gc * cd, gr * cd, 0, 0, gc, gr);
  const d = sx.getImageData(0, 0, gc, gr).data, solid = new Uint8Array(gc * gr), green = new Uint8Array(gc * gr);
  for (let i = 0; i < gc * gr; i++) {
    const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
    if (d[i * 4 + 3] < 100) continue;
    solid[i] = 1;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const h = mx === mn ? -1 : mx === r ? ((g - b) / (mx - mn) * 60 + 360) % 360 : mx === g ? (2 + (b - r) / (mx - mn)) * 60 : (4 + (r - g) / (mx - mn)) * 60;
    green[i] = h > 72 && h < 178 && (mx - mn) / mx > .2 ? 1 : 0;
  }
  const seen = new Uint8Array(gc * gr), out = [];
  const piece = (cells, kind) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (const i of cells) { const x = i % gc, y = (i / gc) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const w = x1 - x0 + 1, h = y1 - y0 + 1, c = mk('canvas'); c.width = w; c.height = h;
    const im = new ImageData(w, h), cols = [];
    for (const i of cells) {
      const x = i % gc - x0, y = ((i / gc) | 0) - y0, o = (y * w + x) * 4;
      im.data.set([d[i * 4], d[i * 4 + 1], d[i * 4 + 2], 255], o);
      if (kind === 'head') cols.push(`rgb(${d[i * 4]},${d[i * 4 + 1]},${d[i * 4 + 2]})`);
    }
    c.getContext('2d').putImageData(im, 0, 0);
    Object.assign(c.style, { left: x0 * cell + 'px', top: y0 * cell + 'px', width: w * cell + 'px', height: h * cell + 'px' });
    return { el: c, kind, x: x0 * cell, y: y0 * cell, w: w * cell, h: h * cell, cols };
  };
  for (let i = 0; i < gc * gr; i++) {
    if (!solid[i] || seen[i]) continue;
    const cells = [], stack = [i]; seen[i] = 1;
    while (stack.length) {
      const j = stack.pop(); cells.push(j);
      const x = j % gc, y = (j / gc) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, k = ny * gc + nx;
        if ((dx || dy) && nx >= 0 && ny >= 0 && nx < gc && ny < gr && solid[k] && !seen[k]) { seen[k] = 1; stack.push(k); }
      }
    }
    // a speck of grain isn't a flower
    if (cells.length < 6) continue;
    const head = cells.filter(j => !green[j]), stem = cells.filter(j => green[j]);
    const plant = {};
    if (head.length) plant.head = piece(head, 'head');
    if (stem.length) plant.stem = piece(stem, 'stem');
    out.push(plant);
  }
  return out;
}

export function nightWait({ hero, canvas, unit, button, reduced, demo }) {
  const root = document.documentElement;
  let take = pick(), forced = false, live = null, hand = null, taken = null;
  if (import.meta.env.DEV) {
    const q = new URLSearchParams(location.search).get('ntload');
    if (TAKES.includes(q)) { take = q; forced = true; }
  }
  // what a take gets besides its own st: the button's sun and the wordmark, in hero coords, measured when asked
  const rel = el => { const r = el.getBoundingClientRect(), h = hero.getBoundingClientRect(); return { x: r.left - h.left, y: r.top - h.top, w: r.width, h: r.height }; };
  const k = {
    button, hero, reduced,
    home: () => { const el = button.querySelector('svg') || button, r = rel(el); return { x: r.x + r.w / 2, y: r.y + r.h / 2, w: parseFloat(getComputedStyle(el).width) || r.w }; },
    // the wordmark with its corner words ("hello," "i'm" "design" "engineer"), which sit outside its box
    mark: () => {
      const m = hero.querySelector('.mark'); if (!m) return rel(hero);
      const rs = [m, ...m.querySelectorAll('.cw')].map(rel), x = Math.min(...rs.map(r => r.x)), y = Math.min(...rs.map(r => r.y));
      return { x, y, w: Math.max(...rs.map(r => r.x + r.w)) - x, h: Math.max(...rs.map(r => r.y + r.h)) - y };
    },
  };

  // ---- the fall, in a wave out from the button: they fall out of the bottom of the page
  function drop(st) {
    const H = st.H, br = button.getBoundingClientRect(), hr = hero.getBoundingClientRect();
    const bx = br.left + br.width / 2 - hr.left, by = br.top + br.height / 2 - hr.top, diag = Math.hypot(st.W, H);
    for (const p of st.plants) {
      const a = p.head || p.stem, cx = a.x + a.w / 2, cy = a.y + a.h / 2;
      const wave = Math.hypot(cx - bx, cy - by) / diag * 520 + rnd(0, 60);
      for (const part of [p.head, p.stem]) {
        if (!part) continue;
        st.box.append(part.el);
        if (reduced) { play(part.el, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: wave * .3, fill: 'forwards' }); continue; }
        const head = part.kind === 'head', side = Math.random() < .5 ? -1 : 1, sh = head ? 250 : 0;
        const shiver = dur => [
          { transform: 'translate(0,0) rotate(0deg)', offset: 0 },
          { transform: 'translate(-1px,0) rotate(-4deg)', offset: sh * .3 / dur },
          { transform: 'translate(1px,0) rotate(4deg)', offset: sh * .62 / dur },
          { transform: 'translate(0,-3px) rotate(0deg)', offset: sh / dur, easing: GRAV },
        ];
        const dy = H - part.y + 30, ft = Math.min(1100, 34 * Math.sqrt(dy)), dur = sh + ft;
        const dx = head ? side * rnd(6, 26) : side * rnd(0, 6), r = head ? side * rnd(18, 70) : side * rnd(2, 9);
        const kf = head ? [...shiver(dur), { transform: `translate(${dx}px,${dy}px) rotate(${r}deg)`, offset: 1 }]
          : [{ transform: 'translate(0,0) rotate(0deg)', easing: GRAV }, { transform: `translate(${dx}px,${dy}px) rotate(${r}deg)` }];
        play(part.el, kf, { duration: dur, delay: wave + (head ? 0 : 330), fill: 'both' });
      }
    }
  }

  let fell = '';
  function start() {
    if (live) return;
    fell = '';
    if (!forced) take = pick();
    if (!forced && take === 'sun') store.set();
    const hr = hero.getBoundingClientRect(), cell = unit?.() || 0;
    const st = { W: hr.width, H: hr.height, mob: hr.width <= 640, cell: cell || 4, box: mk('div', 'nw'), plants: [], take };
    canvas.after(st.box);
    st.plants = cut(canvas, cell);
    st.took = st.plants.length > 0;
    if (st.took) root.classList.add('nw-took');
    // nw-<take>: a take's own page rules (sun hides the button's icon)
    root.classList.add('nw-' + take);
    drop(st);
    st.t = T[take](st, k);
    st.t0 = performance.now();
    live = st;
  }
  function progress(p) { live?.t.pull(p); }
  // the night is here: the take hands its thing over, then goes
  async function done() {
    const st = live; if (!st) return;
    live = null;
    // the night starts as soon as the take has played out; on a quick load the flowers are still falling, and they
    // finish falling over the night's own turn (the box goes once they've landed)
    const fall = Promise.all(st.box.getAnimations({ subtree: true }).filter(a => a.effect.getComputedTiming().endTime !== Infinity).map(a => a.finished.catch(() => {})));
    // exit may resolve with { linger }: a promise for something it leaves to dissolve into the night (the sundown's sun)
    let linger = null;
    if (st.t.handoff) root.classList.add('nw-dusk');
    try { linger = (await st.t.exit())?.linger; } catch (e) { console.warn('[night wait]', e); }
    // a take whose thing the night carries on (the sundown's sun) says where it left it
    hand = st.t.handoff?.() || null; taken = st.t.release || null;
    if (linger) linger.then(() => root.classList.remove('nw-dusk')); else root.classList.remove('nw-dusk');
    Promise.all([Promise.race([fall, new Promise(r => setTimeout(r, 1600))]), linger]).then(() => st.box.remove());
    root.classList.remove('nw-' + st.take);
    if (!st.took) return;
    // the night starts now with the flowers already gone: the day garden stays hidden until the night has taken it
    // over (world.js sets its opacity in the first frames), so the flowers never flash back in between
    fell = st.take;
    const t0 = performance.now(), g = canvas;
    const off = () => (g.style.opacity === '0' || performance.now() - t0 > 3000 || live) ? root.classList.remove('nw-took') : requestAnimationFrame(off);
    requestAnimationFrame(off);
  }
  // turned back (or the night couldn't come): the day as it was
  function cancel() {
    const st = live; if (!st) return;
    live = null; fell = '';
    // the take stops once faded (stopping its run any sooner would snap the train back to the signal)
    const gone = () => { st.t.stop?.(); st.box.remove(); };
    play(st.box, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).finished.then(gone, gone);
    root.classList.remove('nw-took', 'nw-dusk', 'nw-' + st.take);
  }

  // took(): which take dropped the flowers (the night then starts with them gone), or ''
  const api = { start, progress, done, cancel, live: () => !!live, sunFrom: () => { const h = hand; hand = null; return h; }, perch: () => live?.t.perch?.() || null, sunTaken: () => { taken?.(); taken = null; }, took: () => { const t = live?.took ? live.take : fell; fell = ''; return t; }, get take() { return take; } };
  if (import.meta.env.DEV) { bar(api, t => { take = t; forced = true; }, demo); window.__nw = api; }
  return api;
}

// dev only: ‹ take › and ▶ (demo(): a slow press, the take for a few seconds and then the night); ← → cycle when
// nothing's focused
function bar(api, set, demo) {
  import('./devdock.js').then(({ devDock }) => {
    const PILL = 'height:24px;padding:0 8px;border:0;border-radius:6px;background:rgba(12,12,16,.88);color:#eee;font:11px/1 ui-monospace,monospace;cursor:pointer';
    const el = document.createElement('div');
    el.style.cssText = 'display:flex;gap:4px';
    const b = (t, f) => { const x = Object.assign(document.createElement('button'), { type: 'button', textContent: t }); x.style.cssText = PILL; x.onclick = f; el.append(x); return x; };
    let i = TAKES.indexOf(api.take);
    const go = d => {
      i = (i + d + TAKES.length) % TAKES.length; set(TAKES[i]); label.textContent = `night wait: ${NAMES[TAKES[i]]}`;
      const u = new URL(location.href); u.searchParams.set('ntload', TAKES[i]); history.replaceState(history.state, '', u);
    };
    b('‹', () => go(-1));
    const label = b(`night wait: ${NAMES[TAKES[i]]}`, () => go(1));
    b('›', () => go(1));
    b('▶', () => demo?.());
    addEventListener('keydown', e => {
      if (document.activeElement && document.activeElement !== document.body) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'ArrowRight') go(1);
    });
    devDock(el, 'night wait');
  });
}
