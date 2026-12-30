// press a phone at the side and it trades places with the one in front. the cover's sky is always the front one's, hours included
import { sky } from './sky';
export function cover(root: HTMLElement) {
  const ones = [...root.querySelectorAll<HTMLElement>('.one')], sheets = [...root.querySelectorAll<HTMLElement>('.back i')]; let front = ones.find((o) => 'front' in o.dataset)!, up = 0, was = '', wait = 0;
  // two sheets take turns. while the hours are being turned the cover follows a beat behind, once
  const paint = () => { const key = front.dataset.air; if (!key || key === was) return; was = key; const [k, h] = key.split('@').map(Number), next = sheets[1 - up]; next.style.backgroundImage = sky(k, h); next.style.opacity = '1'; sheets[up].style.opacity = '0'; up = 1 - up; };
  const soon = () => { clearTimeout(wait); wait = window.setTimeout(paint, 140); };
  ones.forEach((o) => {
    new MutationObserver(() => { if (o === front) soon(); }).observe(o, { attributes: true, attributeFilter: ['data-air'] });
    o.querySelector('.lift')?.addEventListener('click', () => {
      if (o === front) return; const old = front, s = o.style.getPropertyValue('--s'); front = o; o.style.setProperty('--s', '0'); old.style.setProperty('--s', s);
      ones.forEach((x) => { const on = x === front; x.toggleAttribute('data-front', on); x.querySelector<HTMLElement>('.live')!.inert = !on; x.querySelector<HTMLElement>('.lift')!.hidden = on; });
      o.querySelector<HTMLElement>('[data-dial]')!.focus({ preventScroll: true }); paint();
    });
  });
  paint();
}
