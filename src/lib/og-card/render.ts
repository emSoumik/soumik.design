// the link preview for one page, drawn at build time. two looks, one per kind of page:
//   journal (the blog): white and plain, like the blog itself. the site and the section over one hairline; the post's
//     number, date and read time hang in a narrow left column; the title (allo display at the blog's roundness, its
//     first i grown into the brand's pixel sunflower) and its deck sit on the bottom of the wide column
//   planted (projects, the vault): the project's name is the ground. one word at poster scale, sewn in cross-stitch
//     and sunk into the card's bottom edge, with a little meadow growing on the flat tops of its letters and the bee
//     on its way across. cobalt by day for projects; the vault at night, cream thread, moon flowers, a crescent
// text is set as outlines with fontkit (real kerning and ligatures), so the png is the same on any machine; sharp
// turns the svg into a png. fonts are static instances in fonts/ (OFL, see LICENSES.md): no woff2, no variable axes
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as fontkit from 'fontkit';
import sharp from 'sharp';

const root = process.cwd();

export type Section = 'blog' | 'projects' | 'vault';
export interface Spec {
  /** top left: what this is */
  label: string;
  section: Section;
  title: string;
  /** the poster plants this word (else the title's longest) */
  accent?: string;
  /** the journal's deck: a sentence under the title */
  deck?: string;
  /** quiet facts, one per line in the journal's left column, joined with · on the poster */
  meta: string[];
  /** the journal's first fact, in ink (e.g. "no. 2") */
  issue?: string;
  /** picks the meadow's flowers and where the bee flies */
  seed: string;
  /** planted: the project's own screens, stepping up the card (nothing overlaps the type) */
  art?: Art;
  /** a product's launch card: its headline with one key to press, a real screenshot, and what it reads */
  shot?: Shot;
}
export interface Shot { window: string; icon: string; before: string; key: string; after: string; line: string; reads: [string, string, string][] }
/** three screens of the product (files under public/) and a one-line deck: the card climbs them, a flower on each and the bee hopping between */
export interface Art { src: string[]; deck: string }
interface Plate { href: string; w: number; h: number }

export const W = 1200, H = 630;
const M = 64, INK = '#1f1d1b';
const ink = (a: number) => `rgba(31,29,27,${a})`;

type F = fontkit.Font;
const dir = join(root, 'src/lib/og-card/fonts');
const cache = new Map<string, F>();
const font = (name: string) => {
  if (!cache.has(name)) cache.set(name, fontkit.create(readFileSync(join(dir, `${name}.ttf`))) as F);
  return cache.get(name)!;
};

// a face without a glyph (curly quotes and dashes in the display cut, say) falls back to Allo, as on the page
const runs = (f: F, s: string) => {
  const out: { f: F; s: string }[] = [];
  for (const ch of s) {
    const g = f.hasGlyphForCodePoint(ch.codePointAt(0)!) ? f : font('allo-400');
    const last = out.at(-1);
    if (last?.f === g) last.s += ch; else out.push({ f: g, s: ch });
  }
  return out;
};
// tracking is in thousandths of an em, as in css letter-spacing × 1000
const runWidth = (f: F, s: string, size: number, tr: number) => {
  const r = f.layout(s), k = size / f.unitsPerEm;
  return r.positions.reduce((w, p) => w + p.xAdvance * k + tr / 1000 * size, 0);
};
const adv = (f: F, s: string, size: number, tr = 0) => runs(f, s).reduce((w, r) => w + runWidth(r.f, r.s, size, tr), 0);
const q = (n: number) => Math.round(n * 100) / 100;
const text = (f: F, s: string, x: number, y: number, size: number, fill: string, tr = 0) => runs(f, s).map((r) => {
  const lay = r.f.layout(r.s), k = size / r.f.unitsPerEm;
  let d = '';
  lay.glyphs.forEach((g, i) => {
    const p = lay.positions[i];
    d += g.path.scale(k, -k).translate(q(x + p.xOffset * k), q(y - p.yOffset * k)).toSVG();
    x += p.xAdvance * k + tr / 1000 * size;
  });
  return `<path d="${d}" fill="${fill}"/>`;
}).join('');
const right = (f: F, s: string, x: number, y: number, size: number, fill: string) => text(f, s, x - adv(f, s, size), y, size, fill);
const capH = (f: F) => f.capHeight / f.unitsPerEm;
const xH = (f: F) => f.xHeight / f.unitsPerEm;

