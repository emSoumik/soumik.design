import { transformSync } from 'esbuild';

const cssCache = new Map<string, string>();
const jsCache = new Map<string, string>();

export const minCss = (css: string): string => {
  let out = cssCache.get(css);
  if (out === undefined) {
    out = transformSync(css, { loader: 'css', minify: true }).code.trim();
    cssCache.set(css, out);
  }
  return out;
};

export const minJs = (code: string): string => {
  let out = jsCache.get(code);
  if (out === undefined) {
    out = transformSync(code, { loader: 'js', minify: true, target: 'safari15' }).code
      .replace(/<\/script/gi, '<\\/script')
      .trim();
    jsCache.set(code, out);
  }
  return out;
};
