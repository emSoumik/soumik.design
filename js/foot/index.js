// the footer's world (js/foot/takes/) on every page. the html already holds its ground and links (components/SiteFoot.astro),
// so this only draws, and aims to have drawn before you get there: its files and numbers are asked for at your first move
// (or a few seconds in), and it's built at the next still moment. coming near builds it at once, whatever else is going on
import { net } from '../device.js';
import { retry } from './retry.js';
import { getVisits, getTrace } from './visits.js';
import { getPlaces } from './counter/places-data.js';

let asked, built;
// the scene is named here too, so it comes alongside its loader and not a round trip after it
const code = () => Promise.all([import('./takes/index.js'), import('./takes/horizon.js')]);
// the visitors' numbers and country leave at the same moment (all are kept, so the scene picks up these very requests)
const ask = () => {
  if (!asked) { getVisits(); getPlaces(); getTrace(); asked = retry(code).then(([m]) => { m.fetchTakes(); return m; }); }
  return asked;
};
// a failed load is tried again the next time you come near, or when the connection is back
let near;
const build = () => (built ||= ask().then((m) => m.mountTakes()).then(
  () => { near?.disconnect(); removeEventListener('online', build); },
  (e) => { asked = built = null; addEventListener('online', build); console.warn('[foot]', e); },
));

const foot = document.querySelector('[data-sf]');
if (foot && 'IntersectionObserver' in window) {
  near = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) build(); }, { rootMargin: '1600px 0px' });
  near.observe(foot);
  // on 2g or with data saver on it waits to be neared; the html's footer is complete without it
  if (net() !== 'save') ahead();
}

function ahead() {
  // the first visit's loader has the line to itself
  Promise.resolve(window.__boot?.lift).then(() => {
    const moves = ['scroll', 'pointerdown', 'keydown'];
    let movedAt = 0, t = 0;
    const moved = () => { movedAt = performance.now(); };
    addEventListener('scroll', moved, { passive: true });
    // building takes a few frames, so not under a moving finger
    const whenStill = () => {
      if (performance.now() - movedAt < 600) return setTimeout(whenStill, 300);
      removeEventListener('scroll', moved);
      (window.requestIdleCallback || ((f) => setTimeout(f, 200)))(build, { timeout: 2000 });
    };
    const start = () => {
      clearTimeout(t);
      moves.forEach((m) => removeEventListener(m, start));
      ask().then(whenStill, () => { asked = null; });
    };
    moves.forEach((m) => addEventListener(m, start, { passive: true }));
    t = setTimeout(start, 2500);
  });
}
