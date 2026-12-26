// take b, "deck": the four profiles are a hand of cards under the row. point at an icon and its card slides out from the
// hand and lands on top; the others stay fanned behind it.
// phones: the hand is dealt from the pill, card by card, to the thumb. throw the top one aside to see the next.
import { lerp, clamp, h, addStyle, spring, follow, sheet, swipe, draw } from './kit.js';
import { CSS as CARDS, card, play } from './cards.js';

const W = 330, H = 332;
const CSS = `
.dk { position: fixed; z-index: 60; left: 0; top: 0; width: ${W}px; height: ${H}px; visibility: hidden; }
.dk .sc, .dk-m .sc { --w: ${W}px; position: absolute; left: 0; top: 0; height: ${H}px; border-radius: 22px; will-change: transform; transform-origin: 50% 115%; box-shadow: 0 18px 38px -22px rgba(31,29,27,.5); }
:root[data-theme="dark"] :is(.dk, .dk-m) .sc { box-shadow: 0 18px 38px -20px #000; }
.so.dk-on .so-a:not(.dk-at) svg { opacity: .34; }
.dk-m { position: fixed; inset: 0; z-index: 91; visibility: hidden; pointer-events: none; }
.dk-v { position: absolute; left: 50%; bottom: calc(54px + env(safe-area-inset-bottom)); height: ${H}px; pointer-events: auto; touch-action: none; } .dk-m .sc { border-radius: 28px; }
`;

