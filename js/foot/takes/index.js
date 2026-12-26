// PROTOTYPE, dev only: a take on the footer's lower half (the time and the visitors, with the capsule moved down beside them).
// picked in the Dev panel's Footer tab or with ?foot=0|1|2|3 (0 is the shipped footer), remembered in this browser.
// plan and verdicts: ./README.md. once one is picked it moves into the footer and this folder goes
import { devDock } from '../../devdock.js';
import { getVisits } from '../visits.js';
import { getPlaces } from '../counter/places-data.js';
import { useCss, fmt, plural, sinceText } from '../counter/shared.js';
import { icon } from '../../icons.js';
import { whereYouAre, setSky } from './world.js';
import { TOPS, topNow, setTop } from './tops.js';

const KEY = 'foot-take';
const TAKES = [
  { n: '0', name: 'Shipped' },
  { n: '1', name: 'Meadow', load: () => import('./horizon.js'), skin: 'meadow' },
  { n: '2', name: 'Map', load: () => import('./map.js') },
  { n: '3', name: 'Orbit', load: () => import('./horizon.js'), skin: 'orbit' },
];

const CSS = `
.sf[data-foot-take] .c4-base { display: none; }
.sf[data-foot-take] { overflow-x: clip; } /* the map runs off both edges; nothing on it may widen the page */
.ft { margin-top: 0; font-size: 13px; color: var(--f-ink3); font-variant-numeric: tabular-nums; }
.ft-end { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.ft b { font-weight: 500; color: var(--f-ink); }
.ft-bleed { width: 100vw; margin-inline: calc(50% - 50vw); }
`;

let stop = () => {}, run = 0, bar = null, live = null;
// what the sky does at another hour, over whichever place the take is on. ?sky=dawn|noon|sunset|night
const HOURS = ['now', 'dawn', 'noon', 'sunset', 'night'];
let hour = new URLSearchParams(location.search).get('sky') || 'now';
const deck = 'tray'; // what goes round the map (decks.js)
const setHour = (n, first) => { hour = n; if (live?.spot) { const [lon, lat] = live.spot(first); setSky(n, lat, lon); live.refresh(); } };
export const end = (year = new Date().getFullYear()) => ({
  copy: `<span>© ${year} Soumik Halder</span>`,
  up: `<a class="sf-up" href="#top"><span>back to top</span>${icon('up')}</a>`,
});

async function show(root, n) {
  const id = ++run, take = TAKES.find((t) => t.n === n) || TAKES[0];
  stop(); stop = () => {};
  root.querySelector('.ft')?.remove();
  root.toggleAttribute('data-foot-take', !!take.load);
  if (!take.load) return;
  const [mod, seen, places, you] = await Promise.all([take.load(), getVisits(), getPlaces(), whereYouAre()]);
  const d = seen && { ...seen, now: 3 }; // SAMPLE: the site can't count who's here now yet. it needs its own query in worker/index.ts before this ships
  if (id !== run) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 560px)');
  const build = () => {
    const el = document.createElement('div'); el.className = 'ft'; el.dataset.take = take.n;
    root.querySelector('.c4-base').after(el);
    const hi = root.querySelector('[data-sf-morph]'), base = root.querySelector('.c4-base');
    const undo = live = mod.mount(el, { skin: take.skin, deck, d, places, you, reduced, phone: small.matches, since: sinceText(d?.since, true), fmt, plural, end: end() });
    // the capsule itself moves down into the deck, so it keeps its state and its listeners
    const fit = () => hi.dispatchEvent(new Event('foot:fit'));
    el.querySelector('.ft-hi').append(hi); fit();
    if (hour !== 'now') setHour(hour, true);
    const top = (e) => { if (!e.target.closest('.sf-up')) return; e.preventDefault(); scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); };
    el.addEventListener('click', top);
    // each take arrives once, when you get to it
    let off = () => {};
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { io.disconnect(); off = undo.play?.() || off; } }, { threshold: .2 });
    io.observe(el);
    return () => { io.disconnect(); off(); undo.destroy(); base.before(hi); fit(); el.remove(); };
  };
  let kill = build();
  // desktop and phone are separate designs, so crossing between them builds the other one
  const swap = () => { kill(); kill = build(); };
  small.addEventListener('change', swap);
  stop = () => { small.removeEventListener('change', swap); kill(); };
}

export function mountTakes(root = document.querySelector('[data-sf]')) {
  if (!root || bar) return;
  useCss('ft-css', CSS);
  const q = new URLSearchParams(location.search).get('foot');
  let now = '0';
  try { now = q ?? localStorage.getItem(KEY) ?? '0'; } catch { now = q ?? '0'; }
  if (!TAKES.some((t) => t.n === now)) now = '1'; // a dropped take: show what replaced it
  bar = document.createElement('div');
  bar.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:4px';
  const paint = () => bar.querySelectorAll('[data-n]').forEach((b) => { const on = b.dataset.n === now; b.setAttribute('aria-pressed', on); b.style.background = on ? '#f2f2f4' : 'rgba(255,255,255,.09)'; b.style.color = on ? '#17171b' : '#f2f2f4'; });
  TAKES.forEach((t) => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.n = t.n; b.textContent = t.name;
    b.addEventListener('click', () => { now = t.n; try { localStorage.setItem(KEY, now); } catch {} paint(); show(root, now); scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' }); });
    bar.append(b);
  });
  const tops = document.createElement('div'); tops.style.cssText = 'grid-column:1/-1;display:flex;gap:4px;margin-top:4px';
  const mark = () => tops.querySelectorAll('button').forEach((b) => { const on = b.dataset.t === topNow(); b.setAttribute('aria-pressed', on); b.style.background = on ? '#f2f2f4' : 'rgba(255,255,255,.09)'; b.style.color = on ? '#17171b' : '#f2f2f4'; });
  const turn = (n) => { setTop(n); mark(); };
  TOPS.forEach((t) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.t = t.n; b.textContent = t.name; b.style.flex = '1'; b.addEventListener('click', () => turn(t.n)); tops.append(b); }); mark(); bar.append(tops);
  addEventListener('keydown', (e) => { if (!'[]'.includes(e.key) || e.metaKey || e.ctrlKey || e.target.closest?.('input, textarea, [contenteditable]')) return; const i = TOPS.findIndex((t) => t.n === topNow()); turn(TOPS[(i + (e.key === ']' ? 1 : TOPS.length - 1)) % TOPS.length].n); });
  const hours = document.createElement('div'); hours.style.cssText = 'grid-column:1/-1;display:flex;gap:4px;margin-top:4px';
  const tint = () => hours.querySelectorAll('button').forEach((b) => { const on = b.dataset.h === hour; b.setAttribute('aria-pressed', on); b.style.background = on ? '#f2f2f4' : 'rgba(255,255,255,.09)'; b.style.color = on ? '#17171b' : '#f2f2f4'; });
  HOURS.forEach((h) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.h = h; b.textContent = h[0].toUpperCase() + h.slice(1); b.style.flex = '1'; b.addEventListener('click', () => { setHour(h); tint(); }); hours.append(b); });
  tint(); bar.append(hours); paint(); devDock(bar, 'Footer');
  if (now !== '0') show(root, now);
}
