// the move from the garden to the projects: the transition and how the projects section comes in, as one (h.js on
// native.js: css scroll-driven animations on the page's own scroll, no hold, desktop and phone tuned apart). its own
// chunk, mounted on idle or as you head down.
//
// the contract:
//   mount(ctx) -> { destroy(), to() }. to(): the way down to the projects for the dock's press (true when it handled
//   it); without it the press is a plain smooth scroll
//   ctx = { work, seam, root, reduced, whenWork(): Promise<work> }
//   - work is #projects; its markup (.wk-open with .wk-label and .wk-h2, then article.wk-p ...) comes alive when
//     js/work/work.js mounts, so wait on whenWork() before touching it.
//   - root class 'tide-own' switches off work.js's own scroll reveal (.wk-armed [data-wk-r]); 'tide-open' only the opener's.
//   - reduced motion: no transition; content plainly visible.
//   - never write styles on every scroll event: css scroll-driven animations only.
//   - dispatches 'tide:rest' on work before measuring, then 'tide:landed' / 'tide:ship' / 'tide:left' as the poster
//     hands the heading over, crosses the scroll trigger, and takes it back (js/work/ship.js).
const CSS = `
:root.tide-own .wk-armed [data-wk-r],
:root.tide-open .wk-armed .wk-open [data-wk-r] { opacity: 1; transform: none; transition: none; }
`;

export function mountTide({ work, reduced, ready }) {
  const root = document.documentElement;
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);

  // the section's html is there from the start (js/work/markup.js), so what's waited for is work.js: it listens to the tide
  const whenWork = () => new Promise(res => {
    const ok = () => work.classList.contains('wk-mounted');
    if (ok()) return res(work);
    ready?.();
    const mo = new MutationObserver(() => { if (ok()) { mo.disconnect(); res(work); } });
    mo.observe(work, { attributes: true, attributeFilter: ['class'] });
  });
  const ctx = {
    work, root, reduced, whenWork,
    seam: document.querySelector('.seam'),
  };
  // main.js starts it while the garden is being played with; heading down starts it at once. on a slow network that can
  // be too late: if the projects are already on screen when it arrives, it waits until you're back up at the garden
  // rather than move what you're reading
  let live = null, started = false;
  const clearOf = () => new Promise(res => {
    if (location.hash === '#projects' || !('IntersectionObserver' in window)) return res();
    const io = new IntersectionObserver(es => { if (!es[es.length - 1].isIntersecting && scrollY < innerHeight) { io.disconnect(); res(); } }, { rootMargin: '0px 0px -12% 0px' });
    io.observe(work);
  });
  const go = () => {
    if (started) return;
    started = true;
    import('./h.js').then(async m => { await clearOf(); return m.default(ctx); }).then(h => { live = h; }).catch(e => { started = false; console.warn('tide unavailable', e); });
  };
  if (scrollY > 24 || location.hash === '#projects') go();

  return { start: go, to: () => { go(); return live?.to ? live.to() !== false : false; } };
}
