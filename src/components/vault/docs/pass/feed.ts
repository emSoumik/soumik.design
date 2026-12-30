// how fast the store's printer pushes the pass out, the same shape as the store's (order/pass/ticket/printMotion.ts):
// a nudge, a wait, three ticks, then a glide. speed(t) for t 0 to 1, and the css easing that is its running total
const bell = (t: number, at: number, w: number) => Math.exp(-(((t - at) / w) ** 2) / 2);
const glide = (t: number) => { const x = t - .45; return x <= 0 ? 0 : (x / .09) * Math.exp(1 - x / .09); };
const PULSES = [[.07, .028, 30], [.25, .021, 20], [.33, .021, 20], [.41, .021, 20]];
const STEP = 1 / 2000, H = 420;
const area = (f: (t: number) => number) => { let s = 0; for (let t = 0; t <= 1; t += STEP) s += f(t) * STEP; return s; };
const norms = PULSES.map(([a, w]) => area((t) => bell(t, a, w))), gn = area(glide), rest = H - 90;
export const speed = (t: number) => PULSES.reduce((s, [a, w, px], i) => s + (bell(t, a, w) / norms[i]) * px, 0) + (glide(t) / gn) * rest;
export const easing = () => {
  const out: number[] = []; let s = 0;
  for (let i = 0; i <= 2000; i++) { s += speed(i / 2000) * STEP; if (i % 20 === 0) out.push(s); }
  return `linear(0, ${out.slice(1, -1).map((v) => (v / out[100]).toFixed(4)).join(', ')}, 1)`;
};
