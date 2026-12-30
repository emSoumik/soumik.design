// what the dock's move is made of: one synchronized critically-damped spring drives the white pill,
// yellow about-me fill, item offsets, opacities and active dot in the same rAF — zero 600px overflow,
// zero clip-path regex parsing, zero filter drop-shadow clipping.
const K = 310, C = 32, DT_MAX = 0.032, EPS_X = 0.15, EPS_V = 0.5;
const OUT_S = 0.075, IN_DELAY = 0.055, IN_S = 0.18;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const NAMES = [['whyclub', 'whyclub'], ['vayu', 'vayu'], ['reader', 'reader'], ['fontpreview', 'font preview']];

export const css = `
html.dt .nav { clip-path: none; transform: none; gap: 2px; -webkit-backdrop-filter: none; backdrop-filter: none; transition: none; }
html.dt .nav::before, html.dt .nav .me::before, html.dt .nav .rd-dot { display: none; }
html.dt .nav .more { display: contents; }
html.dt .nav .me { overflow: hidden; }
html.dt .nav .lb { opacity: 1; transition: none; }
.dt-pane { position: absolute; left: 0; top: 0; width: 100%; height: 100%; z-index: -2; border-radius: 99px; pointer-events: none;
  background: #fff; box-shadow: 0 0 0 1px rgba(31, 29, 27, .1), 0 16px 36px -18px rgba(31, 29, 27, .5), 0 2px 6px -3px rgba(31, 29, 27, .18);
  transition: opacity .2s var(--ease) .08s; }
.dt-y { position: absolute; left: 4px; top: 4px; bottom: 4px; width: 44px; z-index: -1; border-radius: 99px; pointer-events: none;
  background: #ffd84d; transition: opacity .3s var(--ease), background-color .3s var(--ease); }
/* out of the bar: no room, no tab stop, still positioned for fast fade-out */
html.dt .nav .dt-gone { position: absolute; visibility: hidden; opacity: 0; pointer-events: none; }
html.dt .nav .me.dt-bud { padding: 0 5px; }
.dt-w { position: relative; display: inline-block; overflow: clip; vertical-align: bottom; }
.dt-now { display: inline-block; }
.dt-old { position: absolute; left: 0; top: 0; pointer-events: none; }
.dt-dot { position: absolute; left: 0; bottom: 10px; width: 4px; height: 4px; margin-left: -2px; background: var(--ink); opacity: 0; pointer-events: none; transition: opacity .16s var(--ease); }
.dt-dot.on { opacity: 1; transition-delay: .12s; }
.dt-more { width: 13px; height: 3px; margin-left: 9px; fill: currentColor; shape-rendering: crispEdges; }
html.dt .nav .seg:not(.lit, .dt-at, :focus-visible) { color: var(--ink-2); }
html.dt .nav .seg.dt-at { color: var(--ink); }
/* quiet at top, bud-only while gardening */
html.dt.tuck .dt-pane { opacity: 0; transition: opacity .09s ease-out; }
html.dt:not(.moved):not(.open):not(.tuck) :is(.dt-pane, .dt-y) { opacity: 0; }
html.dt[data-theme="dark"] .dt-pane { background: #0d0e12; box-shadow: 0 0 0 1px rgba(246, 239, 210, .14), 0 16px 36px -18px rgba(0, 0, 0, .85); }
html.dt[data-theme="dark"]:not(.moved):not(.open):not(.tuck) .dt-pane { opacity: .88; }
html.dt[data-theme="dark"] .nav:has(.me:hover) .me { color: #1f1d1b; }
@media (hover: hover) and (pointer: fine) {
  html.dt .nav:has(.me:hover) .dt-y { background: #ffcc1f; opacity: 1; }
}
@media (max-width: 640px) { html.dt .nav .me { padding-left: 5px; } .dt-dot { bottom: 10px; } }
@media (prefers-reduced-motion: reduce) { .dt-pane, .dt-y, .dt-dot { transition: opacity .15s; } }
`;

