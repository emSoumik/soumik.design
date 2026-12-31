// the line under the headline keeps the app's hour: turn the dial and "right now" becomes the hour you're looking at
import { AIR, hourName } from './days';
export function hour(root: HTMLElement) {
  const one = root.querySelector<HTMLElement>('.one')!, word = root.querySelector<HTMLElement>('[data-when]')!, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tell = () => {
    const h = Number(one.dataset.air?.split('@')[1]); if (Number.isNaN(h)) return;
    const say = h === AIR.now ? 'right now' : `at ${hourName(h)}`; if (word.textContent === say) return;
    word.textContent = say; if (!still) word.animate([{ opacity: 0, transform: 'translateY(.16em)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.23, 1, .32, 1)' });
  };
  new MutationObserver(tell).observe(one, { attributes: true, attributeFilter: ['data-air'] }); tell();
}
