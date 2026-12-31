// the phone page's first screen. the name is made of air: a finger across it pushes the letters, and they swing back on their feet.
// the sun behind it keeps the app's hour, so turning the dial walks it over the name and down behind the ground, and the moon comes up
import { onView } from './view';
const UP = 6, DOWN = 18.5;
/** how far along its arc each one is at an hour: 0 comes up on the left, 1 goes down on the right. and which of them is up */
export const arc = (h: number) => {
  const up = h >= UP && h < DOWN ? 'sun' : 'moon', clip = (v: number) => +Math.min(1.14, Math.max(-.14, v)).toFixed(3);
  return { up, sun: h < UP ? -.14 : clip((h - UP) / (DOWN - UP)), moon: up === 'sun' ? (h < 12 ? 1.14 : -.14) : clip(((h < UP ? h + 24 : h) - DOWN) / (24 - DOWN + UP)) };
};
export function gust(root: HTMLElement) {
  const one = root.querySelector<HTMLElement>('.one')!, name = root.querySelector<HTMLElement>('h1')!, all = [...name.querySelectorAll<HTMLElement>('[data-l]')].map((el, i) => ({ el, x: 0, v: 0, k: 150 + i * 14 }));
  const hour = () => { const h = Number(one.dataset.air?.split('@')[1]); if (Number.isNaN(h)) return; const a = arc(h); root.dataset.up = a.up; root.style.setProperty('--sun', String(a.sun)); root.style.setProperty('--moon', String(a.moon)); };
  new MutationObserver(hour).observe(one, { attributes: true, attributeFilter: ['data-air'] }); hour();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let raf = 0, last = 0;
  const tick = (now: number) => {
    const dt = Math.min(.032, (now - (last || now - 16)) / 1000); last = now; let on = false;
    for (const l of all) {
      for (let n = 0; n < 2; n++) { l.v += (-l.k * l.x - 8.5 * l.v) * dt / 2; l.x += l.v * dt / 2; }
      // it leans from its foot like grass, and never so far that the word stops being one
      if (Math.abs(l.x) > 1.25) { l.x = Math.sign(l.x) * 1.25; l.v *= .4; }
      if (Math.abs(l.x) < .002 && Math.abs(l.v) < .02) { l.x = l.v = 0; l.el.style.transform = ''; continue; }
      on = true; l.el.style.transform = `translateX(${(l.x * 5).toFixed(2)}px) rotate(${(l.x * 3.4).toFixed(2)}deg) skewX(${(-l.x * 9).toFixed(2)}deg)`;
    }
    raf = on ? requestAnimationFrame(tick) : 0; if (!on) last = 0;
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  // what's nearest the finger gets most of it
  const blow = (x: number, force: number) => { for (const l of all) { const r = l.el.getBoundingClientRect(), d = (x - r.left - r.width / 2) / innerWidth; l.v += force * Math.exp(-d * d * 14); } wake(); };
  const sweep = (dir: number, force: number) => all.forEach((_, i) => setTimeout(() => { const l = all[dir > 0 ? i : all.length - 1 - i]; l.v += dir * force; wake(); }, i * 70));
  let px = 0, pt = 0, x0 = 0, y0 = 0, down = false;
  name.addEventListener('pointerdown', (e) => { px = x0 = e.clientX; y0 = e.clientY; pt = e.timeStamp; down = true; });
  name.addEventListener('pointermove', (e) => { if (!down && e.pointerType !== 'mouse') return; const dt = Math.max(8, e.timeStamp - pt), v = (e.clientX - px) / dt; px = e.clientX; pt = e.timeStamp; if (dt < 120) blow(px, Math.max(-7, Math.min(7, v * 4))); });
  // a tap blows from where it lands, out to both sides
  name.addEventListener('pointerup', (e) => { if (down && Math.hypot(e.clientX - x0, e.clientY - y0) < 8) { for (const l of all) { const r = l.el.getBoundingClientRect(), d = (r.left + r.width / 2 - e.clientX) / innerWidth; l.v += (d < 0 ? -1 : 1) * 13 * Math.exp(-Math.abs(d) * 2); } wake(); } down = false; });
  name.addEventListener('pointercancel', () => { down = false; });
  // one breeze once the page has arrived, so it shows that it can move
  let met = false; onView(name, (on) => { if (!on || met) return; met = true; const go = () => setTimeout(() => sweep(1, 10), 500); ((window as { __pt?: Promise<void> }).__pt ?? Promise.resolve()).then(go); }, .5);
}
