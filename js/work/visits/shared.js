// what every counter shares: number formatting, the eye toggle, the reveal on sight, and a tiny pixel font
import { css } from '../../content.js';

const nf = new Intl.NumberFormat('en');
export const fmt = (n) => nf.format(n);

// ' since 14 nov' (with the year once it isn't this one), or nothing when posthog didn't say
export function since(s) {
  if (!s) return '';
  const d = new Date(`${s}T00:00:00Z`);
  if (Number.isNaN(+d)) return '';
  const opts = { day: 'numeric', month: 'short', timeZone: 'UTC', ...(d.getUTCFullYear() !== new Date().getFullYear() && { year: 'numeric' }) };
  return ` since ${d.toLocaleDateString('en-GB', opts).toLowerCase()}`;
}

// 3x5 digits, row by row; the comma is one column wide
export const DIGITS = {
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001',
  5: '111100111001111', 6: '111100111101111', 7: '111001001010010', 8: '111101111101111', 9: '111101111001111',
  ',': '00011',
};
export const glyphW = (ch) => (ch === ',' ? 1 : 3);
export const lit = (ch, x, y) => DIGITS[ch][y * glyphW(ch) + x] === '1';

// the eye: a small pixel eye in a round button. pressed = uniques
const EYE = ['..xxxxx..', '.x..o..x.', 'x..ooo..x', '.x..o..x.', '..xxxxx..'];
const eyeSvg = `<svg viewBox="0 0 9 5" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" d="${
  EYE.flatMap((r, y) => [...r].map((c, x) => (c === '.' ? '' : `M${x} ${y}h1v1h-1z`))).join('')}"/></svg>`;
export const eye = () => `<button type="button" class="vz-eye" aria-pressed="false" aria-label="show unique visitors">${eyeSvg}</button>`;

export function wireEye(root, toggle) {
  const btn = root.querySelector('.vz-eye');
  if (!btn) return () => {};
  const click = () => {
    const on = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? 'show all visits' : 'show unique visitors');
    toggle(on);
  };
  btn.addEventListener('click', click);
  return () => btn.removeEventListener('click', click);
}

// once, when the counter is properly on screen; at once with reduced motion or no observer
export function onSight(el, reduced, fn) {
  if (reduced || !('IntersectionObserver' in window)) { fn(); return () => {}; }
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { threshold: 0.4 });
  io.observe(el);
  return () => io.disconnect();
}

// pixel cells as svg paths, one per colour
export function cells(rows, colours, ox = 0, oy = 0) {
  const by = {};
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (colours[c]) (by[colours[c]] ||= []).push(`M${x + ox} ${y + oy}h1v1h-1z`); }));
  return Object.entries(by).map(([fill, d]) => `<path fill="${fill}" d="${d.join('')}"/>`).join('');
}

let styled = false;
export function baseCss() {
  if (styled) return;
  styled = true;
  css(`
.end-visits:empty { display: none; }
.vz { display: grid; justify-items: center; gap: 16px; padding: clamp(48px, 6vw, 72px) 0 clamp(24px, 3vw, 40px); color: var(--e-ink); text-align: center; }
.vz-row { display: flex; align-items: center; justify-content: center; gap: 12px; max-width: 100%; }
.vz-line { margin: 0; min-width: 0; font: 400 12.5px/1.45 var(--e-mono); color: var(--e-ink2); text-wrap: balance; text-align: left; }
.vz-line b, .vz-num { font-weight: 500; color: var(--e-ink); font-variant-numeric: tabular-nums; }
.vz-eye { flex: none; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 99px; cursor: pointer;
  color: var(--e-ink); background: transparent; box-shadow: inset 0 0 0 1px var(--e-line2); -webkit-tap-highlight-color: transparent; touch-action: manipulation;
  transition: background-color .25s var(--e-ease), color .25s var(--e-ease), box-shadow .25s var(--e-ease), transform .16s var(--e-ease); }
.vz-eye svg { width: 18px; height: 10px; display: block; }
.vz-eye[aria-pressed="true"] { background: var(--e-ink); color: var(--e-paper); box-shadow: inset 0 0 0 1px var(--e-ink); }
.vz-eye:active { transform: scale(.94); }
.wk-end .vz-eye:focus-visible { outline: 2px solid var(--e-ink); outline-offset: 3px; border-radius: 99px; }
@media (hover: hover) and (pointer: fine) { .vz-eye[aria-pressed="false"]:hover { background: var(--e-wash); box-shadow: inset 0 0 0 1px var(--e-ink2); } }
`);
}
