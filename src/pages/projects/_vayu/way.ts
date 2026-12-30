// walks a way when you pick it. left alone it walks the quickest, then the cleanest, and stops there
import { onView } from './view';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function way(root: HTMLElement) {
  const me = root.querySelector<SVGCircleElement>('.me')!, picks = [...root.querySelectorAll<HTMLElement>('[data-pick]')], lits = [...root.querySelectorAll<SVGPathElement>('.lit')]; let raf = 0, wait = 0, mine = false, seen = false;
  const go = (id: string, then?: () => void) => {
    cancelAnimationFrame(raf); clearTimeout(wait); picks.forEach((p) => p.setAttribute('aria-pressed', String(p.dataset.pick === id)));
    const path = lits.find((l) => l.dataset.way === id)!, len = path.getTotalLength(), ms = id === 'quick' ? 2000 : 2900, t0 = performance.now(); lits.forEach((l) => { l.style.opacity = l === path ? '1' : '0'; }); me.style.opacity = '1';
    const step = (t: number) => {
      const q = reduced ? 1 : Math.min(1, (t - t0) / ms), e = q < .5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2, p = path.getPointAtLength(e * len); path.style.strokeDashoffset = String(1 - e); me.setAttribute('transform', `translate(${p.x} ${p.y})`);
      if (q < 1) raf = requestAnimationFrame(step); else { me.style.opacity = '0'; if (then) wait = window.setTimeout(then, 1300); }
    }; raf = requestAnimationFrame(step);
  };
  picks.forEach((p) => p.addEventListener('click', () => { mine = true; go(p.dataset.pick!); }));
  if (reduced) go('clean'); else onView(root.querySelector('[data-map]')!, (on) => { if (on && !seen && !mine) { seen = true; wait = window.setTimeout(() => go('quick', () => { if (!mine) go('clean'); }), 900); } }, .5);
}