const make = (tag, cls, html = '') => { const n = document.createElement(tag); n.className = cls; n.innerHTML = html; n.setAttribute('aria-hidden', 'true'); return n; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const DOTS = '<svg class="dt-more" viewBox="0 0 13 3" aria-hidden="true"><path d="M0 0h3v3H0zM5 0h3v3H5zM10 0h3v3h-3z"/></svg>';

const stepSpring = (s, dt) => {
  const a = K * (s.to - s.x) - C * s.v;
  s.v += a * dt;
  s.x += s.v * dt;
  if (Math.abs(s.to - s.x) < EPS_X && Math.abs(s.v) < EPS_V) { s.x = s.to; s.v = 0; return false; }
  return true;
};

export function kit(nav) {
  const me = nav.querySelector('.me'), lb = me.querySelector('.lb'), more = nav.querySelector('.more');
  const work = nav.querySelector('[data-work]'), arr = work.querySelector('.arr');
  const pane = make('i', 'dt-pane'), yellow = make('i', 'dt-y'), dot = make('i', 'dt-dot');
  nav.prepend(pane, yellow); nav.append(dot);
  const hl = nav.querySelector('.dk-hl');

  const texts = [];
  const wrap = (seg) => { const t = seg.firstChild, w = document.createElement('span'); w.className = 'dt-w'; t.before(w); w.append(t); texts.push([w, t]); return w; };
  more.querySelectorAll('.seg').forEach(wrap);

  const added = [pane, yellow, dot], offs = [];
  const add = (node, before) => { more.insertBefore(node, before || null); added.push(node); return node; };
  const on = (t, type, f, o) => { t.addEventListener(type, f, o); offs.push(() => t.removeEventListener(type, f, o)); };

  const sp = (x = 0) => ({ x, v: 0, to: x });
  const paneL = sp(0), paneW = sp(nav.offsetWidth || 100);
  const yelL = sp(me.offsetLeft || 4), yelW = sp(me.offsetWidth || 44);
  const dotS = sp(0);
  const movers = new Map(); // el -> { x, v, to, o0, age, dir, delay, gone }
  let raf = 0, lastT = 0, under = null;
  let budW = 44, meOpenW = me.offsetWidth || 136;

  const items = () => [me, ...more.querySelectorAll('.seg'), lb, ...work.querySelectorAll('.arr, .dt-more')];
  const gone = (n, v) => n.classList.toggle('dt-gone', v);

  // measure only the live word (ignoring any exiting .dt-old overlay during roll)
  const wordEl = (seg) => seg.querySelector('.dt-now') || seg.querySelector('.dt-w') || seg;
  const dotTarget = (seg) => {
    const w = wordEl(seg), wr = w.getBoundingClientRect(), nr = nav.getBoundingClientRect();
    const curSegX = movers.get(seg)?.x || 0;
    return Math.round((wr.left + wr.width / 2 - nr.left - curSegX) * 2) / 2;
  };
  const restLeft = (n) => {
    const cur = movers.get(n)?.x || 0;
    return n.getBoundingClientRect().left - cur;
  };

  function syncBounds() {
    pane.style.translate = '';
    pane.style.width = `${nav.offsetWidth}px`;
    yellow.style.translate = `${me.offsetLeft - 4}px 0px`;
    yellow.style.width = `${me.offsetWidth}px`;
    budW = Math.max(40, me.offsetHeight || 44);
    if (!me.classList.contains('dt-bud') && me.offsetWidth > budW + 10) meOpenW = me.offsetWidth;
    paneL.x = paneL.to = 0; paneL.v = 0;
    paneW.x = paneW.to = nav.offsetWidth; paneW.v = 0;
    yelL.x = yelL.to = me.offsetLeft; yelL.v = 0;
    yelW.x = yelW.to = me.offsetWidth; yelW.v = 0;
  }

  function clearInline() {
    pane.style.translate = ''; pane.style.width = '';
    yellow.style.translate = `${me.offsetLeft - 4}px 0px`; yellow.style.width = `${me.offsetWidth}px`;
    movers.forEach((m, n) => {
      n.style.translate = '';
      n.style.opacity = '';
      if (m.gone) n.style.visibility = '';
    });
    movers.clear();
  }

  function applyDot(x) {
    dot.style.translate = `${x}px 0px`;
  }

  function frame(now) {
    raf = 0;
    const dt = lastT ? clamp((now - lastT) / 1000, 0.001, DT_MAX) : 1 / 60;
    lastT = now;
    let busy = false;
    if (stepSpring(paneL, dt)) busy = true;
    if (stepSpring(paneW, dt)) busy = true;
    if (stepSpring(yelL, dt)) busy = true;
    if (stepSpring(yelW, dt)) busy = true;

    const pL = paneL.x, pW = Math.max(budW + 8, paneW.x);
    pane.style.translate = `${pL}px 0px`; // moved, not re-placed: a left that changes counts as the page shifting
    pane.style.width = `${pW}px`;

    // hard clamp guarantees yellow fill can never leave the pill or exceed about-me width
    const yW = clamp(yelW.x, budW, Math.max(budW, Math.min(meOpenW, pW - 8)));
    const yL = clamp(yelL.x, pL + 4, pL + pW - 4 - yW);
    yellow.style.translate = `${yL - 4}px 0px`;
    yellow.style.width = `${yW}px`;

    const lbGate = clamp((yW - (budW + 32)) / Math.max(24, meOpenW - budW - 36), 0, 1);
    for (const [n, m] of movers) {
      if (stepSpring(m, dt)) busy = true;
      n.style.translate = Math.abs(m.x) > 0.05 ? `${m.x}px 0px` : '';
      if (m.dir === -1) {
        m.age += dt;
        const op = Math.max(0, m.o0 * (1 - m.age / OUT_S));
        n.style.opacity = String(op);
        n.style.visibility = op > 0.01 ? 'visible' : '';
        if (op > 0.01) busy = true;
        else n.style.opacity = '';
      } else if (m.dir === 1) {
        m.age += dt;
        const t = clamp((m.age - m.delay) / IN_S, 0, 1);
        let op = m.o0 + (1 - m.o0) * (1 - (1 - t) * (1 - t));
        if (n === lb) op *= lbGate;
        n.style.opacity = op < 0.999 ? String(op) : '';
        if (t < 1 || (n === lb && lbGate < 0.999)) busy = true;
      }
    }

    if (under) {
      // dot rides inside the active stop's live offset so it never drifts during spring flight
      applyDot(dotS.to + (movers.get(under)?.x || 0));
    }

    if (busy) raf = requestAnimationFrame(frame);
    else {
      lastT = 0;
      clearInline();
      if (under) {
        dotS.x = dotS.to = dotTarget(under); dotS.v = 0;
        applyDot(dotS.to);
      }
    }
  }

  function light() {
    if (!hl) return;
    const s = nav.querySelector('.lit');
    if (!s) return;
    if (s.classList.contains('dt-gone')) { s.classList.remove('lit'); hl.classList.remove('on', 'down'); return; }
    const l = s.offsetLeft, t = s.offsetTop;
    hl.style.transitionProperty = 'opacity';
    hl.style.clipPath = `inset(${t}px ${nav.clientWidth - l - s.offsetWidth}px ${nav.clientHeight - t - s.offsetHeight}px ${l}px round 99px)`;
    requestAnimationFrame(() => { hl.style.transitionProperty = ''; });
  }

  function mark(seg) {
    under?.classList.remove('dt-at'); seg?.classList.add('dt-at');
    under = seg;
    dot.classList.toggle('on', !!seg);
    if (!seg) return;
    const tx = dotTarget(seg);
    const cur = movers.get(seg)?.x || 0;
    dotS.x = dotS.to = tx; dotS.v = 0;
    applyDot(tx + cur);
  }

  // capture live screen-space boxes before mutating DOM, then spring seamlessly from live coords to rest
  function flip(change, { to = under, from } = {}) {
    const all = items();
    const prevNavL = nav.getBoundingClientRect().left;
    const livePaneL = prevNavL + paneL.x;
    const livePaneW = paneW.x;
    const liveYelL = prevNavL + yelL.x;
    const liveYelW = yelW.x;
    const was = new Map(all.map((n) => {
      const m = movers.get(n);
      const isGone = n.classList.contains('dt-gone');
      const curOp = n.style.opacity !== '' ? parseFloat(n.style.opacity) : (isGone ? 0 : 1);
      return [n, { x: n.getBoundingClientRect().left, o: curOp, gone: isGone, hadX: m?.x || 0 }];
    }));

    cancelAnimationFrame(raf); raf = 0; lastT = 0;
    change();

    if (reduced.matches) {
      movers.clear();
      all.forEach((n) => { n.style.translate = ''; n.style.opacity = ''; n.style.visibility = ''; });
      syncBounds(); light(); mark(to);
      return;
    }

    const nr = nav.getBoundingClientRect();
    const newPaneW = nav.offsetWidth;
    const newYelL = me.offsetLeft;
    const newYelW = me.offsetWidth;
    budW = Math.max(40, me.offsetHeight || 44);
    if (!me.classList.contains('dt-bud') && newYelW > budW + 10) meOpenW = newYelW;

    // preserve live screen positions inside the new nav coordinate frame
    paneL.x = livePaneL - nr.left; paneL.to = 0;
    paneW.x = livePaneW > 0 ? livePaneW : newPaneW; paneW.to = newPaneW;
    yelL.x = liveYelL - nr.left; yelL.to = newYelL;
    yelW.x = liveYelW > 0 ? liveYelW : newYelW; yelW.to = newYelW;

    // keep label strictly clear of `work` when closing, fade out quickly before pill shrinks
    movers.clear();
    all.forEach((n) => {
      const a = was.get(n), out = n.classList.contains('dt-gone');
      const host = n.parentElement?.closest('.me, .seg');
      const hostDx = host && host !== n ? (movers.get(host)?.x || 0) : 0;
      let dx = a.x - restLeft(n) - hostDx;
      if (out) {
        if (!a.gone || a.o > 0.02) {
          movers.set(n, { x: n === lb ? 0 : dx, v: 0, to: n === lb ? 0 : dx, o0: a.o, age: 0, dir: -1, delay: 0, gone: true });
        }
        return;
      }
      if (a.gone && a.o < 0.02) {
        const src = from?.(n);
        dx = src ? (was.get(src).x + src.offsetWidth / 2 - restLeft(n) - n.offsetWidth / 2) * 0.35 : 0;
      }
      movers.set(n, { x: dx, v: 0, to: 0, o0: a.gone ? 0 : a.o, age: 0, dir: a.gone || a.o < 0.98 ? 1 : 0, delay: a.o > 0.05 ? 0 : IN_DELAY, gone: false });
    });

    light();
    mark(to);
    raf = requestAnimationFrame(frame);
  }

  const ro = new ResizeObserver(() => {
    if (raf) return;
    syncBounds();
    if (under) { dotS.x = dotS.to = dotTarget(under); applyDot(dotS.to); }
  });
  ro.observe(nav); offs.push(() => ro.disconnect());
  syncBounds();

  return {
    nav, me, lb, more, work, arr, add, wrap, on, gone, flip, mark,
    reduced: () => reduced.matches,
    off: (f) => offs.push(f),
    recenterDot() { if (under && !raf) { dotS.x = dotS.to = dotTarget(under); applyDot(dotS.to); } },
    destroy() {
      cancelAnimationFrame(raf); raf = 0;
      clearInline();
      offs.forEach((f) => f());
      nav.querySelectorAll('.dt-gone, .dt-bud, .dt-at').forEach((n) => n.classList.remove('dt-gone', 'dt-bud', 'dt-at'));
      texts.forEach(([w, t]) => { if (w.isConnected) w.replaceWith(t); });
      added.forEach((n) => n.remove());
      nav.querySelectorAll('.dt-more').forEach((n) => n.remove());
    },
  };
}

// single source of truth for where the reader is, `html.at-work`, and `aria-current="location"`.
// caches section/project/footer document offsets on resize so scroll frames perform zero layout reads or DOM queries
export function whereabouts(k, say) {
  const sec = document.getElementById('projects'), foot = document.querySelector('footer.foot'), root = document.documentElement;
  let at, raf = 0, hold = null;
  let secTop = 0, footTop = Infinity, maxY = 0, ih = innerHeight;
  let pts = [];
  const el = (id) => [...sec.querySelectorAll(`[id="work-${id}"]`)].pop();
  const measure = () => {
    const sy = scrollY;
    ih = innerHeight;
    secTop = sec.getBoundingClientRect().top + sy;
    footTop = foot ? foot.getBoundingClientRect().top + sy : Infinity;
    maxY = root.scrollHeight - ih;
    pts = [];
    for (const [id] of NAMES) {
      const n = el(id);
      if (n) pts.push([id, n.getBoundingClientRect().top + sy]);
    }
    read();
  };
  const read = () => {
    raf = 0;
    const sy = scrollY, mid = sy + ih * 0.5;
    let v = null;
    if (secTop < mid) {
      v = 'projects';
      if (footTop < sy + ih * 0.72 || sy > maxY - 8) v = 'end';
      else for (let i = 0; i < pts.length; i++) if (pts[i][1] < mid) v = pts[i][0];
    }
    if (hold) v = hold;
    if (v !== at) {
      at = v;
      const inWork = !!(v && v !== 'end');
      root.classList.toggle('at-work', inWork);
      if (inWork) k.work.setAttribute('aria-current', 'location');
      else k.work.removeAttribute('aria-current');
      say(v);
    }
  };
  const later = () => { raf ||= requestAnimationFrame(read); };
  k.on(window, 'scroll', later, { passive: true });
  k.on(window, 'resize', measure, { passive: true });
  k.off(() => cancelAnimationFrame(raf));
  const ro = new ResizeObserver(measure);
  ro.observe(document.body);
  k.off(() => ro.disconnect());
  const free = () => { hold = null; later(); };
  k.on(window, 'scrollend', free); k.on(window, 'wheel', free, { passive: true }); k.on(window, 'touchmove', free, { passive: true });
  measure();
  return {
    go(id) {
      const n = el(id);
      if (!n) return k.work.click();
      hold = id; later();
      const top = n.getBoundingClientRect().top + scrollY - (n.offsetHeight > 4 ? Math.min(48, innerHeight * 0.05) : -2);
      if (Math.abs(top - scrollY) < 2) return free();
      scrollTo({ top, behavior: k.reduced() ? 'auto' : 'smooth' });
    },
    get at() { return at; },
  };
}

export function onTuck(k, f) {
  const root = document.documentElement;
  let t = root.classList.contains('tuck');
  const mo = new MutationObserver(() => { const v = root.classList.contains('tuck'); if (v !== t) { t = v; f(); } });
  mo.observe(root, { attributes: true, attributeFilter: ['class'] });
  k.off(() => mo.disconnect());
  return () => t;
}
