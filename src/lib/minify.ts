import { transformSync } from 'esbuild';

export const minCss = (css: string): string =>
  transformSync(css, { loader: 'css', minify: true }).code.trim();

export const minJs = (code: string): string =>
  transformSync(code, { loader: 'js', minify: true, target: 'safari15' }).code
    .replace(/<\/script/g, '<\\/script')
    .trim();
