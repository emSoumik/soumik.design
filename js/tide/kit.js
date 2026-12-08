// shared ground for the tide's takes (d, e, h): gsap, the opener's parts, the poster (a copy of the opener's label and
// headline, set big and carried to the real thing word by word), whyclub's opening, the dock's press and the lifecycle.
// a poster lives inside #projects, so it takes the section's --wk-* tokens (night needs no rebuild), and the real opener
// only takes over once both are driven the same way (pinned together, or both on the page's own scroll).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, SplitText);
export { gsap, ScrollTrigger, SplitText };
if (import.meta.env.DEV) { window.__ST = ScrollTrigger; window.__gsap = gsap; }

export const SHUT = 'inset(50% -50vw 50% -50vw)', OPEN = 'inset(-25% -50vw -25% -50vw)';

export const CSS = `
.tk-card.wk-root { position: absolute; z-index: 3; margin: 0; padding: 0; background: none; pointer-events: none; display: grid; justify-items: start; align-content: start; }
.tk-card .wk-label, .tk-card .wk-h2 { margin: 0; max-width: none; transform-origin: 0 0; }
.tk-card .tk-w, .tk-card .tk-l { transform-origin: 0 0; }
/* masks: room for descenders and the em's italic overhang */
.tk-card .tk-l-mask, .wk-p .tk-r-mask { padding: 0 .08em .16em; margin: 0 -.08em -.16em; }
`;

export const style = css => { const el = document.createElement('style'); el.textContent = css; document.head.append(el); return el; };

// the opener's real parts (scoped, so a poster's clones never match)
export function parts(work) {
  const label = work.querySelector('.wk-open > .wk-label'), h2 = work.querySelector('.wk-open > .wk-h2'), p1 = work.querySelector('.wk-p');
  if (!label || !h2 || !p1) return null;
  return {
    label, h2, p1, text: h2.dataset.text || h2.textContent,
    head: [...p1.querySelectorAll('.wk-idx, .wk-title, .wk-line')],
    acts: p1.querySelector('.wk-acts'), fig: p1.querySelector('.wk-fig'),
  };
}

const rel = (r, o) => ({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height });

// each word's glyph box inside an element, relative to the frame's origin rect o
export function wordBoxes(el, o) {
  const out = [], rg = document.createRange();
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    for (const m of n.data.matchAll(/\S+/g)) { rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); out.push(rel(rg.getBoundingClientRect(), o)); }
  }
  return out;
}

// the text's own box inside an element, relative to the frame
export function inkBox(el, o) {
  const r = document.createRange(); r.selectNodeContents(el);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const q of r.getClientRects()) { if (!q.width) continue; x0 = Math.min(x0, q.left); y0 = Math.min(y0, q.top); x1 = Math.max(x1, q.right); y1 = Math.max(y1, q.bottom); }
  return { x: x0 - o.left, y: y0 - o.top, w: x1 - x0, h: y1 - y0 };
}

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

// the same, a whole poster line at a time: each line lands on the real word its first word stands for
export function landLines(po, P, o) {
  const real = wordBoxes(P.h2, o), rl = wordBoxes(P.label, o)[0], lab = po.labelLines[0];
  return {
    lines: po.lines.map((el, i) => at(el, real[Math.max(0, po.lineOf.indexOf(i))] || real[0], po.s, o)),
    label: lab ? at(lab, rl, 1, o) : { x: 0, y: 0 },
  };
}

