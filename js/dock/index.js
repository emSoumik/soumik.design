// the home dock. it keeps the place you're in open (here.js), and at the foot of the page it rides up to the top of the
// screen (rise.js). call it after dockGlide (highlight.js), whose highlight it moves
import * as here from './here.js';
import { css, kit } from './kit.js';
import { rise } from './rise.js';

export function mountDock(nav) {
  document.head.insertAdjacentHTML('beforeend', `<style>${css}${here.css}</style>`);
  document.documentElement.classList.add('dt');
  here.mount(kit(nav));
  rise(nav);
}
