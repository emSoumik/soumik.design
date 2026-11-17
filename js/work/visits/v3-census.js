// 3. census: the bed is the data. one flower stands for a round number of visits, and the uniques are the ones in
// bloom; the rest are still in bud. the eye lifts the blooms out and lets the buds fall back
import { css } from '../../content.js';
import { FLOWERS } from '../../garden/flora.js';
import { fmt, since, eye, wireEye, onSight, cells, baseCss } from './shared.js';

const GREENS = { G: '#2f8f3e', g: '#1d6b2c', L: '#45a84f', l: '#86d06c' };
const NICE = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000, 100000];
const MAX = 60;
const BLOOM = FLOWERS.mini.forms[1];
const BUD = ['.....', '.....', '..P..', '.lPl.', '..L..'];
const STEM = ['..G..', '..G..', '.LG..', 'l.g..', '..G..'];

// the smallest round number that keeps the row at sixty flowers or fewer
const scale = (n) => NICE.find((s) => Math.ceil(n / s) <= MAX) ?? Math.ceil(n / MAX);

const plant = (head, pal, i, bloom) => `<span class="vz-cs-f${bloom ? ' is-bloom' : ''}" style="--i:${i}"><svg viewBox="0 0 5 10" shape-rendering="crispEdges">${
  cells([...head, ...STEM], { ...GREENS, ...pal })}</svg></span>`;

let styled = false;
function style() {
  if (styled) return;
  styled = true;
  css(`
.vz-cs-bed { --c: 3px; display: flex; flex-wrap: wrap; justify-content: center; align-items: flex-end; max-width: min(100%, 760px); row-gap: 14px; }
@media (min-width: 1024px) { .vz-cs-bed { --c: 4px; max-width: 900px; } }
.vz-cs-f { display: block; padding: 0 2px; border-bottom: 1px solid var(--e-line2); transition: opacity .4s steps(3, end), transform .4s steps(3, end); }
.vz-cs-f svg { display: block; width: calc(var(--c) * 5); height: calc(var(--c) * 10); }
.vz-cs.is-u .vz-cs-f:not(.is-bloom) { opacity: .28; }
.vz-cs.is-u .vz-cs-f.is-bloom { transform: translateY(calc(var(--c) * -2)); }
.vz-cs-key { display: inline-flex; align-items: center; gap: 6px; font: 400 11.5px/1 var(--e-mono); color: var(--e-ink2); }
.vz-cs-key svg { width: 10px; height: 10px; display: block; }
@media (prefers-reduced-motion: no-preference) {
  .vz-cs.is-armed .vz-cs-f svg { clip-path: inset(100% 0 0 0); }
  .vz-cs.is-go .vz-cs-f svg { animation: vz-cs-grow .5s steps(5, end) both; animation-delay: calc(var(--i) * 28ms); }
  @keyframes vz-cs-grow { from { clip-path: inset(100% 0 0 0); } to { clip-path: inset(0); } }
}
`);
}

export function mount(el, data, { reduced }) {
  baseCss(); style();
  const per = scale(data.views);
  const total = Math.max(1, Math.round(data.views / per));
  const blooms = Math.min(total, Math.max(1, Math.round(data.visitors / per)));
  // blooms spread evenly through the row rather than bunched at the start
  const isBloom = (i) => Math.floor(((i + 1) * blooms) / total) > Math.floor((i * blooms) / total);
  // colours cycle through the blooms and the buds separately, so neither settles into one colour
  let row = '', b = 0, d = 0;
  for (let i = 0; i < total; i++) {
    row += isBloom(i) ? plant(BLOOM.head, BLOOM.pals[b++ % BLOOM.pals.length], i, true) : plant(BUD, BLOOM.pals[(d++ + 1) % BLOOM.pals.length], i, false);
  }
  const unit = per === 1 ? 'visit' : `${fmt(per)} visits`;
  const key = `<span class="vz-cs-key"><svg viewBox="0 0 5 5" shape-rendering="crispEdges" aria-hidden="true">${cells(BLOOM.head, BLOOM.pals[0])}</svg>one flower = ${unit}</span>`;
  const line = (u) => (u
    ? `<b>${fmt(data.visitors)}</b> of you are the ones in bloom, not counting refreshes`
    : `<b>${fmt(data.views)}</b> visits to the garden${since(data.since)}`);

  el.innerHTML = `<div class="vz vz-cs${reduced ? '' : ' is-armed'}">
    <div class="vz-cs-bed" aria-hidden="true">${row}</div>
    ${key}
    <div class="vz-row"><p class="vz-line" aria-live="polite">${line(false)}</p>${eye()}</div>
  </div>`;
  const root = el.firstElementChild, p = root.querySelector('.vz-line');
  const unEye = wireEye(root, (u) => { root.classList.toggle('is-u', u); p.innerHTML = line(u); });
  const unSee = onSight(root, reduced, () => root.classList.add('is-go'));
  return () => { unEye(); unSee(); };
}
