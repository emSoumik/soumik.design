// the footer's lower half: the world from high up with the visitors on it, and the ways to reach me under it (home only).
// verdicts: ./README.md. optional ?sky=dawn|noon|sunset|night shifts the hour, ?from=US visits from there
import { getVisits } from '../visits.js';
import { getPlaces } from '../counter/places-data.js';
import { useCss, fmt, plural, sinceText } from '../counter/shared.js';
import { icon } from '../../icons.js';
import { whereYouAre, lightCell, lonOf, setSky } from './world.js';

const CSS = `
.sf[data-foot-take] .c4-base { display: none; }
.sf[data-foot-take] { overflow-x: clip; } /* the map runs off both edges; nothing on it may widen the page */
.ft { margin-top: 0; font-size: 13px; color: var(--f-ink3); font-variant-numeric: tabular-nums; }
.ft-end { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.ft b { font-weight: 500; color: var(--f-ink); }
.ft-bleed { width: 100vw; margin-inline: calc(50% - 50vw); }
`;

let on = false;
// a new task, so the next piece of work doesn't run on from the last
const breathe = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
const end = (year = new Date().getFullYear()) => ({
  copy: `<span>© ${year} Soumik Halder</span>`,
  up: `<a class="sf-up" href="#top"><span>Back to top</span>${icon('up')}</a>`,
});

async function show(root) {
  const [mod, d, places, you] = await Promise.all([import('./horizon.js'), getVisits(), getPlaces(), whereYouAre()]);
  await breathe(); // evaluating the scene's code was a task of its own
  // "here now" isn't counted anywhere yet (it needs its own query in worker/index.ts), so nothing claims it: no d.now, no line
  root.setAttribute('data-foot-take', ''); // only once there's something to put in its place
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 560px)');
  const build = () => {
    const el = document.createElement('div'); el.className = 'ft';
    root.querySelector('.c4-base').after(el);
    const hi = root.querySelector('[data-sf-morph]'), base = root.querySelector('.c4-base');
    const undo = mod.mount(el, { deck: 'tray', d, places, you, reduced, phone: small.matches, since: sinceText(d?.since, true), fmt, plural, end: end() });
    // the capsule itself moves down into the deck, so it keeps its state and its listeners
    const fit = () => hi.dispatchEvent(new Event('foot:fit'));
    el.querySelector('.ft-hi').append(hi); fit();
    const top = (e) => { if (!e.target.closest('.sf-up')) return; e.preventDefault(); scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); };
    el.addEventListener('click', top);
    return () => { undo.destroy(); base.before(hi); fit(); el.remove(); };
  };
  let kill = () => {};
  const rebuild = () => { kill(); kill = build(); };
  const asked = new URLSearchParams(location.search).get('sky');
  if (['dawn', 'noon', 'sunset', 'night'].includes(asked)) { const [c, r] = lightCell(you || 'IN'); setSky(asked, 84 - (r + .5) * 2.88, lonOf(c)); }
  rebuild();
  // desktop and phone are separate designs, so crossing between them builds the other one
  small.addEventListener('change', rebuild);
}

export function mountTakes(root = document.querySelector('[data-sf]')) {
  if (!root || on) return;
  on = true; useCss('ft-css', CSS); show(root);
}
