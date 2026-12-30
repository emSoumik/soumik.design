// night · the seam between the garden and the projects, at night. The day's stitched pixel border becomes
// a row of small flowers of light on the same rhythm (a flower every six cells, a seed between), where the meadow
// sinks into the dark: the grass fades to black as you leave the garden, and the flowers light one by one, left to
// right, as you cross the seam, so it scrubs back with the scroll like the day's stitch does. dev only.
import { blooms, drawBloom, drawGlow, ease, back, fit } from './bloom.js';

const ORDER = ['frost', 'cobalt', 'rose', 'amber'];
const SEED = [.45, 1, .82];
const CSS = `
:root[data-theme="dark"] .seam { background: none; animation: none; clip-path: none; z-index: 44; }
/* the meadow sinks into the dark as you leave it */
:root[data-theme="dark"] .seam::before { content: ''; position: absolute; left: calc(-1 * var(--gut)); right: calc(-1 * var(--gut)); top: -180px; bottom: 0;
  background: linear-gradient(to bottom, rgba(0,0,0,0), rgba(0,0,0,.5) 45%, rgba(0,0,0,.9) calc(100% - 44px), #000 calc(100% - 28px)); opacity: var(--ns-dusk, 1); pointer-events: none; }
.ns-cv { position: absolute; left: calc(-1 * var(--gut)); width: calc(100% + 2 * var(--gut)); top: -28px; height: calc(100% + 56px); pointer-events: none; display: none; }
:root[data-theme="dark"] .ns-cv { display: block; }
`;

export function nightSeam() {
  const seam = document.querySelector('.seam');
  if (!seam) return;
  const root = document.documentElement, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const cv = document.createElement('canvas'); cv.className = 'ns-cv'; cv.setAttribute('aria-hidden', 'true'); seam.append(cv);
  const ctx = cv.getContext('2d');
  let dark = false, seen = false, raf = 0, last = 0, p = 0, items = [], moved = false, lastDusk = '', baked = false, laid = false, cvW = 0, cvH = 0, cvD = 1;

  function syncBox() {
    cvW = cv.clientWidth; cvH = cv.clientHeight;
    cvD = cvW ? cv.width / cvW : 1;
  }

  // the day's tile: 24 cells, flowers centred on cells 1, 7, 13, 19 and leaves on 4, 10, 16, 22
  function lay() {
    syncBox();
    const c = parseFloat(getComputedStyle(seam).getPropertyValue('--c')) || 7;
    const W = seam.clientWidth, gut = (cvW - W) / 2;
    items = [];
    for (let k = 0; ; k++) {
      const fx = (1.5 + 6 * k) * c, sx = (4.5 + 6 * k) * c;
      if (fx > W) break;
      items.push({ x: gut + fx, u: fx / W, kind: ORDER[k % 4], c, on: reduced ? 0 : null, off: null });
      if (sx < W) items.push({ x: gut + sx, u: sx / W, seed: true, c, on: reduced ? 0 : null, off: null });
    }
  }
  function progress() {
    const r = seam.getBoundingClientRect(), H = innerHeight;
    p = reduced ? 1 : Math.min(1, Math.max(0, (H - r.top - .1 * H) / (.35 * H)));
    const dusk = reduced ? '1' : Math.min(1, Math.max(0, (H - r.top) / (.4 * H))).toFixed(2);
    if (dusk !== lastDusk) { lastDusk = dusk; seam.style.setProperty('--ns-dusk', dusk); }
  }

  function draw(now) {
    const t = now / 1000;
    if (!cvW || !cvH) { if (fit(cv)) lay(); else syncBox(); }
    const y = cvH / 2;
    ctx.setTransform(cvD, 0, 0, cvD, 0, 0); ctx.clearRect(0, 0, cvW, cvH);
    ctx.globalCompositeOperation = 'lighter';
    let busy = false;
    for (const it of items) {
      const want = p > it.u * .92 + .04;
      if (want && it.on === null) { it.on = now; it.off = null; }
      if (!want && it.on !== null && !reduced) { it.off ??= now; if (now - it.off > 260) { it.on = null; it.off = null; } }
      if (it.on === null) continue;
      const age = reduced ? 1e4 : now - it.on, k = ease(age / 650), out = it.off ? 1 - (now - it.off) / 260 : 1;
      if (age < 900 || it.off) busy = true;
      const breath = reduced ? 1 : .86 + .14 * Math.sin(t * 1.1 + it.x * .031);
      if (it.seed) { drawGlow(ctx, it.x, y, it.c * .9, SEED, .7 * k * out * breath); continue; }
      const S = it.c * 6.2 * (.45 + .55 * back(age / 700)), flare = reduced ? 0 : Math.exp(-age / 260);
      drawBloom(ctx, it.kind, it.x, y, S, k * out * breath, reduced ? 0 : t + it.x * .01, reduced ? 0 : Math.sin(t * .3 + it.x) * .08);
      if (flare > .02) drawBloom(ctx, it.kind, it.x, y, S * 1.6, flare * .7 * out, t);
    }
    ctx.globalCompositeOperation = 'source-over';
    return busy;
  }
  function loop(now) {
    raf = 0;
    if (!dark || !seen || document.hidden) return;
    if (!laid) { laid = true; bake(); fit(cv); lay(); moved = true; }
    if (moved) { moved = false; progress(); }
    if (now - last > 32) { last = now; const busy = draw(now); if (reduced && !busy) return; }
    raf = requestAnimationFrame(loop);
  }
  const bake = () => { if (!baked) { baked = true; blooms(); } };
  const kick = () => {
    if (!dark || !seen || document.hidden) return;
    if (!raf) raf = requestAnimationFrame(loop);
  };

  // defer baking off the sunset dark-mode flip: bake only once the visitor scrolls near the seam
  new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; moved = true; kick(); }, { rootMargin: '80px 0px' }).observe(seam);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  addEventListener('scroll', () => { if (dark && seen) { moved = true; kick(); } }, { passive: true });
  const coarse = matchMedia('(pointer: coarse)');
  let lastW = innerWidth, rzT = 0;
  addEventListener('resize', () => {
    if (!dark || (innerWidth === lastW && coarse.matches)) return;
    lastW = innerWidth;
    clearTimeout(rzT);
    rzT = setTimeout(() => { if (laid) { fit(cv); lay(); progress(); } kick(); }, 150);
  });
  const sync = () => {
    const on = root.dataset.theme === 'dark';
    if (on === dark) return;
    dark = on;
    if (on) { moved = true; kick(); }
  };
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  sync();
}
