// the visitor counter under the end bed. production shows the variant in PICK (0 = nothing, and nothing is fetched);
// in dev ?counter=1..5 or the little bar in the corner picks one, and the last pick is remembered
import { getVisits } from './data.js';

const PICK = 0;
const VARIANTS = {
  1: () => import('./v1-sampler.js'),
  2: () => import('./v2-odometer.js'),
  3: () => import('./v3-census.js'),
  4: () => import('./v4-packet.js'),
  5: () => import('./v5-chart.js'),
};
const NAMES = ['sampler', 'odometer', 'census', 'seed packet', 'growth chart'];
const KEY = 'dev-visits-counter';

function devPick() {
  const q = Number(new URLSearchParams(location.search).get('counter'));
  if (VARIANTS[q]) { try { localStorage.setItem(KEY, String(q)); } catch {} return q; }
  try { const s = Number(localStorage.getItem(KEY)); if (VARIANTS[s]) return s; } catch {}
  return 1;
}

// dev only: five plain buttons, bottom left
function devBar(current, choose) {
  const bar = document.createElement('div');
  bar.setAttribute('style', 'position:fixed;left:8px;bottom:8px;z-index:2147483000;display:flex;gap:4px;padding:4px;background:#fff;color:#000;border:1px solid #000;border-radius:6px;font:11px/1 ui-monospace,monospace');
  bar.innerHTML = '<span style="align-self:center;padding:0 4px">counter</span>' + NAMES.map((n, i) =>
    `<button type="button" data-n="${i + 1}" title="${n}" style="min-width:28px;height:28px;border:1px solid #000;border-radius:4px;cursor:pointer;font:inherit">${i + 1}</button>`).join('');
  const paint = (n) => bar.querySelectorAll('button').forEach((b) => {
    const on = +b.dataset.n === n;
    b.style.background = on ? '#000' : '#fff'; b.style.color = on ? '#fff' : '#000';
  });
  paint(current);
  bar.addEventListener('click', (e) => {
    const n = +e.target.closest?.('button')?.dataset.n;
    if (!n) return;
    try { localStorage.setItem(KEY, String(n)); } catch {}
    const u = new URL(location.href); u.searchParams.set('counter', n); history.replaceState(history.state, '', u);
    paint(n); choose(n);
  });
  document.body.append(bar);
  return () => bar.remove();
}

export function mountVisits(slot, { reduced = false } = {}) {
  if (!slot || (!import.meta.env.DEV && !VARIANTS[PICK])) return () => {};
  let stop = () => {}, run = 0;
  const show = async (n) => {
    const id = ++run;
    stop(); stop = () => {};
    slot.replaceChildren();
    const data = await getVisits();
    if (id !== run || !data || !VARIANTS[n]) return;
    const mod = await VARIANTS[n]();
    if (id !== run) return;
    const dark = document.documentElement.dataset.theme === 'dark';
    stop = mod.mount(slot, data, { reduced, dark }) || (() => {});
  };
  let unbar = () => {};
  if (import.meta.env.DEV) { const n = devPick(); unbar = devBar(n, show); show(n); }
  else show(PICK);
  return () => { run++; stop(); unbar(); slot.replaceChildren(); };
}
