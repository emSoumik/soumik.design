// zero-dependency ground for tide h (production): CSS scroll-driven animations, lightweight Range-based line splitting,
// the opener poster and lifecycle — no GSAP, ScrollTrigger, ScrollToPlugin or SplitText on the home page.
export const CSS = `
.tk-card.wk-root { position: absolute; z-index: 3; margin: 0; padding: 0; background: none; pointer-events: none; display: grid; justify-items: start; align-content: start; }
.tk-card .wk-label, .tk-card .wk-h2 { margin: 0; max-width: none; transform-origin: 0 0; }
.tk-card .tk-w, .tk-card .tk-l { transform-origin: 0 0; }
.tk-l-mask, .tk-r-mask { display: block; overflow: hidden; overflow: clip; }
.tk-l, .tk-r { display: block; }
/* masks: room for descenders and the em's italic overhang */
.tk-card .tk-l-mask, .wk-p .tk-r-mask { padding: 0 .08em .16em; margin: 0 -.08em -.16em; }
`;

export const style = css => { const el = document.createElement('style'); el.textContent = css; document.head.append(el); return el; };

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

export function wordBoxes(el, o) {
  const out = [], rg = document.createRange();
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    for (const m of n.data.matchAll(/\S+/g)) { rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); out.push(rel(rg.getBoundingClientRect(), o)); }
  }
  return out;
}

function collectTokens(node, wraps, rg, out) {
  for (const child of node.childNodes) {
    if (child.nodeType === 1) {
      if (child.tagName === 'BR') out.push({ br: true });
      else collectTokens(child, [...wraps, child], rg, out);
      continue;
    }
    if (child.nodeType !== 3) continue;
    for (const m of child.data.matchAll(/\S+/g)) {
      rg.setStart(child, m.index); rg.setEnd(child, m.index + m[0].length);
      const r = rg.getBoundingClientRect();
      out.push({ text: m[0], wraps, mid: (r.top + r.bottom) / 2, h: r.height || 16 });
    }
  }
}

function groupLines(tokens) {
  const rows = [];
  let cur = null;
  for (const tok of tokens) {
    if (tok.br) { cur = null; continue; }
    if (!cur || Math.abs(tok.mid - cur.mid) > Math.max(tok.h, cur.h) * .45) {
      cur = { mid: tok.mid, h: tok.h, items: [tok] };
      rows.push(cur);
    } else {
      cur.items.push(tok);
    }
  }
  return rows;
}

function buildLineNode(items, wordsClass, words) {
  const frag = document.createDocumentFragment();
  let curWraps = [], curHost = frag;
  const sameWraps = (a, b) => a.length === b.length && a.every((el, i) => el === b[i]);
  items.forEach((tok, i) => {
    if (!sameWraps(tok.wraps, curWraps)) {
      curWraps = tok.wraps;
      if (i > 0) frag.append(' ');
      curHost = frag;
      for (const w of tok.wraps) { const cl = w.cloneNode(false); curHost.append(cl); curHost = cl; }
    } else if (i > 0) {
      curHost.append(' ');
    }
    if (wordsClass) {
      const sp = document.createElement('span');
      sp.className = wordsClass;
      sp.textContent = tok.text;
      curHost.append(sp);
      words.push(sp);
    } else {
      curHost.append(tok.text);
    }
  });
  return frag;
}

// measures existing browser line breaks via Range before mutating, preserving inline wrappers (e.g. <em>) and <br>
export function splitLines(el, { linesClass = 'tk-r', wordsClass = '', mask = true } = {}) {
  const orig = el.innerHTML;
  const tokens = [];
  collectTokens(el, [], document.createRange(), tokens);
  const rows = groupLines(tokens);
  const lines = [], words = [], masks = [];
  const frag = document.createDocumentFragment();
  for (const row of rows) {
    const ln = document.createElement('div');
    ln.className = linesClass;
    ln.append(buildLineNode(row.items, wordsClass, words));
    lines.push(ln);
    if (mask) {
      const mk = document.createElement('div');
      mk.className = `${linesClass}-mask`;
      mk.append(ln);
      masks.push(mk);
      frag.append(mk);
    } else {
      frag.append(ln);
    }
  }
  el.replaceChildren(frag);
  return { lines, words, masks, revert() { el.innerHTML = orig; } };
}