function wrap(words: string[], f: F, size: number, max: number, tr = 0) {
  const lines: string[][] = [[]];
  for (const w of words) {
    const l = lines.at(-1)!;
    if (l.length && adv(f, [...l, w].join(' '), size, tr) > max) lines.push([w]); else l.push(w);
  }
  return lines.map((l) => l.join(' '));
}
// the biggest size that fits in n lines; past the smallest, the last line is cut with an ellipsis
// tall: the most the block may measure from the first cap line to the last baseline, at a leading of lead × size
// the narrowest measure that still sets the text in n lines, so a title never leaves one word alone on its last line
function even(s: string, f: F, size: number, max: number, n: number, tr: number) {
  let lo = max / n, hi = max;
  for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; if (wrap(s.split(/\s+/), f, size, mid, tr).length <= n) hi = mid; else lo = mid; }
  return wrap(s.split(/\s+/), f, size, hi, tr);
}
function fit(title: string, f: F, max: number, n: number, sizes: number[], tr = 0, tall = Infinity, lead = 1, balance = false) {
  for (const size of sizes) {
    const lines = wrap(title.split(/\s+/), f, size, max, tr);
    const h = size * capH(f) + (lines.length - 1) * size * lead;
    if (lines.length <= n && h <= tall && lines.every((l) => adv(f, l, size, tr) <= max)) return { size, lines: balance ? even(title, f, size, max, lines.length, tr) : lines };
  }
  const size = sizes.at(-1)!, lines = wrap(title.split(/\s+/), f, size, max, tr).slice(0, n);
  const words = lines[n - 1].split(' ');
  while (words.length > 1 && adv(f, words.join(' ') + '…', size, tr) > max) words.pop();
  lines[n - 1] = words.join(' ').replace(/[,.;:]$/, '') + '…';
  return { size, lines };
}

// the product screens, resized to the pixels they'll be drawn at and inlined, so the svg stands alone
async function plates(art: Art): Promise<Plate[]> {
  const w = 212;
  return Promise.all(art.src.map(async (f) => {
    const { data, info } = await sharp(join(root, 'public', f)).resize({ width: w }).jpeg({ quality: 86 }).toBuffer({ resolveWithObject: true });
    return { href: `data:image/jpeg;base64,${data.toString('base64')}`, w, h: info.height };
  }));
}

// the pixel world, in the garden's own colours
const PAL: Record<string, string> = {
  Y: '#ffc93c', H: '#ffde6e', A: '#f5ae1f', O: '#d98a1c', B: '#9b5a14', R: '#e8412f', r: '#b8261d', P: '#f594b8', p: '#d9548a',
  W: '#ffffff', w: '#e4dff0', c: '#ffd23a', M: '#f4f1ea', m: '#9fb4ff', n: '#c9d4ff',
  g: '#1f8a3a', L: '#35a64b', d: '#16702d', G: '#3f8a63', N: '#2b6247',
  K: '#1d1c1b', E: '#fff', o: '#9fb6d3', v: '#eef6ff', y: '#f0a51c',
};
// the brand card's sunflower, with its stem and leaves, for the i
const SUNFLOWER = ['.HYY.', 'HYOYY', 'YOBOY', 'YYOYA', '.AAA.', '..g..', '..g..', 'L.g..', 'dLg.L', '.dgLd', '..gd.', '..g..'];
// small heads for the meadow; the night ones are moon flowers
const HEADS: Record<string, string[]> = {
  sun: ['.HY.', 'YOBY', 'YBOA', '.AA.'],
  tulip: ['R.R.R', 'RRrRR', 'RrRrR', '.RRR.'],
  daisy: ['.W.W.', 'WwYwW', 'WYcYW', '.WwW.', 'W.W.W'],
  bud: ['.P.', 'PpP', '.P.'],
  marigold: ['.O.O.', 'OAYAO', 'AYBYA', '.OAO.'],
  bell: ['.M.M.', 'MMmMM', '.MmM.', 'M.n.M'],
  star: ['..M..', '.MnM.', 'MnMnM', '.MnM.', '..M..'],
};
const DAY = ['tulip', 'sun', 'bud', 'marigold'], NIGHT = ['bell', 'star', 'daisy', 'bell'];
const cells = (rows: string[], x: number, y: number, cell: number, col = (k: string) => PAL[k]) =>
  rows.flatMap((r, j) => [...r].map((k, i) => k === '.' ? '' :
    `<rect x="${q(x + i * cell)}" y="${q(y + j * cell)}" width="${q(cell + .3)}" height="${q(cell + .3)}" fill="${col(k)}"/>`)).join('');
