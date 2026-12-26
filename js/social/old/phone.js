// what the phone takes (calm.js, and one, low, column, drop, swipe on it) share: opening and closing,
// a spring that can change its stiffness mid-flight, the copy button and the email address.
import { phone } from './kit.js';
import { EMAIL } from '../../content.js';

export { EMAIL };
export const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const mail = `mailto:${EMAIL}`;
export const now = () => new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' }).format(new Date()).toLowerCase().replace(/\s/g, ' ');

// springs as [stiffness, damping]: arrivals overshoot a touch, departures never do
export const IN = [224, 25], OUT = [385, 39];

export function motion(draw, x = 0) {
  let v = 0, to = x, k = 300, c = 30, raf = 0, last = 0, done = null;
  const step = (t) => {
    let dt = Math.min(.05, Math.max(0, t - last) / 1000 || 1 / 60); last = t;
    for (; dt > 0; dt -= 1 / 240) { const s = Math.min(dt, 1 / 240); v += (-k * (x - to) - c * v) * s; x += v * s; }
    const scale = Math.max(1, Math.abs(to));
    if (Math.abs(x - to) < .0006 * scale && Math.abs(v) < .012 * scale) { x = to; v = 0; raf = 0; draw(x); const f = done; done = null; f?.(); return; }
    draw(x); raf = requestAnimationFrame(step);
  };
  return {
    get x() { return x; }, get v() { return v; }, get target() { return to; },
    to(t, [kk, cc] = IN, after = null, vel = null) { to = t; k = kk; c = cc; done = after; if (vel !== null) v = vel; if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } },
    set(t) { cancelAnimationFrame(raf); raf = 0; done = null; x = to = t; v = 0; draw(x); },
    stop() { cancelAnimationFrame(raf); raf = 0; done = null; },
  };
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  const t = Object.assign(document.createElement('textarea'), { value: text, readOnly: true });
  t.style.cssText = 'position:fixed;opacity:0;top:0';
  document.body.append(t); t.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch {}
  t.remove(); return ok;
}

// a button that says so once the address is on the clipboard. said: an aria-live node for screen readers
export function bindCopy(btn, ctx, { label, said }) {
  let t = 0;
  btn.addEventListener('click', async (e) => {
    e.preventDefault(); e.stopPropagation();
    const ok = await copyText(EMAIL);
    if (ok) ctx.feel.sparkle?.(e.clientX ? e.clientX / innerWidth : .5);
    btn.classList.toggle('done', ok);
    label?.(ok);
    if (said) said.textContent = ok ? 'Email address copied' : `Copy failed. The address is ${EMAIL}`;
    clearTimeout(t); t = setTimeout(() => { btn.classList.remove('done'); label?.(null); if (said) said.textContent = ''; }, 1900);
  });
  return () => clearTimeout(t);
}

// open and close for a full-screen layer. show(pillRect) and hide(instant, after) belong to the take; after() puts the layer away
export function overlay(ctx, { root, show, hide }) {
  const main = document.querySelector('main');
  let open = false, pushed = false, skip = 0, keys = false, gen = 0;
  root.style.visibility = 'hidden'; root.inert = true;
  const focusables = () => [...root.querySelectorAll('a[href], button')].filter((n) => !n.disabled && n.tabIndex !== -1 && n.getClientRects().length);
  const key = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); api.close(); return; }
    if (e.key !== 'Tab') return;
    const all = focusables(), i = all.indexOf(document.activeElement);
    e.preventDefault(); all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus();
  };
  const size = () => { if (!phone()) api.close({ instant: true }); };
  const pop = () => { if (skip) { skip--; return; } if (open) api.close({ fromPop: true }); };
  addEventListener('popstate', pop);
  const api = {
    get isOpen() { return open; },
    // lock: false while the finger that opened it is still down (an inert page would drop the gesture)
    open({ lock = true } = {}) {
      if (open || !phone()) return false;
      open = true; gen++;
      keys = document.activeElement === ctx.btn && ctx.btn.matches(':focus-visible');
      const r = ctx.btn.getBoundingClientRect();
      root.style.visibility = 'visible'; root.inert = false; ctx.expanded(true);
      history.pushState({ ...history.state, so: 1 }, ''); pushed = true;
      addEventListener('keydown', key); addEventListener('resize', size);
      show(r);
      if (lock) api.lock();
      return true;
    },
    lock() {
      if (!open) return;
      main.inert = true;
      if (keys) focusables()[0]?.focus({ preventScroll: true });
    },
    close({ instant = false, fromPop = false } = {}) {
      if (!open) return;
      open = false;
      const g = gen, inside = root.contains(document.activeElement);
      main.inert = false;
      removeEventListener('keydown', key); removeEventListener('resize', size);
      if (pushed && !fromPop && history.state?.so) { skip++; history.back(); }
      pushed = false;
      root.inert = true; ctx.expanded(false);
      hide(instant || ctx.reduced, () => { if (g === gen && !open) root.style.visibility = 'hidden'; });
      if (inside || keys) ctx.btn.focus({ preventScroll: true, focusVisible: keys });
    },
    toggle() { open ? api.close() : api.open(); },
    drop() { api.close({ instant: true }); removeEventListener('popstate', pop); root.remove(); },
  };
  // the page behind stays put
  root.addEventListener('touchmove', (e) => { if (!e.target.closest?.('[data-scroll]')) e.preventDefault(); }, { passive: false });
  root.addEventListener('wheel', (e) => { if (!e.target.closest?.('[data-scroll]')) e.preventDefault(); }, { passive: false });
  return api;
}

export const SHARED = `
.ph { position: fixed; inset: 0; z-index: 91; font: 400 15px/1.4 var(--ui); color: #1f1d1b; -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; --dim: rgba(31,29,27,.62); --hair: rgba(31,29,27,.11); --card: #fff; --ink: #1f1d1b; --ink-on: #fff; --press: rgba(31,29,27,.06); }
.ph a { color: inherit; text-decoration: none; }
.ph button { font: inherit; color: inherit; }
.ph :is(a, button):focus-visible { outline: 2px solid currentColor; outline-offset: -3px; }
.ph-scrim { position: absolute; inset: 0; background: rgba(31,29,27,.2); opacity: 0; touch-action: none; }
.ph .cp { display: grid; place-items: center; }
.ph .cp svg { display: none; grid-area: 1 / 1; width: 19px; height: 19px; }
@media (max-width: 360px) { .ph .cp { min-width: 44px !important; width: 44px; padding: 0 !important; } .ph .cp span { display: none; } .ph .cp .c-copy { display: block; } .ph .cp.done .c-copy { display: none; } .ph .cp.done .c-done { display: block; } }
.ph-said { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
:root[data-theme="dark"] .ph { color: #f6efd2; --dim: rgba(246,239,210,.64); --hair: rgba(246,239,210,.13); --card: #121317; --ink: #f6efd2; --ink-on: #14130f; --press: rgba(246,239,210,.08); }
:root[data-theme="dark"] .ph-scrim { background: rgba(0,0,0,.62); }
`;
