// cross stitches with real thread in them. one stitch was path-traced in plain cotton (four of them, so no two neighbours match),
// under the same window as the essay's wooden mouse; here it's dyed any colour and laid cell by cell. a stitch goes in as two legs
import avif from './img/stitches.avif?url';
import webp from './img/stitches.webp?url';
import type { Cell } from './plant';


const N = 192, BOX = 1.8, OX = .3, OY = .3;   // the sprite's pixels, its width in cells, and where the cell starts inside it
let sheet: HTMLImageElement | null = null, loading: Promise<void> | null = null;
export const thread = () => (loading ??= new Promise<void>((ok) => {
  const go = (src: string, next?: string) => { const im = new Image(); im.decoding = 'async'; im.src = src; im.decode().then(() => { sheet = im; ok(); }).catch(() => (next ? go(next) : ok())); };
  go(avif, webp);
}));

type Tile = HTMLCanvasElement;
const dyed = new Map<string, Tile>();
const blank = (px: number) => { const c = document.createElement('canvas'); c.width = c.height = Math.ceil(px * BOX); return c; };
// one stitch in one colour at one size: the cotton's light and shade over the dye. the shadow is a tile of its own, so it can
// go under everything already sewn and never dirty a neighbour's thread
function tile(col: string, v: number, half: boolean, px: number): Tile {
  const key = `${col}|${v}|${half ? 1 : 0}|${px}`, had = dyed.get(key);
  if (had) return had;
  const c = blank(px), w = c.width, g = c.getContext('2d')!, row = (half ? 2 : 0) + (col ? 0 : 1);
  const lay = () => g.drawImage(sheet!, v * N, row * N, N, N, 0, 0, w, w);
  g.imageSmoothingQuality = 'high';
  lay();
  if (col) {
    g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, w, w);
    g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .55; lay(); g.globalAlpha = 1;
    g.globalCompositeOperation = 'destination-in'; lay();
  }
  if (dyed.size > 1400) dyed.clear();
  dyed.set(key, c);
  return c;
}
const pick = (x: number, y: number) => (((x + 4096) * 73856093) ^ ((y + 4096) * 19349663)) >>> 5;

// a cell of the pattern onto the cloth. px is the cell's size in canvas pixels; half: its first leg only
export function sew(g: CanvasRenderingContext2D, c: Cell, ox: number, oy: number, px: number, half = false, shade = .8) {
  if (!sheet) return;
  const x = Math.round(ox + (c.x - OX) * px), y = Math.round(oy + (c.y - OY) * px), v = pick(c.x, c.y) % 4;
  g.drawImage(tile(c.col, v, half, px), x, y);
  if (!shade) return;
  g.globalCompositeOperation = 'destination-over'; g.globalAlpha = shade;
  g.drawImage(tile('', v, half, px), x, y);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
}
export function sewAll(g: CanvasRenderingContext2D, cells: Cell[], ox: number, oy: number, px: number, shade = .8) {
  for (const c of cells) sew(g, c, ox, oy, px, false, shade);
}
export const ready = () => !!sheet;