const px = (body: string) => `<g shape-rendering="crispEdges">${body}</g>`;

// a stable little random from the seed, so a page always grows the same meadow
const rng = (seed: string) => {
  let h = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; };
};

// one plant: a head on a stem of `tall` cells, a leaf on each side partway up, standing on ground y at stem x cx
function plant(head: string[], cx: number, ground: number, cell: number, tall: number, night: boolean) {
  const hw = head[0].length, sx = cx - cell / 2;
  const G = night ? PAL.G : PAL.g, Lf = night ? PAL.G : PAL.L, D = night ? PAL.N : PAL.d;
  let out = cells(head, sx - Math.floor(hw / 2) * cell, ground - (tall + head.length) * cell, cell);
  for (let i = 0; i < tall; i++) out += `<rect x="${q(sx)}" y="${q(ground - (i + 1) * cell)}" width="${q(cell + .3)}" height="${q(cell + .3)}" fill="${i % 2 ? G : D}"/>`;
  if (tall >= 3) {
    const a = ground - Math.round(tall * .35 + 1) * cell, b = ground - Math.round(tall * .6 + 1) * cell;
    out += `<rect x="${q(sx - cell)}" y="${q(a)}" width="${q(cell + .3)}" height="${q(cell + .3)}" fill="${Lf}"/><rect x="${q(sx - 2 * cell)}" y="${q(a - cell)}" width="${q(cell + .3)}" height="${q(cell + .3)}" fill="${D}"/>`;
    if (tall >= 4) out += `<rect x="${q(sx + cell)}" y="${q(b)}" width="${q(cell + .3)}" height="${q(cell + .3)}" fill="${Lf}"/><rect x="${q(sx + 2 * cell)}" y="${q(b - cell)}" width="${q(cell + .3)}" height="${q(cell + .3)}" fill="${D}"/>`;
  }
  return out;
}

// the garden's bee (js/garden/bee.js), facing the way it flies
const BEE = ['.....ooo.ooo.', '....ovvvovvvo', '.....ovvvvvo.', '..K.K.oooo...', '.KKKKYYKKYYK.', 'KKEKKYYKKYYKK', 'KpKKKYYKKYYKKK', '.KKKKyyKKyyK.', '..K...K..K...'];
const bee = (x: number, y: number, cell: number, right = true) => {
  const body = cells(BEE, 0, 0, cell, (k) => k === 'p' ? PAL.P : PAL[k]);
  return `<g transform="translate(${q(x)} ${q(y)})${right ? ` scale(-1 1) translate(${q(-14 * cell)} 0)` : ''}" shape-rendering="crispEdges">${body}</g>`;
};
// its flight: a dotted loop-the-loop from a to b
const flight = (a: [number, number], b: [number, number], col: string) => {
  const [x1, y1] = a, [x2, y2] = b, out: string[] = [];
  const pt = (t: number) => {
    const u = 1 - t, cx1 = x1 + (x2 - x1) * .1, cy1 = y1 - 70, cx2 = x1 + (x2 - x1) * .6, cy2 = y2 + 40;
    const x = u ** 3 * x1 + 3 * u * u * t * cx1 + 3 * u * t * t * cx2 + t ** 3 * x2, y = u ** 3 * y1 + 3 * u * u * t * cy1 + 3 * u * t * t * cy2 + t ** 3 * y2;
    return [x, y];
  };
  // dots evenly along the arc, thinning out behind the bee
  const n = Math.max(8, Math.round(Math.hypot(x2 - x1, y2 - y1) / 16));
  for (let i = 1; i < n; i++) { const [x, y] = pt(i / n); out.push(`<circle cx="${q(x)}" cy="${q(y)}" r="${q(1.4 + 1.2 * i / n)}" fill="${col}"/>`); }
  return out.join('');
};