// each project opens as it comes up, on its own triggers: its head's lines rise out of masks, then its buttons; its
// stage opens from its centre line as the stage itself comes up (whyclub's lineup has its own entrance, so it's left
// alone). pinned: the section, when a take pins it, so the triggers count the pin's travel. phone: shorter ranges
export function openProjects(work, { from = 0, pinned, phone = false } = {}) {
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

// ---- native: css scroll-driven animations ------------------------------------------------------------------------------
// the scroll itself drives these, off the main thread in chrome and in safari 26.4+, so they keep pace with a finger or a
// fling exactly and nothing lags behind the page. js only measures, once a build, and writes keyframes with plain numbers.
// (the global: this module's own CSS is a string)
const W = globalThis.CSS;
export const SDA = !!W?.supports && W.supports('animation-timeline: view()') && W.supports('timeline-scope: --a');

export const EASE = {
  lin: t => t,
  out2: t => 1 - (1 - t) ** 2,
  out3: t => 1 - (1 - t) ** 3,
  io2: t => (t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
};
// the lineup's spring: the same curve as its linear() in work.js
const SPRING = [0, .037, .13, .259, .405, .553, .692, .815, .917, .998, 1.057, 1.096, 1.118, 1.126, 1.123, 1.112, 1.097, 1.078, 1.06, 1.042, 1.026, 1.012, 1.002, .994, .988, .985, .984, .984, .986, .987, .99, .992, .994, .996, .998, 1];
EASE.spring = t => { const n = SPRING.length - 1, i = Math.min(n - 1, Math.floor(t * n)); return SPRING[i] + (SPRING[i + 1] - SPRING[i]) * (t * n - i); };

// one value over a move (u 0..1): v0 until the first segment, then each [t0, t1, to, ease] in turn
export const track = (v0, segs) => u => {
  let v = v0, from = v0;
  for (const [t0, t1, to, ease = EASE.lin] of segs) {
    if (u <= t0) break;
    v = from + (to - from) * (u >= t1 ? 1 : ease((u - t0) / (t1 - t0)));
    from = to;
  }
  return v;
};
// f(u) -> {css} at n + 1 even steps, plus any extra offsets (a pair of close ones makes a step)
export const sample = (f, n = 96, extra = []) =>
  [...new Set([...Array.from({ length: n + 1 }, (_, i) => i / n), ...extra.filter(u => u >= 0 && u <= 1)])].sort((a, b) => a - b).map(u => [u, f(u)]);
const r2 = v => Math.round(v * 100) / 100;
export const px = v => r2(v) + 'px';

// a build's scroll-driven parts, removed together: rails (1px boxes in the section, each a named view timeline that the
// section shares with everything in it) and keyframes. an element's own css is its rest, so a timeline that isn't
// running leaves it plainly in place
export function stage(section) {
  const id = (stage.n = (stage.n || 0) + 1).toString(36), names = [], rails = [], plays = [], css = [];
  const st = document.createElement('style');
  return {
    // a rail D px long whose top is y px under the section's top: 0 as that point meets the screen's bottom, 1 after D
    // more px of scroll (entry 0%-100% of a box D tall, exact while D is no taller than the screen)
    rail(y, D) {
      const name = `--tk${id}r${rails.length}`, el = document.createElement('i');
      el.className = 'tk-rail';
      el.style.cssText = `top:${Math.round(y)}px;height:${Math.max(1, Math.round(Math.min(D, innerHeight)))}px`;
      el.style.setProperty('view-timeline', `${name} block`);
      section.append(el); rails.push(el); names.push(name);
      return name;
    },
    // el plays frames ([u, {property: value}]) on a rail
    play(el, rail, frames) {
      const name = `tk${id}k${plays.length}`;
      css.push(`@keyframes ${name}{${frames.map(([u, p]) => `${(u * 100).toFixed(3)}%{${Object.entries(p).map(([k, v]) => `${k}:${v}`).join(';')}}`).join('')}}`);
      plays.push([el, name, rail]);
    },
    commit() {
      st.textContent = css.join('\n');
      document.head.append(st);
      section.style.setProperty('timeline-scope', names.join(', '));
      // the shorthand resets the timeline, so it goes first
      for (const [el, name, rail] of plays) {
        el.style.setProperty('animation', `${name} linear both`);
        el.style.setProperty('animation-timeline', rail);
        el.style.setProperty('animation-range', 'entry 0% entry 100%');
      }
    },
    destroy() {
      for (const [el] of plays) for (const p of ['animation', 'animation-timeline', 'animation-range']) el.style.removeProperty(p);
      rails.forEach(el => el.remove());
      st.remove();
      section.style.removeProperty('timeline-scope');
    },
  };
}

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
// build() returns the opener's parts (kit's parts()) or nothing. in dev, skullet first traces the section with placeholder
// text and then swaps in the real nodes, so a headline that changes under us (a new node, or new text) is built again.
// the section's faces, asked for by name before anything is measured: a heading inserted a moment ago may not have asked
// for its font yet ("then built." is the only text in instrument serif italic), so fonts.ready alone can resolve early.
// capped, so a stalled font never holds the tide back (a late one rebuilds it, see life())
const fontsIn = (work) => {
  const want = new Set([...work.querySelectorAll('.wk-open, .wk-open *, .wk-idx, .wk-title, .wk-line, .wk-acts *')]
    .map(el => { const c = getComputedStyle(el); return `${c.fontStyle} ${c.fontWeight} 16px ${c.fontFamily}`; }));
  const all = Promise.all([...want].map(f => document.fonts.load(f).catch(() => {}))).then(() => document.fonts.ready);
  return Promise.race([all, new Promise(res => setTimeout(res, 2500))]);
};

export const isNight = ctx => ctx.night() || ctx.root.classList.contains('nt-on');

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
