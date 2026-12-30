// both docks use it (the home's .nav and the reading pages' .rdock).
// at the foot of the page the bar changes ends, once. it closes to the face, rides up with a few pixels after it,
// and opens cleanly once it lands at the top. mid-flight reversals keep the bud closed until landing.
const GO = 640, HOME = 540, OPEN = 0.78, MOVE = 'cubic-bezier(.7, 0, .16, 1)';

export function rise(nav) {
  const root = document.documentElement, foot = document.querySelector('footer.foot'), still = matchMedia('(prefers-reduced-motion: reduce)');
  if (!foot) return;
  root.classList.add('dk-rise');
  document.head.insertAdjacentHTML('beforeend', `<style>
html.dt.dk-rise .nav { translate: -50% var(--dk-y, 0px); transition: translate ${HOME}ms ${MOVE}; will-change: translate; }
html.dk-rise .rdock.rdock { translate: -50% var(--dk-y, 0px); transition: translate ${HOME}ms ${MOVE}, opacity 260ms cubic-bezier(.23, 1, .32, 1), scale 420ms cubic-bezier(.23, 1, .32, 1); }
html.dk-rise.rd-quiet .rdock.rdock { transition: translate ${HOME}ms ${MOVE}, opacity 640ms cubic-bezier(.45, 0, .2, 1), scale 640ms cubic-bezier(.45, 0, .2, 1); }
html.dk-rise.dk-up .rdock.rdock { transition-duration: ${GO}ms, 260ms, 420ms; }
html.dt.dk-free .nav { animation: none; opacity: 1; }
html.dt.dk-rise.dk-up .nav { transition-duration: ${GO}ms; }
html.dk-rise.dk-up body::after { opacity: 0 !important; }
.dk-tail { position: fixed; z-index: 49; left: 50%; bottom: calc(var(--dock-f, max(22px, calc(env(safe-area-inset-bottom) + 12px))) + 26px - var(--s) / 2); width: var(--s); height: var(--s); margin-left: calc(var(--s) / -2 + var(--x)); background: #ffd84d; pointer-events: none; opacity: 0; translate: 0 var(--dk-y, 0px); transition: translate ${HOME}ms ${MOVE} var(--d), opacity 160ms ease-out; }
html.dk-up .dk-tail { transition-duration: ${GO}ms, 160ms; } html.dk-fly .dk-tail { opacity: 1; }
@media (prefers-reduced-motion: reduce) { html.dt.dk-rise .nav { transition: opacity 150ms ease-out; } html.dt.dk-swap .nav { opacity: 0; } .dk-tail { display: none; } html.dk-rise .rdock.rdock { transition: opacity 150ms ease-out; } html.dk-swap .rdock.rdock { opacity: 0; } }
</style>`);
  const tails = [[10, 0, 45], [8, 5, 85], [6, -4, 125]].map(([s, x, d]) => { const n = document.createElement('i'); n.className = 'dk-tail'; n.setAttribute('aria-hidden', 'true'); n.style.cssText = `--s:${s}px;--x:${x}px;--d:${d}ms`; return n; });
  document.body.append(...tails);

  let UP = Infinity, DOWN = 40, far = 0, up = false, flying = false, t = 0, raf = 0, was = '';
  const tell = () => nav.dispatchEvent(new Event('dock:fly'));
  // on the pieces that move, not on <html>: a variable up there restyles the whole page, mid-scroll
  let set = '0px';
  const applyY = () => { const y = up ? `${-far}px` : '0px'; if (y === set) return; set = y; for (const n of [nav, ...tails]) n.style.setProperty('--dk-y', y); };

  const turn = (v) => {
    if (v === up) return;
    up = v;
    clearTimeout(t);
    if (!root.classList.contains('dk-free')) { root.classList.add('dk-free'); void nav.offsetWidth; }
    if (still.matches) {
      root.classList.add('dk-swap');
      t = setTimeout(() => { root.classList.toggle('dk-up', v); applyY(); tell(); root.classList.remove('dk-swap'); }, 150);
      return;
    }
    const wasFlying = flying;
    flying = true;
    root.classList.add('dk-fly');
    root.classList.toggle('dk-up', v);
    if (!wasFlying) tell();
    applyY();
    t = setTimeout(() => { flying = false; root.classList.remove('dk-fly'); tell(); }, (v ? GO : HOME) * OPEN);
  };

  const read = () => {
    raf = 0;
    if (!up && scrollY >= UP) turn(true);
    else if (up && scrollY < DOWN) turn(false);
  };

  const lay = () => {
    const k = `${root.scrollHeight} ${innerHeight} ${innerWidth}`;
    if (k === was) return;
    was = k;
    const base = parseFloat(getComputedStyle(nav).bottom) || 22;
    far = Math.round(innerHeight - base - nav.offsetHeight - Math.max(14, base - 8));
    UP = Math.min(foot.getBoundingClientRect().top + scrollY - innerHeight * 0.6, root.scrollHeight - innerHeight - 60);
    if (UP < 100) UP = Infinity;
    DOWN = Math.max(40, UP - Math.max(140, innerHeight * 0.2));
    // while it's at the bottom there's nothing to place. at the top it moves to its new height without a glide, by hand on
    // the pieces that move: this runs every time the page grows, and a class on <html> would restyle all of it
    if (up && !flying) {
      const all = [nav, ...tails];
      all.forEach((n) => { n.style.transition = 'none'; });
      applyY();
      void nav.offsetWidth;
      all.forEach((n) => { n.style.transition = ''; });
    } else if (up) applyY();
    read();
  };

  new ResizeObserver(lay).observe(document.body);
  addEventListener('resize', lay, { passive: true });
  addEventListener('scroll', () => { raf ||= requestAnimationFrame(read); }, { passive: true });
  lay();
}
