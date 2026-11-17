// 5. growth chart: height marks on a door frame. a sunflower grows as tall as the visits on a log scale, with
// the count pencilled in at its head; the eye grows a second, shorter one beside it for the uniques
import { css } from '../../content.js';
import { flower } from '../end.js';
import { fmt, since, eye, wireEye, onSight, baseCss } from './shared.js';

const DECADES = 5; // the frame runs from 1 to 100k
const TICKS = [[10, '10'], [100, '100'], [1000, '1k'], [10000, '10k'], [100000, '100k']];
const at = (n) => Math.min(1, Math.max(0, Math.log10(Math.max(1, n)) / DECADES));

// a sunflower whose head top lands on its mark: the stem takes up the rest of the height, in cells
const grow = (n, form, H, c, head) => flower('sunflower', form, 0, Math.max(2, Math.round((at(n) * H) / c) - head), form ? 'r' : 'l');

let styled = false;
function style() {
  if (styled) return;
  styled = true;
  css(`
.vz-ch { --H: 260px; --c: 3px; position: relative; display: grid; grid-template-columns: 40px 118px auto auto; align-items: end; column-gap: 6px;
  height: calc(var(--H) + 1px); margin-top: 28px; border-bottom: 1px solid var(--e-line2); }
@media (min-width: 641px) { .vz-ch { --H: 320px; grid-template-columns: 48px 150px auto auto; } }
.vz-ch-rule { position: relative; height: var(--H); border-right: 1px solid var(--e-line2); }
.vz-ch-t { position: absolute; right: 0; bottom: calc(var(--y) * 100%); display: flex; align-items: center; gap: 4px; translate: 0 50%;
  font: 400 10px/1 var(--e-mono); color: var(--e-ink2); font-variant-numeric: tabular-nums; }
.vz-ch-t::after { content: ""; width: 8px; height: 1px; background: var(--e-ink2); }
.vz-ch-m { position: absolute; right: 0; bottom: calc(var(--y) * 100%); width: 3px; height: 1px; background: var(--e-line2); }
.vz-ch-marks { position: relative; height: var(--H); }
.vz-ch-k { position: absolute; left: -6px; right: -6px; bottom: calc(var(--y) * 100%); border-top: 1px dashed var(--e-ink2); text-align: left;
  font: 400 11px/1.2 var(--e-mono); color: var(--e-ink2); transition: opacity .3s steps(3, end); }
.vz-ch-k span { position: absolute; left: 10px; bottom: 3px; white-space: nowrap; }
.vz-ch-k b { font-weight: 500; color: var(--e-ink); font-variant-numeric: tabular-nums; }
.vz-ch-k.is-u { border-top-color: #3b6fd8; } .vz-ch-k.is-u b { color: #3b6fd8; }
:root[data-theme="dark"] .vz-ch-k.is-u { border-top-color: #7aa2f0; } :root[data-theme="dark"] .vz-ch-k.is-u b { color: #7aa2f0; }
.vz-ch-fl svg { display: block; width: calc(var(--w) * var(--c)); height: calc(var(--h) * var(--c)); }
.vz-ch-k.is-u, .vz-ch-fl.is-u svg { opacity: 0; }
.vz-ch-wrap.is-u .vz-ch-k.is-u, .vz-ch-wrap.is-u .vz-ch-fl.is-u svg { opacity: 1; }
@media (prefers-reduced-motion: no-preference) {
  .vz-ch-fl svg { transition: clip-path 1s steps(14, end), opacity 0s; }
  .vz-ch-fl.is-u svg { clip-path: inset(100% 0 0 0); transition: clip-path .5s steps(7, end), opacity 0s .5s; }
  .vz-ch-wrap.is-u .vz-ch-fl.is-u svg { clip-path: inset(0); transition: clip-path 1s steps(14, end), opacity 0s; }
  .vz-ch-wrap.is-armed .vz-ch-fl:not(.is-u) svg { clip-path: inset(100% 0 0 0); }
  .vz-ch-wrap.is-armed .vz-ch-k:not(.is-u) { opacity: 0; }
  .vz-ch-wrap.is-go .vz-ch-fl:not(.is-u) svg { clip-path: inset(0); }
  .vz-ch-wrap.is-go .vz-ch-k:not(.is-u) { opacity: 1; transition-delay: 1s; }
}
`);
}

export function mount(el, data, { reduced }) {
  baseCss(); style();
  const wide = matchMedia('(min-width: 641px)').matches;
  const H = wide ? 320 : 260, c = 3;
  const minor = [];
  for (let d = 0; d < DECADES; d++) for (let k = 2; k < 10; k++) minor.push(`<i class="vz-ch-m" style="--y:${at(k * 10 ** d)}"></i>`);
  const line = (u) => (u ? `<b>${fmt(data.visitors)}</b> of you, not counting refreshes` : `<b>${fmt(data.views)}</b> visits to the garden${since(data.since)}, measured on a log scale`);

  el.innerHTML = `<div class="vz vz-ch-wrap${reduced ? '' : ' is-armed'}">
    <div class="vz-ch" aria-hidden="true">
      <div class="vz-ch-rule">${minor.join('')}${TICKS.map(([n, l]) => `<span class="vz-ch-t" style="--y:${at(n)}">${l}</span>`).join('')}</div>
      <div class="vz-ch-marks">
        <span class="vz-ch-k" style="--y:${at(data.views)}"><span><b>${fmt(data.views)}</b> visits</span></span>
        <span class="vz-ch-k is-u" style="--y:${at(data.visitors)}"><span><b>${fmt(data.visitors)}</b> of you</span></span>
      </div>
      <span class="vz-ch-fl">${grow(data.views, 0, H, c, 13)}</span>
      <span class="vz-ch-fl is-u">${grow(data.visitors, 1, H, c, 11)}</span>
    </div>
    <div class="vz-row"><p class="vz-line" aria-live="polite">${line(false)}</p>${eye()}</div>
  </div>`;
  const root = el.firstElementChild, p = root.querySelector('.vz-line');
  const unEye = wireEye(root, (u) => { root.classList.toggle('is-u', u); p.innerHTML = line(u); });
  const unSee = onSight(root, reduced, () => root.classList.add('is-go'));
  return () => { unEye(); unSee(); };
}
