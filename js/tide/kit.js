// ground for the takes kept to compare (d and e, dev only): what they share with h (native.js), plus gsap, the poster (a copy of the opener's label and
// headline, set big and carried to the real thing word by word), whyclub's opening, the dock's press and the lifecycle.
// a poster lives inside #projects, so it takes the section's --wk-* tokens (night needs no rebuild), and the real opener
// only takes over once both are driven the same way (pinned together, or both on the page's own scroll).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { SplitText } from 'gsap/SplitText';
import { wordBoxes, isNight } from './native.js';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, SplitText);
export { gsap, ScrollTrigger, SplitText };
export { style, parts, wordBoxes, isNight } from './native.js';
if (import.meta.env.DEV) { window.__ST = ScrollTrigger; window.__gsap = gsap; }

const SHUT = 'inset(50% -50vw 50% -50vw)', OPEN = 'inset(-25% -50vw -25% -50vw)';

export const CSS = `
.tk-card.wk-root { position: absolute; z-index: 3; margin: 0; padding: 0; background: none; pointer-events: none; display: grid; justify-items: start; align-content: start; }
.tk-card .wk-label, .tk-card .wk-h2 { margin: 0; max-width: none; transform-origin: 0 0; }
.tk-card .tk-w, .tk-card .tk-l { transform-origin: 0 0; }
/* masks: room for descenders and the em's italic overhang */
.tk-card .tk-l-mask, .wk-p .tk-r-mask { padding: 0 .08em .16em; margin: 0 -.08em -.16em; }
`;

// the poster: clones of the label (as it is) and the headline (set s times bigger, or fitted) in a block at left/top
// of the frame. the headline's lines sit in masks (for the rise) and its words are kept for the landing.
// br: the em ("then built.") starts its own line, so the poster is always the same two lines
export function poster(frame, P, { s, left, top, width, gap, cls = '', br = false }) {
  const card = document.createElement('div');
  card.className = 'wk-root tk-card ' + cls; card.setAttribute('aria-hidden', 'true'); card.inert = true;
  const label = P.label.cloneNode(true), h2 = P.h2.cloneNode(true);
  for (const c of [label, h2]) { c.removeAttribute('data-wk-r'); c.removeAttribute('style'); }
  if (br) h2.querySelector('em')?.before(document.createElement('br'));
  // the site's title scale sets these sizes with !important through variables, so scale the variables
  const fs = parseFloat(getComputedStyle(P.h2).fontSize) * s + 'px';
  h2.style.cssText = `font-size:${fs};--t-h2:${fs};--t-eb-size:${fs};width:${width}px`;
  label.style.width = 'fit-content'; label.style.marginBottom = gap + 'px';
  card.style.cssText = `left:${left}px;top:${top}px;width:${width}px`;
  card.append(label, h2);
  frame.prepend(card);
  const lw = SplitText.create(label, { type: 'lines', mask: 'lines', linesClass: 'tk-l' });
  const hl = SplitText.create(h2, { type: 'lines,words', mask: 'lines', linesClass: 'tk-l', wordsClass: 'tk-w' });
  return { card, label, h2, labelLines: lw.lines, lines: hl.lines, words: hl.words, masks: [...card.querySelectorAll('.tk-l-mask')], lineOf: hl.words.map(w => hl.lines.findIndex(l => l.contains(w))), s };
}

// where each poster word must go to sit on the real word: x, y (and scale 1/s about the word's own corner), measured with
// every transform off. shiftY: how far the poster's frame moves before it lands (a pin's travel)
// where el must go (x, y, and scale 1/s about its own corner) for its glyphs to sit on the box tgt, measured with every
// transform off. shiftY: how far the frame moves before it lands (a pin's travel)
function at(el, tgt, s, o, shiftY = 0) {
  const b = el.getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(el);
  const r = rg.getBoundingClientRect();
  const bx = b.left - o.left, by = b.top - o.top, rx = r.left - o.left, ry = r.top - o.top;
  return { x: tgt.x - bx - (rx - bx) / s, y: tgt.y - by - (ry - by) / s - shiftY };
}

export function landing(po, P, o, shiftY = 0) {
  const real = wordBoxes(P.h2, o), rl = wordBoxes(P.label, o)[0];
  const w = po.words.map((el, i) => at(el, real[i] || real[real.length - 1], po.s, o, shiftY));
  // the label: its single line moves by its own box (no scale)
  const lab = po.labelLines[0];
  const l = lab ? at(lab, rl, 1, o, shiftY) : { x: 0, y: 0 };
  return { words: w, label: l, real, rl };
}