// cross-stitch: the big word is sewn, a fine x in a lighter thread over every 9px of it
const stitch = (id: string, thread: string) =>
  `<pattern id="${id}" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M2 2L7 7M7 2L2 7" stroke="${thread}" stroke-width="1.3" stroke-linecap="round"/></pattern>`;

// the title in allo display at the blog's roundness, its first i grown into the brand's pixel sunflower
function setTitle(out: string[], f: F, lines: string[], x0: number, y0: number, size: number, lead: number, tr: number) {
  const cell = size * capH(f) * 1.1 / 12, fw = cell * 5;
  const joined = lines.join('\n'), at = joined.includes('i') ? joined.indexOf('i') : joined.indexOf('l');
  let k = 0, y = y0;
  for (const l of lines) {
    let x = x0, chunk = '';
    const flush = () => { if (chunk) { out.push(text(f, chunk, x, y, size, INK, tr)); x += adv(f, chunk, size, tr); chunk = ''; } };
    for (const c of l) {
      if (k === at) { flush(); x += size * .03; out.push(px(cells(SUNFLOWER, x, y - 12 * cell + cell * .4, cell))); x += fw + size * .05; }
      else chunk += c;
      k++;
    }
    flush();
    k++;
    y += lead;
  }
}

function journal(s: Spec) {
  const disp = font('allo-display-r70'), sans = font('allo-500'), reg = font('allo-400');
  const out: string[] = [], tr = -18, dim = ink(.56);
  const rule = (y: number, x = M, w = W - 2 * M) => `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${ink(.16)}"/>`;
  // top row: where you are, over one hairline
  out.push(text(sans, 'soumik.design', M, 82, 22, INK), right(reg, s.label, W - M, 82, 22, dim), rule(106));

  // a two-column grid. the facts hang from the rule in a narrow left column; the title and deck sit on the
  // bottom of the wide one, so the card reads corner to corner and its bottom left stays clear for feeds
  const colX = 360, meas = W - M - colX;
  const facts = [s.issue ?? '', ...s.meta].filter(Boolean);
  facts.forEach((m, i) => out.push(text(i ? reg : sans, m, M, 152 + i * 34, 22, i ? dim : INK)));
  const { size, lines } = fit(s.title, disp, meas, 3, [100, 92, 84, 76, 68, 62], tr, 270, 1.04, true);
  const deck = s.deck ? fit(s.deck, reg, meas - 60, 3, [26, 24], 0, Infinity, 1, true).lines : [];
  const last = H - 72 - (deck.length ? 64 + (deck.length - 1) * 36 : 0);
  setTitle(out, disp, lines, colX - size * .03, last - (lines.length - 1) * size * 1.04, size, size * 1.04, tr);
  deck.forEach((d, i) => out.push(text(reg, d, colX, last + 64 + i * 36, 26, dim)));
  return { bg: '#fff', defs: '', body: out.join('') };
}

