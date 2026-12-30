// what the window (wide screens) and the finder (phones) share, and following the pointer along the row

export const EASE = 'cubic-bezier(.23, 1, .32, 1)';
export const phone = () => matchMedia('(max-width: 640px)').matches;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const addStyle = (text) => { const s = document.createElement('style'); s.textContent = text; document.head.append(s); return s; };
export const attrs = (s) => `href="${s.href}" target="_blank" rel="noopener me" aria-label="${s.label}, ${s.handle} (opens in a new tab)"`;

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

// where each of the pill's small icons sits, for things that fly out of them
export const nests = (btn) => [...btn.querySelectorAll('svg')].map((s) => { const r = s.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });

// an icon that draws itself, stroke after stroke
export function draw(svg, delay = 0) {
  svg.querySelectorAll('path').forEach((p, i) => {
    p.setAttribute('pathLength', '1');
    p.animate([{ strokeDasharray: '1 1', strokeDashoffset: 1, opacity: 0 }, { opacity: 1, offset: .15 }, { strokeDasharray: '1 1', strokeDashoffset: 0, opacity: 1 }],
      { duration: 440, delay: delay + i * 45, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'backwards' });
  });
}
