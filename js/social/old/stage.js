// what the phone's take stands on: a veil over the page, the pill folding into its own cross right where it was pressed,
// and a pull down to put it all away. nothing here draws a panel; each take brings only its own pieces.
// a take gives measure(pillRect) and draw(u), u going 0 to 1 as it opens, and .st-w on anything that simply fades in
import { h, addStyle, nests, EASE } from './kit.js';
import { overlay, motion, lerp, clamp, bindCopy, SHARED } from './phone.js';

const CSS = `
.st .ph-scrim { background: var(--veil, rgba(255,255,255,.92)); } :root[data-theme="dark"] .st .ph-scrim { background: var(--veil-n, rgba(0,0,0,.86)); }
.st-b { position: absolute; inset: 0; pointer-events: none; will-change: transform; touch-action: none; } .st-b :is(a, button) { pointer-events: auto; touch-action: none; }
.st button { padding: 0; border: 0; background: none; cursor: pointer; }
.st-ic { position: absolute; left: 0; top: 0; width: 22px; height: 22px; pointer-events: none; will-change: transform; } .st-ic svg { display: block; width: 22px; height: 22px; }
.st-g { position: absolute; height: 36px; border-radius: 18px; box-shadow: inset 0 0 0 1px rgba(128,124,116,.32); pointer-events: none; }
.st .st-x { position: absolute; width: 44px; height: 44px; display: grid; place-items: center; } .st-x svg { width: 19px; height: 19px; }
`;
export function stage(ctx, { cls, css, html, measure, draw, enter = [150, 23], leave = [260, 33], opened, closed, leaving, rise = 200, pull: pulls = true }) {
  const { btn, icon, reduced, list } = ctx, style = addStyle(SHARED + CSS + css);
  const root = h(`<div class="ph st ${cls}" id="so-panel" role="dialog" aria-modal="true" aria-label="Find me elsewhere"><div class="ph-scrim"></div><div class="st-g"></div>${list.map((s) => `<i class="st-ic">${icon(s.label)}</i>`).join('')}<div class="st-b">${html}</div><button type="button" class="st-x" aria-label="Close">${icon('close')}</button><span class="ph-said" role="status"></span></div>`);
  document.body.append(root);
  const $ = (s) => root.querySelector(s), scrim = $('.ph-scrim'), ghost = $('.st-g'), body = $('.st-b'), x = $('.st-x'), icons = [...root.querySelectorAll('.st-ic')], words = [...root.querySelectorAll('.st-w')], said = $('.ph-said');
  const cp = $('.st-cp'), stopCopy = cp ? bindCopy(cp, ctx, { said, label: (ok) => { cp.textContent = ok ? 'Copied' : ok === false ? 'Failed' : 'Copy'; } }) : () => {};
  let pill = null, nest = [], anims = [];
  const paint = () => {
    if (!pill) return;
    const u = go.x, c = clamp(u), y = pull.x, w = lerp(pill.width, 36, c);
    body.style.transform = `translate3d(0, ${y}px, 0)`;
    scrim.style.opacity = clamp(c * 1.5) * (1 - clamp(y / 520));
    ghost.style.transform = `translate3d(${pill.right - w - lerp(0, 4, c)}px, ${pill.top + 4}px, 0)`; ghost.style.width = `${w}px`;
    x.style.opacity = clamp(c * 2.6 - 1.4); x.firstElementChild.style.transform = `rotate(${lerp(-90, 0, c)}deg)`;
    draw(u, y);
  };
  const go = motion(paint), pull = motion(paint);
  const api = {
    root, $, icons, said, go, pull, paint,
    // each icon on its way from the pill to where it lands. the one furthest along the pill leaves first
    fly(i, u, to, y = 0, size = 22, lag = (3 - i) * .045) {
      const t = clamp((u - lag) / (1 - lag), 0, 1.03), n = nest[i], cx = lerp(n.x, to.x, t), cy = lerp(n.y, to.y + y, t);
      icons[i].style.transform = `translate3d(${cx - 11}px, ${cy - 11}px, 0) scale(${lerp(18, size, clamp(t)) / 22})`; return t;
    },
  };
  const show = (r) => {
    pill = r; nest = nests(btn); body.style.transform = 'none'; pull.set(0); measure(r, api); btn.style.opacity = 0;
    Object.assign(x.style, { left: `${r.right - 44}px`, top: `${r.top}px` });
    anims.forEach((a) => a.cancel()); anims = [];
    opened?.(api);
    if (reduced) { go.set(1); root.animate([{ opacity: 0 }, { opacity: 1 }], 160); return; }
    paint(); go.to(1, enter);
    anims = words.map((n, i) => n.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: rise + i * 40, easing: EASE, fill: 'backwards' }));
  };
  const hide = (instant, after) => {
    leaving?.(instant);
    const end = () => { btn.style.opacity = ''; anims.forEach((a) => a.cancel()); anims = []; closed?.(); after(); };
    if (instant) { go.set(0); pull.set(0); end(); return; }
    anims.forEach((a) => a.cancel()); anims = words.map((n) => n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' }));
    pull.to(0, [260, 32]); go.to(0, leave, end);
  };
  const sh = overlay(ctx, { root, show, hide });
  x.addEventListener('click', () => sh.close()); scrim.addEventListener('click', () => { if (performance.now() - ate > 350) sh.close(); });

  let d = null, ate = 0;
  if (pulls) {
    root.addEventListener('pointerdown', (e) => { if (e.isPrimary) d = { id: e.pointerId, y: e.clientY, x: e.clientX, on: false, last: e.clientY, t: e.timeStamp, v: 0 }; });
    root.addEventListener('pointermove', (e) => {
      if (!d || e.pointerId !== d.id) return;
      if (!d.on) { const dy = Math.abs(e.clientY - d.y); if (dy < 8 || dy < Math.abs(e.clientX - d.x)) return; d.on = true; d.y = e.clientY; try { root.setPointerCapture(e.pointerId); } catch {} return; }
      const dt = e.timeStamp - d.t; if (dt > 0) d.v = d.v * .35 + ((e.clientY - d.last) / dt) * .65; d.last = e.clientY; d.t = e.timeStamp;
      const to = e.clientY - d.y; pull.set(to >= 0 ? to : -Math.sqrt(-to) * 2);
    });
    const up = (e) => { if (!d || e.pointerId !== d.id) return; const s = d; d = null; if (!s.on) return; ate = performance.now(); const v = e.timeStamp - s.t > 90 ? 0 : s.v; if (e.type !== 'pointercancel' && (v > .45 || (pull.x > 100 && v > -.1))) sh.close(); else pull.to(0, [300, 32]); };
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    root.addEventListener('click', (e) => { if (performance.now() - ate < 350) { e.preventDefault(); e.stopPropagation(); } }, true);
  }
  // the finger that opened this by holding the pill lifts over it: that click isn't meant for anything here
  let deaf = 0; api.deafen = () => { deaf = performance.now(); };
  root.addEventListener('click', (e) => { if (performance.now() - deaf < 400) { e.preventDefault(); e.stopPropagation(); } }, true);
  root.addEventListener('dragstart', (e) => e.preventDefault());
  return Object.assign(api, { sh, open: (o) => sh.open(o), close: sh.close, toggle: sh.toggle, destroy() { sh.drop(); go.stop(); pull.stop(); stopCopy(); btn.style.opacity = ''; style.remove(); } });
}
