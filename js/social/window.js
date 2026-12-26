// take a, "window": one window for all four. it grows out of the icon you're on, and moving along the row slides it from
// profile to profile while its edges ease to each one's own height.
// phones: the pill opens into the same window by the thumb, with its icons dropping into a row of tabs under it. swipe
// between profiles, press one to go.
import { lerp, clamp, h, addStyle, spring, follow, sheet, nests, swipe, draw } from './kit.js';
import { MAIL, bindMail } from './mail.js';
import { CSS as CARDS, TALL, card, play } from './cards.js';

const W = 340, GAP = 12, FULL = 336;
const CSS = `
.pw { position: fixed; z-index: 60; left: 0; top: 0; width: ${W}px; height: ${FULL}px; visibility: hidden; will-change: transform, clip-path; }
.pw-s { display: flex; align-items: flex-start; gap: ${GAP}px; will-change: transform; } .pw-s .sc { flex: none; border-radius: 22px; } .pw-s .sc-ring-in { display: none; }
.pw-h { position: fixed; z-index: 59; left: 0; top: 0; visibility: hidden; pointer-events: none; background: #fff; box-shadow: 0 0 0 1px rgba(31,29,27,.1), 0 2px 4px rgba(31,29,27,.04), 0 28px 54px -22px rgba(31,29,27,.4); }
:root[data-theme="dark"] .pw-h { background: #15161b; box-shadow: 0 0 0 1px rgba(241,239,232,.17), 0 28px 54px -22px #000; }
.so.pw-on .so-a:not(.pw-at) svg { opacity: .34; }
.pw-m { position: fixed; inset: 0; z-index: 91; visibility: hidden; pointer-events: none; }
.pw-v { position: absolute; left: 0; right: 0; bottom: calc(92px + max(10px, env(safe-area-inset-bottom))); height: 340px; pointer-events: auto; touch-action: none; will-change: transform; }
.pw-v .sc { position: absolute; left: 50%; bottom: 0; margin-left: calc(var(--w) / -2); border-radius: 28px; box-shadow: 0 26px 50px -26px rgba(31,29,27,.5); will-change: transform; }
.pw-t { position: absolute; left: 50%; bottom: max(18px, env(safe-area-inset-bottom)); width: 256px; height: 60px; margin-left: -128px; pointer-events: auto; }
.pw-t::before, .pw-i { content: ''; position: absolute; } .pw-i { left: 4px; top: 4px; width: 56px; height: 52px; border-radius: 26px; background: #1f1d1b; }
.pw-t::before { inset: 0; border-radius: 30px; background: #fff; box-shadow: 0 0 0 1px rgba(31,29,27,.12), 0 14px 28px -16px rgba(31,29,27,.4); opacity: var(--o, 0); }
.pw-t button { position: absolute; top: 0; width: 64px; height: 60px; display: grid; place-items: center; color: #1f1d1b; transition: color .18s; -webkit-tap-highlight-color: transparent; } .pw-t button.at { color: #fff; } .pw-t button svg { width: 23px; height: 23px; }
:root[data-theme="dark"] .pw-t::before { background: #15161b; box-shadow: 0 0 0 1px rgba(241,239,232,.17); } :root[data-theme="dark"] .pw-t button { color: #f6efd2; } :root[data-theme="dark"] .pw-i { background: #f6efd2; } :root[data-theme="dark"] .pw-t button.at { color: #14130f; }
`;

