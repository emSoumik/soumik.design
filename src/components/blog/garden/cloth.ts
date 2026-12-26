// a canvas you can sew on. every piece is a list of cells in stitch order; it's sewn towards `to`, a leg at a time, and unpicked
// the same way backwards. draws only while something is being sewn, then stops
import { sew, thread } from '../stitch';
import type { Cell } from '../plant';

export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export type Sewn = Cell & { under?: string };
export type Piece = { cells: Sewn[]; x: number; y: number; px: number; n: number; to: number; rate: number; wait: number; done?: () => void; shade?: number; lone?: boolean };  // lone: nothing overlaps it, so it can be redrawn on its own

export class Cloth {
  g: CanvasRenderingContext2D; w = 0; h = 0; dpr = 1; pieces: Piece[] = []; private raf = 0; private last = 0;
  constructor(public el: HTMLCanvasElement, private onsize?: (c: Cloth) => void) {
    this.g = el.getContext('2d')!;
    new ResizeObserver(() => this.fit()).observe(el);
  }
  fit() {
    const w = this.el.clientWidth, h = this.el.clientHeight, d = Math.min(2, devicePixelRatio || 1);
    if (!w || !h || (w === this.w && h === this.h && d === this.dpr)) return;
    this.w = w; this.h = h; this.dpr = d; this.el.width = Math.round(w * d); this.el.height = Math.round(h * d);
    thread().then(() => { this.onsize?.(this); this.redraw(); this.wake(); });
  }
  // px is snapped to whole device pixels, so the weave never shimmers
  snap(px: number) { return Math.max(2, Math.round(px * this.dpr)) / this.dpr; }
  add(cells: Cell[], x: number, y: number, px: number, o: Partial<Piece> = {}) {
    const p: Piece = { cells, x, y, px: this.snap(px), n: 0, to: cells.length, rate: 90, wait: 0, ...o };
    if (still) p.n = p.to;
    this.pieces.push(p); if (p.n) this.draw(p, 0, p.n); this.wake();
    return p;
  }
  remove(p: Piece) { this.pieces = this.pieces.filter((q) => q !== p); this.redraw(); }
  clear() { this.pieces = []; this.redraw(); }
  private draw(p: Piece, from: number, to: number) {
    const d = this.dpr, px = p.px * d, ox = Math.round(p.x * d), oy = Math.round(p.y * d), whole = Math.floor(to);
    for (let i = Math.floor(from); i < whole; i++) { const c = p.cells[i]; if (c.under) { this.g.fillStyle = c.under; this.g.fillRect(ox + Math.round(c.x * px), oy + Math.round(c.y * px), Math.ceil(px), Math.ceil(px)); } sew(this.g, c, ox, oy, px, false, p.shade); }
    if (to - whole >= .4 && p.cells[whole]) sew(this.g, p.cells[whole], ox, oy, px, true, p.shade);
  }
  lay(p: Piece) { this.draw(p, 0, p.n); }
  private again(p: Piece) {
    const d = this.dpr, xs = p.cells.map((c) => c.x), ys = p.cells.map((c) => c.y), a = Math.min(...xs) - .5, b = Math.min(...ys) - .5, x = (p.x + a * p.px) * d, y = (p.y + b * p.px) * d;
    this.g.clearRect(x, y, (Math.max(...xs) - a + 1.6) * p.px * d, p.y * d + (Math.max(...ys) + 1) * p.px * d - y - 1); this.draw(p, 0, p.n);
  }
  redraw() { this.g.clearRect(0, 0, this.el.width, this.el.height); for (const p of this.pieces) this.draw(p, 0, p.n); }
  wake() { if (!this.raf && this.w) { this.last = 0; this.raf = requestAnimationFrame(this.tick); } }
  private tick = (t: number) => {
    const dt = this.last ? Math.min(.05, (t - this.last) / 1000) : .016; this.last = t; this.raf = 0;
    let busy = false, undo = false; const fin: Piece[] = [];
    for (const p of this.pieces) {
      if (p.n === p.to) continue;
      busy = true;
      if (p.wait > 0) { p.wait -= dt; continue; }
      const was = p.n, up = p.to > p.n;
      p.n = up ? Math.min(p.to, p.n + p.rate * dt) : Math.max(p.to, p.n - p.rate * dt);
      if (still) p.n = p.to;
      if (up) this.draw(p, was, p.n); else if (p.lone) this.again(p); else undo = true;
      if (p.n === p.to) fin.push(p);
    }
    if (undo) this.redraw();
    for (const p of fin) p.done?.();
    if (busy) this.raf = requestAnimationFrame(this.tick);
  };
}

export const inView = (el: Element, fn: (on: boolean) => void, margin = '0px') => new IntersectionObserver((es) => fn(es[es.length - 1].isIntersecting), { rootMargin: margin }).observe(el);
