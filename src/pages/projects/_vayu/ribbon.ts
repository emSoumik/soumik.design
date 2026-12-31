// the app's first run, carried onto the page: a loose ribbon of fine threads drifting across the sky (vayu: onboarding/AirThreads.tsx)
import { onView } from './view';
import { onDensity } from '../../../../js/device.js';
const smooth = (t: number) => t * t * (3 - 2 * t), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function ribbon(root: HTMLElement) {
  const el = root as HTMLCanvasElement, g = el.getContext('2d')!, N = 64; let w = 0, h = 0, t = 2, raf = 0, last = 0;
  const y = (u: number, k: number) => { const turn = u * 3.6 - t * .24 + .5; return h * (.78 - .42 * smooth(u)) + h * .07 * Math.sin(u * 4.1 - t * .32) + h * .18 * (.45 + .55 * Math.sin(Math.PI * u)) * (k * Math.cos(turn) + .42 * Math.sin(turn * .8 + k * 1.9 + t * .2)); };
  const draw = () => {
    if (!w) return; g.clearRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#fff'; const n = Math.ceil(w / 10);
    for (let i = 0; i < N; i++) { const k = Math.sin((i / (N - 1) - .5) * Math.PI); g.globalAlpha = .14 + .3 * Math.abs(k) ** 5 + .2 * (.5 + .5 * Math.sin(i * 2.4)); g.lineWidth = i % 9 ? .6 : 1.2; g.beginPath(); for (let j = 0; j <= n; j++) { const u = j / n; j ? g.lineTo(u * w, y(u, k)) : g.moveTo(0, y(0, k)); } g.stroke(); }
    for (let i = 0; i < 12; i++) { const u = (i * .618 + t * (.02 + .006 * (i % 4))) % 1; g.globalAlpha = .85; g.beginPath(); g.arc(u * w, y(u, ((i * .382) % 1) * 1.8 - .9), i % 3 ? 1.1 : 1.7, 0, 7); g.fill(); }
  };
  const tick = (now: number) => { t += Math.min(.05, (now - (last || now)) / 1000); last = now; draw(); raf = requestAnimationFrame(tick); };
  const size = () => { w = el.clientWidth; h = el.clientHeight; const d = Math.min(2, devicePixelRatio || 1); el.width = w * d; el.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); draw(); };
  new ResizeObserver(size).observe(el); onDensity(size);
  onView(el, (on) => { cancelAnimationFrame(raf); last = 0; if (on && !reduced) raf = requestAnimationFrame(tick); }, .1);
}
