// at the foot of the page the bar changes ends, once. it closes to the face, the face goes up with a few pixels after it, and the bar opens
// again at the top, where it stays. scroll only decides when: the move runs on its own clock, so nothing you do with the wheel can
// shake it. it comes home after a clear scroll back up (DOWN sits well above UP), and turns round from wherever it is
const GO = 640, HOME = 540, OPEN = .6, MOVE = 'cubic-bezier(.7, 0, .16, 1)';
export function rise(nav) {
  const root = document.documentElement, foot = document.querySelector('.foot'), still = matchMedia('(prefers-reduced-motion: reduce)');
  if (!foot) return;
  root.classList.add('dk-rise');
  document.head.insertAdjacentHTML('beforeend', `<style>
html.dt.dk-rise .nav { translate: -50% var(--dk-y, 0px); transition: translate ${HOME}ms ${MOVE}; will-change: translate; }
html.dt.dk-free .nav { animation: none; opacity: 1; } /* its entrance keeps hold of translate after it has played */
html.dt.dk-rise.dk-up .nav { transition-duration: ${GO}ms; }
html.dk-rise.dk-up body::after { opacity: 0 !important; }
.dk-tail { position: fixed; z-index: 49; left: 50%; bottom: calc(var(--dock-f) + 26px - var(--s) / 2); width: var(--s); height: var(--s); margin-left: calc(var(--s) / -2 + var(--x)); background: #ffd84d; pointer-events: none; opacity: 0; translate: 0 var(--dk-y, 0px); transition: translate ${HOME}ms ${MOVE} var(--d), opacity 160ms ease-out; }
html.dk-up .dk-tail { transition-duration: ${GO}ms, 160ms; } html.dk-fly .dk-tail { opacity: 1; }
html.dt.dk-set .nav, html.dk-set .dk-tail { transition: none; }
@media (prefers-reduced-motion: reduce) { html.dt.dk-rise .nav { transition: opacity 150ms ease-out; } html.dt.dk-swap .nav { opacity: 0; } .dk-tail { display: none; } }
</style>`);
  const tails = [[10, 0, 45], [8, 5, 85], [6, -4, 125]].map(([s, x, d]) => { const n = document.createElement('i'); n.className = 'dk-tail'; n.setAttribute('aria-hidden', 'true'); n.style.cssText = `--s:${s}px;--x:${x}px;--d:${d}ms`; return n; });
  document.body.append(...tails);
  let UP = 0, DOWN = 0, far = 0, up = false, t = 0, raf = 0, was = '';
  const tell = () => nav.dispatchEvent(new Event('dock:fly')), y = () => root.style.setProperty('--dk-y', up ? `${-far}px` : '0px');
  const turn = (v) => {
    up = v; clearTimeout(t); if (!root.classList.contains('dk-free')) { root.classList.add('dk-free'); void nav.offsetWidth; }
    if (still.matches) { root.classList.add('dk-swap'); t = setTimeout(() => { root.classList.toggle('dk-up', v); y(); tell(); root.classList.remove('dk-swap'); }, 150); return; }
    root.classList.add('dk-fly'); root.classList.toggle('dk-up', v); tell(); y();
    t = setTimeout(() => { root.classList.remove('dk-fly'); tell(); }, (v ? GO : HOME) * OPEN); // it opens as it slows down, not after it has stopped
  };
  const read = () => { raf = 0; if (!up && scrollY >= UP) turn(true); else if (up && scrollY < DOWN) turn(false); };
  const lay = () => {
    const k = `${root.scrollHeight} ${innerHeight} ${innerWidth}`; if (k === was) return; was = k;
    const base = parseFloat(getComputedStyle(nav).bottom) || 22; far = Math.round(innerHeight - base - nav.offsetHeight - Math.max(14, base - 8));
    UP = Math.min(foot.getBoundingClientRect().top + scrollY - innerHeight * .6, root.scrollHeight - innerHeight - 60); DOWN = UP - Math.max(140, innerHeight * .2);
    root.classList.add('dk-set'); y(); void nav.offsetWidth; root.classList.remove('dk-set'); read();
  };
  new ResizeObserver(lay).observe(document.body); addEventListener('resize', lay); addEventListener('scroll', () => { raf ||= requestAnimationFrame(read); }, { passive: true });
  lay();
}
