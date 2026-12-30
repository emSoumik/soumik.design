// gives the footer's close-in land (js/foot/takes/land-near.js) india's official outline: jammu and kashmir and ladakh whole, with
// aksai chin, and arunachal pradesh. natural earth draws the lines on the ground by default, but publishes india's own view too:
//   curl -L -o ind.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries_ind.geojson
//   node scripts/india-outline.mjs ind.geojson
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = new URL('../js/foot/takes/land-near.js', import.meta.url);
const { NW, NH, CODES, nearLand } = await import(FILE);
const src = readFileSync(FILE, 'utf8'), cells = nearLand(), was = cells.slice();
const { features } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const shape = features.find((f) => f.properties.ADMIN === 'India').geometry, polys = shape.type === 'Polygon' ? [shape.coordinates] : shape.coordinates;
const inside = (x, y, ring) => { let on = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) on = !on; } return on; };
const at = CODES.indexOf('IN'), moved = {};
for (let r = 0; r < NH; r++) for (let c = 0; c < NW; c++) {
  const x = -180 + (c + .5) * 360 / NW, y = 84 - (r + .5) * .48, k = r * NW + c;
  if (x < 67 || x > 98 || y < 6 || y > 38 || !cells[k] || cells[k] === at) continue; // land only: the coast stays as it was drawn
  if (polys.some(([outer, ...holes]) => inside(x, y, outer) && !holes.some((h) => inside(x, y, h)))) { const w = CODES.slice(cells[k], cells[k] + 2); moved[w] = (moved[w] || 0) + 1; cells[k] = at; }
}
const runs = []; for (let i = 0; i < cells.length;) { let n = 1; while (n < 255 && cells[i + n] === cells[i]) n++; runs.push(cells[i], n); i += n; }
writeFileSync(FILE, src.replace(/const RUNS = '[^']*'/, `const RUNS = '${Buffer.from(runs).toString('base64')}'`));
console.log('cells moved to india, by who had them:', moved, 'changed', cells.filter((v, i) => v !== was[i]).length);