export function mount(ctx) {
  const { nav, links, btn, list, icon, reduced } = ctx, style = addStyle(CARDS + MAIL + CSS), tall = list.map((s) => TALL[s.label]);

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

  // ---- phones. only when the picker asks for this window there (index.js); otherwise another take owns the pill
  if (ctx.phoneTake !== 'window') return { open() {}, close() {}, toggle() {}, destroy() { email.stop(); unfollow(); [open, pan].forEach((s) => s.stop()); nav.classList.remove('pw-on'); links.forEach((a) => a.classList.remove('pw-at')); [win, halo, style].forEach((n) => n.remove()); } };
  const m = h(`<div class="pw-m"><div class="pw-v">${list.map((s) => card(s, icon)).join('')}</div><div class="pw-t"><i class="pw-i"></i>${list.map((s, i) => `<button type="button" aria-label="Show ${s.label}" style="left:${i * 64}px">${icon(s.label)}</button>`).join('')}</div></div>`);
  document.body.append(m); bindMail(m.querySelector('.li .sc-r'), ctx);
  const view = m.firstElementChild, big = [...view.children], bar = m.lastElementChild, ind = bar.firstElementChild, tabs = [...bar.querySelectorAll('button')];
  let mw = W, from = [], rise = 0, at = 0, base = 0;
  const lay = () => {
    const o = up.x, f = side.x, e = clamp(o, 0, 1.05); m.style.visibility = o > .002 ? 'visible' : 'hidden'; if (o <= .002) return;
    big.forEach((c, i) => {
      const d = i - f, a = Math.abs(d); c.style.visibility = a < 1.6 ? 'inherit' : 'hidden';
      // the one in front comes from the pill; its neighbours wait at the edges
      c.style.transform = `translate3d(${d * (mw + 12) + lerp(a < .5 ? from.x : 0, 0, e)}px, ${lerp(rise, 0, e)}px, 0) scale(${lerp(.22, 1, e) * lerp(1, .94, clamp(a))})`; c.style.opacity = clamp(o * 3 - (a > .5 ? 1.6 : 0));
    });
    ind.style.transform = `translate3d(${clamp(f, -.1, 3.1) * 64}px, 0, 0) scale(${clamp(e * 2 - 1)})`; bar.style.setProperty('--o', clamp(e * 2 - .8));
    tabs.forEach((b, i) => { const n = from.n?.[i]; b.style.transform = n && e < 1 ? `translate3d(${n.x * (1 - e)}px, ${n.y * (1 - Math.pow(clamp(e), 1 + i * .16))}px, 0) scale(${lerp(.72, 1, clamp(e))})` : 'none'; });
  };
  const up = spring(lay, { k: 190, c: 23 }), side = spring(lay, { k: 260, c: 28 });
  const go = (i, quiet) => { i = clamp(i, 0, 3); const moved = i !== at; at = i; tabs.forEach((b, n) => { b.classList.toggle('at', n === i); b.setAttribute('aria-pressed', n === i); }); big.forEach((c, n) => { c.tabIndex = n === i ? 0 : -1; }); if (reduced || quiet) side.set(i); else side.to(i); if (moved && !reduced && !quiet) { play(big[i]); ctx.feel.tap?.(); } };
  tabs.forEach((b, i) => b.addEventListener('click', (e) => { e.stopPropagation(); go(i); }));
  big.forEach((c, i) => c.addEventListener('click', (e) => { if (i !== at) { e.preventDefault(); go(i); } }));
  swipe(view, { start() { base = side.x; }, move(dx) { let x = base - dx / (mw + 12); if (x < 0) x *= .35; if (x > 3) x = 3 + (x - 3) * .35; side.set(x); }, end(dx, v) { const x = side.x, i = Math.abs(v) > .35 ? (v < 0 ? Math.floor(x) + 1 : Math.ceil(x) - 1) : Math.round(x); go(i); } });
  const sh = sheet(ctx, m, {
    show(r) {
      mw = Math.min(W, innerWidth - 44); big.forEach((c, i) => { c.style.setProperty('--w', `${mw}px`); c.style.height = `${tall[i] + 8}px`; });
      if (up.x < .01) { const v = view.getBoundingClientRect(), t = bar.getBoundingClientRect(), n = nests(btn); go(0, true); from = { x: r.left + r.width / 2 - innerWidth / 2, n: n.map((p, i) => ({ x: p.x - t.left - i * 64 - 32, y: p.y - t.top - 30 })) }; rise = r.top + 22 - (v.bottom - tall[0] / 2); }
      if (reduced) { up.set(1); m.animate([{ opacity: 0 }, { opacity: 1 }], 150); } else { up.to(1); play(big[at], 200); }
    },
    hide(instant) { if (instant) up.set(0); else up.to(0); },
  });
  return { open: sh.open, close: sh.close, toggle: sh.toggle, destroy() { email.stop(); unfollow(); sh.drop(); [open, pan, up, side].forEach((s) => s.stop()); nav.classList.remove('pw-on'); links.forEach((a) => a.classList.remove('pw-at')); [win, halo, m, style].forEach((n) => n.remove()); } };
}
