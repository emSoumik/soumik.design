// the socials in the top bar (index.astro .so and #so-btn). wide screens: the window (window.js) over the row of icons,
// which is picked and stays. phones: the four sit bunched in one pill, and what that pill opens is still a PROTOTYPE:
//   letter    four profiles standing in an envelope that is the email (letter.js)
//   finder    a deck with the icons in a column beside it (old/finder.js, and the rest of old/ under it)
//   self      one card that is the same person in four places (self.js)
// the links themselves are plain html in fixed slots. each mount(ctx) returns { open, close, toggle, destroy }; kit.js
// and phone.js hold what they share. production shows PHONE_DEFAULT; in dev the picker (devdock.js) switches live,
// remembered here, or ?social=<key of PHONE>
import { SOCIALS } from '../content.js';
import { icon } from '../icons.js';

const PHONE = {
  letter: { name: 'Letter', load: () => import('./letter.js') },
  finder: { name: 'Finder', load: () => import('./old/finder.js') },
  self: { name: 'New', load: () => import('./self.js') },
};
const PHONE_DEFAULT = 'finder';
const KEY = 'social-phone';

function pick() {
  if (!import.meta.env.DEV && !import.meta.env.PUBLIC_TAKES) return PHONE_DEFAULT; // PUBLIC_TAKES=1: a test build with every take
  const q = new URLSearchParams(location.search).get('social');
  if (PHONE[q]) return q;
  try { const k = localStorage.getItem(KEY); if (PHONE[k]) return k; } catch {}
  return PHONE_DEFAULT;
}

export async function mountSocial({ feel, reduced, touch }) {
  const nav = document.querySelector('[data-so]'), btn = document.getElementById('so-btn');
  if (!nav || !btn) return null;
  const ctx = {
    nav, btn, feel, reduced, touch, icon,
    links: [...nav.querySelectorAll('.so-a')],
    list: SOCIALS.filter((s) => !s.href.startsWith('mailto:')),
    expanded: (v) => btn.setAttribute('aria-expanded', String(v)),
  };

  let id = pick(), desk = null, take = null, turn = 0;
  const use = async (next) => {
    const t = ++turn;
    const [win, own] = await Promise.all([import('./window.js'), PHONE[next].load?.()]);
    if (t !== turn) return;
    if (take !== desk) take?.destroy();
    desk?.destroy(); take = desk = null; id = next;
    desk = win.mount({ ...ctx, phoneTake: id });
    take = own ? own.mount(ctx) : desk;
  };
  await use(id);
  btn.addEventListener('click', () => take?.toggle());

  if (import.meta.env.DEV) {
    const { devDock } = await import('../devdock.js');
    const bar = document.createElement('div');
    bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;padding:4px;border-radius:8px;background:rgba(12,12,16,.88)';
    const paint = () => [...bar.children].forEach((b) => { const on = b.dataset.k === id; b.style.background = on ? '#eee' : 'transparent'; b.style.color = on ? '#111' : '#eee'; b.setAttribute('aria-pressed', on); });
    for (const [k, t] of Object.entries(PHONE)) {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: t.name });
      b.dataset.k = k;
      b.style.cssText = 'height:24px;padding:0 8px;border:0;border-radius:6px;font:11px/1 ui-monospace,monospace;cursor:pointer';
      b.addEventListener('click', async () => { try { localStorage.setItem(KEY, k); } catch {} await use(k); paint(); });
      bar.append(b);
    }
    paint();
    devDock(bar, 'socials');
  }
  return { open: () => take?.open() };
}
