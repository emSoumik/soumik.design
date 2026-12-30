// every page asks for its critical scripts up front, and every build records exact media byte sizes for worker/index.ts.
// dynamic imports and deferred modules (data-defer-preload) stay lazy on purpose.
import { readFile, writeFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const STATIC = /(?:^|[;}\s])(?:import|export)\s*(?:[\w$*{][^'"()]*?\bfrom\s*)?["'](\.\.?\/[^"']+\.js|\/_astro\/[^"']+\.js)["']/g;
const MEDIA_EXT = /\.(?:mp4|webm|m4a)$/;
const MODULE_SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
// only preload page-critical / above-the-fold entrypoints; below-the-fold section widgets stay lazy
const CRITICAL_ENTRY = /\/(?:index|ReadDock|whyclub|vayu|FontPreview|AboutMargin)\.astro_/;

export default function preloadGraph() {
  return {
    name: 'preload-graph',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir), seen = new Map();
        const deps = async (url) => {
          if (!seen.has(url)) seen.set(url, readFile(join(root, url), 'utf8').then((code) => [...code.matchAll(STATIC)].map((m) => new URL(m[1], `https://x${url}`).pathname), () => []));
          return seen.get(url);
        };
        const walk = async (url, out) => {
          if (out.has(url)) return;
          out.add(url);
          for (const d of await deps(url)) await walk(d, out);
        };
        let n = 0;
        const sizes = {};
        const entries = await readdir(root, { recursive: true });
        for (const f of entries) {
          const clean = f.replace(/\\/g, '/');
          if (MEDIA_EXT.test(clean)) {
            const st = await stat(join(root, f));
            sizes['/' + clean] = st.size;
            continue;
          }
          if (!clean.endsWith('.html')) continue;
          let html = await readFile(join(root, f), 'utf8');
          const all = new Set();
          for (const [, attrs, code] of html.matchAll(MODULE_SCRIPT)) {
            if (!/\btype\s*=\s*["']module["']/i.test(attrs) || /\bdata-defer-preload\b/i.test(attrs)) continue;
            const src = /\bsrc\s*=\s*["'](\/_astro\/[^"']+\.js)["']/i.exec(attrs)?.[1];
            if (src) {
              if (!CRITICAL_ENTRY.test(src)) continue;
              await walk(src, all);
            } else if (code) {
              for (const m of code.matchAll(STATIC)) await walk(new URL(m[1], 'https://x/_astro/').pathname, all);
            }
          }
          const links = [...all].filter((u) => !html.includes(`rel="modulepreload" href="${u}"`)).map((u) => `<link rel="modulepreload" href="${u}">`).join('');
          html = html.replace('<!--scripts-->', '');
          if (links) {
            const at = html.indexOf('</head>');
            html = html.slice(0, at) + links + html.slice(at);
            n += all.size;
          }
          await writeFile(join(root, f), html);
        }
        const sorted = Object.fromEntries(Object.entries(sizes).sort(([a], [b]) => a.localeCompare(b)));
        const manifest = `// auto-generated at build time by scripts/preload-graph.mjs\nexport const MEDIA_SIZES: Record<string, number> = ${JSON.stringify(sorted, null, 2)};\n`;
        await writeFile(join(root, '..', 'worker', 'media-sizes.ts'), manifest);
        logger.info(`${n} scripts asked for up front, ${Object.keys(sorted).length} media sizes recorded`);
      },
    },
  };
}
