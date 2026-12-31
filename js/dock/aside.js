// the home dock at the foot of the page: the footer's ways out take its seat, so it steps down out of view, and steps
// back as soon as you scroll up off them. one short move, no travel across the screen. (the reading pages' dock stays
// put there: their footer leaves room under itself)
// the night garden sends it away the same way, from the first thing planted: the meadow is the page then. it comes back
// for a mouse near the foot of the screen, a scroll, the keyboard, or the day
export function stepAside(nav) {
  const root = document.documentElement, foot = document.querySelector('footer.foot');
  if (!foot) return;
  root.classList.add('dk-aside');
  // leaving is quicker than coming back. the keyboard brings it back wherever you are
  document.head.insertAdjacentHTML('beforeend', `<style>
html.dt.dk-aside .nav { transition: translate .46s cubic-bezier(.22, 1, .36, 1), opacity .16s ease; }
html.dt.dk-aside .nav.dk-free { animation: none; opacity: 1; }
html.dt.dk-aside .nav.dk-away:not(:has(:focus-visible)) { translate: -50% calc(100% + var(--dock-f) + 6px); opacity: 0; pointer-events: none; transition: translate .36s cubic-bezier(.5, 0, .75, .4), opacity .2s ease .14s; }
@media (prefers-reduced-motion: reduce) { html.dt.dk-aside .nav { transition: opacity .15s ease-out !important; } html.dt.dk-aside .nav.dk-away:not(:has(:focus-visible)) { translate: -50% 0; } }
</style>`);

  let at = Infinity, away = false, raf = 0, was = '', playing = false, near = false;
  // the classes go on the dock, not <html>: one up there restyles the whole page, mid-scroll
  const read = () => {
    raf = 0;
    // the gap between leaving and returning keeps it from flickering on the line
    const next = scrollY >= at - (away ? 80 : 0) || playing && !near && scrollY < 24 && !root.classList.contains('open');
    if (next === away) return;
    away = !away;
    if (!nav.classList.contains('dk-free')) {
      nav.classList.add('dk-free');
      requestAnimationFrame(() => nav.classList.toggle('dk-away', away));
      return;
    }
    nav.classList.toggle('dk-away', away);
  };
  const lay = () => {
    const k = `${root.scrollHeight} ${innerHeight}`;
    if (k === was) return;
    was = k;
    at = Math.min(foot.getBoundingClientRect().top + scrollY - innerHeight * 0.6, root.scrollHeight - innerHeight - 60);
    if (at < 100) at = Infinity;
    read();
  };

  new ResizeObserver(lay).observe(document.body);
  addEventListener('resize', lay, { passive: true });
  addEventListener('scroll', () => { raf ||= requestAnimationFrame(read); }, { passive: true });
  addEventListener('night:play', e => { playing = e.detail; read(); });
  addEventListener('pointermove', e => {
    if (!playing || e.pointerType === 'touch') return;
    // the same gap here: it comes at 110px from the foot and leaves past 150
    const n = e.clientY > innerHeight - (near ? 150 : 110);
    if (n !== near) { near = n; read(); }
  }, { passive: true });
  lay();
}
