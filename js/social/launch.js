// take c, "launch": the icon turns into its app's own tile, and the tile opens into the profile the way an app opens on a
// phone. leaving folds it back into the icon; moving along folds one while the next opens.
// phones: a wallet. the four profiles rise as a stack with their heads showing and one open; press a head to open it.
import { lerp, clamp, h, addStyle, spring, follow, sheet } from './kit.js';
import { CSS as CARDS, TALL, TINT, card, play } from './cards.js';

const W = 340, HEAD = 60;
const CSS = `
.la { position: fixed; z-index: 60; left: 0; top: 0; width: ${W}px; visibility: hidden; pointer-events: none; will-change: transform, clip-path; } .la .sc { height: 100%; } .la .sc-ring-in { display: none; }
.la-h { position: fixed; z-index: 59; left: 0; top: 0; visibility: hidden; pointer-events: none; box-shadow: 0 0 0 1px rgba(31,29,27,.1), 0 28px 54px -22px rgba(31,29,27,.42); } :root[data-theme="dark"] .la-h { box-shadow: 0 0 0 1px rgba(241,239,232,.17), 0 28px 54px -22px #000; }
.la-c { position: absolute; inset: 0; z-index: 4; pointer-events: none; } .la-c svg { position: absolute; left: 0; top: 0; width: 21px; height: 21px; color: #fff; }
.la-w { position: fixed; z-index: 91; left: 50%; bottom: max(14px, env(safe-area-inset-bottom)); visibility: hidden; }
.la-w .sc { position: absolute; left: 0; top: 0; border-radius: 26px; will-change: transform, clip-path; }
.la-hd { position: relative; z-index: 2; flex: none; display: flex; align-items: center; gap: 11px; height: ${HEAD}px; padding: 0 18px 0 12px; font: 600 16px/1 var(--ui); background: var(--bg); } .la-hd i { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 10px; color: #fff; } .la-hd i svg { width: 21px; height: 21px; } .la-hd span { margin-left: auto; font-weight: 400; font-size: 14px; color: var(--dim); }
`;

