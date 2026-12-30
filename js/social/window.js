// wide screens: one window for all four profiles. it grows out of the icon you're on, and moving along the row slides it
// from profile to profile while its edges ease to each one's own height
import { clamp, h, addStyle, follow, draw } from './kit.js';
import { MAIL, bindMail } from './mail.js';
import { CSS as CARDS, TALL, card, play } from './cards.js';

const W = 340, GAP = 12, FULL = 336;
// css does the moving, so nothing runs per frame and a change of mind just turns it round. a spring with no overshoot
const SPRING = 'linear(0, .062 5%, .191, .475, .692, .829, .908, .952, .976, .988, 1)', OUT = 'cubic-bezier(.23, 1, .32, 1)';
const moves = (ms, e) => ['transform', 'clip-path', 'width', 'height', 'border-radius'].map((p) => `${p} ${ms}ms ${e}`).join(', ');
const CSS = `
.pw { position: fixed; z-index: 60; left: 0; top: 0; width: ${W}px; height: ${FULL}px; visibility: hidden; opacity: 0; pointer-events: none; }
.pw-s { display: flex; align-items: flex-start; gap: ${GAP}px; opacity: 0; } .pw-s .sc { flex: none; border-radius: 22px; } .pw-s .sc-ring-in { display: none; }
.pw-h { position: fixed; z-index: 59; left: 0; top: 0; visibility: hidden; opacity: 0; pointer-events: none; background: #fff; box-shadow: 0 0 0 1px rgba(31,29,27,.1), 0 2px 4px rgba(31,29,27,.04), 0 28px 54px -22px rgba(31,29,27,.4); }
:root[data-theme="dark"] .pw-h { background: #15161b; box-shadow: 0 0 0 1px rgba(241,239,232,.17), 0 28px 54px -22px #000; }
.pw.on, .pw-h.on { visibility: visible; opacity: 1; } .pw.on { pointer-events: auto; } .pw.on .pw-s { opacity: 1; }
.so.pw-on .so-a:not(.pw-at) svg { opacity: .34; }
@media (prefers-reduced-motion: no-preference) {
  .pw, .pw-h { transition: opacity 160ms ease, visibility 0s 160ms, ${moves(240, OUT)}; }
  .pw.on, .pw-h.on { transition: opacity 120ms ease, visibility 0s, ${moves(460, OUT)}; transition: opacity 120ms ease, visibility 0s, ${moves(460, SPRING)}; }
  .pw-s { transition: opacity 120ms ease, transform 240ms ${OUT}; }
  .pw.on .pw-s { transition: opacity 240ms ease 60ms, transform 460ms ${OUT}; transition: opacity 240ms ease 60ms, transform 460ms ${SPRING}; }
}
.pw.cut, .pw.cut .pw-s, .pw-h.cut { transition: none; }
`;

export function mount(ctx) {
  const { nav, links, list, icon, reduced } = ctx, style = addStyle(CARDS + MAIL + CSS), tall = list.map((s) => TALL[s.label]);

  // ---- wide screens
  const win = h(`<div class="pw"><div class="pw-s">${list.map((s) => card(s, icon, { still: true, eager: true })).join('')}</div></div>`), halo = h('<div class="pw-h"></div>');
  document.body.append(halo, win);
  const email = bindMail(win.querySelector('.li .sc-r'), ctx);
  const strip = win.firstElementChild, cards = [...strip.children]; cards.forEach((c, i) => { c.style.height = `${tall[i]}px`; });
  let xs = [], top = 0, right = 0, at = 0;
  const measure = () => { xs = links.map((a) => { const r = a.getBoundingClientRect(); top = r.bottom + 4; return r.left + r.width / 2; }); right = document.documentElement.clientWidth - 14 - W; };
  // shut, it's a small round tab under the icon; open, the whole window at that card's height
  const place = (i, open) => {
    at = i;
    const cx = xs[i], left = clamp(cx - W / 2, 14, right), w = open ? W : 34, hh = open ? tall[i] : 14, r = open ? 22 : 7, l = open ? 0 : clamp(cx - left - 17, 0, W), y = top + (open ? 6 : -6);
    win.style.transform = `translate3d(${left}px, ${y}px, 0)`; win.style.clipPath = `inset(0px ${Math.max(0, W - l - w)}px ${FULL - hh}px ${l}px round ${r}px)`;
    Object.assign(halo.style, { transform: `translate3d(${left + l}px, ${y}px, 0)`, width: `${w}px`, height: `${hh}px`, borderRadius: `${r}px` });
    strip.style.transform = `translate3d(${-i * (W + GAP)}px, ${open ? 0 : -18}px, 0)`;
    win.classList.toggle('on', open); halo.classList.toggle('on', open);
  };
  const cut = (v) => { win.classList.toggle('cut', v); halo.classList.toggle('cut', v); };
  const unfollow = follow(ctx, {
    extra: [win], grace: 170,
    on(i, fresh) {
      if (i) email.close();
      if (fresh) measure();
      // fully away, so it starts again under this icon instead of flying over from the last one
      if (fresh && getComputedStyle(win).visibility === 'hidden') { cut(true); place(i, false); win.getBoundingClientRect(); cut(false); }
      nav.classList.add('pw-on'); links.forEach((a, n) => a.classList.toggle('pw-at', n === i));
      place(i, true);
      if (!reduced) { play(cards[i], fresh ? 60 : 0); draw(links[i].firstElementChild); }
    },
    off() { email.close(); nav.classList.remove('pw-on'); place(at, false); },
  });

  return { open() {}, close() {}, toggle() {}, destroy() { email.stop(); unfollow(); nav.classList.remove('pw-on'); links.forEach((a) => a.classList.remove('pw-at')); [win, halo, style].forEach((n) => n.remove()); } };
}
