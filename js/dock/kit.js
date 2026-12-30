// what the dock's move is made of. the bar's layout changes at once and the move is played back over it (flip): the stops travel on
// translate, the white and the yellow on clip-path, all on one curve, so an edge and the word beside it never part.
// a change that lands mid-move starts from what's on screen, so it can be turned round at any point
const EASE = 'cubic-bezier(.32, .72, 0, 1)', MS = 420, OUT = 90;
const WIDE = 600; // how far the plates reach past their box, so a shape can start wider than it ends
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const NAMES = [['whyclub', 'whyclub'], ['vayu', 'vayu'], ['fontpreview', 'font preview']];

export const css = `
html.dt .nav { clip-path: none; transform: none; gap: 2px; -webkit-backdrop-filter: none; backdrop-filter: none; transition: none; }
html.dt .nav::before, html.dt .nav .me::before, html.dt .nav .rd-dot { display: none; }
html.dt .nav .more { display: contents; }
html.dt .nav .lb { opacity: 1; transition: none; }
/* the white: a hairline a pixel wider than the paper, and one lift under both. opaque, so nothing reads through the words */
.dt-pane { position: absolute; inset: 0; z-index: -1; pointer-events: none; filter: drop-shadow(0 1px 1.5px rgba(31, 29, 27, .1)) drop-shadow(0 9px 12px rgba(31, 29, 27, .13)); transition: opacity .2s var(--ease) .08s; }
.dt-pane i { position: absolute; inset: 0 -${WIDE}px; clip-path: inset(0px ${WIDE}px 0px ${WIDE}px round 99px); }
.dt-pane i:first-child { inset: -1px -${WIDE + 1}px; background: #dedddc; }
.dt-pane i:last-child { background: #fff; }
.dt-y { position: absolute; inset: 0 -${WIDE}px; z-index: -1; pointer-events: none; background: #ffd84d; clip-path: inset(0px ${WIDE}px 0px ${WIDE}px round 99px); transition: opacity .3s var(--ease), background-color .3s var(--ease); }
/* out of the bar: no room, no tab stop, but still where it was while it fades */
html.dt .nav .dt-gone { position: absolute; visibility: hidden; opacity: 0; pointer-events: none; }
html.dt .nav .me.dt-bud { padding: 0 5px; }
.dt-w { position: relative; display: inline-block; }
.dt-old { position: absolute; left: 0; top: 0; }
.dt-dot { position: absolute; left: -2px; bottom: 10px; width: 4px; height: 4px; background: var(--ink); opacity: 0; pointer-events: none; transition: opacity .16s var(--ease); }
.dt-dot.on { opacity: 1; transition-delay: .14s; }
.dt-more { width: 13px; height: 3px; margin-left: 9px; fill: currentColor; shape-rendering: crispEdges; }
/* ink is for the stop you're on or pointing at, so it always agrees with the square */
html.dt .nav .seg:not(.lit, .dt-at, :focus-visible) { color: var(--ink-2); }
html.dt .nav .seg.dt-at { color: var(--ink); }
/* quiet at the top, and only the bud while you garden, as the dock that ships */
html.dt.tuck .dt-pane { opacity: 0; transition: opacity .09s ease-out; }
html.dt:not(.moved):not(.open):not(.tuck) :is(.dt-pane, .dt-y) { opacity: 0; }
html.dt[data-theme="dark"] .dt-pane { filter: drop-shadow(0 9px 12px rgba(0, 0, 0, .6)); }
html.dt[data-theme="dark"] .dt-pane i:first-child { background: #333230; }
html.dt[data-theme="dark"] .dt-pane i:last-child { background: #0d0e12; }
html.dt[data-theme="dark"]:not(.moved):not(.open):not(.tuck) .dt-pane { opacity: .88; }
@media (hover: hover) and (pointer: fine) {
  html.dt .nav .me:hover .dt-y { background: #ffcc1f; opacity: 1; }
}
@media (max-width: 640px) { html.dt .nav .me { padding-left: 5px; } .dt-dot { bottom: 10px; } }
@media (prefers-reduced-motion: reduce) { .dt-pane, .dt-y, .dt-dot { transition: opacity .15s; } }
`;

const make = (tag, cls, html = '') => { const n = document.createElement(tag); n.className = cls; n.innerHTML = html; n.setAttribute('aria-hidden', 'true'); return n; };
export const DOTS = '<svg class="dt-more" viewBox="0 0 13 3" aria-hidden="true"><path d="M0 0h3v3H0zM5 0h3v3H5zM10 0h3v3h-3z"/></svg>';

