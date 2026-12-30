// the bar keeps one thing open, the place you're in. in the garden it's the whole dock; past it, it closes to
// the avatar and the name of what's on screen, and the name rolls over as the projects go by. point at it, tap it or tab
// into it and the rest comes back out of that name. at the foot of the page it goes up to the top and opens itself (rise.js)
import { DOTS, NAMES, onTuck, whereabouts } from './kit.js';

export const css = `
/* closed, the pill is one button: the whole of it opens */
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
  const root = document.documentElement, has = (c) => root.classList.contains(c); // rise.js: in the air it's only the face, and up there it's open
  let last = 'projects', place = null, want = false, state = 'open', word = 'projects', y0 = 0, t = 0;

  // one word goes the way the page goes, the next follows it in
  function say(next) {
    if (next === word) return;
    const up = ORDER.indexOf(next) > ORDER.indexOf(word) ? 1 : -1, far = k.reduced() ? 0 : 9;
    w.querySelectorAll('.dt-old').forEach((n) => n.remove());
    const old = document.createElement('span'), now = document.createElement('span');
    old.className = 'dt-old'; old.textContent = WORD[word]; now.textContent = WORD[next];
    now.style.display = 'inline-block';
    w.replaceChildren(now, old);
    word = next;
    old.animate([{ opacity: 1 }, { opacity: 0, transform: `translateY(${-far * up}px)` }], { duration: 120, easing: 'ease-out', fill: 'forwards' }).finished.then(() => old.remove(), () => {});
    now.animate([{ opacity: 0, transform: `translateY(${far * up}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, delay: 70, easing: 'cubic-bezier(.23, 1, .32, 1)', fill: 'backwards' });
  }
  function render() {
    const next = tucked() || has('dk-fly') ? 'bud' : place && !has('dk-up') && !want ? 'shut' : 'open';
    const name = next === 'shut' ? last : 'projects', sq = next === 'bud' || !place || has('dk-up') ? null : work;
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
  k.on(nav, 'dock:fly', render);

  k.on(nav, 'pointerenter', (e) => { if (e.pointerType === 'mouse') open(true); });
  k.on(nav, 'pointerleave', (e) => { if (e.pointerType === 'mouse') { clearTimeout(t); t = setTimeout(() => open(false), 220); } });
  k.on(nav, 'focusin', (e) => { if (e.target.matches(':focus-visible')) open(true); });
  k.on(nav, 'focusout', (e) => { if (!nav.contains(e.relatedTarget) && !nav.matches(':hover')) open(false); });
  // a finger's first tap opens the bar, wherever it lands on it; the second one goes somewhere
  k.on(nav, 'click', (e) => { if (state !== 'shut' || e.metaKey || e.ctrlKey) return; e.preventDefault(); e.stopPropagation(); open(true); }, true);
  k.on(document, 'pointerdown', (e) => { if (want && !nav.contains(e.target)) open(false); });
  k.on(window, 'keydown', (e) => { if (e.key === 'Escape' && want && place) open(false); });
  // opened by a tap, it closes once you're reading again; under a mouse the pointer decides
  k.on(window, 'scroll', () => { if (want && Math.abs(scrollY - y0) > 24 && !nav.matches(':hover, :focus-within:has(:focus-visible)')) open(false); }, { passive: true });
  render();
  return () => { clearTimeout(t); w.textContent = 'projects'; work.removeAttribute('aria-label'); nav.classList.remove('dt-shut'); };
}
