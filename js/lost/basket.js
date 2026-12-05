// the sewing basket: once the 404's pulled out, the screen is cloth. pick a stitch and a skein, sew with the needle,
// hoop the piece and it's kept in this browser. the needle, its thread and the pointer stay in sampler.js, which
// feeds this: begin(p) when the needle's tip arrives where you pressed, trace(p) as it moves, end() when you let go
import { css } from '../content.js';
import { build, draw, drawBack, endOf, bounds, hoop, flowerPattern, drawPattern, PETALS } from './thread.js';
import { loop } from './pix.js';

const KEY = 'soumik.basket.v1';
const MAX_PIECES = 30;
const STITCHES = [
  { k: 'run', name: 'running stitch', how: 'running stitch: drag to sew a dashed line' },
  { k: 'back', name: 'back stitch', how: 'back stitch: a solid line for outlines' },
  { k: 'chain', name: 'chain stitch', how: 'chain stitch: a rope of little loops' },
  { k: 'daisy', name: 'lazy daisy', how: '' },
  { k: 'knot', name: 'french knot', how: '' },
  { k: 'fill', name: 'satin fill', how: 'satin: draw a closed shape, let go to fill it' },
];
const SKEINS = [
  ['#e8412f', 'poppy red'], ['#f585ad', 'rose pink'], ['#f56f2a', 'marigold'], ['#ffd23a', 'sunflower'], ['#2f8f3e', 'fern'],
  ['#86d06c', 'new leaf'], ['#2447d8', 'cornflower'], ['#6fb7e8', 'sky'], ['#8f62e0', 'lavender'], ['#2b2622', 'ink'],
];
// each stitch plays on one of the garden's instruments
const KIND = { run: 'rose', back: 'tulip', chain: 'daisy', daisy: 'daisy', knot: 'bluebell', fill: 'iris' };

const ICONS = {
  run: '<path d="M3 18l4-3M10 13l4-3M17 8l4-3"/>',
  back: '<path d="M3 18l4.5-3.3M8.5 14l4.5-3.3M14 10l4.5-3.3M19.5 6L21 5"/>',
  chain: '<ellipse cx="6.5" cy="16.5" rx="3.6" ry="2" transform="rotate(-37 6.5 16.5)"/><ellipse cx="12" cy="12.4" rx="3.6" ry="2" transform="rotate(-37 12 12.4)"/><ellipse cx="17.5" cy="8.3" rx="3.6" ry="2" transform="rotate(-37 17.5 8.3)"/>',
  daisy: '<ellipse cx="12" cy="6.5" rx="2.2" ry="3.6"/><ellipse cx="12" cy="17.5" rx="2.2" ry="3.6"/><ellipse cx="6.5" cy="12" rx="3.6" ry="2.2"/><ellipse cx="17.5" cy="12" rx="3.6" ry="2.2"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>',
  knot: '<circle cx="7" cy="15" r="2.3" fill="currentColor"/><circle cx="14.5" cy="8.5" r="2.3" fill="currentColor"/><circle cx="16.5" cy="17" r="2.3" fill="currentColor"/>',
  fill: '<path d="M4 19C4 10 10 4 20 4c0 10-6 16-16 15z"/><path d="M7 17l9-9M6 13.5l7-7M10 18l7-7"/>',
  undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h10a6 6 0 010 12h-2" transform="translate(0 -6)"/>',
  back2: '<path d="M15 6l-6 6 6 6"/>',
  basket: '<path d="M4 10h16l-1.6 9a2 2 0 01-2 1.6H7.6a2 2 0 01-2-1.6z"/><path d="M8 10l4-6 4 6"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
};
const svg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;