export function kit(nav) {
  const me = nav.querySelector('.me'), lb = me.querySelector('.lb'), more = nav.querySelector('.more');
  const work = nav.querySelector('[data-work]'), arr = work.querySelector('.arr');
  const pane = make('i', 'dt-pane', '<i></i><i></i>'), yellow = make('i', 'dt-y'), dot = make('i', 'dt-dot');
  nav.prepend(pane); nav.append(dot); me.prepend(yellow);
  // every word gets a box of its own, so the square can sit under the word and not under the word and its arrow
  const texts = [];
  const wrap = (seg) => { const t = seg.firstChild, w = document.createElement('span'); w.className = 'dt-w'; t.before(w); w.append(t); texts.push([w, t]); return w; };
  more.querySelectorAll('.seg').forEach(wrap);

  const added = [pane, yellow, dot], offs = [];
  const add = (node, before) => { more.insertBefore(node, before || null); added.push(node); return node; };
  const on = (t, type, f, o) => { t.addEventListener(type, f, o); offs.push(() => t.removeEventListener(type, f, o)); };

  let live = [], under = null, dotX = 0;
  const run = (n, frames, o) => { const a = n.animate(frames, { easing: EASE, duration: MS, fill: 'backwards', ...o }); live.push(a); return a; };
  const left = (n) => { const r = n.getBoundingClientRect(); return r.left + r.width / 2 - (n.offsetWidth ?? r.width) / 2; }; // a pressed stop is a little smaller than its box
  // where a plate's shape really is right now, in the middle of a move too
  const edges = (n) => {
    const r = n.getBoundingClientRect(), v = getComputedStyle(n).clipPath.match(/inset\(([^)]*?)(?: round|\))/)[1].split(' ').map(parseFloat);
    const R = v[1] ?? v[0], L = v[3] ?? R;
    return [r.left + L, r.right - R];
  };
  const items = () => [me, ...more.querySelectorAll('.seg'), lb, ...work.querySelectorAll('.arr, .dt-more')];
  const gone = (n, v) => n.classList.toggle('dt-gone', v);
  const spot = (seg) => { const w = seg.querySelector('.dt-w'), r = w.getBoundingClientRect(); return r.left + r.width / 2 - nav.getBoundingClientRect().left; };

  // change() edits the layout; to is the stop the square belongs under; from(el) is a stop a newcomer grows out of
  function flip(change, { to = under, from } = {}) {
    const all = items();
    const was = new Map(all.map((n) => [n, { x: left(n), o: n.classList.contains('dt-gone') && !+getComputedStyle(n).opacity ? 0 : +getComputedStyle(n).opacity, gone: n.classList.contains('dt-gone') }]));
    const p0 = edges(pane.lastChild), y0 = edges(yellow), d0 = dot.getBoundingClientRect().left;
    live.forEach((a) => a.cancel()); live = [];
    change();
    // everything is measured at rest before anything starts moving
    const rest = new Map(all.map((n) => [n, left(n)])), p1 = edges(pane.lastChild), y1 = edges(yellow);
    const still = reduced.matches, moved = new Map();
    all.forEach((n) => {
      const a = was.get(n), out = n.classList.contains('dt-gone'), host = moved.get(n.parentElement.closest('.me, .seg')) || 0;
      let dx = a.x - rest.get(n) - host;
      if (out) {
        if (!a.gone || a.o > .02) run(n, [{ opacity: a.o, visibility: 'visible', translate: `${dx}px` }, { opacity: 0, visibility: 'visible', translate: `${dx}px` }], { duration: OUT, easing: 'ease-out' });
        return;
      }
      if (a.gone && a.o < .02) { const src = from?.(n); dx = src ? was.get(src).x + src.offsetWidth / 2 - rest.get(n) - n.offsetWidth / 2 : 0; if (src) dx *= .35; }
      moved.set(n, still ? 0 : dx);
      if (!still && Math.abs(dx) > .3) run(n, [{ translate: `${dx}px` }, { translate: '0px' }]);
      if (a.gone || a.o < .98) run(n, [{ opacity: a.o }, { opacity: 1 }], { duration: 200, delay: still || a.o > .02 ? 0 : 110, easing: 'ease-out' });
    });
    if (!still) {
      const shape = (n, [l, r], [L, R], dx = 0) => {
        if (Math.abs(l - L) + Math.abs(r - R) < .5 && !dx) return;
        run(n, [{ clipPath: `inset(0px ${WIDE + R - r + dx}px 0px ${WIDE + l - L - dx}px round 99px)` }, { clipPath: `inset(0px ${WIDE}px 0px ${WIDE}px round 99px)` }]);
      };
      [...pane.children].forEach((n) => shape(n, p0, p1)); // the hairline keeps its pixel all the way round
      shape(yellow, y0, y1, moved.get(me));
    }
    light();
    mark(to, d0);
  }
  // the highlight (dock.js) is cut to a stop of the old layout: cut it again, and let it come up once that stop has arrived
  const hl = nav.querySelector('.dk-hl');
  function light() {
    const s = nav.querySelector('.lit');
    run(hl, [{ opacity: 0, offset: 0 }], { duration: 160, delay: reduced.matches ? 0 : 240, easing: 'ease-out' });
    if (!s) return;
    if (s.classList.contains('dt-gone')) { s.classList.remove('lit'); hl.classList.remove('on', 'down'); return; }
    const l = s.offsetLeft, t = s.offsetTop;
    hl.style.transitionProperty = 'opacity';
    hl.style.clipPath = `inset(${t}px ${nav.clientWidth - l - s.offsetWidth}px ${nav.clientHeight - t - s.offsetHeight}px ${l}px round 99px)`;
    void hl.offsetWidth; hl.style.transitionProperty = '';
  }

  // the square: it slides between stops, and only fades where there was none before
  function mark(seg, from = dot.getBoundingClientRect().left) {
    const had = under && dot.classList.contains('on');
    under?.classList.remove('dt-at'); seg?.classList.add('dt-at');
    under = seg;
    dot.classList.toggle('on', !!seg);
    if (!seg) { // it fades where it stood, though the bar has changed width under it
      if (had) { dotX += from - dot.getBoundingClientRect().left; dot.style.translate = `${dotX}px`; }
      return;
    }
    // measured against the stop at rest: what's still travelling is taken off again
    const t = getComputedStyle(seg).translate, go = t === 'none' ? 0 : parseFloat(t);
    dotX = Math.round((spot(seg) - go) * 2) / 2;
    dot.getAnimations().forEach((a) => { if (!(a instanceof CSSTransition)) a.cancel(); });
    dot.style.translate = `${dotX}px`;
    const dx = from - dot.getBoundingClientRect().left;
    if (had && !reduced.matches && Math.abs(dx) > .3) run(dot, [{ translate: `${dotX + dx}px` }, { translate: `${dotX}px` }]);
  }
  // fonts and breakpoints change the words' widths without a move of ours
  const ro = new ResizeObserver(() => { if (under && !live.some((a) => a.playState === 'running')) mark(under); });
  ro.observe(nav); offs.push(() => ro.disconnect());

  return {
    nav, me, lb, more, work, arr, add, wrap, on, gone, flip, mark, run,
    reduced: () => reduced.matches,
    off: (f) => offs.push(f),
    destroy() {
      live.forEach((a) => a.cancel());
      offs.forEach((f) => f());
      nav.querySelectorAll('.dt-gone, .dt-bud, .dt-at').forEach((n) => n.classList.remove('dt-gone', 'dt-bud', 'dt-at'));
      texts.forEach(([w, t]) => { if (w.isConnected) w.replaceWith(t); });
      added.forEach((n) => n.remove());
      nav.querySelectorAll('.dt-more').forEach((n) => n.remove());
    },
  };
}

