// dev only: the night flowers' tab in the dev dock (devdock.js). a pick lands on OPT (options.js) at once and is
// remembered in this browser; reset goes back to what ships
import { devDock } from '../devdock.js';
import { OPT } from './options.js';

const KEY = 'dev-night-flowers-7', MINE = ['look', 'cover', 'size', 'kind'], pickOf = o => Object.fromEntries(MINE.map(k => [k, o[k]])), SHIP = pickOf(OPT);
const KINDS = { '': 'All', lotus: 'Lotus', bud: 'Bud', peony: 'Peony', iris: 'Iris', cup: 'Cup', 'flower-blue': 'Blue', 'flower-cobalt': 'Cobalt', 'lilies-blue': 'Spray', 'lily-glow': 'Lily, glow', 'lily-prism': 'Lily, prism', 'lily-xray': 'Lily, x-ray' };
const LOOKS = { both: 'Both', whole: 'Whole', tips: 'Tips' };
const CSS = `
.fb{display:grid;grid-template-columns:52px 1fr 40px;gap:8px;align-items:center}
.fb>span{color:#9b9ba3}
.fb output{text-align:right;font-variant-numeric:tabular-nums}
.fb input{width:100%;height:28px;margin:0;accent-color:#f2f2f4;cursor:pointer}
.fb select{grid-column:2/-1;width:100%;background:rgba(255,255,255,.09);color:inherit}
.fb-seg,.fb-act{display:flex;gap:2px}
.fb-seg{grid-column:2/-1;border-radius:8px;background:rgba(255,255,255,.09)}
.fb-act{grid-column:1/-1;gap:6px;margin-top:4px}
.fb button{flex:1;background:none;color:inherit}
.fb-act button{background:rgba(255,255,255,.09)}
.fb-seg [aria-pressed=true]{background:#f2f2f4;color:#17171b}`;

export function mountFlowerBar(scene) {
  try { Object.assign(OPT, pickOf({ ...SHIP, ...JSON.parse(localStorage.getItem(KEY) || '{}') })); } catch {}
  const X = scene.X, D = scene.debug, bar = document.createElement('div'); bar.className = 'fb';
  bar.innerHTML = `<style>${CSS}</style>
    <span>Pixels</span><div class="fb-seg">${Object.entries(LOOKS).map(([k, t]) => `<button type="button" data-look="${k}">${t}</button>`).join('')}</div>
    <span>Amount</span><input type="range" min="0" max="100" step="1" data-k="cover" aria-label="Pixel amount"><output></output>
    <span>Size</span><input type="range" min="2" max="5" step=".5" data-k="size" aria-label="Pixel size"><output></output>
    <span>Flower</span><select aria-label="Flower">${Object.entries(KINDS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select>
    <div class="fb-act"><button type="button" data-do="fill">Fill</button><button type="button" data-do="clear">Clear</button><button type="button" data-do="reset">Reset</button></div>`;
  const [cover, size] = bar.querySelectorAll('input'), kind = bar.querySelector('select');
  const paint = () => {
    bar.querySelectorAll('[data-look]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.look === OPT.look)));
    cover.value = Math.round(OPT.cover * 100); cover.nextElementSibling.textContent = cover.value + '%';
    size.value = OPT.size; size.nextElementSibling.textContent = OPT.size + 'px';
    kind.value = OPT.kind;
  };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(pickOf(OPT))); } catch {} paint(); X.dirty = true; };
  cover.addEventListener('input', () => { OPT.cover = cover.value / 100; save(); });
  size.addEventListener('input', () => { OPT.size = +size.value; save(); });
  kind.addEventListener('change', () => { OPT.kind = kind.value; save(); });
  const DO = {
    fill() { for (let i = X.flowers.count(), n = 0; i < X.flowers.cap(); i++, n++) setTimeout(() => D.tap(X.W * (.06 + .88 * ((i * .618) % 1)), X.H * (.72 + .24 * ((i * .37) % 1))), n * 140); },
    clear: () => D.clear(),
    reset() { Object.assign(OPT, SHIP); save(); },
  };
  bar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.look) { OPT.look = b.dataset.look; save(); } else DO[b.dataset.do]?.();
  });
  paint();
  devDock(bar, 'night flowers');
}
