// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import preloadGraph from './scripts/preload-graph.mjs';

// a workers builds run on any branch but main is the dev preview (labs, drafts, dev bars); see wrangler.preview.jsonc
if (process.env.WORKERS_CI_BRANCH && process.env.WORKERS_CI_BRANCH !== 'main') process.env.PUBLIC_PREVIEW = '1';

// the essay lab's film clips aren't cleared. a production build made on this machine must not copy them into dist
const noClips = {
  name: 'no-uncleared-clips', enforce: /** @type {const} */ ('pre'), apply: /** @type {const} */ ('build'),
  /** @param {string} id */
  load: (id) => (!process.env.PUBLIC_PREVIEW && id.includes('/lab/_invisible/media/') ? 'export default ""' : null),
};

const GLSL_TARGET = /(?:^|\/)js\/(?:night\/[^/]+|foot\/takes\/[^/]+)\.js$/;
const GLSL_MARK = /#version\s+300\s+es|\bvoid\s+main\s*\(|\buniform\s+(?:highp|mediump|lowp\s+)?(?:float|int|uint|vec[234]|ivec[234]|mat[234]|sampler2D)\b|\b(?:layout\s*\(|out\s+vec4|in\s+vec[234])\b|\b(?:float|vec[234]|ivec[234]|mat[234]|uint)\s+\w+\s*\(/;
const GLSL_DIR = /^#(?:version|define|ifdef|ifndef|if|else|elif|endif|extension|pragma|line)\b/;

/** @param {string} src @param {boolean} isFirst @param {boolean} isLast */
function compactGlslChunk(src, isFirst, isLast) {
  const noBlock = src.replace(/\/\*[\s\S]*?\*\//g, (m) => (m.includes('\n') ? '\n' : ' '));
  const noLine = noBlock.replace(/(?<!:)\/\/[^\n]*/g, '');
  const lines = noLine.split('\n').map((l) => l.replace(/[ \t]+/g, ' ').trim()).filter(Boolean);
  if (!lines.length) {
    if (isFirst || isLast) return '';
    return noLine.includes('\n') ? '\n' : noLine.length ? ' ' : '';
  }
  let out = lines.join('\n');
  if (!isFirst) {
    if (GLSL_DIR.test(lines[0]) || /^[ \t]*\n/.test(noLine)) out = '\n' + out;
    else if (/^[ \t]+/.test(noLine)) out = ' ' + out;
  }
  if (GLSL_DIR.test(lines[lines.length - 1]) || (!isLast && /\n[ \t]*$/.test(noLine))) out += '\n';
  else if (!isLast && /[ \t]+$/.test(noLine)) out += ' ';
  return out;
}

/** @param {string} code */
function stripGlslLiterals(code) {
  let out = '', i = 0, changed = false;
  const n = code.length;
  while (i < n) {
    const ch = code[i], nx = code[i + 1];
    if (ch === '/' && nx === '/') {
      const end = code.indexOf('\n', i + 2);
      const stop = end < 0 ? n : end;
      out += code.slice(i, stop); i = stop; continue;
    }
    if (ch === '/' && nx === '*') {
      const end = code.indexOf('*/', i + 2);
      const stop = end < 0 ? n : end + 2;
      out += code.slice(i, stop); i = stop; continue;
    }
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < n && code[j] !== ch) { if (code[j] === '\\') j++; j++; }
      out += code.slice(i, Math.min(j + 1, n)); i = j + 1; continue;
    }
    if (ch === '`') {
      const parts = [];
      let j = i + 1, segStart = j, exprs = [], depth = 0, rawText = '';
      while (j < n) {
        const c = code[j];
        if (c === '\\') { j += 2; continue; }
        if (c === '$' && code[j + 1] === '{') {
          const seg = code.slice(segStart, j);
          parts.push(seg); rawText += seg;
          let k = j + 2; depth = 1;
          while (k < n && depth > 0) {
            const e = code[k];
            if (e === '\\') { k += 2; continue; }
            if (e === '"' || e === "'" || e === '`') {
              const q = e; k++;
              while (k < n && code[k] !== q) { if (code[k] === '\\') k++; k++; }
            } else if (e === '/' && code[k + 1] === '/') {
              const stop = code.indexOf('\n', k + 2); k = stop < 0 ? n : stop;
            } else if (e === '/' && code[k + 1] === '*') {
              const stop = code.indexOf('*/', k + 2); k = stop < 0 ? n : stop + 1;
            } else if (e === '{') depth++;
            else if (e === '}') depth--;
            k++;
          }
          exprs.push(code.slice(j, k));
          j = k; segStart = k; continue;
        }
        if (c === '`') {
          const seg = code.slice(segStart, j);
          parts.push(seg); rawText += seg;
          break;
        }
        j++;
      }
      if (j < n && code[j] === '`' && GLSL_MARK.test(rawText)) {
        let rebuilt = '`';
        for (let p = 0; p < parts.length; p++) {
          const min = compactGlslChunk(parts[p], p === 0, p === parts.length - 1);
          if (min !== parts[p]) changed = true;
          rebuilt += min;
          if (p < exprs.length) rebuilt += exprs[p];
        }
        rebuilt += '`';
        out += rebuilt;
        i = j + 1;
        continue;
      }
      out += code.slice(i, Math.min(j + 1, n));
      i = j + 1;
      continue;
    }
    out += ch; i++;
  }
  return changed ? out : null;
}

const minifyGlsl = {
  name: 'minify-glsl', apply: /** @type {const} */ ('build'),
  /** @param {string} code @param {string} id */
  transform(code, id) {
    const cleanId = id.split('?')[0].replace(/\\/g, '/');
    if (!GLSL_TARGET.test(cleanId) || !code.includes('`')) return null;
    const min = stripGlslLiterals(code);
    return min ? { code: min, map: null } : null;
  },
};

export default defineConfig({
  site: 'https://soumik.design',
  integrations: [mdx(), preloadGraph()],
  // lossless whitespace, as the hand-written html had it (astro 7's default 'jsx' rules drop spaces between lines)
  compressHTML: true,
  // a page's css rides in its html, all of it: a stylesheet of its own holds the first paint for one more round trip, which is
  // 300-600 ms on 3g. the html is revalidated by etag, so a second visit doesn't send it again
  build: { inlineStylesheets: 'always' },
  // its pill sits right on top of the garden's hint and clear button
  devToolbar: { enabled: false },
  // /projects/reader/ is a plain page in public/. the host serves its index.html for the folder; astro dev doesn't
  vite: {
    plugins: [noClips, minifyGlsl, {
      name: 'reader-page-in-dev',
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (/^\/projects\/reader\/(\?|$)/.test(req.url)) req.url = req.url.replace('/reader/', '/reader/index.html');
          next();
        });
      },
    }],
  },
  // code blocks sit on the same warm paper as everything else
  markdown: { shikiConfig: { theme: 'github-light' } },
});
