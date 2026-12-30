// the home dock. it keeps the place you're in open (here.js), and at the foot of the page it steps down out of the
// footer's way (aside.js). call it after dockGlide (highlight.js), whose highlight it moves
import * as here from './here.js';
import { css, kit } from './kit.js';
import { stepAside } from './aside.js';

export function mountDock(nav) {
  document.head.insertAdjacentHTML('beforeend', `<style>${css}${here.css}</style>`);
  document.documentElement.classList.add('dt');
  here.mount(kit(nav));
  stepAside(nav);
}
