// the opener's second clause: "then built." turns to "then shipped." once the heading has landed — racing a short
// readability dwell timer against a further scroll threshold (tuned separately for desktop and mobile), whichever
// acts first. only the real h2's em is ever morphed (never the tide's poster).
// ship(section, h2) -> destroy()
const BUILT = 'then built.', SHIPPED = 'then shipped.';
const DESK = '(min-width: 900px) and (min-height: 560px)';
const TUNE = {
  desk: { dwell: 1400, margin: '0px 0px -55% 0px' },
  phone: { dwell: 1200, margin: '0px 0px -48% 0px' },
};
const load = () => Promise.all([import('torph'), import('torph/plugins/mask')]);

export function ship(section, h2) {
  const em = h2.querySelector('em');
  if (!em) return () => {};
  // the tide measures and clones the copy it lands on; this keeps its rebuild check off the morph's own changes
  h2.dataset.text = h2.textContent;
  const mq = matchMedia(DESK);
  const tune = () => mq.matches ? TUNE.desk : TUNE.phone;
  let tm = null, timer = 0, dead = false, gen = 0, done = false, scrollWon = false;

  // cached once off-scroll after fonts settle so mid-scroll morphs never force synchronous layout
  let fitOk = null, lastW = innerWidth;
  const measureFits = () => {
    if (dead || !h2.isConnected) return true;
    const w = h2.offsetWidth;
    if (!w) return true;
    const c = h2.cloneNode(true);
    c.removeAttribute('style');
    c.style.cssText = `position:absolute;left:0;top:0;width:${w}px;visibility:hidden;pointer-events:none;opacity:0;animation:none`;
    c.querySelector('em').textContent = SHIPPED;
    h2.parentElement.append(c);
    fitOk = c.offsetHeight <= h2.offsetHeight + 1;
    c.remove();
    lastW = innerWidth;
    return fitOk;
  };
  const fits = () => (fitOk !== null && innerWidth === lastW ? fitOk : measureFits());
  const warmFits = () => {
    if (dead || fitOk !== null) return;
    if ('requestIdleCallback' in window) requestIdleCallback(measureFits, { timeout: 2000 });
    else setTimeout(measureFits, 200);
  };
  document.fonts?.ready.then(warmFits);
  const onResize = () => { if (innerWidth !== lastW) fitOk = null; };
  addEventListener('resize', onResize, { passive: true });
  const clear = () => { clearTimeout(timer); timer = 0; };
  let viewIO = null, scrollIO = null;
  const offFallback = () => { viewIO?.disconnect(); scrollIO?.disconnect(); viewIO = scrollIO = null; };

  const run = async () => {
    if (dead || done) return;
    done = true; clear(); offFallback();
    if (!fits()) return;
    const g = ++gen;
    const [{ TextMorph }, { mask }] = await load();
    if (dead || g !== gen) return;
    if (!tm) {
      tm = new TextMorph({
        element: em, duration: 760, ease: 'cubic-bezier(.22, 1, .36, 1)',
        plugins: [mask({ letters: true, stagger: .035, from: 'below', clear: .3, tilt: 0 })],
      });
      tm.update(em.textContent);
    }
    tm.update(SHIPPED);
  };
  const schedule = (ms) => {
    if (dead || done) return;
    clear();
    if (ms <= 0) { run(); return; }
    timer = setTimeout(run, ms);
  };

  // once landed, preload torph and start the readability timer; tide:ship wins if scrolled past first
  const landed = () => {
    if (dead || done || scrollWon) return;
    load().catch(() => {});
    if (!timer) schedule(tune().dwell);
  };
  const onShip = (e) => {
    if (dead || done) return;
    scrollWon = true;
    schedule(e.detail?.initial ? 240 : 0);
  };
  // the real heading is hidden again (the poster has it), so it goes back at once, unseen; and before the tide measures
  // (a fresh morph each landing: torph takes the update after an instant swap as a first render, and wouldn't move)
  const rest = () => {
    clear(); gen++; done = false; scrollWon = false;
    tm?.destroy(); tm = null;
    em.textContent = BUILT;
  };
  const left = rest;

  section.addEventListener('tide:landed', landed);
  section.addEventListener('tide:ship', onShip);
  section.addEventListener('tide:left', left);
  section.addEventListener('tide:rest', rest);

  // no tide (firefox, safari <26, reduced motion): race dwell once in view vs desktop/mobile scroll line
  const ownsOpen = () => document.documentElement.classList.contains('tide-own') || document.documentElement.classList.contains('tide-open');
  const armFallback = () => {
    offFallback();
    if (dead || done || !('IntersectionObserver' in window)) return;
    viewIO = new IntersectionObserver(es => {
      if (ownsOpen()) return;
      if (es[es.length - 1].isIntersecting) landed();
      else if (!scrollWon) clear();
    }, { threshold: 1, rootMargin: '0px 0px -8% 0px' });
    let init = true;
    scrollIO = new IntersectionObserver(es => {
      const initial = init;
      init = false;
      if (ownsOpen()) return;
      const e = es[es.length - 1];
      if (e.isIntersecting || (e.rootBounds && e.boundingClientRect.top < e.rootBounds.bottom)) {
        offFallback();
        scrollWon = true;
        schedule(initial ? 240 : 0);
      }
    }, { threshold: 0, rootMargin: tune().margin });
    viewIO.observe(h2);
    scrollIO.observe(h2);
  };
  armFallback();
  const onMode = () => { if (!ownsOpen()) armFallback(); };
  mq.addEventListener?.('change', onMode);

  return () => {
    dead = true; clear(); offFallback(); tm?.destroy();
    removeEventListener('resize', onResize);
    mq.removeEventListener?.('change', onMode);
    section.removeEventListener('tide:landed', landed);
    section.removeEventListener('tide:ship', onShip);
    section.removeEventListener('tide:left', left);
    section.removeEventListener('tide:rest', rest);
  };
}