// each project opens as it comes up, on its own triggers: its head's lines rise out of masks, then its buttons; its
// stage opens from its centre line as the stage itself comes up (whyclub's lineup has its own entrance, so it's left
// alone). pinned: the section, when a take pins it, so the triggers count the pin's travel. phone: shorter ranges
function openProjects(work, { from = 0, pinned, phone = false } = {}) {
  const st = { scrub: phone ? .35 : .3, ...(pinned ? { pinnedContainer: pinned } : {}) };
  work.querySelectorAll('.wk-p').forEach((p, i) => {
    if (i < from) return;
    const head = [...p.querySelectorAll('.wk-idx, .wk-title, .wk-line')];
    const ls = head.flatMap(el => SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'tk-r' }).lines);
    const a = p.querySelector('.wk-acts'), f = p.querySelector('.wk-fig');
    const tl = gsap.timeline({ scrollTrigger: { trigger: head[0] || p, start: phone ? 'top 97%' : 'top 94%', end: phone ? 'top 64%' : 'top 56%', ...st } });
    if (ls.length) tl.fromTo(ls, { yPercent: 105 }, { yPercent: 0, ease: 'power3.out', duration: .5, stagger: .06 }, 0);
    if (a) tl.fromTo(a, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, ease: 'power3.out', duration: .35 }, '-=.2');
    // hidden as well as clipped: a playing video can paint through its parent's clip
    if (f && !f.querySelector('.wk-lineup')) {
      gsap.fromTo(f, { clipPath: SHUT, visibility: 'hidden' }, { clipPath: OPEN, visibility: 'visible', ease: 'power2.out',
        scrollTrigger: { trigger: f, start: 'top 98%', end: phone ? 'top 62%' : 'top 50%', ...st } });
    }
  });
}
export const laterProjects = (work, from = 1, o = {}) => openProjects(work, { from, ...o });

// whyclub's head: the rows (split into masked lines), buttons and stage, hidden until the timeline raises them
export function whyclub(P) {
  const rows = P.head.flatMap(el => SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'tk-r' }).lines);
  gsap.set(rows, { yPercent: 105 });
  gsap.set(P.acts, { autoAlpha: 0, y: 14 });
  // hidden as well as clipped: a playing video can paint through its parent's clip
  gsap.set(P.fig, { clipPath: SHUT, visibility: 'hidden' });
  return {
    rows,
    // adds the opening to tl: rows rise from t (stagger st), buttons after, the stage opens from its centre line
    open(tl, t, { rise, st, acts = rise, fig = rise * 2, figAt = .08 }) {
      tl.to(rows, { yPercent: 0, ease: 'power3.out', duration: rise, stagger: st }, t)
        .to(P.acts, { autoAlpha: 1, y: 0, ease: 'power3.out', duration: acts }, t + rise * .9 + st * 2)
        .fromTo(P.fig, { clipPath: SHUT, visibility: 'hidden' }, { clipPath: OPEN, visibility: 'visible', ease: 'power2.inOut', duration: fig }, t + figAt);
    },
  };
}

// the lifecycle: build once the section's copy and fonts are in, again on a new width, the dock's press, destroy.
// build() returns the opener's parts (kit's parts()) or nothing. a headline that changes under us (a new node, or new text)
// is built again.
// the section's faces, asked for by name before anything is measured: a heading inserted a moment ago may not have asked
// for its font yet ("then built." is the only text in instrument serif italic), so fonts.ready alone can resolve early.
// capped, so a stalled font never holds the tide back (a late one rebuilds it, see life())
const fontsIn = (work) => {
  const want = new Set([...work.querySelectorAll('.wk-open, .wk-open *, .wk-idx, .wk-title, .wk-line, .wk-acts *')]
    .map(el => { const c = getComputedStyle(el); return `${c.fontStyle} ${c.fontWeight} 16px ${c.fontFamily}`; }));
  const all = Promise.all([...want].map(f => document.fonts.load(f).catch(() => {}))).then(() => document.fonts.ready);
  return Promise.race([all, new Promise(res => setTimeout(res, 2500))]);
};

