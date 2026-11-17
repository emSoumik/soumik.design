// 2. odometer: a mechanical counter whose digits are planted, lit cells in flower and the rest in bud.
// on sight every wheel rolls up from 0 in stepped frames, settling left to right; the eye rolls to the uniques
import { css } from '../../content.js';
import { fmt, since, DIGITS, eye, wireEye, onSight, baseCss } from './shared.js';

// a lit cell is a tiny flower (four petals round a centre), an unlit one a bud
const PETALS = ['#e8412f', '#f585ad', '#8f62e0', '#f56f2a', '#3b6fd8', '#d9548a'];
function glyph(d) {
  const bits = DIGITS[d];
  let petals = '', hearts = '', buds = '';
  for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) {
    const ox = x * 4, oy = y * 4;
    if (bits[y * 3 + x] === '1') {
      petals += `M${ox + 1} ${oy}h1v1h-1zM${ox} ${oy + 1}h1v1h-1zM${ox + 2} ${oy + 1}h1v1h-1zM${ox + 1} ${oy + 2}h1v1h-1z`;
      hearts += `M${ox + 1} ${oy + 1}h1v1h-1z`;
    } else buds += `M${ox + 1} ${oy + 1}h1v1h-1z`;
  }
  return `<svg viewBox="0 0 11 19" shape-rendering="crispEdges"><path class="vz-od-p" d="${petals}"/><path fill="#ffd23a" d="${hearts}"/><path class="vz-od-b" d="${buds}"/></svg>`;
}
// each wheel: 0-9 twice, so a roll from 0 always turns the whole wheel once before it settles
const WHEEL = Array.from({ length: 20 }, (_, i) => glyph(i % 10)).join('');

let styled = false;
function style() {
  if (styled) return;
  styled = true;
  css(`
.vz-od { --u: 3px; display: inline-flex; align-items: flex-end; gap: calc(var(--u) * 2); padding: calc(var(--u) * 3); border-radius: 12px;
  box-shadow: inset 0 0 0 1px var(--e-line2); background: var(--e-paper); }
@media (min-width: 641px) { .vz-od { --u: 4px; } }
.vz-od-w { position: relative; width: calc(var(--u) * 11); height: calc(var(--u) * 19); overflow: hidden; border-radius: 3px;
  box-shadow: 0 0 0 calc(var(--u) * 1.5) var(--e-wash); background: var(--e-wash); transition: opacity .4s var(--e-ease); }
.vz-od-w.is-lead { opacity: .35; }
.vz-od-s { display: flex; flex-direction: column; gap: calc(var(--u) * 4); --pitch: calc(var(--u) * 23);
  transform: translateY(calc(var(--at, 0) * -1 * var(--pitch)));
  transition: transform var(--dur, 0s) steps(var(--steps, 1), end) var(--delay, 0s); }
.vz-od-s svg { display: block; flex: none; width: calc(var(--u) * 11); height: calc(var(--u) * 19); }
.vz-od-p { fill: var(--pet); }
.vz-od-b { fill: #45a84f; opacity: .55; }
.vz-od-c { width: calc(var(--u) * 2); height: calc(var(--u) * 3); margin: 0 calc(var(--u) * -.5) calc(var(--u) * -1); flex: none;
  background: linear-gradient(#2f8f3e, #2f8f3e) 50% 0 / var(--u) calc(var(--u) * 2) no-repeat, linear-gradient(#2f8f3e, #2f8f3e) 0 100% / var(--u) var(--u) no-repeat; }
`);
}

export function mount(el, data, { reduced }) {
  baseCss(); style();
  const width = String(Math.max(data.views, data.visitors)).length;
  const digits = (n) => String(n).padStart(width, '0').split('').map(Number);
  const line = (u) => (u ? `<b>${fmt(data.visitors)}</b> of you, not counting refreshes` : `<b>${fmt(data.views)}</b> visits to the garden${since(data.since)}`);

  // wheels with a little stem for a comma every three from the right
  let html = '';
  for (let i = 0; i < width; i++) {
    if (i && (width - i) % 3 === 0) html += '<i class="vz-od-c"></i>';
    html += `<span class="vz-od-w"><span class="vz-od-s" style="--pet:${PETALS[i % PETALS.length]}">${WHEEL}</span></span>`;
  }
  el.innerHTML = `<div class="vz vz-odo">
    <div class="vz-od" aria-hidden="true">${html}</div>
    <div class="vz-row"><p class="vz-line" aria-live="polite">${line(false)}</p>${eye()}</div>
  </div>`;
  const root = el.firstElementChild, p = root.querySelector('.vz-line');
  const wheels = [...root.querySelectorAll('.vz-od-w')];
  const at = wheels.map(() => 0);

  // three frames per digit passed, so the wheels click round rather than glide; later wheels take longer and settle after
  const roll = (n, first) => {
    const ds = digits(n);
    let lead = true;
    wheels.forEach((w, i) => {
      const to = 10 + ds[i], dist = Math.abs(to - at[i]);
      if (ds[i]) lead = false;
      w.classList.toggle('is-lead', lead && i < wheels.length - 1);
      const s = w.firstElementChild.style;
      if (reduced || !dist) s.setProperty('--dur', '0s');
      else {
        s.setProperty('--dur', `${(0.25 + dist * 0.05 + i * 0.16).toFixed(2)}s`);
        s.setProperty('--steps', String(dist * 3));
        s.setProperty('--delay', first ? `${i * 0.05}s` : '0s');
      }
      s.setProperty('--at', String(to));
      at[i] = to;
    });
  };
  wheels.forEach((w) => w.classList.toggle('is-lead', true));
  wheels[wheels.length - 1].classList.remove('is-lead');

  let uniq = false;
  const unEye = wireEye(root, (u) => { uniq = u; p.innerHTML = line(u); roll(u ? data.visitors : data.views); });
  const unSee = onSight(root, reduced, () => requestAnimationFrame(() => roll(uniq ? data.visitors : data.views, true)));
  return () => { unEye(); unSee(); };
}
