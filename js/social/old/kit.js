// what the social takes share: a spring that keeps its speed when it's turned round, following the pointer along the
// row, the phone's open and close, and the garden's flowers as svg
import { FLOWERS } from '../../garden/flora.js';

export const EASE = 'cubic-bezier(.23, 1, .32, 1)';
export const phone = () => matchMedia('(max-width: 640px)').matches;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const addStyle = (text) => { const s = document.createElement('style'); s.textContent = text; document.head.append(s); return s; };
export const attrs = (s) => `href="${s.href}" target="_blank" rel="noopener me" aria-label="${s.label}, ${s.handle} (opens in a new tab)"`;

export function spring(draw, { k = 260, c = 30, x = 0 } = {}) {
  let v = 0, to = x, raf = 0, last = 0;
  const step = (now) => {
    let dt = Math.min(.05, Math.max(0, now - last) / 1000 || 1 / 60); last = now;
    for (; dt > 0; dt -= 1 / 240) { const s = Math.min(dt, 1 / 240); v += (-k * (x - to) - c * v) * s; x += v * s; }
    if (Math.abs(x - to) < .0008 && Math.abs(v) < .01) { x = to; v = 0; raf = 0; draw(x); return; }
    draw(x); raf = requestAnimationFrame(step);
  };
  return {
    get x() { return x; }, get to_() { return to; },
    to(t) { to = t; if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } },
    set(t) { cancelAnimationFrame(raf); raf = 0; x = to = t; v = 0; draw(x); },
    stop() { cancelAnimationFrame(raf); raf = 0; },
  };
}

