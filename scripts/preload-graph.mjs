// every page asks for its scripts up front. a module's imports are only discovered once it has arrived and been read, so a
// page three imports deep waits three round trips: on 3g that was over a second of an empty garden. after the build this
// reads each page's module scripts, follows their static imports, and puts one <link rel="modulepreload"> per file in the
// head, right behind the fonts, so they all leave together. dynamic imports stay lazy: they're lazy on purpose.
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const STATIC = /(?:^|[;}\s])(?:import|export)\s*(?:[\w$*{][^'"()]*?\bfrom\s*)?["'](\.\.?\/[^"']+\.js|\/_astro\/[^"']+\.js)["']/g;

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
        for (const f of await readdir(root, { recursive: true })) {
          if (!f.endsWith('.html')) continue;
          const html = await readFile(join(root, f), 'utf8'), all = new Set();
          for (const [, src] of html.matchAll(/<script\b[^>]*\btype="module"[^>]*\bsrc="(\/_astro\/[^"]+\.js)"/g)) await walk(src, all);
          for (const [, code] of html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*\btype="module"[^>]*>([\s\S]*?)<\/script>/g))
            for (const m of code.matchAll(STATIC)) await walk(new URL(m[1], 'https://x/_astro/').pathname, all);
          const links = [...all].filter((u) => !html.includes(`rel="modulepreload" href="${u}"`)).map((u) => `<link rel="modulepreload" href="${u}">`).join('');
          if (!links) continue;
          const head = html.indexOf('</head>'), last = html.lastIndexOf('as="font"', head);
          // home's loader is the first thing to paint, so there they wait until it has gone by: on 2g they were taking its bandwidth
          const mark = html.indexOf('<!--scripts-->');
          const at = mark > 0 ? mark : last > 0 ? html.indexOf('>', last) + 1 : head;
          await writeFile(join(root, f), html.slice(0, at) + links + html.slice(at));
          n += all.size;
        }
        logger.info(`${n} scripts asked for up front`);
      },
    },
  };
}
