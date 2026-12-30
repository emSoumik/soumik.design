// the line under the dock in its write-up: draws the spring the dock has just used, as fast as the dock moves
import { reduced } from './live';

// name: [response, damping, what to say]. the numbers are the store's (dockModel.ts)
const MOVES: Record<string, [number, number, string]> = {
  open: [.4, .82, 'Opening. It goes a touch too far, then settles.'],
  switch: [.34, .9, 'Switching menus. A little quicker than opening.'],
  close: [.28, 1, 'Closing. The quickest move, because you’re done with it.'],
  collapse: [.42, 1, 'Shrinking to the small button. The slowest move, so it’s calm.'],
  expand: [.38, 1, 'Growing back into the full bar.'],
  resize: [.3, 1, 'The labels coming or going.'],
};
const CLOCK = .66; // seconds across the whole line; the slowest move takes .62
const X0 = 8, X1 = 672, Y0 = 92, Y1 = 22;

const spring = (r: number, z: number) => {
  const w0 = (2 * Math.PI) / r;
  return (s: number) => {
    if (z >= 1) return 1 - Math.exp(-w0 * s) * (1 + w0 * s);
    const wd = w0 * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w0 * s) * (Math.cos(wd * s) + ((z * w0) / wd) * Math.sin(wd * s));
  };
};
const settle = (at: (s: number) => number) => { let last = 0; for (let t = 0; t <= 3; t += .001) if (Math.abs(1 - at(t)) > .001) last = t; return last + .001; };

let raf = 0;
export function pickSpring(name: string) {
  const fig = document.querySelector<HTMLElement>('[data-springs]'), move = MOVES[name];
  if (!fig || !move) return;
  const line = fig.querySelector('.dsp-line')!, dot = fig.querySelector('.dsp-dot')!, at = spring(move[0], move[1]), end = settle(at);
  fig.querySelector('[data-dsp-say]')!.textContent = move[2];
  const x = (s: number) => X0 + (s / CLOCK) * (X1 - X0), y = (s: number) => Y0 - at(s) * (Y0 - Y1);
  const draw = (to: number) => {
    let d = `M${X0} ${Y0}`;
    for (let s = .005; s < to; s += .005) d += `L${x(s).toFixed(1)} ${y(s).toFixed(2)}`;
    line.setAttribute('d', `${d}L${x(to).toFixed(1)} ${y(to).toFixed(2)}`); dot.setAttribute('cx', x(to).toFixed(1)); dot.setAttribute('cy', y(to).toFixed(2));
  };
  fig.dataset.on = '';
  cancelAnimationFrame(raf);
  if (reduced.matches) return draw(end);
  const t0 = performance.now();
  const run = (now: number) => { const s = Math.min(end, Math.max(0, now - t0) / 1000); draw(s); if (s < end) raf = requestAnimationFrame(run); };
  raf = requestAnimationFrame(run);
}
