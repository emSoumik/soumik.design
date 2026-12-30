// the footer: the world from high up with the visitors on it, and the ways to reach me under it.
// verdicts: ./README.md. optional ?sky=dawn|noon|sunset|night shifts the hour, ?from=US visits from there
import { getVisits } from '../visits.js';
import { getPlaces } from '../counter/places-data.js';
import { useCss, fmt, plural, sinceText } from '../counter/shared.js';
import { whereYouAre, lightCell, lonOf, setSky } from './world.js';
import { retry } from '../retry.js';

const CSS = `
.ft { margin-top: 0; font-size: 13px; color: var(--f-ink3); font-variant-numeric: tabular-nums; }
.ft-bleed { width: 100vw; margin-inline: calc(50% - 50vw); }
@media (prefers-reduced-motion: no-preference) { .ft { animation: ft-in .5s var(--f-ease) both; } @keyframes ft-in { from { opacity: 0; } } }
`;

let on = false;
// a new task, so the next piece of work doesn't run on from the last
const breathe = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
// a slow answer doesn't hold the world back: it's drawn without it, and gets it later
const soon = (p) => Promise.race([p, new Promise((r) => setTimeout(r, 2500, null))]);

// the scene's code and the visitors' numbers, asked for together and only once (js/foot/index.js asks ahead of time)
let coming = null;
const need = (get) => retry(() => get().then((v) => v || Promise.reject(new Error('no answer')))).catch(() => null);
export const fetchTakes = () => (coming ||= { mod: import('./horizon.js'), data: [need(getVisits), need(getPlaces), whereYouAre()] });

async function show(root) {
  const { mod: code, data } = fetchTakes();
  let [mod, d, places, you] = await Promise.all([code, ...data.map(soon)]);
  await breathe(); // evaluating the scene's code was a task of its own
  // "here now" isn't counted anywhere yet (it needs its own query in worker/index.ts), so nothing claims it: no d.now, no line
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 560px)');
  // the ground in the html steps aside for the world, and comes back if the world can't be built
  const ground = root.querySelector('.sf-ground');
  const build = () => {
    const el = document.createElement('div'); el.className = 'ft';
    ground.after(el);
    ground.hidden = true;
    let undo;
    try { undo = mod.mount(el, { deck: 'tray', d, places, you, reduced, phone: small.matches, since: sinceText(d?.since, true), fmt, plural }); }
    catch (e) { el.remove(); ground.hidden = false; throw e; }
    return () => { undo.destroy(); el.remove(); ground.hidden = false; };
  };
  let kill = () => {};
  const rebuild = () => { kill(); kill = build(); };
  const asked = new URLSearchParams(location.search).get('sky');
  if (['dawn', 'noon', 'sunset', 'night'].includes(asked)) { const [c, r] = lightCell(you || 'IN'); setSky(asked, 84 - (r + .5) * 2.88, lonOf(c)); }
  rebuild();
  // desktop and phone are separate designs, so crossing between them builds the other one
  small.addEventListener('change', rebuild);
  // numbers that missed the first picture go in when they land, while nobody's looking (building it again replays the arrival)
  if (!d || !places) Promise.all(data).then(([late, where]) => {
    if (!(late && !d) && !(where && !places)) return;
    d ||= late; places ||= where;
    new IntersectionObserver((es, io) => { if (!es.some((e) => e.isIntersecting)) { io.disconnect(); rebuild(); } }).observe(root);
  });
}

export function mountTakes(root = document.querySelector('[data-sf]')) {
  if (!root || on) return;
  on = true; useCss('ft-css', CSS);
  // a dropped connection leaves the html's footer as it is, and the next try starts clean
  return show(root).catch((e) => { on = false; coming = null; throw e; });
}
