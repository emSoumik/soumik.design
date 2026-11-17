// 1. sampler: the count cross-stitched into cloth, one x at a time, with a little flower either side.
// the eye unpicks it and stitches the uniques in another thread
import { css } from '../../content.js';
import { FLOWERS } from '../../garden/flora.js';
import { fmt, since, glyphW, lit, eye, wireEye, onSight, baseCss } from './shared.js';

const STEP = 16; // ms per half stitch
const PAD = 2, GAP = 2;
const MOTIF = FLOWERS.mini.forms[1];

// one cross stitch: two legs, the second crossing over the first
const x = (cx, cy, cls, k) =>
  `<path class="vz-s ${cls}" style="--k:${k}" d="M${cx + .18} ${cy + .82}L${cx + .82} ${cy + .18}"/>` +
  `<path class="vz-s ${cls}2" style="--k:${k + 1}" d="M${cx + .18} ${cy + .18}L${cx + .82} ${cy + .82}"/>`;

function cloth(text, cols, rows, numX) {
  // stitch order runs row by row across the whole cloth, like working one thread at a time
  const stitches = [];
  const w = [...text].reduce((s, ch, i) => s + glyphW(ch) + (i ? 1 : 0), 0);
  let gx = numX + Math.floor((cols - numX * 2 - w) / 2);
  for (const ch of text) {
    for (let y = 0; y < 5; y++) for (let i = 0; i < glyphW(ch); i++) if (lit(ch, i, y)) stitches.push([gx + i, PAD + y]);
    gx += glyphW(ch) + 1;
  }
  stitches.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  return stitches.map(([cx, cy], i) => x(cx, cy, 'vz-t', i * 2)).join('');
}

function motifs(cols) {
  const pal = MOTIF.pals[0];
  const out = [];
  [PAD, cols - PAD - 5].forEach((ox) => MOTIF.head.forEach((row, y) => [...row].forEach((c, i) => {
    if (pal[c]) out.push(`<path class="vz-m" style="stroke:${pal[c]};--k:${out.length}" d="M${ox + i + .18} ${PAD + y + .82}L${ox + i + .82} ${PAD + y + .18}M${ox + i + .18} ${PAD + y + .18}L${ox + i + .82} ${PAD + y + .82}"/>`);
  })));
  return out.join('');
}

let styled = false;
function style() {
  if (styled) return;
  styled = true;
  css(`
.vz-sam { --a: #d9334a; --a2: #f5707e; --b: #3b6fd8; --b2: #7aa2f0; }
:root[data-theme="dark"] .vz-sam { --a: #f5707e; --a2: #ff9aa6; --b: #7aa2f0; --b2: #a9c4ff; }
.vz-cloth { width: min(100%, calc(var(--cols) * 13px)); }
.vz-cloth svg { display: block; width: 100%; height: auto; overflow: visible; }
.vz-hole { fill: var(--e-line2); }
.vz-hem { fill: none; stroke: var(--e-line2); stroke-width: .14; stroke-dasharray: .6 .4; }
.vz-s, .vz-m { fill: none; stroke-width: .3; stroke-linecap: round; }
.vz-t { stroke: var(--a); } .vz-t2 { stroke: var(--a2); }
.vz-sam.is-u .vz-t { stroke: var(--b); } .vz-sam.is-u .vz-t2 { stroke: var(--b2); }
@media (prefers-reduced-motion: no-preference) {
  .vz-sam.is-armed .vz-s, .vz-sam.is-armed .vz-m { opacity: 0; }
  .vz-sam.is-go .vz-s { animation: vz-stitch 1ms steps(1, end) both; animation-delay: calc(var(--k) * ${STEP}ms); }
  .vz-sam.is-go .vz-m { animation: vz-stitch 1ms steps(1, end) both; animation-delay: calc(var(--k) * ${STEP * 3}ms); }
  @keyframes vz-stitch { from { opacity: 0; } to { opacity: 1; } }
}
`);
}

export function mount(el, data, { reduced }) {
  baseCss(); style();
  const views = fmt(data.views), uniq = fmt(data.visitors);
  const numW = (t) => [...t].reduce((s, ch, i) => s + glyphW(ch) + (i ? 1 : 0), 0);
  const side = PAD + 5 + GAP;
  const cols = side * 2 + Math.max(numW(views), numW(uniq));
  const rows = PAD * 2 + 5;
  const holes = [];
  for (let y = 0; y <= rows; y++) for (let i = 0; i <= cols; i++) holes.push(`M${i - .06} ${y - .06}h.12v.12h-.12z`);
  const line = (u) => (u ? `<b>${uniq}</b> of you, not counting refreshes` : `<b>${views}</b> visits to the garden${since(data.since)}`);

  el.innerHTML = `<div class="vz vz-sam${reduced ? '' : ' is-armed'}">
    <div class="vz-cloth" style="--cols:${cols}" aria-hidden="true">
      <svg viewBox="-.5 -.5 ${cols + 1} ${rows + 1}"><path class="vz-hole" d="${holes.join('')}"/>
        <rect class="vz-hem" x="-.25" y="-.25" width="${cols + .5}" height="${rows + .5}" rx=".3"/>
        <g class="vz-motifs">${motifs(cols)}</g><g class="vz-num-g">${cloth(views, cols, rows, side)}</g></svg>
    </div>
    <div class="vz-row"><p class="vz-line" aria-live="polite">${line(false)}</p>${eye()}</div>
  </div>`;
  const root = el.firstElementChild, g = root.querySelector('.vz-num-g'), p = root.querySelector('.vz-line');

  // restitch: the old number goes at once and the new one is worked in, in its own thread
  const unEye = wireEye(root, (u) => {
    root.classList.toggle('is-u', u);
    p.innerHTML = line(u);
    g.innerHTML = cloth(u ? uniq : views, cols, rows, side);
  });
  const unSee = onSight(root, reduced, () => root.classList.add('is-go'));
  return () => { unEye(); unSee(); };
}