export function poster(frame, P, { s, left, top, width, gap, cls = '', br = false }) {
  const card = document.createElement('div');
  card.className = 'wk-root tk-card ' + cls; card.setAttribute('aria-hidden', 'true'); card.inert = true;
  const label = P.label.cloneNode(true), h2 = P.h2.cloneNode(true);
  for (const c of [label, h2]) { c.removeAttribute('data-wk-r'); c.removeAttribute('style'); }
  if (br) h2.querySelector('em')?.before(document.createElement('br'));
  const fs = parseFloat(getComputedStyle(P.h2).fontSize) * s + 'px';
  h2.style.cssText = `font-size:${fs};--t-h2:${fs};--t-eb-size:${fs};width:${width}px`;
  label.style.width = 'fit-content'; label.style.marginBottom = gap + 'px';
  card.style.cssText = `left:${left}px;top:${top}px;width:${width}px`;
  card.append(label, h2);
  frame.prepend(card);
  const lw = splitLines(label, { linesClass: 'tk-l' });
  const hl = splitLines(h2, { linesClass: 'tk-l', wordsClass: 'tk-w' });
  return {
    card, label, h2, labelLines: lw.lines, lines: hl.lines, words: hl.words,
    masks: [...lw.masks, ...hl.masks],
    lineOf: hl.words.map(w => hl.lines.findIndex(l => l.contains(w))), s,
  };
}

function at(el, tgt, s, o, shiftY = 0) {
  const b = el.getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(el);
  const r = rg.getBoundingClientRect();
  const bx = b.left - o.left, by = b.top - o.top, rx = r.left - o.left, ry = r.top - o.top;
  return { x: tgt.x - bx - (rx - bx) / s, y: tgt.y - by - (ry - by) / s - shiftY };
}

export function landLines(po, P, o) {
  const real = wordBoxes(P.h2, o), rl = wordBoxes(P.label, o)[0], lab = po.labelLines[0];
  return {
    lines: po.lines.map((el, i) => at(el, real[Math.max(0, po.lineOf.indexOf(i))] || real[0], po.s, o)),
    label: lab ? at(lab, rl, 1, o) : { x: 0, y: 0 },
  };
}

const W = globalThis.CSS;
export const SDA = !!W?.supports && W.supports('animation-timeline: view()') && W.supports('timeline-scope: --a');

