// where the visitors are: press the line and a card grows out of it (a sheet from the bottom on phones) holding one
// sentence, a dotted world with a dot for every country (sized by its people, the top three named) and one line that
// reads whichever country you're on. hover a dot, or press and drag across the map (a note per country, like the
// days), or focus it and use the arrow keys. nothing loads until someone reaches for the line; countries under five
// people never reach the page
import { getPlaces } from './places-data.js';
import { useCss, fmt, plural, country, sinceText } from './shared.js';

const CSS = `
.vp-host { position: relative; }
.vp {
  position: absolute;
  z-index: 48; /* over the seam (44 at night), under the dock (50) */
  bottom: calc(100% + 6px);
  left: 50%;
  width: min(440px, calc(100vw - 24px));
  box-sizing: border-box;
  padding: 18px 18px 14px;
  border-radius: 20px;
  background: var(--f-paper);
  box-shadow: 0 0 0 var(--f-hair) var(--f-line2), 0 18px 40px -18px rgba(0, 0, 0, .22), 0 3px 10px -4px rgba(0, 0, 0, .08);
  translate: calc(-50% + var(--dx, 0px)) 0;
  font: 400 13px/1.45 var(--f-sans);
  color: var(--f-ink3);
  text-align: start;
  visibility: hidden;
  opacity: 0;
  clip-path: var(--from, inset(40% 30% 0 30% round 12px));
}
:root[data-theme="dark"] .vp { box-shadow: 0 0 0 var(--f-hair) var(--f-line2), 0 18px 40px -18px rgba(0, 0, 0, .8); }
.vp[data-open] { visibility: visible; opacity: 1; clip-path: inset(0 round 20px); }
.sf .vp-head { margin: 0; font-size: 15px; line-height: 1.35; color: var(--f-ink2); text-wrap: balance; }
.vp-head b { font-weight: 500; color: var(--f-ink); font-variant-numeric: tabular-nums; }
.vp-since { color: var(--f-ink3); }
.vp-map { position: relative; margin: 18px 0 14px; color: var(--f-ink); touch-action: pan-y; border-radius: 6px; outline: none; -webkit-tap-highlight-color: transparent; }
.vp-map:focus-visible { outline: 2px solid var(--f-ink); outline-offset: 6px; }
.vp-map canvas { display: block; width: 100%; height: auto; }
.vp-tag { position: absolute; top: 0; left: 0; padding: 0 0 0 8px; font: 400 12px/1 var(--f-sans); color: var(--f-ink2); white-space: nowrap; pointer-events: none; text-shadow: 0 0 2px var(--f-paper), 0 0 2px var(--f-paper), 0 0 4px var(--f-paper); translate: var(--x) calc(var(--y) - 50%); transition: opacity 200ms var(--f-ease); }
.vp-tag[data-left] { padding: 0 8px 0 0; translate: calc(var(--x) - 100%) calc(var(--y) - 50%); }
.vp-tag b { font-weight: 500; color: var(--f-ink); font-variant-numeric: tabular-nums; }
.vp-tag[data-quiet] { opacity: 0; }
.vp-map[data-hot] .vp-tag:not([data-on]) { opacity: 0; }
.vp-map[data-hot] .vp-tag[data-on] { opacity: 1; }
.sf .vp-read { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 2px 12px; margin: 0; min-height: 1.45em; font-variant-numeric: tabular-nums; }
.vp-read b { font-weight: 500; color: var(--f-ink); }
.vp-read > span:first-child { color: var(--f-ink2); }
.vp-read > span:last-child { flex: none; }
@media (prefers-reduced-motion: no-preference) {
  .vp { transition: clip-path 340ms var(--f-morph), opacity 200ms var(--f-ease), visibility 0s linear 340ms; }
  .vp[data-open] { transition: clip-path 560ms var(--f-morph), opacity 160ms var(--f-ease), visibility 0s; }
  .vp > * { transition: opacity 280ms var(--f-ease), filter 280ms var(--f-ease); }
  .vp[data-open] > * { transition-delay: calc(120ms + var(--k, 0) * 70ms); }
  .vp:not([data-open]) > * { opacity: 0; filter: blur(3px); transition-duration: 120ms; }
  .vp:not([data-open]) .vp-tag { opacity: 0; }
  .vp[data-open] .vp-tag:not([data-quiet]) { transition-delay: calc(900ms + var(--r, 0) * 90ms); }
  .vp[data-open] .vp-map[data-hot] .vp-tag { transition-delay: 0s; }
}
/* phones: a sheet from the bottom edge, over the dock, rather than a card over the footer's own lines */
@media (max-width: 560px) {
  .vp { position: fixed; z-index: 60; left: 8px; right: 8px; bottom: max(8px, env(safe-area-inset-bottom)); width: auto; padding: 20px 18px 18px; border-radius: 24px; translate: 0 calc(100% + 24px); clip-path: none; }
  .vp[data-open] { translate: 0 0; clip-path: none; box-shadow: 0 0 0 var(--f-hair) var(--f-line2), 0 -8px 40px -12px rgba(0, 0, 0, .2), 0 0 0 100vmax rgba(0, 0, 0, .14); }
  :root[data-theme="dark"] .vp[data-open] { box-shadow: 0 0 0 var(--f-hair) var(--f-line2), 0 0 0 100vmax rgba(0, 0, 0, .55); }
  .vp-map { margin: 20px -4px 16px; }
}
@media (max-width: 560px) and (prefers-reduced-motion: no-preference) {
  .vp { transition: translate 300ms var(--f-ease), opacity 200ms var(--f-ease) 100ms, box-shadow 300ms var(--f-ease), visibility 0s linear 300ms; }
  .vp[data-open] { transition: translate 520ms var(--f-morph), opacity 120ms var(--f-ease), box-shadow 400ms var(--f-ease), visibility 0s; }
}
@media (max-width: 560px) and (prefers-reduced-motion: reduce) { .vp { translate: 0 0; } }
`;

