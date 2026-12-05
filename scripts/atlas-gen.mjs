// regenerates js/foot/counter/atlas-data.js. never imported by the site.
// in a temp folder: npm init -y && npm i world-atlas@2 topojson-client d3-geo i18n-iso-countries
// copy this file there, then: node atlas-gen.mjs atlas-data.js 50m, and copy the result into js/foot/counter/.
// builds js/foot/counter/atlas-data.js: a dotted world grid from natural earth via world-atlas.
// run from a folder with world-atlas@2 topojson-client d3-geo i18n-iso-countries installed:
//   node gen.mjs [out.js] [110m|50m]
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature } from 'topojson-client';
import { geoContains, geoCentroid, geoBounds } from 'd3-geo';
import iso from 'i18n-iso-countries';

const require = createRequire(import.meta.url);
const out = process.argv[2] || 'atlas-data.js';
const res = process.argv[3] || '50m';
const W = 120, H = 50;
const topo = JSON.parse(readFileSync(require.resolve(`world-atlas/countries-${res}.json`), 'utf8'));

// numeric id -> alpha-2; kosovo has no id
const feats = [];
for (const f of feature(topo, topo.objects.countries).features) {
  let code = f.id != null ? iso.numericToAlpha2(String(f.id).padStart(3, '0')) : null;
  if (!code && f.properties?.name === 'Kosovo') code = 'XK';
  if (!code) continue;
  const [[w, s], [e, n]] = geoBounds(f);
  feats.push({ f, code, w, s, e, n });
}
// a code can appear twice (split features): keep first index per code
const CODES = [...new Set(feats.map(x => x.code))].sort();
const idx = Object.fromEntries(CODES.map((c, i) => [c, i]));

const near = (x, lon, lat) => {
  if (lat < x.s || lat > x.n) return false;
  return x.w <= x.e ? lon >= x.w && lon <= x.e : lon >= x.w || lon <= x.e;
};
const hit = (lon, lat) => {
  for (const x of feats) if (near(x, lon, lat) && geoContains(x.f, [lon, lat])) return x.code;
  return null;
};

const dx = 360 / W, dy = 144 / H;
const grid = new Int16Array(W * H).fill(-1);
for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
  const lon = -180 + (c + .5) * dx, lat = 84 - (r + .5) * dy;
  const n = {};
  for (const [a, b] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const k = hit(lon + a * .25 * dx, lat + b * .25 * dy);
    if (k) n[k] = (n[k] || 0) + 1;
  }
  const best = Object.entries(n).sort((p, q) => q[1] - p[1])[0];
  if (best) grid[r * W + c] = idx[best[0]];
}

// rle
const runs = [];
let i = 0;
while (i < grid.length) {
  let j = i;
  while (j < grid.length && grid[j] === grid[i]) j++;
  runs.push(grid[i] < 0 ? `${j - i}` : `${j - i}:${grid[i]}`);
  i = j;
}

// dots: centroid cell, else nearest land cell of that country
const cellOf = ([lon, lat]) => [
  Math.min(W - 1, Math.max(0, Math.floor((lon + 180) / dx))),
  Math.min(H - 1, Math.max(0, Math.floor((84 - lat) / dy))),
];
const DOTS = {};
for (const code of CODES) {
  // largest feature first for multi-part codes
  const fs = feats.filter(x => x.code === code);
  const [c, r] = cellOf(geoCentroid(fs[0].f));
  if (grid[r * W + c] === idx[code]) { DOTS[code] = [c, r]; continue; }
  let bd = 1e9, bp = null;
  for (let rr = 0; rr < H; rr++) for (let cc = 0; cc < W; cc++) {
    if (grid[rr * W + cc] !== idx[code]) continue;
    const d = (cc - c) ** 2 + (rr - r) ** 2;
    if (d < bd) { bd = d; bp = [cc, rr]; }
  }
  DOTS[code] = bp || [c, r];
}

const dots = Object.entries(DOTS).map(([k, v]) => `${k}: [${v}]`).join(', ');
const src = `// dotted world map grid for the footer visit counter.
// generated from natural earth ${res} via world-atlas (public domain); regenerate with scripts/atlas-gen.mjs.
export const W = ${W}, H = ${H};
export const CODES = ${JSON.stringify(CODES)};
export const RUNS = '${runs.join(',')}';
export const DOTS = { ${dots} };
export function decode() {
  const g = new Int16Array(W * H);
  let p = 0;
  for (const run of RUNS.split(',')) {
    const [n, k] = run.split(':');
    g.fill(k === undefined ? -1 : +k, p, p += +n);
  }
  return g;
}
`;
writeFileSync(out, src);
console.log('wrote', out, src.length, 'bytes,', CODES.length, 'countries');