export const EASE = {
  lin: t => t,
  out2: t => 1 - (1 - t) ** 2,
  out3: t => 1 - (1 - t) ** 3,
  io2: t => (t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
};
const SPRING = [0, .037, .13, .259, .405, .553, .692, .815, .917, .998, 1.057, 1.096, 1.118, 1.126, 1.123, 1.112, 1.097, 1.078, 1.06, 1.042, 1.026, 1.012, 1.002, .994, .988, .985, .984, .984, .986, .987, .99, .992, .994, .996, .998, 1];
EASE.spring = t => { const n = SPRING.length - 1, i = Math.min(n - 1, Math.floor(t * n)); return SPRING[i] + (SPRING[i + 1] - SPRING[i]) * (t * n - i); };

export const track = (v0, segs) => u => {
  let v = v0, from = v0;
  for (const [t0, t1, to, ease = EASE.lin] of segs) {
    if (u <= t0) break;
    v = from + (to - from) * (u >= t1 ? 1 : ease((u - t0) / (t1 - t0)));
    from = to;
  }
  return v;
};

export const sample = (f, n = 24, extra = []) =>
  [...new Set([...Array.from({ length: n + 1 }, (_, i) => i / n), ...extra.filter(u => u >= 0 && u <= 1)])].sort((a, b) => a - b).map(u => [u, f(u)]);
const r2 = v => Math.round(v * 100) / 100;
export const px = v => r2(v) + 'px';

export function stage(section) {
  const id = (stage.n = (stage.n || 0) + 1).toString(36), names = [], rails = [], plays = [], css = [];
  const st = document.createElement('style');
  return {
    rail(y, D) {
      const name = `--tk${id}r${rails.length}`, el = document.createElement('i');
      el.className = 'tk-rail';
      el.style.cssText = `top:${Math.round(y)}px;height:${Math.max(1, Math.round(Math.min(D, innerHeight)))}px`;
      el.style.setProperty('view-timeline', `${name} block`);
      section.append(el); rails.push(el); names.push(name);
      return name;
    },
    play(el, rail, frames) {
      const name = `tk${id}k${plays.length}`;
      css.push(`@keyframes ${name}{${frames.map(([u, p]) => `${(u * 100).toFixed(3)}%{${Object.entries(p).map(([k, v]) => `${k}:${v}`).join(';')}}`).join('')}}`);
      plays.push([el, name, rail]);
    },
    commit() {
      st.textContent = css.join('\n');
      document.head.append(st);
      section.style.setProperty('timeline-scope', names.join(', '));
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

const fontsIn = (work) => {
  const want = new Set([...work.querySelectorAll('.wk-open, .wk-open *, .wk-idx, .wk-title, .wk-line, .wk-acts *')]
    .map(el => { const c = getComputedStyle(el); return `${c.fontStyle} ${c.fontWeight} 16px ${c.fontFamily}`; }));
  const all = Promise.all([...want].map(f => document.fonts.load(f).catch(() => {}))).then(() => document.fonts.ready);
  return Promise.race([all, new Promise(res => setTimeout(res, 2500))]);
};

export const isNight = ctx => ctx.night() || ctx.root.classList.contains('nt-on');

export function life(ctx, { build, teardown, endY, night = false }) {
  const { root, work } = ctx;
  let dead = false, rz = 0, mz = 0, nz = 0, w0 = innerWidth, h0 = innerHeight, live = null, mo = null, no = null, built = false, offFont = null;
  const run = () => { built = isNight(ctx); live = build() || null; if (live) { live.w = live.h2.offsetWidth; live.hh = live.h2.offsetHeight; } };
  const rebuild = () => { if (dead) return; teardown(); run(); };
  const onResize = () => {
    if (innerWidth === w0 && (innerHeight === h0 || matchMedia('(pointer: coarse)').matches)) return;
    w0 = innerWidth; h0 = innerHeight;
    clearTimeout(rz); rz = setTimeout(rebuild, 200);
  };
  const onLink = e => { if (endY() && e.target.closest?.('a[data-work]')) e.preventDefault(); };
  ctx.whenWork().then(() => fontsIn(work)).then(() => {
    if (dead) return;
    run();
    let fz = 0;
    const onFont = () => { clearTimeout(fz); fz = setTimeout(() => { if (!dead && live && (live.h2.offsetWidth !== live.w || live.h2.offsetHeight !== live.hh)) rebuild(); }, 120); };
    document.fonts.addEventListener('loadingdone', onFont);
    offFont = () => { clearTimeout(fz); document.fonts.removeEventListener('loadingdone', onFont); };
    const land = () => { if (!dead && endY() && Math.abs(work.getBoundingClientRect().top) < 8) scrollTo({ top: endY(), behavior: 'instant' }); };
    const settle = () => { land(); if (document.readyState !== 'complete') addEventListener('load', () => requestAnimationFrame(land), { once: true }); };
    if (location.hash === '#projects') {
      if (!root.classList.contains('landing')) settle();
      else {
        const lo = new MutationObserver(() => { if (!root.classList.contains('landing')) { lo.disconnect(); settle(); } });
        lo.observe(root, { attributes: true, attributeFilter: ['class'] });
      }
    }
    addEventListener('resize', onResize, { passive: true });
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
    to() {
      const y = endY();
      if (!y) return false;
      scrollTo({ top: y, behavior: ctx.reduced ? 'instant' : 'smooth' });
      return true;
    },
  };
}
