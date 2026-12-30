// a picture's first impression: the same picture a dozen pixels wide, as a data uri (~150 bytes). it's the background
// of the real <img>, so a slow network shows the screen's shapes and colours at once and the sharp one lands over it
import { existsSync } from 'node:fs';
import sharp from 'sharp';

const seen = new Map<string, Promise<string>>();
/** path: as the page asks for it ("/assets/…/x.webp") */
export const lqip = (path: string, w = 14): Promise<string> => {
  const key = `${path}:${w}`;
  if (!seen.has(key)) seen.set(key, (async () => {
    const file = `public${path}`;
    if (!existsSync(file)) return '';
    const b = await sharp(file).resize(w).webp({ quality: 30, effort: 6 }).toBuffer();
    return `data:image/webp;base64,${b.toString('base64')}`;
  })());
  return seen.get(key)!;
};