// planted with a product: its screens step up the card from left to right, each with a flower on top and the bee
// hopping between them; the title, deck and domain keep the left, so nothing sits on a picture
function climb(s: Spec, ps: Plate[]) {
  const big = font('allo-display-r35'), sans = font('allo-500'), reg = font('allo-400'), dim = ink(.6), out: string[] = [];
  const xs = [430, 670, 910], ys = [330, 250, 170], heads = ['tulip', 'sun', 'bud'], talls = [4, 5, 6], cell = 8;
  const blue = 'rgba(36,71,216,.4)', tops: [number, number][] = [];
  ps.slice(0, 3).forEach((p, i) => {
    const x = xs[i], y = ys[i];
    out.push(`<defs><clipPath id="s${i}"><rect x="${x}" y="${y}" width="${p.w}" height="${p.h}" rx="30"/></clipPath></defs>`
      + `<rect x="${x}" y="${y + 12}" width="${p.w}" height="${p.h}" rx="30" fill="#0f1a52" opacity=".18" filter="url(#blur)"/>`
      + `<g clip-path="url(#s${i})"><image href="${p.href}" x="${x}" y="${y}" width="${p.w}" height="${p.h}"/></g>`
      + `<rect x="${x - 2.5}" y="${y - 2.5}" width="${p.w + 5}" height="${p.h + 5}" rx="32.5" fill="none" stroke="#15161a" stroke-width="5"/>`);
    out.push(px(plant(HEADS[heads[i]], x + p.w / 2, y - 3, cell, talls[i], false)));
    tops.push([x + p.w / 2, y - 3 - (talls[i] + HEADS[heads[i]].length + 2) * cell]);
  });
  // the bee's dotted route, flower to flower
  const hop = (t: [number, number], dx: number, dy: number): [number, number] => [t[0] + dx, t[1] + dy];
  out.push(flight(tops[0], hop(tops[1], -30, -40), blue), flight(hop(tops[1], -30, -40), hop(tops[2], -40, -30), blue));
  const b = hop(tops[2], -40, -52);
  out.push(bee(b[0], b[1], 5, true));
  out.push(text(sans, 'soumik.design', M, 84, 22, INK));
  const size = Math.min(132, 330 / adv(big, s.title, 1, -40));
  out.push(text(big, s.title, M - size * .045, 226, size, INK, -40));
  out.push(text(reg, s.meta.join(' · '), M, 276, 22, dim));
  wrap((s.art?.deck ?? '').split(' '), reg, 25, 300).forEach((l, i) => out.push(text(reg, l, M, 520 + i * 34, 25, dim)));
  return { bg: '#fff', defs: '', body: out.join('') };
}

// a product's own card, after its page: the headline with a key in it, circled in red, the real preview window
// running off the right edge, and the formats it reads stuck across the bottom as die-cut stickers
async function launch(s: Spec, t: Shot) {
  const disp = font('allo-display-r70'), bold = font('allo-600'), reg = font('allo-400'), out: string[] = [];
  const data = async (f: string, w: number) => {
    const { data, info } = await sharp(join(root, 'public', f)).resize({ width: w }).png().toBuffer({ resolveWithObject: true });
    return { href: `data:image/png;base64,${data.toString('base64')}`, h: info.height };
  };
  const [win, ico] = await Promise.all([data(t.window, 760), data(t.icon, 52)]);
  const wx = 548, wy = 62;
  out.push(`<rect x="${wx + 46}" y="${wy + 60}" width="668" height="${win.h}" rx="22" fill="${INK}" opacity=".16" filter="url(#blur)"/>`
    + `<image href="${win.href}" x="${wx}" y="${wy}" width="760" height="${win.h}"/>`);

  // the window fades out before the stickers, so they sit on clean paper
  out.push(`<rect x="520" y="448" width="${W - 520}" height="${H - 448}" fill="url(#fade)"/>`);

  out.push(text(bold, 'soumik.design', M, 84, 22, INK));
  const size = 112, tr = -35;
  out.push(text(disp, t.before, M - 6, 232, size, INK, tr));
  // the key: a cap with a lip under it, then the pencil ring round it
  const kw = adv(disp, t.key, size, tr) + 56, kh = 116, kx = M, ky = 262;
  out.push(`<rect x="${kx}" y="${ky + 10}" width="${q(kw)}" height="${kh}" rx="24" fill="${INK}"/><rect x="${kx + 1.5}" y="${ky + 1.5}" width="${q(kw - 3)}" height="${kh - 3}" rx="23" fill="#fff" stroke="${INK}" stroke-width="3"/>`);
  out.push(text(disp, t.key, kx + 28, ky + 86, size, INK, tr));
  const rx = (v: number) => q(kx - kw * .07 + v * kw * 1.14 / 160), ry = (v: number) => q(ky - kh * .15 + v * kh * 1.42 / 70);
  out.push(`<path d="M${rx(30)} ${ry(8)}C${rx(74)} ${ry(1)} ${rx(142)} ${ry(4)} ${rx(153)} ${ry(27)}C${rx(164)} ${ry(52)} ${rx(115)} ${ry(64)} ${rx(71)} ${ry(65)}C${rx(32)} ${ry(66)} ${rx(4)} ${ry(56)} ${rx(6)} ${ry(37)}C${rx(8)} ${ry(18)} ${rx(42)} ${ry(9)} ${rx(96)} ${ry(7)}" fill="none" stroke="#e8412f" stroke-width="5.5" stroke-linecap="round"/>`);
  out.push(text(disp, t.after, M - 4, 492, size, INK, tr));

  out.push(`<image href="${ico.href}" x="${M}" y="534" width="52" height="${ico.h}"/><rect x="${M + .5}" y="534.5" width="51" height="51" rx="12" fill="none" stroke="${ink(.14)}"/>`);
  out.push(text(bold, s.title, M + 68, 556, 24, INK), text(reg, t.line, M + 68, 584, 20, ink(.6)));

  let x = 560;
  const tilt = [-6, 4, -3, 5, -4, 3, -5];
  t.reads.forEach(([ext, bg, fg], i) => {
    const w = adv(bold, ext, 24) + 30, y = 540 + (i % 2) * 10;
    out.push(`<g transform="rotate(${tilt[i % 7]} ${q(x + w / 2)} ${y + 22})"><rect x="${q(x)}" y="${y + 5}" width="${q(w)}" height="44" rx="12" fill="${INK}" opacity=".22" filter="url(#soft)"/><rect x="${q(x)}" y="${y}" width="${q(w)}" height="44" rx="12" fill="${bg}" stroke="#fff" stroke-width="5"/>${text(bold, ext, x + 15, y + 30, 24, fg)}</g>`);
    x += w + 8;
  });
  return { bg: '#fff', defs: '<filter id="soft" x="-30%" y="-40%" width="160%" height="200%"><feGaussianBlur stdDeviation="4"/></filter><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".48" stop-color="#fff"/></linearGradient>', body: out.join('') };
}

