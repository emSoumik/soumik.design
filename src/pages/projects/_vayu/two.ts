// the open question, drawn in the same threads as the first screen: the short way is rough, the long way round is calm
import { hue } from './aqi';
import { onView } from './view';
import { onDensity } from '../../../../js/device.js';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function two(root: HTMLElement) {
  const el = root as HTMLCanvasElement, g = el.getContext('2d')!; let w = 0, h = 0, T = 4, raf = 0, last = 0;
  const draw = () => {
    if (!w) return; g.clearRect(0, 0, w, h); g.lineCap = 'round'; const n = Math.ceil(w / (w < 700 ? 3 : 7)), N = w < 700 ? 16 : 24, bow = h * .52, y0 = h * .78;
    for (const long of [true, false]) {
      const c = g.createLinearGradient(0, 0, w, 0); [[0, 60], [.24, long ? 46 : 118], [.5, long ? 38 : 172], [.76, long ? 46 : 118], [1, 60]].forEach(([p, a]) => c.addColorStop(p, hue(a))); g.strokeStyle = c;
      for (let i = 0; i < N; i++) {
        const k = i / (N - 1) - .5, p = i * 2.4; g.globalAlpha = .4 + .5 * ((i * .618) % 1); g.lineWidth = i % 7 ? 1.05 : 1.6; g.beginPath();
        for (let j = 0; j <= n; j++) {
          const u = j / n, s = Math.sin(Math.PI * Math.min(1, Math.max(0, (u - .12) / .76))) ** 1.35, base = y0 - (long ? bow * s : -h * .06 * s), r = long ? .12 : s;
          const y = base + k * h * (.1 + .13 * s) + Math.sin(u * 7 - T * .6 + k * 3) * h * .012 + r * (Math.sin(u * 26 - T * 1.7 + p) * h * .028 + Math.sin(u * 47 - T * 2.6 + p * 1.7) * h * .013);
          j ? g.lineTo(u * w, y) : g.moveTo(u * w, y);
        }
        g.stroke();
      }
    }
    g.globalAlpha = 1;
  };
  const tick = (now: number) => { T += Math.min(.05, (now - (last || now)) / 1000); last = now; draw(); raf = requestAnimationFrame(tick); };
  const size = () => { w = el.clientWidth; h = el.clientHeight; const d = Math.min(2, devicePixelRatio || 1); el.width = w * d; el.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); draw(); };
  new ResizeObserver(size).observe(el); onDensity(size);
  onView(el, (on) => { cancelAnimationFrame(raf); last = 0; if (on && !reduced) raf = requestAnimationFrame(tick); }, .2);
}
