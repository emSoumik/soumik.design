// the footer's world (js/foot/takes/) on every page. SiteFoot.astro only loads this module once the user
// scrolls within proximity of the footer (and never during prerendering), so we prefetch /api/visits + trace
// and mount cleanly on proximity without wasting WebGL contexts at scrollY = 0.
import { retry } from './retry.js';
import { getVisits, getTrace } from './visits.js';

let asked, built;
const code = () => Promise.all([import('./takes/index.js'), import('./takes/horizon.js')]);
const ask = () => {
  if (!asked) {
    getVisits();
    getTrace();
    asked = retry(code).then(([m]) => { m.fetchTakes(); return m; });
  }
  return asked;
};

let near;
const build = () => (built ||= ask().then((m) => m.mountTakes()).then(
  () => { near?.disconnect(); removeEventListener('online', build); },
  (e) => { asked = built = null; addEventListener('online', build); console.warn('[foot]', e); },
));

const foot = document.querySelector('[data-sf]');
if (foot && 'IntersectionObserver' in window) {
  near = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting)) build();
  }, { rootMargin: '900px 0px' });
  near.observe(foot);
} else if (foot) {
  build();
}
