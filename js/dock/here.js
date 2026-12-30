// the bar keeps one thing open, the place you're in. in the garden it's the whole dock; past it, it closes to
// the avatar and the name of what's on screen, and the name rolls over as the projects go by. point at it, tap it or tab
// into it and the rest comes back out of that name. at the foot of the page it steps down out of view (aside.js)
import { DOTS, NAMES, onTuck, whereabouts } from './kit.js';

export const css = `
html.dt .nav.dt-shut { cursor: pointer; }
html.dt .nav.dt-shut .seg { padding-inline: 10px 16px; color: var(--ink); }
html.dt .nav.dt-shut .dk-hl { opacity: 0; }
html.dt .nav [data-work] .dt-more { color: var(--ink-2); }
`;
const ORDER = ['projects', ...NAMES.map((n) => n[0])];
const WORD = Object.fromEntries([['projects', 'projects'], ...NAMES]);

export function mount(k) {
  const { nav, me, lb, work, arr } = k, others = [...k.more.querySelectorAll('.seg')].filter((s) => s !== work);
  const w = work.querySelector('.dt-w');
  work.insertAdjacentHTML('beforeend', DOTS);
  const dots = work.querySelector('.dt-more');
  work.setAttribute('aria-label', 'projects');
  k.gone(dots, true);
  let last = 'projects', place = null, want = false, state = 'open', word = 'projects', y0 = 0, t = 0;
  let wordAnims = [], userScrolled = false;

  // cancel previous roll animations immediately so rapid scrolls never stack words
  function say(next) {
    if (next === word) return;
    const up = ORDER.indexOf(next) > ORDER.indexOf(word) ? 1 : -1, far = k.reduced() ? 0 : 9;
    wordAnims.forEach((a) => a.cancel());
    wordAnims = [];
    w.querySelectorAll('.dt-old').forEach((n) => n.remove());
    const old = document.createElement('span'), now = document.createElement('span');
    old.className = 'dt-old'; old.textContent = WORD[word];
    now.className = 'dt-now'; now.textContent = WORD[next];
    w.replaceChildren(now, old);
    word = next;
    const a1 = old.animate([{ opacity: 1 }, { opacity: 0, transform: `translateY(${-far * up}px)` }], { duration: 110, easing: 'ease-out', fill: 'forwards' });
    const a2 = now.animate([{ opacity: 0, transform: `translateY(${far * up}px)` }, { opacity: 1, transform: 'none' }], { duration: 240, delay: 50, easing: 'cubic-bezier(.23, 1, .32, 1)', fill: 'backwards' });
    wordAnims.push(a1, a2);
    a1.finished.then(() => old.remove(), () => {});
  }

  function render() {
    const next = tucked() ? 'bud' : place && !want ? 'shut' : 'open';
    const name = next === 'shut' ? last : 'projects', sq = next === 'bud' || !place ? null : work;
    if (next === state && name === word) return k.mark(sq);
    state = next;
    k.flip(() => {
      nav.classList.toggle('dt-shut', next === 'shut');
      me.classList.toggle('dt-bud', next !== 'open');
      k.gone(lb, next !== 'open');
      k.gone(work, next === 'bud');
      others.forEach((s) => k.gone(s, next !== 'open'));
      k.gone(arr, next === 'shut'); k.gone(dots, next !== 'shut');
      say(name);
    }, { to: sq });
  }

  const open = (v) => { clearTimeout(t); if (want === v) return; want = v; y0 = scrollY; render(); };
  const tucked = onTuck(k, render);
  whereabouts(k, (at) => { place = at; if (at && at !== 'end') last = at; render(); });

  k.on(nav, 'pointerenter', (e) => { if (e.pointerType === 'mouse') open(true); });
  k.on(nav, 'pointerleave', (e) => { if (e.pointerType === 'mouse') { clearTimeout(t); t = setTimeout(() => open(false), 180); } });
  k.on(nav, 'focusin', (e) => { if (e.target.matches(':focus-visible') && !userScrolled) open(true); });
  k.on(nav, 'focusout', (e) => { if (!nav.contains(e.relatedTarget) && !nav.matches(':hover')) open(false); });
  k.on(nav, 'click', (e) => { if (state !== 'shut' || e.metaKey || e.ctrlKey) return; e.preventDefault(); e.stopPropagation(); open(true); }, true);
  k.on(document, 'pointerdown', (e) => { userScrolled = false; if (want && !nav.contains(e.target)) open(false); });
  k.on(window, 'keydown', (e) => {
    if (e.key === 'Tab') userScrolled = false;
    if (e.key === 'Escape' && want && place) open(false);
  });
  k.on(window, 'wheel', () => { userScrolled = true; }, { passive: true });
  k.on(window, 'touchmove', () => { userScrolled = true; }, { passive: true });
  // scrolling away closes the dock even if a stale click/back left focus on `about me`
  let scrollRaf = 0;
  k.on(window, 'scroll', () => {
    if (!want || scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0;
      if (want && Math.abs(scrollY - y0) > 24 && !nav.matches(':hover')) {
        if (nav.contains(document.activeElement) && userScrolled) document.activeElement.blur();
        open(false);
      }
    });
  }, { passive: true });
  k.off(() => cancelAnimationFrame(scrollRaf));

  render();
  return () => {
    clearTimeout(t);
    wordAnims.forEach((a) => a.cancel());
    w.textContent = 'projects';
    work.removeAttribute('aria-label');
    nav.classList.remove('dt-shut');
  };
}
