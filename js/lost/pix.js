// shared bits for the 404 takes: a crisp pixel canvas, a loop that sleeps when idle, flower heads as cells
export { FLOWERS } from '../garden/flora.js';

// one set of the garden's greens: G stem, g stem shade, L leaf, l leaf in the light
export const GREENS = { G: '#2f8f3e', g: '#1d6b2c', L: '#45a84f', l: '#86d06c' };

// call step(now) every frame until it returns false; wake() starts it again. hidden tabs don't tick
export function loop(step) {
  let raf = 0;
  const tick = (t) => { raf = 0; if (step(t)) raf = requestAnimationFrame(tick); };
  return { wake() { if (!raf) raf = requestAnimationFrame(tick); }, stop() { cancelAnimationFrame(raf); raf = 0; } };
}

// a flower form's head as cells, coloured from one of its colourways (greens fill G g L l)
export function headCells(form, pal) {
  const cells = [];
  form.head.forEach((row, y) => [...row].forEach((k, x) => {
    if (k === '.') return;
    const col = pal[k] ?? GREENS[k];
    if (col) cells.push({ x, y, col });
  }));
  return cells;
}

export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const rnd = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// call fn when el changes width (not on the first observation), once per frame at most
export function onWidth(el, fn) {
  let raf = 0, w = el.clientWidth;
  new ResizeObserver(() => {
    if (el.clientWidth === w) return;
    w = el.clientWidth;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(fn);
  }).observe(el);
}
