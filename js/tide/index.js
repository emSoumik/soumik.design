// PROTOTYPE · the move from the garden to the projects: a take per module, each owning both the transition and how the
// projects section comes in. h ships (css scroll-driven animations on the page's own scroll, no hold, desktop and phone
// tuned apart); d (rise: the
// hero's lines give way to the headline on the same rows) and e (card: the seam unpicks and a title card stands on the
// clean page) stay to compare. all three build on kit.js: a poster of the opener's own label and headline, set big,
// carried to the real ones and handed off to them at 0px.
// production plays PICK; dev: ?tide=d|e|h. a take is lazy (its own chunk, with gsap), mounted on idle or as you head down.
//
// the contract, for every take (js/tide/<k>.js):
//   export default function mount(ctx) -> { destroy(), to()? } (may be async). to(): the take's own way down to the
//   projects for the dock's press (return true when it handled it); without it the press is a plain smooth scroll
//   ctx = { work, hero, seam, root, reduced, night(): bool, onTheme(fn), whenWork(): Promise<work> }
//   - work is #projects; its markup (.wk-open with .wk-label and .wk-h2, then article.wk-p ...) is built by
//     js/work/work.js when it mounts, so wait on whenWork() before touching it.
//   - add root class 'tide-own' to switch off work.js's own scroll reveal (.wk-armed [data-wk-r]), then reveal it yourself.
//   - add root class 'tide-hero' to switch off index.astro's scroll-driven hero fade (.hero > .ui, #garden) if the take
//     moves the hero itself.
//   - reduced motion: no transition; content plainly visible.
//   - never write styles on every scroll event: drive everything from css scroll-driven animations, gsap ScrollTrigger
//     (scrub) or rAF.
//   - optional: dispatch 'tide:rest' on work before measuring, then 'tide:landed' / 'tide:ship' / 'tide:left' as the
//     poster hands the heading over, crosses the scroll trigger, and takes it back (js/work/ship.js).
export const PICK = 'h';

export const TAKES = {
  h: ['page', () => import('./h.js')],
  ...(import.meta.env.DEV ? {
    d: ['rise', () => import('./d.js')],
    e: ['card', () => import('./e.js')],
  } : {}),
};
// the other session's sheet (js/sheet.js, mountSheet), when it's there; a glob so a missing file doesn't break the build
const SHEET = import.meta.glob('../sheet.js');
if (SHEET['../sheet.js']) TAKES.g = ['sheet', () => SHEET['../sheet.js']().then(m => ({ default: ctx => m.mountSheet({ work: ctx.work, hero: ctx.hero, reduced: ctx.reduced }) }))];

const CSS = `
:root.tide-own .wk-armed [data-wk-r],
:root.tide-open .wk-armed .wk-open [data-wk-r] { opacity: 1; transform: none; transition: none; }
@supports (animation-timeline: view()) { :root.tide-hero .hero > .ui, :root.tide-hero #garden { animation: none; } }
`;

export function mountTide({ work, reduced, ready }) {
  const root = document.documentElement;
  const q = new URLSearchParams(location.search).get('tide');
  const key = import.meta.env.DEV && TAKES[q] ? q : PICK;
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
    work, root, reduced,
    hero: document.querySelector('.hero'), seam: document.querySelector('.seam'),
    night: () => root.dataset.theme === 'dark',
    onTheme: fn => new MutationObserver(() => fn(root.dataset.theme === 'dark')).observe(root, { attributes: true, attributeFilter: ['data-theme'] }),
    whenWork,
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
    TAKES[key][1]().then(async m => { await clearOf(); return m.default(ctx); }).then(h => { live = h; }).catch(e => { started = false; console.warn('tide unavailable', e); });
  };
  if (scrollY > 24 || location.hash === '#projects') go();

  return { start: go, to: () => { go(); return live?.to ? live.to() !== false : false; } };
}
