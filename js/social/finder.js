// finder: the four living cards as a deck, one in front and the next ones waiting behind it, over the page gone out of
// focus. the pill's icons come down into a column beside it, as tall as the card; a dark tab sits on the one that's showing.
// slide the thumb down the column, or push the card itself, and the front card lifts away. press the pill, hold and slide
// does it all in one movement. a tap on the card, or on the tab again, opens the profile
import { CSS as CARDS, card, play } from './cards.js';
import { stage } from './stage.js';
import { lerp, clamp } from './kit.js';
import { motion, mail, now, EMAIL } from './phone.js';

// how far the front card travels to leave, in card heights: far enough to be off the next one before it fades
const LIFT = .92;
const CSS = `
.fi { --sh: 0 0 0 .5px rgba(31,29,27,.11), 0 1px 3px rgba(31,29,27,.05), 0 10px 22px -12px rgba(31,29,27,.13); --deep: 0 54px 64px -26px rgba(31,29,27,.3); }
:root[data-theme="dark"] .fi { --sh: 0 0 0 .5px rgba(241,239,232,.2), 0 10px 22px -12px rgba(0,0,0,.7); --deep: 0 54px 64px -24px rgba(0,0,0,.8); }
.fi .ph-scrim { background: rgba(255,255,255,.84); -webkit-backdrop-filter: blur(24px) saturate(1.6); backdrop-filter: blur(24px) saturate(1.6); } :root[data-theme="dark"] .fi .ph-scrim { background: rgba(6,7,10,.64); }
.fi .st-g { background: var(--card); box-shadow: 0 0 0 .5px rgba(31,29,27,.12), 0 6px 16px -6px rgba(31,29,27,.2); }
.fi-d { position: absolute; will-change: transform; touch-action: none; } .fi-i { position: absolute; inset: 0; border-radius: 26px; will-change: transform; transform-origin: 50% 100%; }
.fi-c { background: var(--card); box-shadow: var(--sh); } .fi-c .sc { height: 100%; --w: 100%; border-radius: inherit; } .fi-c .sc.gh { --w: var(--cw); } .fi-c .sc-ring-in { display: none; }
/* one soft shadow for the whole deck; four of them on top of each other go muddy */
.fi-g { position: absolute; inset: 12px 22px 8px; border-radius: 26px; box-shadow: var(--deep); }
/* the deck's cards are all one height, so the shorter profiles give it to their pictures, and instagram to its face */
.fi .li .sc-r { padding-top: 12px; } .fi .li .sc-b { height: 96px; } .fi .x .sc-b { height: 136px; } .fi .gh .sc-g { margin: 18px auto 0; padding: 0; } .fi .gh .sc-t { padding-bottom: 18px; }
.fi .ig { text-align: center; } .fi .ig .sc-top { flex-direction: column; gap: 10px; padding-top: 18px; } .fi .ig .sc-ring { width: 100px; height: 100px; } .fi .ig .sc-ring svg { width: 100%; height: 100%; } .fi .ig .sc-me { width: 88px; height: 88px; } .fi .ig .sc-c { justify-content: center; gap: 28px; margin-top: 6px; } .fi .ig .sc-bio { padding-top: 10px; }
.fi.sm .x .sc-r { gap: 10px; font-size: 13px; }
.fi-v { position: absolute; inset: 0; border-radius: inherit; background: var(--card); pointer-events: none; }
/* the email is a card like the rest, built like instagram's: a face, who and when, then copy or write */
.fi-em { display: flex; flex-direction: column; align-items: center; padding: 18px 16px 16px; box-sizing: border-box; text-align: center; }
.fi-em .fi-face { display: grid; place-items: center; flex: none; width: 100px; height: 100px; margin-bottom: 18px; border-radius: 50%; background: rgba(128, 124, 116, .12); } .fi-face svg { width: 38px; height: 38px; }
.fi-em > a { font: 600 min(17px, var(--fs))/1.3 var(--ui); letter-spacing: -.012em; padding: 4px 0; overflow-wrap: anywhere; } .fi-em p { margin: 2px 0 0; color: var(--dim); font: 400 14px/20px var(--ui); }
.fi-em > div { display: grid; grid-template-columns: 1fr 1fr; align-self: stretch; gap: 8px; margin-top: auto; }
.fi .fi-em > div > * { height: 44px; display: grid; place-items: center; border-radius: 22px; font: 600 15px/1 var(--ui); background: var(--ink); color: var(--ink-on); } .fi .fi-em > div > button { background: rgba(128, 124, 116, .14); color: inherit; }
.fi-r { position: absolute; width: 52px; pointer-events: auto; touch-action: none; } .fi-r button { position: absolute; left: 0; width: 100%; }
/* the tab carries its own light copy of the column, so an icon turns over exactly where the tab's edge crosses it */
.fi-k { position: absolute; left: 4px; top: 0; width: 44px; height: 44px; overflow: hidden; border-radius: 50%; background: var(--ink); color: var(--ink-on); pointer-events: none; will-change: transform; }
.fi-k b { position: absolute; left: 0; top: 0; } .fi-k svg { position: absolute; left: 11px; width: 22px; height: 22px; }
.fi-e { position: absolute; left: 15px; margin-top: -11px; pointer-events: none; } .fi-e svg { display: block; width: 22px; height: 22px; }
`;
export function mount(ctx) {
  const { btn, list, icon, reduced } = ctx, all = [...list.map((s) => s.label), 'Email'], N = all.length;
  let g = null, at = 0;
  const html = `<div class="fi-d"><i class="fi-g"></i>${list.map((s) => `<div class="fi-i fi-c">${card(s, icon, { write: false, eager: true })}<i class="fi-v"></i></div>`).join('')}<div class="fi-i fi-c fi-em"><span class="fi-face">${icon('Email')}</span><a href="${mail}" aria-label="Write an email to ${EMAIL}">${EMAIL}</a><p></p><div><button type="button" class="st-cp">Copy</button><a href="${mail}" aria-label="Write an email">Write</a></div><i class="fi-v"></i></div></div>
    <div class="fi-r">${all.map((n) => `<button type="button" aria-label="${n}"></button>`).join('')}<i class="fi-e">${icon('Email')}</i><i class="fi-k"><b>${all.map((n) => icon(n)).join('')}</b></i></div>`;

  const st = stage(ctx, { cls: 'fi', css: CARDS + CSS, html, pull: false, enter: [105, 20], leave: [190, 28],
    measure(r) {
      const rx = innerWidth - 38, W = Math.min(340, rx - 34 - 16), H = 322, left = rx - 34 - W, top = Math.max(r.bottom + 16, Math.min(innerHeight - H - 60, (innerHeight - H) * .4)), step = (H - 44) / (N - 1);
      g = { rx, W, H, left, top, step, y0: top + 22, px: r.left + r.width / 2, py: r.top + 22 };
      Object.assign(deck.style, { left: `${left}px`, top: `${top}px`, width: `${W}px`, height: `${H}px` }); deck.style.setProperty('--cw', `${W}px`); deck.style.setProperty('--fs', `${Math.min(24, W / 14)}px`);
      Object.assign(rail.style, { left: `${rx - 26}px`, top: `${top}px`, height: `${H}px` });
      tabs.forEach((n, i) => { n.style.top = `${i * step + 22 - step / 2}px`; n.style.height = `${step}px`; }); mailIc.style.top = `${step * 4 + 22}px`; [...copy.children].forEach((n, i) => { n.style.top = `${i * step + 11}px`; });
      root.classList.toggle('sm', W < 270);
      // more sky over github's flowers, as many rows as the card has room for
      const cell = (W - 36 - 61.6) / 15 + 4.4, sky = Math.max(0, Math.floor((H - 18 - 66 - 12) / cell) - 8);
      grid.querySelectorAll('.fi-x').forEach((n) => n.remove()); grid.insertAdjacentHTML('afterbegin', '<i class="fi-x"></i>'.repeat(sky * 15)); grid.insertAdjacentHTML('beforeend', '<i class="fi-x"></i>'.repeat(15));
      clock.textContent = `${now()} in Bengaluru`;
    },
    opened() { at = -1; pos.set(0); set(0, true); if (!reduced) play(items[0].firstElementChild, 200); },
    draw,
  });
  const { $, root, icons } = st, deck = $('.fi-d'), items = [...root.querySelectorAll('.fi-i')], veils = [...root.querySelectorAll('.fi-v')], rail = $('.fi-r'), knob = $('.fi-k'), copy = knob.firstElementChild, tabs = [...rail.querySelectorAll('button')], mailIc = $('.fi-e'), clock = $('.fi-em p');
  const grid = $('.gh .sc-g');
  items.forEach((n, i) => { n.style.zIndex = N - i; });
  const pos = motion(() => draw(st.go.x));

  function draw(u) {
    if (!g) return;
    const { rx, W, H, left, top, step, y0, px, py } = g, c = clamp(u), p = pos.x, s = lerp(.16, 1, u);
    // the deck grows out of the pill and goes back into it
    deck.style.transform = `translate3d(${lerp(px - left - W / 2, 0, u)}px, ${lerp(py - top - H / 2, 0, u)}px, 0) scale(${s})`; deck.style.opacity = clamp(c * 3 - .35);
    items.forEach((n, i) => {
      const d = i - p;
      // waiting: a step further back each, its lower edge showing. leaving: up and away, still solid until it's well clear
      if (d >= 0) { const q = Math.min(d, 3) * lerp(.2, 1, c); n.style.transform = `translate3d(0, ${q * 13 - q * q * .8}px, 0) scale(${1 - q * .062})`; n.style.opacity = clamp(3.4 - d); }
      else { const q = -d; n.style.transform = `translate3d(0, ${-q * H * LIFT}px, 0) scale(${1 - q * .04})`; n.style.opacity = clamp((1 - q) / .34); }
      n.style.visibility = n.style.opacity > 0 ? 'inherit' : 'hidden';
      if (veils[i]) veils[i].style.opacity = clamp(d) * .55 + clamp(d - 1) * .2;
    });
    knob.style.transform = `translate3d(0, ${p * step}px, 0) scale(${lerp(.4, 1, c)})`; copy.style.transform = `translate3d(0, ${-p * step}px, 0)`; knob.style.opacity = clamp(c * 7 - 5.6);
    icons.forEach((_, n) => st.fly(n, u, { x: rx, y: y0 + n * step }));
    mailIc.style.opacity = clamp(c * 2.4 - 1.4); mailIc.style.transform = `translateY(${lerp(-26, 0, c)}px)`;
  }
  function set(i, quiet) {
    if (i === at) return; at = i;
    tabs.forEach((n, k) => { n.setAttribute('aria-pressed', k === i); n.setAttribute('aria-label', k === i ? `Open ${all[k]}` : `Show ${all[k]}`); }); items.forEach((n, k) => { n.inert = k !== i; });
    if (!quiet) ctx.feel.tap?.();
  }
  const rest = (i) => { set(i); if (reduced) pos.set(i); else pos.to(i, [120, 22]); };
  // the tab leans towards whichever icon is nearest, so it clicks from one to the next instead of sliding evenly
  const scrub = (y) => { const v = clamp((y - g.y0) / g.step, 0, N - 1), i = Math.round(v), f = v - i, to = i + Math.sign(f) * Math.pow(Math.abs(f * 2), 2.6) / 2; set(i); if (reduced) pos.set(i); else pos.to(to, [520, 42]); };
  const go = (i) => items[i].querySelector('a').click();

  let d = null, ate = 0;
  rail.addEventListener('pointerdown', (e) => { if (e.isPrimary) d = { id: e.pointerId, y: e.clientY, on: false }; });
  rail.addEventListener('pointermove', (e) => { if (!d || e.pointerId !== d.id) return; if (!d.on) { if (Math.abs(e.clientY - d.y) < 6) return; d.on = true; try { rail.setPointerCapture(e.pointerId); } catch {} } scrub(e.clientY); });
  const up = (e) => { if (!d || e.pointerId !== d.id) return; const s = d; d = null; if (!s.on) return; ate = performance.now(); rest(at); };
  rail.addEventListener('pointerup', up); rail.addEventListener('pointercancel', up);
  tabs.forEach((n, i) => n.addEventListener('click', () => { if (performance.now() - ate < 350) return; if (i === at) go(i); else rest(i); }));

  // the front card can be pushed up for the next one, or down for the one before
  let m = null;
  deck.addEventListener('pointerdown', (e) => { if (e.isPrimary) m = { id: e.pointerId, y: e.clientY, on: false, base: 0, last: e.clientY, t: e.timeStamp, v: 0 }; });
  deck.addEventListener('pointermove', (e) => {
    if (!m || e.pointerId !== m.id) return;
    if (!m.on) { if (Math.abs(e.clientY - m.y) < 8) return; m.on = true; m.y = e.clientY; m.base = pos.x; try { deck.setPointerCapture(e.pointerId); } catch {} return; }
    const dt = e.timeStamp - m.t; if (dt > 0) m.v = m.v * .35 + ((e.clientY - m.last) / dt) * .65; m.last = e.clientY; m.t = e.timeStamp;
    const v = m.base - (e.clientY - m.y) / (g.H * LIFT); pos.set(clamp(v, 0, N - 1));
  });
  const let_go = (e) => { if (!m || e.pointerId !== m.id) return; const s = m; m = null; if (!s.on) return; ate = performance.now(); const v = e.timeStamp - s.t > 90 || e.type === 'pointercancel' ? 0 : s.v, from = Math.round(s.base); rest(clamp(Math.abs(v) > .3 ? from - Math.sign(v) : Math.abs(pos.x - from) > .2 ? from + Math.sign(pos.x - from) * Math.max(1, Math.round(Math.abs(pos.x - from))) : from, 0, N - 1)); };
  deck.addEventListener('pointerup', let_go); deck.addEventListener('pointercancel', let_go);
  deck.addEventListener('click', (e) => { if (performance.now() - ate < 350) { e.preventDefault(); e.stopPropagation(); } }, true);

  // the pill itself: held, it opens under the finger, which then runs straight on down the column
  let p = null, held = 0, t = 0; const ac = new AbortController(), o = { signal: ac.signal }, was = btn.style.touchAction; btn.style.touchAction = 'none';
  const start = () => { clearTimeout(t); if (!p || p.on) return; if (st.open({ lock: false }) === false) { p = null; return; } p.on = true; };
  btn.addEventListener('pointerdown', (e) => { if (!e.isPrimary || st.sh.isOpen) return; p = { id: e.pointerId, y: e.clientY, on: false }; clearTimeout(t); t = setTimeout(start, 240); }, o);
  btn.addEventListener('pointermove', (e) => { if (!p || e.pointerId !== p.id) return; if (!p.on && e.clientY - p.y > 12) start(); if (p?.on && e.clientY > g.y0 - g.step * .6) scrub(e.clientY); }, o);
  const lift = (e) => { clearTimeout(t); if (!p || e.pointerId !== p.id) return; const s = p; p = null; if (!s.on) return; held = performance.now(); st.deafen(); st.sh.lock(); if (st.sh.isOpen) rest(at); };
  btn.addEventListener('pointerup', lift, o); btn.addEventListener('pointercancel', lift, o); btn.addEventListener('contextmenu', (e) => e.preventDefault(), o);
  btn.addEventListener('click', (e) => { if (performance.now() - held < 400) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true, ...o });
  return { open: st.open, close: st.close, toggle: st.toggle, destroy() { clearTimeout(t); ac.abort(); btn.style.touchAction = was; pos.stop(); st.destroy(); } };
}