const CSS = `
/* sewing: no scroll, no pinch zoom; every finger is the needle's */
html.bk-on { overflow: hidden; }
html.bk-on, html.bk-on body { touch-action: none; }
html.bk-on .rdock { visibility: hidden; opacity: 0; pointer-events: none; }
/* the way out moves to the top bar */
html.bk-on .nf-go { visibility: hidden; opacity: 0; }
.bk-cloth { position: absolute; left: 0; top: 0; display: block; }
.bk-ui { font: 500 15px/1 var(--pixel); color: var(--ink); -webkit-tap-highlight-color: transparent; }
.bk-ui button, .bk-ui a { -webkit-tap-highlight-color: transparent; }
.bk-pill { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-width: 44px; min-height: 44px; padding: 0 14px; border: 0; border-radius: 99px;
  background: rgba(255, 255, 255, .94); color: var(--ink); font: inherit; white-space: nowrap; cursor: pointer; text-decoration: none;
  box-shadow: 0 0 0 1px rgba(31, 29, 27, .1), 0 10px 24px -14px rgba(31, 29, 27, .45);
  transition: transform .16s var(--ease), box-shadow .2s var(--ease), background-color .2s var(--ease), opacity .2s var(--ease); }
.bk-pill:active { transform: scale(.96); }
.bk-pill:focus-visible, .bk-tool:focus-visible, .bk-skein:focus-visible, .bk-piece:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
.bk-pill svg, .bk-tool svg { width: 22px; height: 22px; flex: none; }
.bk-pill.ink { background: var(--ink); color: #fff; }
.bk-pill[aria-disabled="true"] { opacity: .45; }
.bk-icon { padding: 0; width: 44px; }

/* the top: the way out on the left; undo, hoop it and the basket on the right */
.bk-top { position: fixed; z-index: 25; left: 0; right: 0; top: 0; display: flex; justify-content: space-between; align-items: center; gap: 8px;
  padding: max(12px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) 0 max(12px, env(safe-area-inset-left)); pointer-events: none;
  transform: translateY(-120%); transition: transform .55s var(--ease); }
.bk-top > * { pointer-events: auto; }
.bk-way, .bk-act { display: flex; gap: 6px; align-items: center; }
.bk-n { min-width: 20px; height: 20px; padding: 0 6px; border-radius: 99px; background: var(--ink); color: #fff; font-size: 12px; line-height: 20px; text-align: center; }
.bk-n:empty { display: none; }
.bk-open.bump { animation: bk-bump .5s var(--spring); }
@keyframes bk-bump { 30% { transform: scale(1.14); } 100% { transform: none; } }
.bk-hoop.nudge { animation: bk-nudge 1.6s var(--ease) 2; }
@keyframes bk-nudge { 0%, 100% { box-shadow: 0 0 0 0 rgba(31, 29, 27, .35); } 60% { box-shadow: 0 0 0 10px rgba(31, 29, 27, 0); } }

/* the tray: stitches and skeins, at thumb height */
.bk-tray { position: fixed; z-index: 25; left: 50%; bottom: max(16px, calc(env(safe-area-inset-bottom) + 8px)); display: flex; align-items: center; gap: 2px;
  padding: 5px; border-radius: 22px; background: rgba(255, 255, 255, .95); max-width: calc(100vw - 16px);
  box-shadow: 0 0 0 1px rgba(31, 29, 27, .1), 0 16px 36px -18px rgba(31, 29, 27, .5), 0 2px 6px -3px rgba(31, 29, 27, .18);
  transform: translate(-50%, calc(100% + 40px)); transition: transform .55s var(--ease); }
html.bk-on .bk-top, html.bk-on .bk-tray { transform: translate(0, 0); }
html.bk-on .bk-tray { transform: translate(-50%, 0); }
html.bk-on .bk-tray.away { transform: translate(-50%, calc(100% + 40px)); transition-duration: .35s; }
@media (hover: hover) and (pointer: fine) {
  .bk-tray, .bk-pill { -webkit-backdrop-filter: blur(12px) saturate(1.4); backdrop-filter: blur(12px) saturate(1.4); background: rgba(255, 255, 255, .86); }
  .bk-pill.ink { background: var(--ink); }
  .bk-pill:hover { box-shadow: 0 0 0 1px rgba(31, 29, 27, .22), 0 10px 24px -14px rgba(31, 29, 27, .45); }
  .bk-tool:hover { background: rgba(31, 29, 27, .05); }
}
.bk-tools, .bk-skeins { display: flex; gap: 2px; }
.bk-tool { position: relative; display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 16px; background: none; color: var(--ink-2);
  cursor: pointer; transition: background-color .2s var(--ease), color .2s var(--ease), transform .16s var(--ease); }
.bk-tool:active { transform: scale(.92); }
.bk-tool[aria-pressed="true"] { background: rgba(31, 29, 27, .08); color: var(--ink); }
.bk-tool[aria-pressed="true"]::after { content: ""; position: absolute; bottom: 4px; left: 50%; width: 12px; height: 3px; margin-left: -6px; border-radius: 2px; background: var(--thread); }
.bk-tool kbd { position: absolute; top: 3px; right: 5px; font: 400 9px/1 var(--pixel); color: var(--ink-3); display: none; }
@media (hover: hover) and (pointer: fine) { .bk-tool kbd { display: block; } }
.bk-sep { width: 1px; height: 26px; margin: 0 5px; background: var(--line); flex: none; }
.bk-skein { display: grid; place-items: center; width: 30px; height: 44px; border: 0; padding: 0; background: none; cursor: pointer; }
.bk-skein i { width: 18px; height: 18px; border-radius: 50%; background: var(--c); box-shadow: inset 0 -2px 0 rgba(0, 0, 0, .14), 0 0 0 1px rgba(31, 29, 27, .12);
  transition: transform .2s var(--spring), box-shadow .2s var(--ease); }
.bk-skein[aria-pressed="true"] i { transform: scale(1.2); box-shadow: inset 0 -2px 0 rgba(0, 0, 0, .14), 0 0 0 2px #fff, 0 0 0 3.5px var(--c); }
.bk-now { display: none; }
.bk-now i { width: 24px; height: 24px; border-radius: 50%; background: var(--thread); box-shadow: inset 0 -2px 0 rgba(0, 0, 0, .14), 0 0 0 1px rgba(31, 29, 27, .12); }
/* narrow screens: the skeins fold into one button that opens them above the tray */
@media (max-width: 759px) {
  .bk-now { display: grid; }
  .bk-tray > .bk-sep { display: none; }
  .bk-skeins { position: absolute; left: 50%; bottom: calc(100% + 10px); display: grid; grid-template-columns: repeat(5, 44px); gap: 2px; padding: 5px; border-radius: 20px;
    background: #fff; box-shadow: 0 0 0 1px rgba(31, 29, 27, .1), 0 16px 36px -18px rgba(31, 29, 27, .5);
    transform: translate(-50%, 8px) scale(.96); transform-origin: 50% 100%; opacity: 0; visibility: hidden;
    transition: transform .25s var(--ease), opacity .2s var(--ease), visibility 0s .25s; }
  .bk-tray.pick .bk-skeins { transform: translate(-50%, 0); opacity: 1; visibility: visible; transition: transform .25s var(--ease), opacity .2s var(--ease), visibility 0s; }
  .bk-skein { width: 44px; }
  .bk-skein i { width: 24px; height: 24px; }
  .bk-label { display: none; }
}

/* one line of guidance just above the tray */
.bk-hint { position: fixed; z-index: 24; left: 50%; bottom: calc(max(16px, calc(env(safe-area-inset-bottom) + 8px)) + 66px); max-width: calc(100vw - 32px);
  font: 400 13px/1.3 var(--pixel); color: var(--ink-2); text-align: center; pointer-events: none; text-wrap: balance;
  transform: translate(-50%, 6px); opacity: 0; transition: opacity .3s var(--ease), transform .4s var(--ease); }
.bk-hint.on { opacity: 1; transform: translate(-50%, 0); }
@media (max-width: 759px) { .bk-hint { bottom: calc(max(16px, calc(env(safe-area-inset-bottom) + 8px)) + 68px); } }
.bk-toast { position: fixed; z-index: 40; left: 50%; top: calc(max(12px, env(safe-area-inset-top)) + 56px); padding: 10px 14px; border-radius: 14px; background: var(--ink); color: #fff;
  font: 400 13px/1.3 var(--pixel); pointer-events: none; transform: translate(-50%, -8px); opacity: 0; transition: opacity .25s var(--ease), transform .35s var(--ease); max-width: calc(100vw - 32px); text-align: center; }
.bk-toast.on { opacity: 1; transform: translate(-50%, 0); }
.bk-fly { position: fixed; z-index: 26; left: 0; top: 0; pointer-events: none; transform-origin: 50% 50%; }

/* the basket: a sheet on a phone, a card on a desk */
.bk-box { margin: auto; border: 0; padding: 0; width: min(560px, calc(100vw - 32px)); max-height: min(720px, calc(100dvh - 48px)); border-radius: 24px; background: #fff; color: var(--ink);
  box-shadow: 0 0 0 1px rgba(31, 29, 27, .08), 0 30px 80px -30px rgba(31, 29, 27, .5); overflow: hidden; }
.bk-box::backdrop { background: rgba(255, 255, 255, .55); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
.bk-box[open] { display: flex; flex-direction: column; animation: bk-in .35s var(--ease); }
@keyframes bk-in { from { opacity: 0; transform: translateY(16px) scale(.98); } }
.bk-head { display: flex; align-items: center; gap: 12px; padding: 16px 12px 12px 22px; }
.bk-head h2 { font: 500 22px/1.1 var(--display); letter-spacing: -.01em; }
.bk-head p { font: 400 13px/1.3 var(--display); color: var(--ink-2); margin-top: 2px; }
.bk-head > div { flex: 1; }
.bk-body { overflow-y: auto; overscroll-behavior: contain; padding: 4px 18px 22px; touch-action: pan-y; }
.bk-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 14px; }
.bk-piece { display: grid; gap: 6px; justify-items: center; padding: 6px; border: 0; border-radius: 18px; background: none; cursor: pointer; font: 400 12px/1 var(--pixel); color: var(--ink-2);
  transition: background-color .2s var(--ease), transform .16s var(--ease); }
.bk-piece:active { transform: scale(.97); }
.bk-piece canvas { width: 100%; height: auto; aspect-ratio: 1; }
@media (hover: hover) and (pointer: fine) { .bk-piece:hover { background: rgba(31, 29, 27, .04); } }
.bk-empty { padding: 28px 8px 32px; text-align: center; font: 400 15px/1.5 var(--display); color: var(--ink-2); text-wrap: balance; }
.bk-one { display: grid; gap: 16px; justify-items: center; }
.bk-one canvas { width: min(340px, 72vw); height: auto; aspect-ratio: 1; transition: transform .5s var(--ease); }
.bk-one canvas.turn { animation: bk-turn .5s var(--ease); }
@keyframes bk-turn { 0% { transform: scaleX(1); } 50% { transform: scaleX(0); } 100% { transform: scaleX(1); } }
.bk-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
.bk-row .bk-pill { box-shadow: inset 0 0 0 1px var(--line); background: #fff; }
.bk-row .bk-pill.ink { background: var(--ink); box-shadow: none; }
.bk-row .bk-pill.warn { color: #c0392b; }
@media (max-width: 759px) {
  .bk-box { width: 100vw; max-width: 100vw; margin: auto 0 0; border-radius: 24px 24px 0 0; max-height: 86dvh; padding-bottom: env(safe-area-inset-bottom); }
  .bk-box[open] { animation: bk-up .4s var(--ease); }
  @keyframes bk-up { from { transform: translateY(100%); } }
  .bk-grid { grid-template-columns: repeat(3, 1fr); gap: 8px; }
}
@media (prefers-reduced-motion: reduce) {
  .bk-top, .bk-tray, .bk-hint, .bk-toast, .bk-skeins, .bk-tool, .bk-pill { transition: none !important; }
  .bk-box[open], .bk-open.bump, .bk-hoop.nudge, .bk-one canvas.turn { animation: none; }
}`;