// wide screens: which icon the mouse or the keyboard is on. on(i, fresh) when it changes, off() a moment after leaving
// both the row and any of the extra nodes, so crossing a gap doesn't close it
export function follow({ nav, links }, { on, off, extra = [], grace = 110 }) {
  let at = -1, t = 0;
  const ac = new AbortController(), o = { signal: ac.signal };
  const go = (i) => { clearTimeout(t); if (i === at) return; const fresh = at < 0; at = i; on(i, fresh); };
  const leave = (now) => { clearTimeout(t); if (at < 0) return; t = setTimeout(() => { at = -1; off(); }, now === true ? 0 : grace); };
  links.forEach((a, i) => {
    a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') go(i); }, o);
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) go(i); }, o);
    a.addEventListener('blur', leave, o);
  });
  nav.addEventListener('pointerleave', leave, o);
  extra.forEach((n) => { n.addEventListener('pointerenter', () => clearTimeout(t), o); n.addEventListener('pointerleave', leave, o); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') leave(true); }, o);
  addEventListener('scroll', () => leave(true), { passive: true, ...o });
  // already on one when this arrived
  const i = links.findIndex((a) => a.matches(':hover')); if (i >= 0 && !matchMedia('(hover: none)').matches) go(i);
  return () => { clearTimeout(t); ac.abort(); };
}

// phones: a white wash, the panel, and the pill turned into a cross in the very same place. show(instant)/hide(instant)
// belong to the take; the page underneath doesn't scroll or plant while it's up
const SHEET = `
.so-wash { position: fixed; inset: 0; z-index: 90; background: rgba(255,255,255,.88); opacity: 0; pointer-events: none; transition: opacity .28s ${EASE}; touch-action: none; }
:root[data-theme="dark"] .so-wash { background: rgba(0,0,0,.82); }
.so-wash.on { opacity: 1; pointer-events: auto; }
.so-x { position: fixed; z-index: 93; display: grid; place-items: center; height: 44px; color: #fff; opacity: 0; visibility: hidden; transition: opacity .16s, visibility 0s .16s; -webkit-tap-highlight-color: transparent; }
.so-x::before { content: ''; position: absolute; inset: 4px 0; z-index: -1; border-radius: 18px; background: #1f1d1b; }
.so-x svg { width: 19px; height: 19px; transform: rotate(-90deg); transition: transform .4s ${EASE}; }
.so-x.on { opacity: 1; visibility: visible; transition: opacity .16s; } .so-x.on svg { transform: none; }
:root[data-theme="dark"] .so-x { color: #14130f; } :root[data-theme="dark"] .so-x::before { background: #f6efd2; }
@media (prefers-reduced-motion: reduce) { .so-x svg { transition: none; transform: none; } }`;
export function sheet(ctx, panel, { show, hide }) {
  const style = addStyle(SHEET), wash = h('<div class="so-wash"></div>'), x = h(`<button class="so-x" type="button" aria-label="Close">${ctx.icon('close')}</button>`);
  let open = false;
  panel.id = 'so-panel'; panel.inert = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Social profiles');
  document.body.append(wash, x);
  const key = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); api.close(); return; }
    if (e.key !== 'Tab') return;
    const all = [x, ...panel.querySelectorAll('a')], i = all.indexOf(document.activeElement);
    e.preventDefault(); all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
  };
  const size = () => { if (!phone()) api.close({ instant: true }); };
  const api = {
    open() {
      if (open || !phone()) return;
      const r = ctx.btn.getBoundingClientRect(), keys = ctx.btn.matches(':focus-visible');
      open = true; Object.assign(x.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px` });
      panel.inert = false; ctx.expanded(true); show(r); wash.classList.add('on'); x.classList.add('on');
      addEventListener('keydown', key); addEventListener('resize', size);
      if (keys) x.focus({ preventScroll: true });
    },
    close({ instant = false } = {}) {
      if (!open) return;
      open = false; const inside = panel.contains(document.activeElement) || document.activeElement === x;
      ctx.expanded(false); hide(instant || ctx.reduced); wash.classList.remove('on'); x.classList.remove('on');
      removeEventListener('keydown', key); removeEventListener('resize', size);
      if (inside) ctx.btn.focus({ preventScroll: true });
      panel.inert = true;
    },
    toggle() { open ? api.close() : api.open(); },
    drop() { api.close({ instant: true }); wash.remove(); x.remove(); style.remove(); },
  };
  x.addEventListener('click', () => api.close()); wash.addEventListener('click', () => api.close());
  wash.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  return api;
}

// where each of the pill's small icons sits, for things that fly out of them
export const nests = (btn) => [...btn.querySelectorAll('svg')].map((s) => { const r = s.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });

// a garden flower on a stem, one rect per cell
const GREEN = { G: '#2f8f3e', g: '#1d6b2c', L: '#45a84f', l: '#86d06c' };
export function flower(kind, form = -1, pal = 0, stem = 6) {
  const f = FLOWERS[kind].forms.at(form), c = { ...GREEN, ...f.pals[pal % f.pals.length] };
  const w = Math.max(...f.head.map((r) => r.length)), n = f.head.length, foot = f.foot ?? Math.floor(w / 2);
  let out = '';
  const px = (x, y, col) => { out += `<rect x="${x}" y="${y}" width="1.03" height="1.03" fill="${col}"/>`; };
  for (let y = n - 1; y < n + stem; y++) px(foot, y, y % 3 ? GREEN.G : GREEN.g);
  if (stem > 3) [[-1, stem - 3, 'L'], [-2, stem - 4, 'G'], [1, stem - 2, 'L'], [2, stem - 3, 'G']].forEach(([x, y, k]) => px(foot + x, n + y, GREEN[k]));
  f.head.forEach((row, y) => [...row].forEach((ch, x) => { if (c[ch]) px(x, y, c[ch]); }));
  return { w, n: n + stem, svg: `<svg viewBox="0 0 ${w} ${n + stem}" shape-rendering="crispEdges" aria-hidden="true">${out}</svg>` };
}

// an icon that draws itself, stroke after stroke
export function draw(svg, delay = 0) {
  svg.querySelectorAll('path').forEach((p, i) => {
    p.setAttribute('pathLength', '1');
    p.animate([{ strokeDasharray: '1 1', strokeDashoffset: 1, opacity: 0 }, { opacity: 1, offset: .15 }, { strokeDasharray: '1 1', strokeDashoffset: 0, opacity: 1 }],
      { duration: 440, delay: delay + i * 45, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'backwards' });
  });
}

// a finger or mouse moving a row of cards sideways. move(dx) while it's down, end(dx, speed) after; a drag swallows the
// click that follows it, so a link under it only opens on a true press
export function swipe(node, { start, move, end }) {
  let from = null, last = null, v = 0, drag = false, ate = 0;
  node.addEventListener('pointerdown', (e) => { if (!e.isPrimary) return; from = { x: e.clientX, y: e.clientY }; last = { x: e.clientX, t: e.timeStamp }; v = 0; drag = false; });
  node.addEventListener('pointermove', (e) => {
    if (!from || !e.isPrimary) return;
    const dx = e.clientX - from.x;
    if (!drag) { if (Math.hypot(dx, e.clientY - from.y) < 8) return; drag = true; node.setPointerCapture(e.pointerId); from.x = e.clientX; start?.(); return; }
    const dt = e.timeStamp - last.t; if (dt > 0) v = v * .4 + ((e.clientX - last.x) / dt) * .6; last = { x: e.clientX, t: e.timeStamp };
    move(dx);
  });
  const up = (e) => { if (!from) return; const dx = e.clientX - from.x; from = null; if (!drag) return; ate = performance.now(); end(e.type === 'pointercancel' ? 0 : dx, e.timeStamp - last.t > 90 ? 0 : v); };
  node.addEventListener('pointerup', up); node.addEventListener('pointercancel', up);
  node.addEventListener('click', (e) => { if (performance.now() - ate < 350) { e.preventDefault(); e.stopPropagation(); } }, true);
}