export function mount(ctx) {
  const { nav, links, btn, list, icon, reduced } = ctx, style = addStyle(CARDS + CSS);

  // ---- wide screens
  const hand = h(`<div class="dk">${list.map((s) => card(s, icon, { still: true })).join('')}</div>`); document.body.append(hand);
  const cards = [...hand.children]; let xs = [], left = 0, top = 0, at = 0;
  const measure = () => { const r = links.map((a) => a.getBoundingClientRect()); xs = r.map((q) => q.left + q.width / 2); top = r[0].bottom + 12; left = Math.min((xs[0] + xs[3]) / 2 - W / 2, document.documentElement.clientWidth - 52 - W); };
  // a card's seat in the hand is its icon's place in the row, so the fan reads left to right like the icons do
  const seat = (i) => ({ x: (i - 1.5) * 17, r: (i - 1.5) * 4.6 });
  const paint = () => {
    const o = open.x; hand.style.visibility = o > .002 ? 'visible' : 'hidden'; if (o <= .002) return;
    hand.style.transform = `translate3d(${left}px, ${top}px, 0)`; hand.style.opacity = clamp(o * 4);
    cards.forEach((c, i) => {
      const f = front[i].x, s = seat(i), e = clamp(o, 0, 1.06), q = clamp(f), side = i < 1.5 ? -1 : 1;
      // out to its own side, over, and back in: it only changes layer at the far end of that
      const x = lerp(s.x, 0, f) + side * Math.sin(Math.PI * q) * 128, r = lerp(s.r, 0, f) + side * Math.sin(Math.PI * q) * 5;
      c.style.zIndex = q > .5 ? 10 : 4 - Math.round(Math.abs(i - at));
      c.style.transform = `translate3d(${lerp(xs[at] - left - W / 2, x, e)}px, ${lerp(-H * .42, lerp(4, 0, q), e)}px, 0) rotate(${r * e}deg) scale(${lerp(.12, lerp(.955, 1, q), e)})`;
    });
  };
  const open = spring(paint, { k: 230, c: 23 }), front = cards.map(() => spring(paint, { k: 150, c: 21 }));
  const unfollow = follow(ctx, {
    extra: [hand], grace: 180,
    on(i, fresh) {
      const cold = fresh && open.x < .05; if (cold) measure();
      at = i; nav.classList.add('dk-on'); links.forEach((a, n) => a.classList.toggle('dk-at', n === i)); hand.style.pointerEvents = 'auto'; cards.forEach((c, n) => { c.style.pointerEvents = n === i ? 'auto' : 'none'; });
      front.forEach((s, n) => { if (cold || reduced) s.set(n === i ? 1 : 0); else s.to(n === i ? 1 : 0); });
      if (reduced) { open.set(1); return; } open.to(1); play(cards[i], cold ? 90 : 160); draw(links[i].firstElementChild);
    },
    off() { nav.classList.remove('dk-on'); hand.style.pointerEvents = 'none'; cards.forEach((c) => { c.style.pointerEvents = 'none'; }); if (reduced) open.set(0); else open.to(0); },
  });

  // ---- phones
  const m = h(`<div class="dk-m"><div class="dk-v">${list.map((s) => card(s, icon)).join('')}</div></div>`); document.body.append(m);
  const view = m.firstElementChild, big = [...view.children];
  let order = [0, 1, 2, 3], mw = W, from = { x: 0, y: 0 }, drag = 0, timers = [];
  const SEAT = [{ x: 0, y: 0, r: 0, s: 1 }, { x: 9, y: -17, r: 4, s: .97 }, { x: -11, y: -30, r: -5, s: .94 }, { x: 14, y: -42, r: 8, s: .91 }];
  const lay = () => {
    const any = deal.some((s) => s.x > .002); m.style.visibility = any ? 'visible' : 'hidden'; if (!any) return;
    big.forEach((c, i) => {
      const e = clamp(deal[i].x, 0, 1.05), p = clamp(pos[i].x, 0, 3), a = Math.min(2, Math.floor(p)), t = p - a, A = SEAT[a], B = SEAT[a + 1], fly = i === order[0] ? drag : out[i].x;
      const x = lerp(A.x, B.x, t) + fly, y = lerp(A.y, B.y, t) + Math.abs(fly) * .05, r = lerp(A.r, B.r, t) + fly * .045;
      c.style.transform = `translate3d(${lerp(from.x, x, e)}px, ${lerp(from.y, y, e)}px, 0) rotate(${lerp(i % 2 ? 24 : -24, r, e)}deg) scale(${lerp(.14, lerp(A.s, B.s, t), e)})`; c.style.opacity = clamp(deal[i].x * 5);
    });
  };
  const deal = big.map(() => spring(lay, { k: 150, c: 19 })), pos = big.map((_, i) => spring(lay, { k: 210, c: 22, x: i })), out = big.map(() => spring(lay, { k: 170, c: 22 }));
  const stack = () => order.forEach((n, k) => { big[n].style.zIndex = 9 - k; big[n].tabIndex = k ? -1 : 0; big[n].style.pointerEvents = k ? 'none' : 'auto'; });
  const next = (dir) => {
    const n = order[0]; out[n].set(drag); drag = 0; order = [...order.slice(1), n];
    // it leaves to the side, slips under the others at the far end, and settles at the back
    out[n].to(dir * (mw * .92)); order.forEach((c, k) => { if (c !== n) pos[c].to(k); }); play(big[order[0]], 60); ctx.feel.tap?.();
    big[n].style.pointerEvents = 'none'; timers.push(setTimeout(() => { stack(); pos[n].to(3); out[n].to(0); }, 190));
  };
  const settle = spring((x) => { drag = x; lay(); }, { k: 320, c: 24 });
  swipe(view, { start() { settle.stop(); }, move(dx) { drag = dx; lay(); }, end(dx, v) { if (Math.abs(dx) > 86 || Math.abs(v) > .45) next(Math.sign(Math.abs(v) > .45 ? v : dx)); else { settle.set(dx); settle.to(0); } } });
  big.forEach((c, i) => c.addEventListener('focus', () => { if (c.matches(':focus-visible') && order[0] !== i) { order = [...order.slice(order.indexOf(i)), ...order.slice(0, order.indexOf(i))]; order.forEach((n, k) => pos[n].to(k)); stack(); } }));
  const sh = sheet(ctx, m, {
    show(r) {
      timers.forEach(clearTimeout); mw = Math.min(W, innerWidth - 64); view.style.width = `${mw}px`; view.style.marginLeft = `${mw / -2}px`; big.forEach((c) => c.style.setProperty('--w', `${mw}px`));
      if (deal.every((s) => s.x < .01)) { order = [0, 1, 2, 3]; pos.forEach((s, i) => s.set(i)); out.forEach((s) => s.set(0)); drag = 0; const v = view.getBoundingClientRect(); from = { x: r.left + r.width / 2 - v.left - v.width / 2, y: r.top + 22 - v.top - H / 2 - H * .56 }; }
      stack(); if (reduced) { deal.forEach((s) => s.set(1)); return; }
      timers = [...order].reverse().map((n, k) => setTimeout(() => deal[n].to(1), k * 75)); play(big[order[0]], 420);
    },
    hide(instant) { timers.forEach(clearTimeout); if (instant) deal.forEach((s) => s.set(0)); else timers = order.map((n, k) => setTimeout(() => deal[n].to(0), k * 28)); },
  });
  return { open: sh.open, close: sh.close, toggle: sh.toggle, destroy() { unfollow(); sh.drop(); timers.forEach(clearTimeout); [open, settle, ...front, ...deal, ...pos, ...out].forEach((s) => s.stop()); nav.classList.remove('dk-on'); links.forEach((a) => a.classList.remove('dk-at')); [hand, m, style].forEach((n) => n.remove()); } };
}
