// the socials in the top bar (index.astro .so and #so-btn). wide screens: the window (window.js) over the row of icons,
// which is picked and stays. phones: the four sit bunched in one pill, which opens the finder (old/finder.js): a deck of
// the profiles with the icons in a column beside it.
// the links themselves are plain html in fixed slots. each mount(ctx) returns { open, close, toggle, destroy }
import { SOCIALS } from '../content.js';
import { icon } from '../icons.js';

export async function mountSocial({ feel, reduced, touch }) {
  const nav = document.querySelector('[data-so]'), btn = document.getElementById('so-btn');
  if (!nav || !btn) return null;
  const ctx = {
    nav, btn, feel, reduced, touch, icon,
    links: [...nav.querySelectorAll('.so-a')],
    list: SOCIALS.filter((s) => !s.href.startsWith('mailto:')),
    expanded: (v) => btn.setAttribute('aria-expanded', String(v)),
  };

  const [win, finder] = await Promise.all([import('./window.js'), import('./old/finder.js')]);
  win.mount({ ...ctx, phoneTake: 'finder' });
  const take = finder.mount(ctx);
  btn.addEventListener('click', () => take.toggle());
  return { open: () => take.open() };
}
