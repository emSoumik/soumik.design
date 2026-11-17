// 4. seed packet: a little packet of the garden's seeds with the visits on the front. the eye turns it over:
// the uniques are on the back, under the sowing instructions
import { css } from '../../content.js';
import { flower } from '../end.js';
import { fmt, since, eye, wireEye, onSight, baseCss } from './shared.js';

let styled = false;
function style() {
  if (styled) return;
  styled = true;
  css(`

.vz-pk { position: relative; perspective: 900px; width: 232px; height: 316px; rotate: -2deg; }
.vz-pk-in { position: absolute; inset: 0; transform-style: preserve-3d; transition: transform .8s var(--e-spring); }
.vz-pk.is-back .vz-pk-in { transform: rotateY(180deg); }
.vz-pk-f { position: absolute; inset: 0; display: grid; grid-template-rows: auto 1fr auto; padding: 12px; border-radius: 6px; text-align: left;
  backface-visibility: hidden; -webkit-backface-visibility: hidden; background: var(--e-paper); color: var(--e-ink);
  box-shadow: inset 0 0 0 1px var(--e-line2), 0 22px 40px -28px rgba(31,29,27,.55); }
.vz-pk-f::before { content: ""; position: absolute; left: 8px; right: 8px; top: 6px; height: 0; border-top: 1px dashed var(--e-line2); }
.vz-pk-back { transform: rotateY(180deg); }
.vz-pk-top { display: flex; justify-content: space-between; padding-top: 6px; font: 400 10px/1 var(--e-mono); letter-spacing: .04em; color: var(--e-ink2); }
.vz-pk-art { position: relative; display: grid; place-items: end center; margin: 10px 0; border-radius: 4px; overflow: hidden; background: #ffd84d; }
.vz-pk-art svg { display: block; width: calc(var(--w) * 6px); height: calc(var(--h) * 6px); }
.vz-pk-art::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 8px; background: #a8743e; }
.vz-pk-art .vz-pk-sm { position: absolute; bottom: 8px; }
.vz-pk-art .vz-pk-sm svg { width: calc(var(--w) * 4px); height: calc(var(--h) * 4px); }
.vz-pk-name { font: 500 14px/1 "Pixelify Sans", var(--e-mono); color: var(--e-ink2); }
.vz-pk-n { display: block; margin-top: 6px; font: 500 40px/1 var(--e-sans); letter-spacing: -.04em; font-variant-numeric: tabular-nums; color: var(--e-ink); }
.vz-pk-small { margin-top: 8px; font: 400 10.5px/1.4 var(--e-mono); color: var(--e-ink2); }
.vz-pk-back { grid-template-rows: auto auto 1fr auto; gap: 0; }
.vz-pk-back .vz-pk-n { margin-top: 4px; color: #3b6fd8; }
:root[data-theme="dark"] .vz-pk-back .vz-pk-n { color: #7aa2f0; }
.vz-pk-how { margin-top: 18px; padding-top: 12px; border-top: 1px solid var(--e-line); }
.vz-pk-how b { display: block; margin-bottom: 6px; font: 500 10px/1 var(--e-mono); letter-spacing: .06em; color: var(--e-ink2); }
.vz-pk-how p { font: 400 13px/1.45 var(--e-sans); color: var(--e-text); }
@media (prefers-reduced-motion: no-preference) {
  .vz-pk-c.is-armed .vz-pk { opacity: 0; transform: translateY(-18px) rotate(-5deg); }
  .vz-pk-c.is-go .vz-pk { opacity: 1; transform: none; transition: opacity .3s steps(3, end), transform .6s steps(6, end); }
}
/* no flip with reduced motion: the faces crossfade */
@media (prefers-reduced-motion: reduce) {
  .vz-pk-in { transform: none !important; }
  .vz-pk-f { backface-visibility: visible; -webkit-backface-visibility: visible; transition: opacity .3s !important; }
  .vz-pk-back { transform: none; opacity: 0; }
  .vz-pk.is-back .vz-pk-front { opacity: 0; } .vz-pk.is-back .vz-pk-back { opacity: 1; }
}
`);
}

export function mount(el, data, { reduced }) {
  baseCss(); style();
  const line = (u) => (u ? `${fmt(data.visitors)} unique gardeners, not counting refreshes` : `${fmt(data.views)} visits to the garden${since(data.since)}`);
  const sv = since(data.since).trim();
  el.innerHTML = `<div class="vz vz-pk-c${reduced ? '' : ' is-armed'}">
    <div class="vz-pk-stage" aria-hidden="true"><div class="vz-pk"><div class="vz-pk-in">
      <div class="vz-pk-f vz-pk-front">
        <div class="vz-pk-top"><span>soumik.design</span><span>no. 01</span></div>
        <div class="vz-pk-art"><span class="vz-pk-sm" style="left:18px">${flower('mini', 1, 0, 5, 'r')}</span>${flower('tulip', 0, 0, 11, 'l')}<span class="vz-pk-sm" style="right:20px">${flower('mini', 1, 2, 7, 'l')}</span></div>
        <div><span class="vz-pk-name">garden visits</span><span class="vz-pk-n">${fmt(data.views)}</span><p class="vz-pk-small">${sv || 'and counting'} · heirloom, open-pollinated</p></div>
      </div>
      <div class="vz-pk-f vz-pk-back">
        <div class="vz-pk-top"><span>back of packet</span><span>no. 01</span></div>
        <div style="margin-top:22px"><span class="vz-pk-name">unique gardeners</span><span class="vz-pk-n">${fmt(data.visitors)}</span></div>
        <div class="vz-pk-how"><b>sowing instructions</b><p>visit once. refreshing the page does not make it grow faster. we checked.</p></div>
        <p class="vz-pk-small">not counting refreshes</p>
      </div>
    </div></div></div>
    <div class="vz-row">${eye()}</div>
    <p class="end-sr" aria-live="polite">${line(false)}</p>
  </div>`;
  const root = el.firstElementChild, pk = root.querySelector('.vz-pk'), p = root.querySelector('.end-sr');
  const unEye = wireEye(root, (u) => { pk.classList.toggle('is-back', u); p.textContent = line(u); });
  const unSee = onSight(root, reduced, () => root.classList.add('is-go'));
  return () => { unEye(); unSee(); };
}