const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const round = (items) => items.map((it) => ({ ...it, p: it.p.map((v) => Math.round(v * 10) / 10) }));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const mac = /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);

export default function studio({ feel, touch, reduced, layer, before, center, quiet }) {
  css(CSS);
  const data = load();
  let pieces = Array.isArray(data.pieces) ? data.pieces : [];
  let items = Array.isArray(data.draft?.items) ? data.draft.items : [];
  let pieceId = data.draft?.id ?? null, dirty = data.draft?.dirty ?? (items.length > 0 && !pieceId);
  let redo = [], tool = 'run', skein = 0, on = false, told = new Set(data.told || []);
  let saveT = 0;
  // every write can fail (storage full, or off in a private window): say so, and report it to whoever's saving
  const persist = () => {
    clearTimeout(saveT);
    try { localStorage.setItem(KEY, JSON.stringify({ pieces, draft: { id: pieceId, items: round(items), dirty }, told: [...told] })); return true; }
    catch { toast('couldn’t save: this browser’s storage is full or switched off'); return false; }
  };
  const saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(persist, 400); };

  // ---- the cloth: one canvas over the screen, css px from its centre. finished work is baked; the live piece on top
  const cloth = document.createElement('canvas');
  cloth.className = 'bk-cloth';
  cloth.setAttribute('aria-hidden', 'true');
  layer.insertBefore(cloth, before);
  const g = cloth.getContext('2d'), baked = document.createElement('canvas'), bg = baked.getContext('2d');
  let vw = 0, vh = 0, dpr = 1;
  const marks = new WeakMap();
  const marksOf = (it) => { let m = marks.get(it); if (!m) { m = build(it); marks.set(it, m); } return m; };
  let pattern = null, patternA = 1;
  const fit = () => {
    dpr = Math.min(3, devicePixelRatio || 1);
    vw = document.documentElement.clientWidth; vh = innerHeight;
    for (const c of [cloth, baked]) { c.width = Math.round(vw * dpr); c.height = Math.round(vh * dpr); }
    cloth.style.width = `${vw}px`; cloth.style.height = `${vh}px`;
    bake();
  };
  const toCloth = (p) => ({ x: p.x - vw / 2, y: p.y - vh / 2 });
  const toView = (q) => ({ x: q.x + vw / 2, y: q.y + vh / 2 });
  const frame = (ctx) => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.setTransform(dpr, 0, 0, dpr, (vw / 2) * dpr, (vh / 2) * dpr); };
  function bake() {
    frame(bg);
    if (pattern && patternA > 0) drawPattern(bg, pattern.lines, patternA);
    for (const it of items) if (it !== reveal?.it) draw(bg, it, marksOf(it));
    paint();
  }

  // ---- what's being sewn right now
  let cur = null, curMarks = [], began = 0, start = null, moved = 0, multi = false, reveal = null, ghost = null, shift = false;
  function paint() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cloth.width, cloth.height);
    g.drawImage(baked, 0, 0);
    g.setTransform(dpr, 0, 0, dpr, (vw / 2) * dpr, (vh / 2) * dpr);
    if (reveal) draw(g, reveal.it, reveal.marks, 0, reveal.shown);
    if (cur) {
      if (cur.k === 'fill') {
        // the outline you're drawing, to be filled when you let go
        g.save(); g.strokeStyle = cur.c; g.globalAlpha = 0.7; g.lineWidth = 1.4; g.setLineDash([4, 3]); g.lineJoin = 'round';
        g.beginPath(); g.moveTo(cur.p[0], cur.p[1]); for (let i = 2; i < cur.p.length; i += 2) g.lineTo(cur.p[i], cur.p[i + 1]);
        if (cur.p.length > 6) g.closePath();
        g.stroke(); g.restore();
      } else draw(g, cur, curMarks);
    }
    if (ghost && !cur) { g.save(); g.globalAlpha = 0.32; draw(g, ghost, build(ghost)); g.restore(); }
  }

  // ---- sound and touch: each stitch a note on the garden's instruments, each piece a small bloom when it's done
  let sid = 0, sn = 0, buzzAt = 0;
  const ping = (x) => {
    if (sn % 7 === 0) sid++;
    const k = sn % 7;
    feel.stitch({ id: `bk${sid}`, kind: KIND[tool], part: k < 3 ? 'stem' : 'petal', p: k / 7, x });
    sn++;
    const now = performance.now();
    if (touch && !feel.muted && now - buzzAt > 35) { buzzAt = now; navigator.vibrate?.(4); }
  };
  const bloom = (x) => { feel.stitch({ id: `bk${sid}`, kind: KIND[tool], p: 1, x }); sn = 0; };

  const run = loop((now) => {
    let busy = false;
    // a daisy held in place grows its petals one by one
    if (cur?.k === 'daisy' && !cur.vine) {
      const n = now - began < 240 ? 1 : Math.min(PETALS, 2 + Math.floor((now - began - 240) / 150));
      if (n !== cur.n) { cur.n = n; curMarks = build(cur); ping(toView(start).x); if (n >= 4 && !cur.centred) { cur.centred = true; feel.morph('ripple', toView(start).x, { kind: 'sunflower' }); } }
      if (n < PETALS) busy = true;
    }
    if (reveal) {
      const n = reduced ? reveal.marks.length : Math.min(reveal.marks.length, Math.floor((now - reveal.t0) / reveal.per));
      if (n > reveal.shown) { if (Math.floor(n / 6) > Math.floor(reveal.shown / 6)) ping(toView(endOf(reveal.marks.slice(0, n))).x); reveal.shown = n; }
      if (n >= reveal.marks.length) { const it = reveal.it; reveal = null; draw(bg, it, marksOf(it)); paint(); bloom(toView(endOf(marksOf(it))).x); } else busy = true;
    }
    if (pattern?.fading) {
      patternA = reduced ? 0 : Math.max(0, 1 - (now - pattern.fading) / 700);
      if (!patternA) pattern = null;
      bake(); busy = !!pattern;
      return busy;
    }
    paint();
    return busy;
  });

  // ---- sewing, fed by the needle
  const shiftLine = () => shift && (tool === 'run' || tool === 'back' || tool === 'chain' || tool === 'knot');
  function begin(p) {
    if (!on || multi || dialog.open) return;
    pickOff();
    if (sticky) { sticky = false; hint.classList.remove('on'); }
    start = toCloth(p); moved = 0; began = performance.now();
    cur = { k: tool, c: SKEINS[skein][0], p: [start.x, start.y], s: Math.floor(Math.random() * 2147483646) + 1 };
    if (tool === 'daisy') {
      // a single petal points away from a daisy just beside it, so you can build a flower petal by petal
      const last = items[items.length - 1];
      const near = last?.k === 'daisy' && !last.vine && Math.hypot(last.p[0] - start.x, last.p[1] - start.y) < 24;
      cur.a = near ? Math.atan2(start.y - last.p[1], start.x - last.p[0]) : -Math.PI / 2 + (Math.random() - 0.5) * 0.9;
      cur.n = 1;
    }
    // a line only shows once it moves (a tap that never moves becomes a seed stitch when you let go)
    curMarks = tool === 'knot' || tool === 'daisy' ? build(cur, true) : [];
    if (tool === 'knot' || tool === 'daisy') ping(p.x);
    if (touch) tray.classList.add('away');
    run.wake();
  }
  function trace(p) {
    if (!cur) return;
    const q = toCloth(p), lx = cur.p[cur.p.length - 2], ly = cur.p[cur.p.length - 1], d = Math.hypot(q.x - lx, q.y - ly);
    if (d < 1.2 && !shiftLine()) return;
    moved += d;
    if (cur.k === 'daisy' && !cur.vine) {
      if (Math.hypot(q.x - start.x, q.y - start.y) < 7) return;
      if (cur.n > 1) return; // a flower that's growing stays put
      cur.vine = true; delete cur.a; delete cur.n;
    }
    if (shiftLine()) cur.p = [start.x, start.y, q.x, q.y];
    else cur.p.push(q.x, q.y);
    const before = curMarks.length;
    curMarks = build(cur, true);
    if (curMarks.length > before) ping(p.x);
    paint();
  }
  function end() {
    if (touch) setTimeout(() => tray.classList.remove('away'), 420);
    if (!cur) return;
    const it = cur;
    cur = null;
    if (it.k === 'fill' && it.p.length < 8) { paint(); return; } // too small to fill
    delete it.centred;
    items.push(it); redo = []; dirty = true;
    const m = marksOf(it);
    if (it.k === 'fill' && m.length) reveal = { it, marks: m, shown: 0, t0: performance.now(), per: Math.max(4, Math.min(14, 700 / m.length)) };
    else { bloom(toView(endOf(m) || start).x); draw(bg, it, m); }
    paint();
    run.wake();
    saveSoon();
    quiet();
    progress();
    refresh();
  }

  // ---- undo, redo
  function undo() {
    if (reveal) { reveal = null; }
    const it = items.pop();
    if (!it) return;
    redo.push(it); dirty = true;
    feel.morph('ripple', vw / 2, { kind: 'mini' });
    bake(); saveSoon(); refresh();
  }
  function again() {
    const it = redo.pop();
    if (!it) return;
    items.push(it); dirty = true;
    feel.tap(); bake(); saveSoon(); refresh();
  }

  // ---- the ui
  const ui = (tag, cls, html = '') => { const el = document.createElement(tag); el.className = cls; el.innerHTML = html; el.dataset.ui = ''; return el; };
  const top = ui('div', 'bk-top bk-ui');
  top.innerHTML = `<nav class="bk-way" aria-label="leave"><a class="bk-pill bk-home" href="/" aria-label="back to the garden">${svg('back2')}<span><span class="bk-label">the </span>garden</span></a><a class="bk-pill bk-label" href="/vault/">the vault</a></nav>
    <div class="bk-act"><button type="button" class="bk-pill bk-icon bk-undo" aria-label="undo (${mac ? '⌘' : 'ctrl '}z)">${svg('undo')}</button>
    <button type="button" class="bk-pill ink bk-hoop">hoop it</button>
    <button type="button" class="bk-pill bk-open" aria-haspopup="dialog">${svg('basket')}<span class="bk-label">your basket</span><span class="bk-n"></span></button></div>`;
  const tray = ui('div', 'bk-tray bk-ui');
  tray.setAttribute('role', 'toolbar');
  tray.setAttribute('aria-label', 'stitches and thread');
  tray.innerHTML = `<div class="bk-tools">${STITCHES.map((s, i) => `<button type="button" class="bk-tool" data-k="${s.k}" aria-pressed="false" aria-label="${s.name}" title="${s.name} (${i + 1})">${svg(s.k)}<kbd>${i + 1}</kbd></button>`).join('')}</div>
    <span class="bk-sep" aria-hidden="true"></span>
    <button type="button" class="bk-tool bk-now" aria-label="thread colour" aria-expanded="false"><i></i></button>
    <div class="bk-skeins" role="group" aria-label="thread colour">${SKEINS.map(([c, n], i) => `<button type="button" class="bk-skein" style="--c:${c}" data-i="${i}" aria-pressed="false" aria-label="${n}" title="${n}"><i></i></button>`).join('')}</div>`;
  const hint = ui('div', 'bk-hint');
  hint.setAttribute('aria-live', 'polite');
  const toastEl = ui('div', 'bk-toast');
  toastEl.setAttribute('role', 'status');
  const dialog = ui('dialog', 'bk-box bk-ui');
  dialog.setAttribute('aria-labelledby', 'bk-title');
  dialog.innerHTML = `<div class="bk-head"><div><h2 id="bk-title">your basket</h2><p>kept in this browser only, so it stays on this device</p></div>
    <button type="button" class="bk-pill bk-icon bk-x" aria-label="close">${svg('close')}</button></div><div class="bk-body"></div>`;
  layer.after(top, tray, hint, toastEl, dialog); // right after the needle in the tab order, not after the footer
  const $ = (s, el = document) => el.querySelector(s);
  const hoopBtn = $('.bk-hoop', top), openBtn = $('.bk-open', top), undoBtn = $('.bk-undo', top), count = $('.bk-n', top), body = $('.bk-body', dialog);

  const refresh = () => {
    count.textContent = pieces.length || '';
    hoopBtn.setAttribute('aria-disabled', String(!items.length));
    undoBtn.setAttribute('aria-disabled', String(!items.length));
    tray.style.setProperty('--thread', SKEINS[skein][0]);
    top.style.setProperty('--thread', SKEINS[skein][0]);
    tray.querySelectorAll('.bk-tool[data-k]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === tool)));
    tray.querySelectorAll('.bk-skein').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.i === skein)));
  };

  // ---- guidance: one line at a time, each said once
  let hintT = 0, sticky = false;
  const say = (text, ms = 3600) => {
    clearTimeout(hintT);
    sticky = !ms;
    hint.textContent = text;
    hint.classList.add('on');
    if (ms) hintT = setTimeout(() => hint.classList.remove('on'), ms);
  };
  const once = (key, text, ms) => { if (told.has(key)) return false; told.add(key); say(text, ms); saveSoon(); return true; };
  const howTo = (k) => {
    if (k === 'daisy') return touch ? 'lazy daisy: tap a petal, hold for a flower, drag for a vine' : 'lazy daisy: click a petal, hold for a flower, drag for a vine';
    if (k === 'knot') return touch ? 'french knots: tap a dot, drag to scatter them' : 'french knots: click a dot, drag to scatter them';
    const s = STITCHES.find((x) => x.k === k).how;
    return !touch && (k === 'run' || k === 'back' || k === 'chain') ? `${s}. hold shift for a straight one` : s;
  };
  function progress() {
    const n = items.length;
    if (n === 1) once('undo', touch ? 'lovely. tap with two fingers to undo, or try another stitch below' : `lovely. keys 1–6 switch stitches, ${mac ? '⌘' : 'ctrl '}z undoes`, 4800);
    else if (n === 7 && !pieces.length && once('hoop', 'happy with it? hoop it to keep it', 5200)) { hoopBtn.classList.remove('nudge'); void hoopBtn.offsetWidth; hoopBtn.classList.add('nudge'); }
  }
  let toastT = 0;
  const toast = (text) => { clearTimeout(toastT); toastEl.textContent = text; toastEl.classList.add('on'); toastT = setTimeout(() => toastEl.classList.remove('on'), 3200); };

  // ---- picking stitches and skeins
  const pick = (k, quietly) => {
    if (!STITCHES.some((s) => s.k === k)) return;
    tool = k;
    refresh();
    if (!quietly) { feel.tap(); say(howTo(k), 3600); }
  };
  const pickOff = () => { tray.classList.remove('pick'); $('.bk-now', tray).setAttribute('aria-expanded', 'false'); };
  const colour = (i, quietly) => {
    skein = (i + SKEINS.length) % SKEINS.length;
    refresh();
    if (!quietly) feel.tap();
    pickOff();
  };
  tray.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.k) pick(t.dataset.k);
    else if (t.classList.contains('bk-now')) { const open = !tray.classList.contains('pick'); tray.classList.toggle('pick', open); t.setAttribute('aria-expanded', String(open)); feel.tap(); }
    else if (t.dataset.i != null) colour(+t.dataset.i);
  });
  undoBtn.addEventListener('click', () => { if (items.length) undo(); });
  hoopBtn.addEventListener('click', () => { if (!items.length) { say('sew something first, then hoop it', 2600); return; } hoopIt(); });
  openBtn.addEventListener('click', () => { feel.tap(); openBasket(); });

  // ---- keys (desk): 1–6 stitches, [ ] skeins, cmd/ctrl z undo, shift for straight lines, b the basket
  addEventListener('keydown', (e) => {
    if (e.key === 'Shift') shift = true;
    if (!on || dialog.open || e.target.closest?.('input, textarea, [contenteditable]')) return;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? again() : undo(); return; }
    if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); again(); return; }
    if (mod || e.altKey) return;
    if (/^[1-6]$/.test(e.key)) pick(STITCHES[+e.key - 1].k);
    else if (e.key === '[') colour(skein - 1);
    else if (e.key === ']') colour(skein + 1);
    else if (e.key === 'b') openBasket();
    else return;
    e.preventDefault();
  });
  addEventListener('keyup', (e) => { if (e.key === 'Shift') shift = false; });
  addEventListener('blur', () => { shift = false; });

  // ---- touch: two fingers tapped together undo; while two are down nothing gets sewn
  const fingers = new Map();
  let twoAt = 0, twoMoved = 0;
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || !on) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() });
    if (fingers.size === 2) {
      const [a, b] = [...fingers.values()];
      if (Math.abs(a.t - b.t) < 280) { twoAt = performance.now(); twoMoved = 0; multi = true; cur = null; curMarks = []; paint(); }
    }
  }, true);
  document.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId);
    if (f && twoAt) twoMoved = Math.max(twoMoved, Math.hypot(e.clientX - f.x, e.clientY - f.y));
    // the mouse: a faint preview of what a click would put down
    if (e.pointerType === 'mouse' && on && !e.buttons && !dialog.open) {
      const over = e.target.closest?.('[data-ui], a, button');
      if (over || !(tool === 'knot' || tool === 'daisy' || tool === 'run' || tool === 'back' || tool === 'chain')) { if (ghost) { ghost = null; paint(); } return; }
      const q = toCloth({ x: e.clientX, y: e.clientY });
      ghost = { k: tool, c: SKEINS[skein][0], p: [q.x, q.y], n: 1, a: -Math.PI / 2 + 0.3 };
      paint();
    }
  }, true);
  const lift = (e) => {
    if (!fingers.delete(e.pointerId) || fingers.size) return;
    if (twoAt && performance.now() - twoAt < 380 && twoMoved < 14 && e.type === 'pointerup') { undo(); say('undone', 1200); }
    twoAt = 0;
    multi = false;
  };
  document.addEventListener('pointerup', lift, true);
  document.addEventListener('pointercancel', lift, true);
  document.addEventListener('pointerleave', () => { if (ghost) { ghost = null; paint(); } });

  // ---- hoop it: a wooden ring closes round the work, the piece flies into the basket, and the cloth is fresh
  function hoopIt({ silent = false } = {}) {
    if (!items.length) return false;
    const at = pieces.findIndex((p) => p.id === pieceId);
    if (at < 0 && pieces.length >= MAX_PIECES) { toast(`your basket’s full (${MAX_PIECES}). unpick one to make room`); return false; }
    const was = { pieces: [...pieces], items, pieceId, dirty };
    const piece = { id: pieceId ?? uid(), at: Date.now(), items: round(items) };
    if (at >= 0) pieces.splice(at, 1);
    pieces.unshift(piece);
    const bx = bounds(items);
    const work = items;
    items = []; redo = []; pieceId = null; dirty = false;
    // couldn't keep it: put everything back as it was, so the work's still on the cloth
    if (!persist()) { ({ pieces, items, pieceId, dirty } = was); refresh(); return false; }
    if (pattern) pattern.fading = performance.now(); // the blue lines wash out, as they do in real cloth
    if (!silent) fly(work, bx);
    bake(); run.wake(); refresh();
    if (!silent) {
      feel.morph('ripple', vw / 2, { kind: 'sunflower' });
      toast(pieces.length === 1 ? 'hooped. it’s in your basket, kept in this browser' : 'hooped and kept in your basket');
    }
    return true;
  }
  function fly(work, bx) {
    openBtn.classList.remove('bump'); void openBtn.offsetWidth; openBtn.classList.add('bump');
    if (reduced || !bx) return;
    // the hoop is sized so the work inside sits exactly where it was sewn, then it shrinks into the basket
    const span = Math.max(bx.r - bx.l, bx.b - bx.t), size = Math.min(Math.max(vw, vh), (span / 1.55 + 1) * 2 / (1 - 0.055 * 2) + 4);
    const c = hoop(work, size, { scale: dpr });
    c.className = 'bk-fly';
    c.style.width = c.style.height = `${size}px`;
    const mid = toView({ x: bx.cx, y: bx.cy }), x0 = mid.x - size / 2, y0 = mid.y - size / 2;
    const r = openBtn.getBoundingClientRect(), x1 = r.left + r.width / 2 - size / 2, y1 = r.top + r.height / 2 - size / 2;
    document.body.append(c);
    const k = 28 / size;
    c.animate([
      { transform: `translate(${x0}px, ${y0}px) scale(1.12)`, opacity: 0 },
      { transform: `translate(${x0}px, ${y0}px) scale(1)`, opacity: 1, offset: 0.3 },
      { transform: `translate(${x0}px, ${y0}px) scale(1)`, opacity: 1, offset: 0.45, easing: 'cubic-bezier(.65, 0, .35, 1)' },
      { transform: `translate(${x1}px, ${y1}px) scale(${k})`, opacity: 0.6 },
    ], { duration: 1300, fill: 'forwards' }).finished.then(() => c.remove(), () => c.remove());
  }

  // ---- the basket
  let viewing = null, flipped = false, unpickT = 0;
  function openBasket() {
    pickOff();
    viewing = null;
    renderBasket();
    if (!dialog.open) dialog.showModal();
  }
  function renderBasket() {
    body.textContent = '';
    if (viewing) {
      const p = pieces.find((x) => x.id === viewing);
      if (!p) { viewing = null; renderBasket(); return; }
      const one = document.createElement('div');
      one.className = 'bk-one';
      const big = hoop(p.items, 340, { back: flipped, scale: Math.min(3, devicePixelRatio || 1) });
      big.setAttribute('role', 'img');
      big.setAttribute('aria-label', flipped ? 'the back of the embroidery' : 'your embroidery in its hoop');
      const row = document.createElement('div');
      row.className = 'bk-row';
      row.innerHTML = `<button type="button" class="bk-pill ink" data-a="sew">keep sewing</button><button type="button" class="bk-pill" data-a="flip">${flipped ? 'turn it back' : 'flip it over'}</button>
        <button type="button" class="bk-pill" data-a="png">save image</button><button type="button" class="bk-pill warn" data-a="del">unpick</button>`;
      const back = document.createElement('div');
      back.className = 'bk-row';
      back.innerHTML = '<button type="button" class="bk-pill" data-a="all">all pieces</button>';
      one.append(big, row, back);
      body.append(one);
      return;
    }
    if (!pieces.length) {
      body.innerHTML = '<p class="bk-empty">nothing hooped yet. sew something, then press hoop it and it lands here.</p>';
      return;
    }
    const grid = document.createElement('div');
    grid.className = 'bk-grid';
    const fmt = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });
    for (const p of pieces) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'bk-piece'; b.dataset.id = p.id;
      b.setAttribute('aria-label', `piece from ${fmt.format(p.at)}`);
      b.append(hoop(p.items, 118, { scale: Math.min(2, devicePixelRatio || 1) }));
      const s = document.createElement('span'); s.textContent = fmt.format(p.at); b.append(s);
      grid.append(b);
    }
    body.append(grid);
  }
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) { dialog.close(); return; }
    const t = e.target.closest('button');
    if (!t) return;
    if (t.classList.contains('bk-x')) { dialog.close(); return; }
    if (t.dataset.id) { feel.tap(); viewing = t.dataset.id; flipped = false; renderBasket(); body.querySelector('[data-a="sew"]')?.focus(); return; }
    const p = pieces.find((x) => x.id === viewing);
    switch (t.dataset.a) {
      case 'all': feel.tap(); viewing = null; renderBasket(); break;
      case 'flip': {
        flipped = !flipped; feel.morph('ripple', vw / 2, { kind: 'mini' });
        renderBasket();
        if (!reduced) body.querySelector('canvas')?.classList.add('turn');
        break;
      }
      case 'png': if (p) savePng(p); break;
      case 'sew': if (p) resume(p); break;
      case 'del': {
        if (t.dataset.sure) {
          pieces = pieces.filter((x) => x.id !== viewing);
          if (pieceId === viewing) pieceId = null;
          persist(); refresh(); viewing = null; renderBasket(); feel.tap();
          toast('unpicked');
        } else {
          t.dataset.sure = '1'; t.textContent = 'really unpick it?';
          clearTimeout(unpickT);
          unpickT = setTimeout(() => { if (t.isConnected) { delete t.dataset.sure; t.textContent = 'unpick'; } }, 3000);
        }
        break;
      }
    }
  });
  function resume(p) {
    // whatever's on the cloth now goes into the basket first, so nothing's lost
    if (items.length && dirty) {
      if (!hoopIt({ silent: true })) return; // it couldn't be kept, so don't replace it
      toast('what you had on the cloth is in your basket too');
    }
    items = p.items.map((it) => ({ ...it, p: [...it.p] }));
    pieceId = p.id; dirty = false; redo = [];
    dialog.close();
    bake(); persist(); refresh(); quiet();
    feel.tap();
    say('back on the cloth. hoop it again when you’re done', 3200);
  }
  function savePng(p) {
    const c = hoop(p.items, 540, { back: flipped, scale: 2 });
    c.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `embroidery-${new Date(p.at).toISOString().slice(0, 10)}${flipped ? '-back' : ''}.png`;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      feel.tap();
    }, 'image/png');
  }

  addEventListener('resize', () => { if (on) fit(); });
  // leaving (a link, the bee, closing the tab): save now, not in 400ms
  addEventListener('pagehide', () => { if (on) persist(); });
  document.addEventListener('visibilitychange', () => { if (on && document.hidden) persist(); });

  return {
    // the number's gone: lay out the cloth and bring the basket up
    open() {
      if (on) return;
      on = true;
      document.documentElement.classList.add('bk-on');
      fit();
      // first time here, there's a pattern to trace
      if (!pieces.length && !items.length) {
        const c = toCloth(center()), k = Math.max(0.6, Math.min(1.25, Math.min(vw, vh) / 620));
        pattern = { lines: flowerPattern(k).map((ln) => ln.map((v, i) => v + (i % 2 ? c.y : c.x))) };
        patternA = 1;
        bake();
      }
      refresh();
      setTimeout(() => {
        if (items.length) { quiet(); say('your piece is still on the cloth', 3200); }
        else if (pattern) say('trace the blue lines, or sew anywhere you like', 0);
        else say(pieces.length ? 'pick a stitch below and sew anywhere' : 'pick a stitch below and sew anywhere', 4200);
      }, reduced ? 0 : 500);
      run.wake();
    },
    begin, trace, end,
    // where the thread comes out of the cloth: the end of the last stitch, in screen px
    anchor() {
      const m = cur ? curMarks : items.length ? marksOf(items[items.length - 1]) : null;
      const e = m && m.length ? endOf(m) : cur ? start : null;
      return e ? toView(e) : null;
    },
    key() { return cur ? 'cur' : items.length ? items[items.length - 1] : null; },
    color: () => SKEINS[skein][0],
    on: () => on,
    // a few stitched spots for the bee to visit, in screen px
    spots() {
      const out = [];
      for (const it of items.slice(-12)) out.push(toView({ x: it.p[0], y: it.p[1] }));
      return out;
    },
    home: () => $('.bk-home', top),
    floor: () => (touch && tray.classList.contains('away') ? null : tray),
    count: () => pieces.length,
  };
}