export function mount(ctx) {
  const { nav, links, btn, list, icon, reduced } = ctx, style = addStyle(CARDS + CSS), tall = list.map((s) => TALL[s.label]);

  // ---- wide screens: a card per icon, each with its own spring, so one can close while another opens
  const apps = list.map((s, i) => {
    const el = h(`<div class="la" style="height:${tall[i]}px">${card(s, icon, { still: true })}<div class="la-c" style="background:${TINT[s.label]}">${icon(s.label)}</div></div>`), halo = h('<div class="la-h"></div>'); document.body.append(halo, el);
    const cover = el.lastElementChild, glyph = cover.firstElementChild; let r0 = null, left = 0, top = 0;
    const paint = (o) => {
      if (!r0) return; const v = o > .003 ? 'visible' : 'hidden'; el.style.visibility = halo.style.visibility = v; if (v === 'hidden') { links[i].firstElementChild.style.opacity = ''; return; }
      // the tile swells first, then lets go downwards into the card, which hangs below the row
      const a = clamp(o / .22), e = clamp((o - .22) / .78) + Math.max(0, o - 1), S = 36 * lerp(.6, 1, a), w = lerp(S, W, clamp(e)), H = lerp(S, tall[i], e), cx = lerp(r0.x, left + W / 2, clamp(e)), y = lerp(r0.y - S / 2, top, clamp(e)), rr = lerp(S * .29, 22, clamp(e)), t = Math.max(0, tall[i] - H);
      el.style.transform = `translate3d(${cx - W / 2}px, ${y}px, 0)`; el.style.clipPath = `inset(0px ${(W - w) / 2}px ${t}px ${(W - w) / 2}px round ${rr}px)`;
      Object.assign(halo.style, { transform: `translate3d(${cx - w / 2}px, ${y}px, 0)`, width: `${w}px`, height: `${H}px`, borderRadius: `${rr}px`, opacity: a });
      // the icon is back in its place once the tile has left it
      links[i].firstElementChild.style.opacity = Math.max(1 - a, clamp((e - .25) / .35));
      el.style.opacity = a; cover.style.opacity = 1 - clamp((e - .3) / .4); glyph.style.transform = `translate3d(${W / 2 - 10.5}px, ${H / 2 - 10.5}px, 0) scale(${lerp(1, 2.1, clamp(e))})`;
    };
    const s2 = spring(paint, { k: 210, c: 25 });
    return { el, halo, s: s2, measure() { const b = links[i].getBoundingClientRect(); r0 = { x: b.left + b.width / 2, y: b.top + 22 }; top = b.bottom + 8; left = clamp(r0.x - W / 2, 14, document.documentElement.clientWidth - 14 - W); } };
  });
  const cards = apps.map((a) => a.el.firstElementChild); let at = -1;
  const set = (i, on) => { const a = apps[i]; a.el.style.pointerEvents = on ? 'auto' : 'none'; a.el.style.zIndex = on ? 62 : 60; a.halo.style.zIndex = on ? 61 : 59; if (on && a.s.x < .02) a.measure(); if (reduced) a.s.set(on ? 1 : 0); else a.s.to(on ? 1 : 0); };
  const unfollow = follow(ctx, {
    extra: apps.map((a) => a.el), grace: 170,
    on(i) { if (at >= 0) set(at, false); at = i; set(i, true); if (!reduced) play(cards[i], 190); },
    off() { if (at >= 0) set(at, false); at = -1; },
  });

  // ---- phones
  const m = h(`<div class="la-w">${list.map((s) => card(s, icon, { head: `<div class="la-hd"><i style="background:${TINT[s.label]}">${icon(s.label)}</i>${s.label}<span>${s.handle}</span></div>` })).join('')}</div>`); document.body.append(m);
  const big = [...m.children]; let mw = W, sel = 0, from = { x: 0, y: 0 }, total = 0, timers = [];
  const lay = () => {
    const any = rise.some((s) => s.x > .002); m.style.visibility = any ? 'visible' : 'hidden'; if (!any) return;
    let y = 0;
    big.forEach((c, i) => {
      const g = clamp(grow[i].x, 0, 1.03), full = tall[i] + HEAD, vis = lerp(HEAD, full, g), e = clamp(rise[i].x, 0, 1.04), top = y + (total - used());
      // a closed card is only its head; the 26 under it stays tucked behind the next one
      const cut = Math.max(0, full - vis - (i < 3 ? 26 : 0)); c.style.clipPath = `inset(0px 0px ${cut}px 0px round 26px)`; c.lastElementChild.style.bottom = `${cut}px`;
      c.style.transform = `translate3d(${lerp(from.x, 0, e)}px, ${lerp(from.y, top, e)}px, 0) scale(${lerp(.3, 1, e)})`; c.style.opacity = clamp(rise[i].x * 5); y += vis;
    });
  };
  const used = () => big.reduce((n, _, i) => n + lerp(HEAD, tall[i] + HEAD, clamp(grow[i].x, 0, 1.03)), 0);
  const rise = big.map(() => spring(lay, { k: 170, c: 21 })), grow = big.map((_, i) => spring(lay, { k: 230, c: 27, x: i ? 0 : 1 }));
  const pick = (i, quiet) => { sel = i; big.forEach((c, n) => { c.setAttribute('aria-expanded', n === i); if (reduced || quiet) grow[n].set(n === i ? 1 : 0); else grow[n].to(n === i ? 1 : 0); }); if (!quiet && !reduced) play(big[i], 60); };
  big.forEach((c, i) => c.addEventListener('click', (e) => { if (i !== sel) { e.preventDefault(); pick(i); } }));
  const sh = sheet(ctx, m, {
    show(r) {
      timers.forEach(clearTimeout); mw = Math.min(W + 20, innerWidth - 24); total = 4 * HEAD + Math.max(...tall); Object.assign(m.style, { width: `${mw}px`, marginLeft: `${mw / -2}px`, height: `${total}px` }); big.forEach((c, i) => { c.style.setProperty('--w', `${mw}px`); c.style.height = `${tall[i] + HEAD}px`; });
      if (rise.every((s) => s.x < .01)) { const b = m.getBoundingClientRect(); from = { x: r.left + r.width / 2 - b.left - b.width / 2, y: r.top - b.top - 120 }; pick(3, true); }
      if (reduced) { rise.forEach((s) => s.set(1)); return; } timers = rise.map((s, i) => setTimeout(() => s.to(1), (3 - i) * 55)); play(big[sel], 260);
    },
    hide(instant) { timers.forEach(clearTimeout); if (instant) rise.forEach((s) => s.set(0)); else timers = rise.map((s, i) => setTimeout(() => s.to(0), i * 26)); },
  });
  return { open: sh.open, close: sh.close, toggle: sh.toggle, destroy() { unfollow(); sh.drop(); timers.forEach(clearTimeout); [...apps.map((a) => a.s), ...rise, ...grow].forEach((s) => s.stop()); links.forEach((a) => { a.firstElementChild.style.opacity = ''; }); apps.forEach((a) => { a.el.remove(); a.halo.remove(); }); [m, style].forEach((n) => n.remove()); } };
}