let atlas;
const loadAtlas = () => (atlas ||= import('./atlas-data.js'));
const warm = () => { getPlaces(); loadAtlas(); };

const ease = (x) => 1 - (1 - x) ** 3;
const spring = (x) => 1 - Math.exp(-6 * x) * Math.cos(9 * x); // a little overshoot, then settles
const short = (c) => country(c).replace(/^the /, '');
const share = (n, all) => { const p = (n / all) * 100; return p < 1 ? 'under 1%' : `${Math.round(p)}%`; };

// the map: land as faint dots, a dot per country. onHot(i) hears the country you're on (-1 for none)
function map(places, data, { reduced, onHot }) {
  const { W, H, DOTS, decode } = data;
  const cells = decode();
  const pts = places.filter(([c]) => DOTS[c]).map(([c, n], rank) => ({ c, n, rank, at: DOTS[c] }));
  const max = Math.max(1, ...pts.map((p) => p.n));
  const wrap = document.createElement('div');
  wrap.className = 'vp-map';
  wrap.innerHTML = '<canvas aria-hidden="true"></canvas>';
  const cv = wrap.querySelector('canvas');
  const g = cv.getContext('2d');
  const tags = pts.map((p) => {
    const t = document.createElement('span');
    t.className = 'vp-tag';
    t.setAttribute('aria-hidden', 'true');
    t.style.setProperty('--r', String(p.rank));
    t.innerHTML = `${short(p.c)} <b>${fmt(p.n)}</b>`;
    if (p.rank >= 3) t.setAttribute('data-quiet', '');
    wrap.append(t);
    return t;
  });

  let pitch = 0, ink = '#000', t0 = -1e9, raf = 0, hot = -1;
  const r0 = (p) => pitch * (.55 + 1.5 * Math.sqrt(p.n / max));
  const xy = (p) => [(p.at[0] + .5) * pitch, (p.at[1] + .5) * pitch];

  const size = () => {
    const w = wrap.clientWidth;
    if (!w) return false;
    pitch = w / W;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(H * pitch * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    ink = getComputedStyle(wrap).color;
    tags.forEach((t, i) => {
      const [x, y] = xy(pts[i]);
      const left = x > w * .74;
      t.toggleAttribute('data-left', left);
      t.style.setProperty('--x', `${left ? x - r0(pts[i]) : x + r0(pts[i])}px`);
      t.style.setProperty('--y', `${y}px`);
    });
    return true;
  };

  // land sweeps in west to east over .7s, the dots follow biggest first; stops drawing once it has settled
  const frame = (now) => {
    const e = reduced ? 1e9 : now - t0;
    g.clearRect(0, 0, wrap.clientWidth, H * pitch);
    g.fillStyle = ink;
    const sweep = ease(Math.min(1, e / 700)) * (W + 8);
    const dot = Math.max(.6, pitch * .2);
    for (let r = 0; r < H; r++) {
      for (let c = 0; c < W; c++) {
        if (cells[r * W + c] < 0) continue;
        const k = Math.max(0, Math.min(1, (sweep - c) / 8));
        if (!k) continue;
        g.globalAlpha = .17 * k;
        g.beginPath();
        g.arc((c + .5) * pitch, (r + .5) * pitch, dot, 0, 6.2832);
        g.fill();
      }
    }
    let done = sweep >= W + 8;
    pts.forEach((p, i) => {
      const k = Math.max(0, Math.min(1, (e - 520 - p.rank * 60) / 520));
      if (k < 1) done = false;
      if (!k) return;
      const [x, y] = xy(p);
      const rr = r0(p) * spring(k);
      const on = hot === i;
      g.globalAlpha = (on ? .18 : .09) * Math.min(1, k * 2);
      g.beginPath(); g.arc(x, y, rr * (on ? 2.6 : 2.3), 0, 6.2832); g.fill();
      g.globalAlpha = (hot >= 0 && !on ? .4 : 1) * Math.min(1, k * 2);
      g.beginPath(); g.arc(x, y, rr, 0, 6.2832); g.fill();
    });
    g.globalAlpha = 1;
    raf = done ? 0 : requestAnimationFrame(frame);
  };
  const redraw = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); };

  const light = (i, sound = false) => {
    if (i === hot) return;
    hot = i;
    wrap.toggleAttribute('data-hot', i >= 0);
    tags.forEach((t, k) => t.toggleAttribute('data-on', k === i));
    redraw();
    onHot(i >= 0 ? pts[i] : null);
    if (sound && i >= 0) {
      const b = cv.getBoundingClientRect();
      document.dispatchEvent(new CustomEvent('foot:scrub', { detail: { v: pts[i].n / max, x: (b.left + xy(pts[i])[0]) / innerWidth } }));
    }
  };
  // the nearest dot; a hover has to be close, a finger takes whichever is nearest
  const near = (e, any) => {
    const b = cv.getBoundingClientRect();
    const x = e.clientX - b.left, y = e.clientY - b.top;
    let best = -1, dist = any ? Infinity : 18;
    pts.forEach((p, i) => { const [px, py] = xy(p); const q = Math.hypot(px - x, py - y) - r0(p); if (q < dist) { dist = q; best = i; } });
    return best;
  };
  let down = false;
  const press = (e) => { down = true; try { cv.setPointerCapture(e.pointerId); } catch {} light(near(e, true), true); };
  const move = (e) => { if (down) light(near(e, true), true); else if (e.pointerType === 'mouse') light(near(e, false)); };
  const lift = () => { down = false; };
  const leave = (e) => { if (e.pointerType === 'mouse' && !down && !wrap.matches(':focus-visible')) light(-1); };
  // keys go through the countries biggest first
  const key = (e) => {
    const n = pts.length;
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let to;
    if (k) to = hot < 0 ? (k > 0 ? 0 : n - 1) : Math.max(0, Math.min(n - 1, hot + k));
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = n - 1;
    else return;
    e.preventDefault();
    e.stopPropagation();
    light(to, true);
  };
  if (pts.length) {
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'slider');
    wrap.setAttribute('aria-label', 'Countries, biggest first');
    wrap.setAttribute('aria-valuemin', '1');
    wrap.setAttribute('aria-valuemax', String(pts.length));
    cv.addEventListener('pointerdown', press);
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', lift);
    cv.addEventListener('pointercancel', lift);
    cv.addEventListener('pointerleave', leave);
    wrap.addEventListener('keydown', key);
  }

  // redraw for a new width or theme
  const ro = new ResizeObserver(() => { if (pitch && Math.abs(wrap.clientWidth / W - pitch) > .01 && size()) redraw(); });
  ro.observe(wrap);
  const mo = new MutationObserver(() => { if (size()) redraw(); });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  return {
    el: wrap,
    pts,
    play() { if (!size()) return; t0 = performance.now(); redraw(); },
    reset() { light(-1); },
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); mo.disconnect(); },
  };
}

