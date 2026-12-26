// the one idea on this page: flowers standing in a row, evenly spaced, on a sewn line. a place is either planted or a sprout,
// so however much you tap it stays a row
import { Cloth, still, type Piece, type Sewn } from './cloth';
import { grow, forms, type Cell } from '../plant';

export type Spot = [kind: string, form?: number, pal?: number];
// one for each part of the post
export const PARTS: Spot[] = [['iris', 0, 0], ['cosmos', 0, 0], ['sunflower', 0, 0], ['poppy', 1, 0], ['lily', 0, 0]];
export const SEVEN: Spot[] = [['iris', 0, 0], ['tulip', 0, 0], ['cosmos', 0, 0], ['sunflower', 0, 0], ['poppy', 1, 0], ['lily', 0, 0], ['rose', 0, 0]];
export const MORE: Spot[] = [['daisy', 0, 0], ['blossom', 0, 0], ['pansy', 1, 0], ['daffodil', 0, 0], ['allium', 0, 0], ['tulip', 0, 2], ['rose', 0, 1], ['cosmos', 0, 1], ['iris', 1, 0], ['daisy', 1, 0], ['lily', 1, 0], ['sunflower', 1, 0]];
const LINE = ['#1f7a4d', '#2f8f3e', '#1f7a4d', '#45a84f'];

export const line = (n: number): Cell[] => Array.from({ length: n }, (_, x) => ({ x, y: 0, o: 1 as const, col: LINE[x % 4] }));
export const sprout: Cell[] = [{ x: 0, y: -1, col: '#1d6b2c', o: 0 }, { x: 0, y: -2, col: '#2f8f3e', o: 0 }, { x: -1, y: -3, col: '#45a84f', o: 1 }, { x: 1, y: -3, col: '#6dbb45', o: 1 }];
// a flower exactly `tall` cells high, its head centred on the place and its foot on the line. the head is sewn from where the stem
// meets it, outward, so it's never left hanging in the air, going in or coming out
export function stand([kind, form = 0, pal = 0]: Spot, tall: number, seed = 3): Cell[] {
  const f = forms(kind)[form % forms(kind).length], hh = f.head.length, g = grow(kind, { seed, form, pal, len: Math.max(2, tall - hh) }), y1 = g.box[3], mid = f.head[0].length % 2 ? 0 : .5;
  const cells = g.cells.map((c) => ({ ...c, y: c.y - y1 - 1, x: c.x + mid })), low = g.box[1] - y1 - 1 + hh - 1, foot = (cells.find((c) => c.o === 0 && c.y > low) ?? cells[0]).x;
  const far = (c: Cell) => Math.hypot(c.x - foot, c.y - low); return [...cells.filter((c) => c.y > low), ...cells.filter((c) => c.y <= low).sort((p, q) => far(p) - far(q))];
}

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => { const y = rgb(b); return '#' + rgb(a).map((v, i) => Math.round(v * (1 - t) + y[i] * t).toString(16).padStart(2, '0')).join(''); };
// the light's behind it: stems go nearly black, heads keep a little of their colour, and the undersides catch the horizon. `under` fills
// in behind the thread, so the sky doesn't show through the weave
export function backlit(cells: Cell[], by: number): Sewn[] {
  if (!by) return cells; const has = new Set(cells.map((c) => `${c.x},${c.y}`)), top = Math.min(...cells.map((c) => c.y)) || -1;
  return cells.map((c) => { const [r, g, b] = rgb(c.col), leaf = g > r && g > b, lit = !leaf && !has.has(`${c.x},${c.y + 1}`), low = Math.round((1 - c.y / top) * 3) / 3, dark = mix(c.col, '#0b0a10', (leaf ? .7 : .16) * by); return { ...c, col: lit ? mix(dark, '#ff8a5c', (.24 + .22 * low) * by) : dark, under: by > .4 ? mix(c.col, '#120a14', leaf ? .84 : .62) : undefined }; });
}

export type Look = { tone?: number; places: number; px: number; left: number; slot: number; foot: number; tall: (i: number, n: number) => number; spots: (Spot | null)[]; wait?: number; time?: number };
export class Row {
  look!: Look; at: Piece[] = []; now: (Spot | null)[] = [];
  constructor(public c: Cloth) {}
  lay(look: Look, instant = false) {
    this.look = look; const { c } = this; c.pieces = []; this.at = []; this.now = [...look.spots];
    const n = Math.ceil(c.w / look.px) + 1, l = c.add(look.tone ? line(n).map((k) => ({ ...k, col: mix(k.col, '#120c0c', .72) })) : line(n), 0, look.foot, look.px, { rate: n / .9 }); if (instant) l.n = l.to;
    for (let i = 0; i < look.places; i++) { const p = this.put(i, look.spots[i], (look.wait ?? .25) + Math.abs(i - (look.places - 1) / 2) * .07, look.time); if (instant) { p.n = p.to; p.wait = 0; } }
    c.redraw(); c.wake();
  }
  x(i: number) { return Math.round(this.look.left + (i + .5) * this.look.slot - this.look.px / 2); }
  private put(i: number, s: Spot | null, wait = 0, time = 1.2) { const cells = s ? stand(s, this.look.tall(i, this.look.places), 5 + i * 3) : sprout, seen = backlit(cells, this.look.tone ?? 0); return (this.at[i] = this.c.add(seen, this.x(i), this.look.foot, this.look.px, { rate: s ? cells.length / time : 6, wait, lone: true })); }
  near(x: number) { return Math.max(0, Math.min(this.look.places - 1, Math.floor((x - this.look.left) / this.look.slot))); }
  // whatever stands there comes undone, then the new one goes in
  set(i: number, s: Spot, time = 1) { const { c } = this, old = this.at[i]; this.now[i] = s; let wait = 0; if (old) { if (still) c.remove(old); else { old.to = 0; old.rate = Math.max(160, old.n / .32); wait = old.n / old.rate + .04; old.done = () => { c.pieces = c.pieces.filter((q) => q !== old); }; } } this.put(i, s, wait, time); }
  full() { return this.now.every(Boolean); }
}
