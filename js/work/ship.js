// the opener's second clause: "then built." turns to "then shipped." once the heading has landed, racing a short
// readability dwell timer against a further scroll threshold (tuned separately for desktop and mobile), whichever
// acts first. only the real h2's em is ever morphed (never the tide's poster). zero-dependency WAAPI letter-mask swap.
// ship(section, h2) -> destroy()
const BUILT = 'then built.', SHIPPED = 'then shipped.';
const PREFIX = 'then ', OLD_W = 'built.', NEW_W = 'shipped.';
const DESK = '(min-width: 900px) and (min-height: 560px)';
const TUNE = {
  desk: { dwell: 1400, margin: '0px 0px -55% 0px' },
  phone: { dwell: 1200, margin: '0px 0px -48% 0px' },
};
const EASE = 'cubic-bezier(.22, 1, .36, 1)';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function morphWord(em, anims) {
  if (reduced()) { em.textContent = SHIPPED; return; }
  const wrap = document.createElement('span');
  wrap.style.cssText = 'position:relative;display:inline-grid;overflow:clip;vertical-align:bottom;padding:0 .08em .14em;margin:0 -.08em -.14em';
  const makeRow = (word, over) => {
    const row = document.createElement('span');
    row.style.cssText = over ? 'grid-area:1/1;display:inline-flex' : 'grid-area:1/1;display:inline-flex;pointer-events:none';
    const chars = [...word].map((ch) => {
      const s = document.createElement('span');
      s.textContent = ch;
      s.style.display = 'inline-block';
      row.append(s);
      return s;
    });
    return { row, chars };
  };
  const out = makeRow(OLD_W, false), inn = makeRow(NEW_W, true);
  wrap.append(out.row, inn.row);
  em.replaceChildren(PREFIX, wrap);
  const done = [];
  out.chars.forEach((s, i) => {
    const a = s.animate(
      [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-115%)', opacity: 0 }],
      { duration: 420, delay: i * 28, easing: EASE, fill: 'forwards' },
    );
    anims.push(a);
  });
  inn.chars.forEach((s, i) => {
    const a = s.animate(
      [{ transform: 'translateY(115%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
      { duration: 540, delay: 90 + i * 32, easing: EASE, fill: 'both' },
    );
    anims.push(a);
    done.push(a.finished.catch(() => {}));
  });
  Promise.all(done).then(() => {
    if (em.contains(wrap)) em.textContent = SHIPPED;
  });
}

export function ship(section, h2) {
  const em = h2.querySelector('em');
  if (!em) return () => {};
  h2.dataset.text = h2.textContent;
  const mq = matchMedia(DESK);
  const tune = () => (mq.matches ? TUNE.desk : TUNE.phone);
  let timer = 0, dead = false, done = false, scrollWon = false, anims = [];

  let fitOk = null, lastW = innerWidth;
  const measureFits = () => {
    if (dead || !h2.isConnected) return true;
    const parentW = h2.parentElement?.clientWidth || h2.offsetWidth;
    if (!parentW) return true;
    const maxW = Math.min(parentW, parseFloat(getComputedStyle(h2).maxWidth) || parentW);
    const c = h2.cloneNode(true);
    c.removeAttribute('style');
    c.style.cssText = `position:absolute;left:0;top:0;width:auto;max-width:${maxW}px;visibility:hidden;pointer-events:none;opacity:0;animation:none`;
    const cem = c.querySelector('em');
    if (cem) cem.textContent = SHIPPED;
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
  const cancelAnims = () => { anims.forEach((a) => a.cancel()); anims = []; };
  let viewIO = null, scrollIO = null;
  const offFallback = () => { viewIO?.disconnect(); scrollIO?.disconnect(); viewIO = scrollIO = null; };

  const run = () => {
    if (dead || done) return;
    done = true; clear(); offFallback();
    if (!fits()) return;
    const liveEm = h2.querySelector('em');
    if (!liveEm) return;
    cancelAnims();
    morphWord(liveEm, anims);
  };
  const schedule = (ms) => {
    if (dead || done) return;
    clear();
    if (ms <= 0) { run(); return; }
    timer = setTimeout(run, ms);
  };

  const landed = () => {
    if (dead || done || scrollWon) return;
    if (!timer) schedule(tune().dwell);
  };
  const onShip = (e) => {
    if (dead || done) return;
    scrollWon = true;
    schedule(e.detail?.initial ? 240 : 0);
  };
  const rest = () => {
    clear(); cancelAnims(); done = false; scrollWon = false;
    const liveEm = h2.querySelector('em');
    if (liveEm) liveEm.textContent = BUILT;
  };
  const left = rest;

  section.addEventListener('tide:landed', landed);
  section.addEventListener('tide:ship', onShip);
  section.addEventListener('tide:left', left);
  section.addEventListener('tide:rest', rest);

  const W = globalThis.CSS;
  const hasSda = !!W?.supports && W.supports('animation-timeline: view()') && W.supports('timeline-scope: --a');
  const ownsOpen = () => document.documentElement.classList.contains('tide-own') || document.documentElement.classList.contains('tide-open');
  const armFallback = () => {
    offFallback();
    if (dead || done || !('IntersectionObserver' in window) || (hasSda && !reduced())) return;
    viewIO = new IntersectionObserver((es) => {
      if (ownsOpen()) return;
      if (es[es.length - 1].isIntersecting) landed();
      else if (!scrollWon) clear();
    }, { threshold: 1, rootMargin: '0px 0px -8% 0px' });
    let init = true;
    scrollIO = new IntersectionObserver((es) => {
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
    dead = true; clear(); cancelAnims(); offFallback();
    removeEventListener('resize', onResize);
    mq.removeEventListener?.('change', onMode);
    section.removeEventListener('tide:landed', landed);
    section.removeEventListener('tide:ship', onShip);
    section.removeEventListener('tide:left', left);
    section.removeEventListener('tide:rest', rest);
  };
}
