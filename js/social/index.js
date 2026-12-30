// the socials in the top bar (index.astro .so and #so-btn). wide screens: the window (window.js) over the row of icons,
// which is picked and stays. phones: the four sit bunched in one pill, which opens the finder (finder.js): a deck of
// the profiles with the icons in a column beside it.
// the links themselves are plain html in fixed slots. each mount(ctx) returns { open, close, toggle, destroy }
import { SOCIALS } from '../content.js';
import { icon } from '../icons.js';

export async function mountSocial({ feel, reduced, touch }) {
  const nav = document.querySelector('[data-so]'), btn = document.getElementById('so-btn');
  if (!nav || !btn) return null;
  const links = [...nav.querySelectorAll('.so-a')];
  const ctx = {
    nav, btn, feel, reduced, touch, icon, links,
    list: SOCIALS.filter((s) => !s.href.startsWith('mailto:')),
    expanded: (v) => btn.setAttribute('aria-expanded', String(v)),
  };

  const mqWide = matchMedia('(min-width: 641px)');
  let winP = null, winMounted = false, pendingHover = null;
  let finderP = null, finderTake = null;
  let desktopAc = null, phoneAc = null;

  const forward = (el, kind) => {
    if (!el) return;
    if (kind === 'focus') {
      if (document.activeElement === el) el.dispatchEvent(new FocusEvent('focus'));
    } else if (el.matches(':hover')) {
      el.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    }
  };

  const loadWin = (el, kind) => {
    pendingHover = { el, kind };
    if (winMounted) { forward(el, kind); return winP; }
    if (!winP) {
      winP = import('./window.js').then((m) => {
        // the window follows the row itself from here. left on, these would answer the hover forward() sends it, for ever
        winMounted = true; desktopAc?.abort();
        const inst = m.mount(ctx);
        if (pendingHover) { forward(pendingHover.el, pendingHover.kind); pendingHover = null; }
        return inst;
      }).catch((e) => { winP = null; console.warn('social window unavailable', e); });
    }
    return winP;
  };

  const loadFinder = () => {
    finderP ||= import('./finder.js').then((m) => {
      finderTake = m.mount(ctx);
      return finderTake;
    }).catch((e) => { finderP = null; console.warn('social finder unavailable', e); });
    return finderP;
  };

  const wire = () => {
    desktopAc?.abort(); desktopAc = null;
    phoneAc?.abort(); phoneAc = null;
    if (mqWide.matches) {
      if (winMounted) return;
      desktopAc = new AbortController();
      const o = { signal: desktopAc.signal, passive: true };
      links.forEach((a) => {
        a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') loadWin(a, 'hover'); }, o);
        a.addEventListener('focusin', () => loadWin(a, 'focus'), o);
      });
    } else {
      phoneAc = new AbortController();
      const o = { signal: phoneAc.signal };
      btn.addEventListener('pointerdown', () => loadFinder(), { once: true, passive: true, ...o });
      btn.addEventListener('click', () => {
        if (finderTake) finderTake.toggle();
        else loadFinder().then((t) => t?.open());
      }, o);
    }
  };

  wire();
  mqWide.addEventListener('change', wire);

  return {
    // built ahead on an idle moment (main.js), pictures and all, so the first hover or press has nothing to wait for
    warm: () => (mqWide.matches ? winP || loadWin() : loadFinder()),
    open: () => (mqWide.matches ? loadWin(links.find((a) => a.matches(':hover') || a === document.activeElement), 'hover') : loadFinder().then((t) => t?.open())),
    hover: (el, kind = 'hover') => (mqWide.matches ? loadWin(el, kind) : undefined),
    destroy: () => {
      desktopAc?.abort();
      phoneAc?.abort();
      mqWide.removeEventListener('change', wire);
    },
  };
}