function planted(s: Spec, art: Plate[] = []) {
  if (art.length) return climb(s, art);
  const night = s.section === 'vault', R = rng(s.seed);
  const bg = night ? '#0b0c10' : '#fff', fg = night ? '#f4f1ea' : INK, dim = night ? 'rgba(244,241,234,.55)' : ink(.6);
  const big = font(night ? 'allo-display-r0' : 'allo-display-r35'), head = font('allo-600'), sans = font('allo-500'), reg = font('allo-400');
  const ground = night ? '#f4f1ea' : '#2447d8', thread = night ? '#d9d2c3' : '#5576f2';
  const out: string[] = [];
  out.push(text(sans, s.label, M, 80, 23, fg), right(sans, 'soumik.design', W - M, 80, 23, fg));
  out.push(`<rect x="${M}" y="100" width="${W - 2 * M}" height="1.5" fill="${fg}"/>`);
  const t = fit(s.title, head, 640, 2, [56, 50, 44, 40], -15);
  t.lines.forEach((l, i) => out.push(text(head, l, M, 164 + i * t.size * 1.04, t.size, fg, -15)));
  const meta = s.meta.join(' · ');
  out.push(right(reg, meta, W - M, 164, 22, dim));
  const titleBottom = 164 + (t.lines.length - 1) * t.size * 1.04 + 20;

  // the word, whole across the card and sunk into its bottom edge, so its letters stand like hills
  const words = s.title.split(/\s+/);
  const word = s.accent ?? [...words].sort((a, b) => b.length - a.length)[0];
  const tr = -40, size = Math.min(470, (W - 2 * M + 20) / adv(big, word, 1, tr));
  const x0 = M - size * .045, base = H + size * .1;
  const glyphs = text(big, word, x0, base, size, ground, tr);
  out.push(glyphs, glyphs.replace(`fill="${ground}"`, 'fill="url(#st)"'));

  // the meadow: flowers on the flat tops of its letters, spread out, each its own kind and height
  const cell = Math.max(6, Math.min(10, size / 46)), top = base - size * xH(big);
  // flower spots: x, and the y of that letter's top (an ascender stands higher than the x-height)
  const asc = (c: string) => big.layout(c).glyphs[0].bbox.maxY / big.unitsPerEm * size;
  const spots: { x: number; y: number }[] = [];
  let x = x0;
  for (const c of word) {
    const w = adv(big, c, size, tr);
    // the middle of a closed top; the left arm of a u (its middle is open air), the stem side of an r;
    // the top of a stem on h, b, k, l, d
    if (/[acemnorsz]/.test(c)) spots.push({ x: x + w * (c === 'r' ? .32 : .5), y: top });
    else if (c === 'u') spots.push({ x: x + w * .22, y: top });
    else if (/[hbkl]/.test(c)) spots.push({ x: x + w * (c === 'l' ? .5 : .13), y: base - asc(c) });
    else if (c === 'd') spots.push({ x: x + w * .87, y: base - asc(c) });
    x += w;
  }
  const kinds = night ? NIGHT : DAY, chosen: { x: number; y: number }[] = [];
  for (const s of spots) if (!chosen.length || s.x - chosen.at(-1)!.x > Math.max(100, size * .3)) chosen.push(s);
  const garden = chosen.slice(0, 4);
  const first = Math.floor(R() * kinds.length);
  garden.forEach((g, i) => {
    const kind = kinds[(first + i) % kinds.length], hh = HEADS[kind].length, room = g.y - titleBottom - 30;
    const tall = Math.max(3, Math.min(Math.floor(room / cell) - hh - 1, 4 + Math.floor(R() * 6)));
    out.push(px(plant(HEADS[kind], g.x, g.y + 1, cell, tall, night)));
  });

  // overhead: the bee on its way across by day; a crescent and a few stars by night
  const skyTop = titleBottom + 20, skyBot = top - 40;
  if (!night && skyBot - skyTop > 70) {
    const bx = W - M - 80, by = skyTop + (skyBot - skyTop) * .3;
    const from = garden.at(-1)?.x ?? W / 2;
    out.push(flight([from, top - 90], [bx - 6, by + 24], 'rgba(36,71,216,.4)'), bee(bx, by, 5, true));
  }
  if (night) {
    const c = 7, r = 5, cx = W - M - 90, cy = Math.max(skyTop, 150);
    let moon = '';
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const inA = i * i + j * j <= r * r + 1, inB = (i - 2.6) ** 2 + (j + 1.4) ** 2 <= (r - .6) ** 2;
      if (inA && !inB) moon += `<rect x="${q(cx + i * c)}" y="${q(cy + j * c)}" width="${c + .3}" height="${c + .3}" fill="#f4f1ea"/>`;
    }
    out.push(px(moon));
    for (let i = 0; i < 9; i++) {
      const sx = 560 + R() * (W - M - 560 - 40), sy = skyTop + R() * Math.max(10, skyBot - skyTop - 30);
      if (Math.hypot(sx - cx, sy - cy) < 70) continue;
      out.push(px(cells(R() < .45 ? ['.M.', 'MnM', '.M.'] : ['M'], sx, sy, R() < .5 ? 5 : 4)));
    }
  }
  return { bg, defs: stitch('st', thread), body: out.join('') };
}

export async function svg(spec: Spec) {
  const { bg, defs, body } = spec.shot ? await launch(spec, spec.shot) : spec.section === 'blog' ? journal(spec) : planted(spec, spec.art ? await plates(spec.art) : []);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><filter id="blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>${defs}</defs><rect width="${W}" height="${H}" fill="${bg}"/>${body}</svg>`;
}

// a palette png: small enough for whatsapp (under 300KB)
export const png = async (spec: Spec) => sharp(Buffer.from(await svg(spec))).png({ palette: true, quality: 100, effort: 10, dither: 0.5, compressionLevel: 9 }).toBuffer();

// the drawing kit, for card studies in _drafts/
export const kit = { font, text, right, adv, capH, xH, wrap, cells, px, plant, bee, flight, stitch, rng, HEADS, PAL, SUNFLOWER, DAY, INK, ink, M, q };
