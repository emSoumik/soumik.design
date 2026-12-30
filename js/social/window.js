// wide screens: one window for all four profiles. it grows out of the icon you're on, and moving along the row slides it
// from profile to profile while its edges ease to each one's own height
import { lerp, clamp, h, addStyle, spring, follow, draw } from './kit.js';
import { MAIL, bindMail } from './mail.js';
import { CSS as CARDS, TALL, card, play } from './cards.js';

const W = 340, GAP = 12, FULL = 336;
const CSS = `
.pw { position: fixed; z-index: 60; left: 0; top: 0; width: ${W}px; height: ${FULL}px; visibility: hidden; will-change: transform, clip-path; }
.pw-s { display: flex; align-items: flex-start; gap: ${GAP}px; will-change: transform; } .pw-s .sc { flex: none; border-radius: 22px; } .pw-s .sc-ring-in { display: none; }
.pw-h { position: fixed; z-index: 59; left: 0; top: 0; visibility: hidden; pointer-events: none; background: #fff; box-shadow: 0 0 0 1px rgba(31,29,27,.1), 0 2px 4px rgba(31,29,27,.04), 0 28px 54px -22px rgba(31,29,27,.4); }
:root[data-theme="dark"] .pw-h { background: #15161b; box-shadow: 0 0 0 1px rgba(241,239,232,.17), 0 28px 54px -22px #000; }
.so.pw-on .so-a:not(.pw-at) svg { opacity: .34; }
`;

export function mount(ctx) {
  const { nav, links, list, icon, reduced } = ctx, style = addStyle(CARDS + MAIL + CSS), tall = list.map((s) => TALL[s.label]);

  // ---- wide screens
  const win = h(`<div class="pw"><div class="pw-s">${list.map((s) => card(s, icon, { still: true })).join('')}</div></div>`), halo = h('<div class="pw-h"></div>');
  document.body.append(halo, win);
  const email = bindMail(win.querySelector('.li .sc-r'), ctx);
  const strip = win.firstElementChild, cards = [...strip.children]; cards.forEach((c, i) => { c.style.height = `${tall[i]}px`; });
  let xs = [], top = 0, right = 0;
  const measure = () => { xs = links.map((a) => { const r = a.getBoundingClientRect(); top = r.bottom + 4; return r.left + r.width / 2; }); right = document.documentElement.clientWidth - 14 - W; };
  const paint = () => {
    const o = open.x, f = clamp(pan.x, -.2, 3.2), i = clamp(Math.floor(f), 0, 2), p = f - i, cx = lerp(xs[i], xs[i + 1], p), left = clamp(cx - W / 2, 14, right), H = lerp(tall[i], tall[i + 1], clamp(p));
    if (o <= .002) { win.style.visibility = halo.style.visibility = 'hidden'; return; }
    // from a small round tab under the icon to the whole window; width runs a little ahead of height
    const w = lerp(34, W, Math.min(1.02, 1 - Math.pow(1 - clamp(o, 0, 1), 1.5) + Math.max(0, o - 1))), hh = lerp(14, H, o), l = clamp(lerp(cx - left - w / 2, 0, clamp(o)), 0, W), r = lerp(7, 22, clamp(o)), y = top + lerp(-6, 6, clamp(o));
    win.style.visibility = halo.style.visibility = 'visible';
    win.style.transform = `translate3d(${left}px, ${y}px, 0)`; win.style.clipPath = `inset(0px ${Math.max(0, W - l - w)}px ${Math.max(0, FULL - hh)}px ${l}px round ${r}px)`; win.style.opacity = clamp(o * 5);
    Object.assign(halo.style, { transform: `translate3d(${left + l}px, ${y}px, 0)`, width: `${Math.min(w, W)}px`, height: `${hh}px`, borderRadius: `${r}px`, opacity: clamp(o * 5) });
    strip.style.transform = `translate3d(${-f * (W + GAP)}px, ${lerp(-18, 0, clamp(o))}px, 0)`; strip.style.opacity = clamp(o * 2.2 - .35);
  };
  const open = spring(paint, { k: 300, c: 27 }), pan = spring(paint, { k: 210, c: 26 });
  const unfollow = follow(ctx, {
    extra: [win], grace: 170,
    on(i, fresh) {
      if (i) email.close();
      if (fresh && open.x < .02) measure();
      nav.classList.add('pw-on'); links.forEach((a, n) => a.classList.toggle('pw-at', n === i)); win.style.pointerEvents = 'auto';
      if (reduced) { pan.set(i); open.set(1); return; }
      if (fresh && open.x < .3) pan.set(i); else pan.to(i);
      open.to(1); play(cards[i], fresh ? 60 : 0); draw(links[i].firstElementChild);
    },
    off() { email.close(); nav.classList.remove('pw-on'); win.style.pointerEvents = 'none'; if (reduced) open.set(0); else open.to(0); },
  });

  return { open() {}, close() {}, toggle() {}, destroy() { email.stop(); unfollow(); [open, pan].forEach((s) => s.stop()); nav.classList.remove('pw-on'); links.forEach((a) => a.classList.remove('pw-at')); [win, halo, style].forEach((n) => n.remove()); } };
}
