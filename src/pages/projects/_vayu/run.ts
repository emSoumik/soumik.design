// starts the figures of whichever layout is showing, and the other one's if the window crosses over
import { app } from './dial';
import { gust } from './gust';
import { ribbon } from './ribbon';
import { wrists } from './wrists';
import { cover } from './cover';
import { versions } from './versions';
import { when4 } from './when';
import { way } from './way';
import { cut } from './cut';
import { two } from './two';
const start: [string, (el: HTMLElement) => void][] = [['[data-app]', app], ['[data-cover]', cover], ['[data-gust]', gust], ['canvas[data-ribbon]', ribbon], ['[data-wrists]', wrists], ['[data-three]', versions], ['[data-when4]', when4], ['[data-trip]', way], ['[data-cut]', cut], ['canvas[data-two]', two]];
const done = new WeakSet<Element>();
const boot = () => start.forEach(([q, f]) => document.querySelectorAll<HTMLElement>(`.vc ${q}`).forEach((el) => { if (done.has(el) || !el.getClientRects().length) return; done.add(el); f(el); }));
boot(); matchMedia('(max-width: 760px)').addEventListener('change', boot);
