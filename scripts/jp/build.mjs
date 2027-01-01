// after astro builds the english site, writes the japanese one beside it: every page again under /jp, translated from
// the dictionaries in ja/. english pages only gain the hreflang links. `JP_REPORT=1 npm run build` lists what has no
// japanese yet.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { translatePage } from './translate.mjs';
import { parse, serialize, getAttr, setAttr } from './html.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const SITE = 'https://soumik.design';
// fragments that only make sense on their own page never go into the runtime dictionary
const LOCAL = new Set([',', 'one', 'and', 'pick', 'button', 'View', 'Buy', 'menu', 'shirt', 'password', 'top', 'your size', 'add it', 'and pay', 'real people buy', 'a shirt.']);

async function walk(dir, base = dir) {
  const out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...await walk(p, base)); else out.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return out;
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export default function japanese() {
  return {
    name: 'japanese',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const dist = fileURLToPath(dir);
        const dicts = {};
        for (const f of (await fs.readdir(path.join(here, 'ja'))).sort()) dicts[f.replace(/\.json$/, '')] = JSON.parse(await fs.readFile(path.join(here, 'ja', f), 'utf8'));
        const all = Object.fromEntries(Object.values(dicts).flatMap((d) => Object.entries(d)).filter(([k, v]) => v && !LOCAL.has(k)));

        // pages: everything built except the lab and the embedded demos
        const pages = (await walk(dist)).filter((f) => /(^|\/)index\.html$/.test(f) && !/^(jp|lab|assets|pages)\//.test(f) || f === '404.html');
        const routes = pages.filter((f) => f !== '404.html').map((f) => `/${f.replace(/index\.html$/, '')}`);
        const routeRe = `^(?:${routes.map((r) => (r === '/' ? '\\/' : `${escapeRe(r.slice(0, -1))}\\/?`)).join('|')})(?=$|[?#])`;
        const isRoute = new RegExp(routeRe);

        // long paragraphs are already translated in the html and no script rewrites them, so they stay out of the download
        const live = Object.fromEntries(Object.entries(all).filter(([k, v]) => v && !LOCAL.has(k) && k !== v && (k.length <= 120 || k in dicts.js)));
        const runtime = (await fs.readFile(path.join(here, 'runtime.js'), 'utf8')).replace('__DICT__', () => JSON.stringify(live)).replace('__ROUTES__', () => JSON.stringify(routeRe));
        const script = `/_astro/jp.${crypto.createHash('sha256').update(runtime).digest('hex').slice(0, 8)}.js`;
        await fs.mkdir(path.join(dist, '_astro'), { recursive: true });
        await fs.writeFile(path.join(dist, script), runtime);
        const fontCss = await fs.readFile(path.join(here, 'fonts.css'), 'utf8').catch(() => '');
        const head = `<script defer src="${script}"></script><style>${fontCss}</style>`;

        const missing = new Set();
        for (const file of pages) {
          const route = file === '404.html' ? '/404' : `/${file.replace(/index\.html$/, '')}`;
          const name = route === '/' ? 'index' : route.replace(/^\/|\/$/g, '').replaceAll('/', '_');
          const html = await fs.readFile(path.join(dist, file), 'utf8');
          const indexed = !/<meta name="robots" content="noindex/.test(html) && file !== '404.html';
          const alternates = indexed
            ? `<link rel="alternate" hreflang="en" href="${SITE}${route}"><link rel="alternate" hreflang="ja" href="${SITE}/jp${route}"><link rel="alternate" hreflang="x-default" href="${SITE}${route}">`
            : '';
          let out = translatePage(html, { ...all, ...dicts[name] }, { missing, link: (h) => (isRoute.test(h) ? `/jp${h}` : h) });
          const tree = parse(out);
          const visit = (n) => {
            if (n.tag) {
              const tag = n.tag.toLowerCase();
              if (tag === 'html') setAttr(n, 'lang', 'ja');
              if (tag === 'script' && getAttr(n, 'type') === 'application/ld+json' && n.kids[0]) n.kids[0].text = n.kids[0].text.replaceAll('"inLanguage":"en"', '"inLanguage":"ja"');
              if (tag === 'link' && getAttr(n, 'rel') === 'canonical') setAttr(n, 'href', getAttr(n, 'href').replace(SITE, `${SITE}/jp`));
              if (tag === 'meta' && getAttr(n, 'property') === 'og:url') setAttr(n, 'content', getAttr(n, 'content').replace(SITE, `${SITE}/jp`));
              // the reader is a plain page with addresses relative to its own folder
              if (route === '/projects/reader/') {
                for (const a of ['href', 'src', 'srcset', 'poster']) {
                  const v = getAttr(n, a);
                  if (v === null || !v) continue;
                  if (v.startsWith('#')) setAttr(n, a, `/jp${route}${v}`);
                  else if (!/^(\/|[a-z]+:)/i.test(v)) setAttr(n, a, a === 'srcset' ? v.replace(/(^|,\s*)(?!\/|data:)/g, `$1${route}`) : `${route}${v}`);
                }
              }
            }
            n.kids?.forEach(visit);
          };
          visit(tree);
          out = serialize(tree).replace(/<meta charset="?utf-8"?\s*\/?>/i, (m) => `${m}${route === '/projects/reader/' ? `<base href="${route}">` : ''}${head}${alternates}<meta property="og:locale" content="ja_JP">`);
          const target = file === '404.html' ? path.join(dist, 'jp/404.html') : path.join(dist, 'jp', file);
          await fs.mkdir(path.dirname(target), { recursive: true });
          await fs.writeFile(target, out);
          if (alternates) await fs.writeFile(path.join(dist, file), html.replace('</head>', () => `${alternates}</head>`));
        }

        const map = path.join(dist, 'sitemap.xml');
        const xml = await fs.readFile(map, 'utf8').catch(() => null);
        if (xml) {
          const extra = [...xml.matchAll(/<url>[\s\S]*?<\/url>/g)].map((m) => m[0].replace(`<loc>${SITE}/`, `<loc>${SITE}/jp/`)).join('');
          await fs.writeFile(map, xml.replace('</urlset>', () => `${extra}</urlset>`));
        }
        if (process.env.JP_REPORT) for (const s of missing) logger.info(`no japanese: ${s}`);
        logger.info(`${pages.length} pages under /jp, ${missing.size} phrases left in english`);
      },
    },
  };
}
