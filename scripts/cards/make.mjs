// the hand-made link previews, one picture per page: node scripts/cards/make.mjs [name…] [--draft]
// illustrations are svg; two are photographed in blender (studio/) with the type set over them. headless
// chrome shoots each, saved as public/assets/og/<name>.jpg (1200×630). needs chrome, and blender for those two
// apps cache a preview by its url: after changing a card that's live, give it a new name here and in lib/og.ts
import { execFile } from 'node:child_process';
import { writeFileSync, mkdirSync, statSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { cards, textures } from './posters.mjs';

const run = promisify(execFile);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const root = process.cwd();
const url = (p) => `file://${p.startsWith('/') ? p : join(root, p)}`;
const out = join(root, 'public/assets/og');
const work = process.env.CARD_WORK || join(tmpdir(), 'soumik-cards');
const tex = join(work, 'tex');
mkdirSync(out, { recursive: true }); mkdirSync(tex, { recursive: true });
const env = { ...process.env, CARD_TEX: tex };

const args = process.argv.slice(2);
const draft = args.includes('--draft'), keep = args.includes('--type'); // --type: reset only the type on the last render
const only = args.filter((a) => !a.startsWith('--'));
const [scale, samples] = draft ? [0.5, 32] : [1, 220];

const face = (family, file, weight) => `@font-face{font-family:${family};src:url(${url(`public/assets/fonts/${file}.woff2`)});font-weight:${weight}}`;
const base = `${face('Allo', 'allo-latin', '300 700')}${face('AlloD', 'allo-display-latin', '400 700')}
*{box-sizing:border-box;margin:0;padding:0}html,body{overflow:hidden}
body{font-family:Allo;-webkit-font-smoothing:antialiased;position:relative;text-rendering:geometricPrecision}
h1{font-family:AlloD;font-weight:600;letter-spacing:-.036em;line-height:.96;font-variation-settings:"ROND" 70}
.a{position:absolute}img{display:block}`;

async function shoot(file, w, h, css, body, clear = false) {
  const html = file.replace(/\.png$/, '.html');
  writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>${base}html,body{width:${w}px;height:${h}px}${css}</style><body>${body}</body>`);
  await run(CHROME, ['--headless=new', '--mute-audio', '--hide-scrollbars', '--allow-file-access-from-files', '--force-device-scale-factor=2',
    `--window-size=${Math.max(w, 500)},${h + 200}`, ...(clear ? ['--default-background-color=00000000'] : []), '--virtual-time-budget=4000', `--screenshot=${file}`, `file://${html}`], { timeout: 90000 });
  const buf = await sharp(file).extract({ left: 0, top: 0, width: w * 2, height: h * 2 }).png().toBuffer();
  writeFileSync(file, buf);
}

if (!keep) {
  for (const [name, t] of Object.entries(textures({ url }))) await shoot(join(tex, `${name}.png`), t.w, t.h, t.css, t.body, true);
}

const made = cards({ url });
for (const [name, c] of Object.entries(made)) {
  if (only.length && !only.includes(name)) continue;
  // cards that show other cards wear the finished ones
  for (const n of c.wears || []) await sharp(join(out, `${n}.jpg`)).resize(1200).png().toFile(join(tex, `card-${n}.png`));
  const render = join(work, `${name}.png`);
  if (c.scene && (!keep || !existsSync(render))) {
    const { stdout } = await run('blender', ['-b', '--factory-startup', '-P', 'scripts/cards/studio/studio.py', '--', c.scene, render, String(scale), String(samples)], { env, maxBuffer: 1 << 26, timeout: 1800000 });
    if (!/^CARD /m.test(stdout)) throw new Error(stdout.slice(-3000));
    console.log(stdout.match(/^CARD .*/m)[0]);
  }
  const shot = join(work, `${name}-set.png`), file = join(out, `${name}.jpg`);
  await shoot(shot, 1200, 630, `body{background:${c.bg}}.r{position:absolute;left:0;top:0;width:1200px;height:630px}${c.css || ''}`,
    `${c.behind || ''}${c.scene ? `<img class="r" src="${url(render)}">` : ''}${c.type}`);
  // a breath of grain keeps the smooth grounds from banding
  const noise = await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#808080', noise: { type: 'gaussian', mean: 128, sigma: Math.min(c.grain ?? 0, 3) } } }).greyscale().png().toBuffer();
  let img = sharp(await sharp(shot).resize(1200, 630, { kernel: 'lanczos3' }).png().toBuffer());
  if (c.grain) img = img.composite([{ input: noise, blend: 'soft-light' }]);
  await img.jpeg({ quality: c.quality ?? 82, mozjpeg: true, chromaSubsampling: '4:4:4', progressive: true }).toFile(file);
  console.log(name, Math.round(statSync(file).size / 1024) + 'KB');
}