// the days line hands over its button: card({ btn, root, reduced, visits }) returns its cleanup
export function card({ btn, root, reduced, visits: d }) {
  if (!btn) return () => {};
  useCss('vc-css-places', CSS);
  const host = root.parentElement;
  host.classList.add('vp-host');
  const box = document.createElement('div');
  box.className = 'vp';
  box.id = 'vp-' + Math.random().toString(36).slice(2, 7);
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Where visitors are');
  box.inert = true;
  host.append(box);
  btn.setAttribute('aria-controls', box.id);
  btn.setAttribute('aria-haspopup', 'dialog');
  btn.setAttribute('aria-label', btn.getAttribute('aria-label').replace('Show more', 'Show where they are'));

  let m = null, open = false, gone = false, loading = false, io = null, playT = 0;

  // keep the card on screen, and start its clip from the line's own box
  const place = () => {
    box.style.setProperty('--dx', '0px');
    const r = box.getBoundingClientRect();
    const pad = 12;
    const dx = r.left < pad ? pad - r.left : r.right > innerWidth - pad ? innerWidth - pad - r.right : 0;
    box.style.setProperty('--dx', dx + 'px');
    const b = btn.getBoundingClientRect();
    const c = { left: r.left + dx, right: r.right + dx, top: r.top, bottom: r.bottom };
    const ins = (v) => Math.max(0, v).toFixed(1) + 'px';
    box.style.setProperty('--from', `inset(${ins(b.top - c.top)} ${ins(c.right - b.right)} ${ins(c.bottom - b.bottom)} ${ins(b.left - c.left)} round 10px)`);
  };

  const build = (places, data) => {
    const all = d.visitors;
    const countries = Math.max(d.countries || 0, places.length);
    const since = sinceText(d.since, true);
    const head = document.createElement('p');
    head.className = 'vp-head';
    head.innerHTML = `<b>${fmt(all)}</b> ${plural(all, 'person', 'people')} from <b>${fmt(countries)}</b> ${plural(countries, 'country', 'countries')}` +
      (since ? ` <span class="vp-since">${since}</span>` : '');
    const read = document.createElement('p');
    read.className = 'vp-read';
    const top = places.slice(0, 2).map(([c]) => country(c));
    const hint = matchMedia('(pointer: coarse)').matches ? 'Drag across the map' : 'Hover a dot';
    const resting = `<span>Most are in ${top.join(' and ')}</span><span>${hint}</span>`;
    read.innerHTML = resting;
    m = map(places, data, {
      reduced,
      onHot(p) {
        if (!p) { read.innerHTML = resting; m.el.removeAttribute('aria-valuenow'); m.el.removeAttribute('aria-valuetext'); return; }
        const say = `${fmt(p.n)} ${plural(p.n, 'person', 'people')} in ${country(p.c)}`;
        read.innerHTML = `<span><b>${fmt(p.n)}</b> ${plural(p.n, 'person', 'people')} in ${country(p.c)}</span><span>${share(p.n, all)}</span>`;
        m.el.setAttribute('aria-valuenow', String(p.rank + 1));
        m.el.setAttribute('aria-valuetext', `${say}, ${share(p.n, all)} of everyone`);
      },
    });
    box.append(head, m.el, read);
    [...box.children].forEach((x, k) => x.style.setProperty('--k', String(k)));
  };

  const outside = (e) => { if (open && !box.contains(e.target) && !btn.contains(e.target)) hide(); };
  const esc = (e) => { if (e.key === 'Escape' && open) { hide(true); e.preventDefault(); } };

  const show = async (keyboard) => {
    if (!m) {
      if (loading) return;
      loading = true;
      btn.setAttribute('aria-busy', 'true');
      const [places, data] = await Promise.all([getPlaces(), loadAtlas().catch(() => null)]);
      btn.removeAttribute('aria-busy');
      loading = false;
      if (gone || m) return;
      // nothing to show: stay closed, and the next press asks again
      if (!places || !data) return;
      build(places, data);
    }
    open = true;
    place();
    box.getBoundingClientRect();
    box.inert = false;
    box.setAttribute('data-open', '');
    btn.setAttribute('aria-expanded', 'true');
    // the map draws itself in once the card has begun to open
    clearTimeout(playT);
    playT = setTimeout(() => open && m.play(), reduced ? 0 : 160);
    if (keyboard) m.el.focus({ preventScroll: true });
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', esc);
    addEventListener('resize', place);
    // scrolled away: put it back
    io?.disconnect();
    io = new IntersectionObserver((es) => { if (!es[0].isIntersecting) hide(); });
    io.observe(btn);
  };
  const hide = (focus = false) => {
    if (!open) return;
    open = false;
    clearTimeout(playT);
    place();
    box.removeAttribute('data-open');
    box.inert = true;
    btn.setAttribute('aria-expanded', 'false');
    m?.reset();
    if (focus || box.contains(document.activeElement)) btn.focus({ preventScroll: true });
    document.removeEventListener('pointerdown', outside, true);
    document.removeEventListener('keydown', esc);
    removeEventListener('resize', place);
    io?.disconnect();
  };
  const click = (e) => (open ? hide() : show(e.detail === 0));

  btn.addEventListener('pointerenter', warm);
  btn.addEventListener('focus', warm);
  btn.addEventListener('pointerdown', warm);
  btn.addEventListener('click', click);
  return () => {
    gone = true;
    hide();
    btn.removeEventListener('pointerenter', warm);
    btn.removeEventListener('focus', warm);
    btn.removeEventListener('pointerdown', warm);
    btn.removeEventListener('click', click);
    m?.destroy();
    box.remove();
    host.classList.remove('vp-host');
  };
}