// night: the take builds differently by night (the night's layers scroll on the page), so it is built again, once the
// sky has settled, when day turns to night or back
export function life(ctx, { build, teardown, endY, night = false }) {
  const { root, work } = ctx;
  let dead = false, rz = 0, mz = 0, nz = 0, w0 = innerWidth, h0 = innerHeight, live = null, mo = null, no = null, built = false, offFont = null;
  const run = () => { built = isNight(ctx); live = build() || null; if (live) { live.w = live.h2.offsetWidth; live.hh = live.h2.offsetHeight; } ScrollTrigger.refresh(); };
  const rebuild = () => { if (dead) return; teardown(); run(); };
  const onResize = () => {
    if (innerWidth === w0 && (innerHeight === h0 || matchMedia('(pointer: coarse)').matches)) return;
    w0 = innerWidth; h0 = innerHeight;
    clearTimeout(rz); rz = setTimeout(rebuild, 200);
  };
  // the dock's projects link is an anchor: its own jump would cut the gsap scroll short, so it stays put while we own it
  const onLink = e => { if (endY() && e.target.closest?.('a[data-work]')) e.preventDefault(); };
  ctx.whenWork().then(() => fontsIn(work)).then(() => {
    if (dead) return;
    run();
    // a face that still lands later (a slow phone past the wait) reflows the copy under the measured poster: build again
    let fz = 0;
    const onFont = () => { clearTimeout(fz); fz = setTimeout(() => { if (!dead && live && (live.h2.offsetWidth !== live.w || live.h2.offsetHeight !== live.hh)) rebuild(); }, 120); };
    document.fonts.addEventListener('loadingdone', onFont);
    offFont = () => { clearTimeout(fz); document.fonts.removeEventListener('loadingdone', onFont); };
    // opened on /#projects and still there: land where the dock's press ends (the projects settled), not at the move's
    // start. main.js lands on the section itself a frame after the work mounts and then drops the root's 'landing'
    // class, and the browser keeps re-applying the #projects jump until the page has loaded, so land after both (and
    // once at once, so a fast load doesn't show the move's start)
    const land = () => { if (!dead && endY() && Math.abs(work.getBoundingClientRect().top) < 8) scrollTo({ top: endY(), behavior: 'instant' }); };
    const settle = () => { land(); if (document.readyState !== 'complete') addEventListener('load', () => requestAnimationFrame(land), { once: true }); };
    if (location.hash === '#projects') {
      if (!root.classList.contains('landing')) settle();
      else {
        const lo = new MutationObserver(() => { if (!root.classList.contains('landing')) { lo.disconnect(); settle(); } });
        lo.observe(root, { attributes: true, attributeFilter: ['class'] });
      }
    }
    addEventListener('resize', onResize);
    document.addEventListener('click', onLink, true);
    mo = new MutationObserver(() => {
      clearTimeout(mz);
      mz = setTimeout(() => {
        const h = work.querySelector('.wk-open > .wk-h2');
        if (!dead && h && (!live || h !== live.h2 || (h.dataset.text || h.textContent) !== live.text)) rebuild();
      }, 160);
    });
    mo.observe(work, { childList: true, subtree: true, characterData: true });
    if (night) {
      no = new MutationObserver(() => { clearTimeout(nz); nz = setTimeout(() => { if (!dead && isNight(ctx) !== built) rebuild(); }, 1500); });
      no.observe(root, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    }
  });
  return {
    rebuild,
    destroy() {
      dead = true; clearTimeout(rz); clearTimeout(mz); clearTimeout(nz); mo?.disconnect(); no?.disconnect(); offFont?.();
      removeEventListener('resize', onResize); document.removeEventListener('click', onLink, true);
      teardown();
    },
    // the dock's press: a smooth scroll through the whole move, ending where the projects settle; longer the further
    // it has to go, so the move plays at the same pace from anywhere
    to() {
      const y = endY();
      if (!y) return false;
      // the page scrolls smoothly by css, which would ease every step gsap takes; off for the ride
      const free = () => { root.style.scrollBehavior = ''; };
      root.style.scrollBehavior = 'auto';
      const d = Math.abs(y - scrollY), duration = gsap.utils.clamp(.6, 1.9, .5 + d / 1400);
      gsap.to(window, { scrollTo: { y, autoKill: true }, duration, ease: 'power2.inOut', overwrite: true, onComplete: free, onInterrupt: free });
      return true;
    },
  };
}
