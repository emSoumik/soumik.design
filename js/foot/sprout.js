// the flower that grows out of the email when you copy it: one of the garden's own sprites (flora.js), stitched in
// bottom-up. loaded on the first copy only, so the reading pages don't pay for the sprite data
import { FLOWERS } from '../garden/flora.js';

const GREENS = { G: '#2f8f3e', g: '#1d6b2c', L: '#45a84f', l: '#86d06c' };
const pick = (n) => Math.floor(Math.random() * n);
const FAMS = Object.keys(FLOWERS);

// one flower, a stem and a leaf, as crisp svg cells; returns { html, kind }
export function sprout() {
  const kind = FAMS[pick(FAMS.length)];
  const forms = FLOWERS[kind].forms, f = forms[pick(forms.length)];
  const colours = { ...GREENS, ...f.pals[pick(f.pals.length)] };
  const w = Math.max(...f.head.map((r) => r.length));
  const foot = f.foot ?? Math.floor(w / 2);
  const stem = 5 + pick(5), side = pick(2) ? 1 : -1;
  const cells = {};
  const put = (x, y, c) => { if (colours[c]) (cells[colours[c]] ||= []).push(`M${x} ${y}h1v1h-1z`); };
  f.head.forEach((row, y) => [...row].forEach((c, x) => put(x, y, c)));
  const top = f.head.length, mid = Math.floor(stem / 2);
  for (let i = 0; i < stem; i++) {
    put(foot, top + i, i % 3 === 2 ? 'g' : 'G');
    if (i === mid) { put(foot + side, top + i, 'L'); put(foot + side * 2, top + i - 1, 'l'); put(foot + side * 2, top + i, 'L'); }
  }
  const minX = Math.min(0, foot - 2), vw = Math.max(w, foot + 3) - minX, vh = top + stem;
  const paths = Object.entries(cells).map(([fill, d]) => `<path fill="${fill}" d="${d.join('')}"/>`).join('');
  return { kind, html: `<svg viewBox="${minX} 0 ${vw} ${vh}" style="--w:${vw};--h:${vh}" shape-rendering="crispEdges" aria-hidden="true">${paths}</svg>` };
}