// where the reader is: null in the garden, 'end' at the foot of the page, else a project (the last one whose top has passed the
// middle), or 'projects' over the section's opening. says so only when it changes
export function whereabouts(k, say) {
  const sec = document.getElementById('projects'), foot = document.querySelector('.foot'), root = document.documentElement;
  let at, raf = 0, hold = null;
  const el = (id) => [...sec.querySelectorAll(`[id="work-${id}"]`)].pop();
  const read = () => {
    raf = 0;
    const mid = innerHeight * .5;
    let v = null;
    if (sec.getBoundingClientRect().top < mid) {
      v = 'projects';
      if ((foot && foot.getBoundingClientRect().top < innerHeight * .72) || scrollY + innerHeight > root.scrollHeight - 8) v = 'end'; // a tall screen never lifts a short footer that far
      else for (const [id] of NAMES) { const n = el(id); if (n && n.getBoundingClientRect().top < mid) v = id; }
    }
    if (hold) v = hold;
    if (v !== at) say(at = v);
  };
  const later = () => { raf ||= requestAnimationFrame(read); };
  k.on(window, 'scroll', later, { passive: true }); k.on(window, 'resize', later);
  k.off(() => cancelAnimationFrame(raf));
  // the section mounts late and the garden's classes say when it's tucked
  const mo = new MutationObserver(later); mo.observe(root, { attributes: true, attributeFilter: ['class'] });
  k.off(() => mo.disconnect());
  const free = () => { hold = null; later(); };
  k.on(window, 'scrollend', free); k.on(window, 'wheel', free, { passive: true }); k.on(window, 'touchmove', free, { passive: true });
  read();
  return {
    // a press names the place at once; the page catches up, and the names in between aren't called out on the way
    go(id) {
      const n = el(id);
      if (!n) return k.work.click();
      hold = id; later();
      const top = n.getBoundingClientRect().top + scrollY - (n.offsetHeight > 4 ? Math.min(48, innerHeight * .05) : -2);
      if (Math.abs(top - scrollY) < 2) return free();
      scrollTo({ top, behavior: k.reduced() ? 'auto' : 'smooth' });
    },
    get at() { return at; },
  };
}

// runs f when the garden tucks or opens the dock
export function onTuck(k, f) {
  const root = document.documentElement;
  let t = root.classList.contains('tuck');
  const mo = new MutationObserver(() => { const v = root.classList.contains('tuck'); if (v !== t) { t = v; f(); } });
  mo.observe(root, { attributes: true, attributeFilter: ['class'] });
  k.off(() => mo.disconnect());
  return () => t;
}
