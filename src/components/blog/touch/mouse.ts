// the wooden mouse in the title. it works the way the first one did: move it and the button moves, lift off and it stays where you
// left it. the cord is a real braid, laid along a curve slice by slice; it's only drawn while something moves
import { spring, give, onScreen } from './spring';
import { pull, letGo, resting, stir } from './reader';
import { feel } from '../../../../js/feel.js';
import { onDensity } from '../../../../js/device.js';

const ms = document.querySelector<HTMLElement>('.ms')!, cv = document.querySelector<HTMLCanvasElement>('.ms-cord')!, tt = document.querySelector<HTMLElement>('.tt')!;
const imgs = import.meta.glob('./img/cord.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const braid = new Image(); braid.src = Object.values(imgs)[0];
const g = cv.getContext('2d')!;
let mx = 0, my = 0, lx = 0, ly = 0, W = 0, H = 0, ox = 0, oy = 0, u = 32, x0 = 0, y0 = 0, dpr = 1, q = 0;

function size() {
  const t = tt.getBoundingClientRect();
  dpr = Math.min(2, devicePixelRatio || 1);
  u = parseFloat(getComputedStyle(ms).width) / 10.4;
  x0 = ms.offsetLeft; y0 = ms.offsetTop;
  ox = x0 + u * 6; oy = y0 - 260; W = Math.max(60, document.documentElement.clientWidth - t.left - ox); H = u * 8 + 560;
  cv.style.cssText = `left:${ox}px;top:${oy}px;width:${W}px;height:${H}px`;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  // sizing empties the canvas: paint now, not next frame
  cancelAnimationFrame(q); paint();
}

const draw = () => { if (!q) q = requestAnimationFrame(paint); };
function paint() {
  q = 0; g.clearRect(0, 0, W, H);
  if (!braid.naturalWidth) return;
  // out of the back of the block, a slack bend, then off the edge of the sheet
  const ax = x0 + u * 10.42 + mx - ox, ay = y0 + u * 3.75 + my - oy, bx = W + 24, by = y0 - oy - u * 1.6;
  const run = Math.max(60, bx - ax), c1x = ax + run * .62, c1y = ay + u * .15, c2x = bx - run * .62 + lx, c2y = by + ly + u * .6;
  const P = (t: number) => { const s = 1 - t; return [s * s * s * ax + 3 * s * s * t * c1x + 3 * s * t * t * c2x + t * t * t * bx, s * s * s * ay + 3 * s * s * t * c1y + 3 * s * t * t * c2y + t * t * t * by]; };
  const th = u * .33, N = Math.ceil(run / 3) + 40, pts = Array.from({ length: N + 1 }, (_, i) => P(i / N));
  // it lies on the sheet, so its shadow stays close; where it leaves the block it's still in the air
  g.lineCap = 'butt'; g.lineJoin = 'round'; g.strokeStyle = '#1c1512';
  for (let n = 0; n < 4; n++) { const w = 2.1 - n * .4, o = .6 - n * .07; g.globalAlpha = .07; g.lineWidth = th * w; g.beginPath(); pts.forEach(([x, y], i) => { const k = 1 + 1.3 * Math.max(0, 1 - i / N * 5); g[i ? 'lineTo' : 'moveTo'](x + th * o * k, y + th * o * 1.1 * k); }); g.stroke(); }
  g.globalAlpha = 1;
  const k = th / 46, L = 480 * k, step = 3; let s = 0;
  for (let i = 1; i <= N; i++) {
    const [px, py] = pts[i - 1], [nx, ny] = pts[i], d = Math.hypot(nx - px, ny - py), a = Math.atan2(ny - py, nx - px), c = Math.cos(a), z = Math.sin(a);
    for (let j = 0; j < d; j += step) {
      const sx = ((s + j) % L) / k, w = Math.min(step, d - j);
      g.setTransform(dpr * c, dpr * z, -dpr * z, dpr * c, dpr * (px + c * j), dpr * (py + z * j));
      g.drawImage(braid, Math.min(sx, 480 - w / k), 0, w / k, 60, 0, -30 * k, w + .8, 60 * k);
    }
    s += d;
  }
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
}

const move = () => { ms.style.transform = `translate3d(${mx}px,${my}px,0)`; draw(); };
const X = spring((v) => { mx = v; move(); }, 260, 28), Y = spring((v) => { my = v; move(); }, 260, 28);
const LX = spring((v) => { lx = v; draw(); }, 120, 9), LY = spring((v) => { ly = v; draw(); }, 120, 9);
const room = () => ({ l: -Math.max(0, x0 - u * 1.2), r: Math.max(0, tt.clientWidth - x0 - u * 11.6), t: -u * 3, b: u * 4 });
const hold = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

if (matchMedia('(hover: hover) and (pointer: fine)').matches) ms.addEventListener('pointerenter', () => { if (!on && stir()) { X.set(mx); Y.set(my); X.to(mx, 90); Y.to(my, -70); } });
let on = false, sx = 0, sy = 0, fx = 0, fy = 0;
ms.addEventListener('pointerdown', (e) => {
  if (e.button || !resting()) return;
  on = true; sx = e.clientX; sy = e.clientY; X.set(mx); Y.set(my); fx = mx; fy = my;
  ms.setPointerCapture(e.pointerId); ms.classList.add('is-held'); feel.tap();
});
ms.addEventListener('pointermove', (e) => {
  if (!on) return;
  const r = room(), dx = e.clientX - sx, dy = e.clientY - sy, wx = fx + dx, wy = fy + dy, cx = hold(wx, r.l, r.r), cy = hold(wy, r.t, r.b);
  const ex = cx + give(wx - cx, 40), ey = cy + give(wy - cy, 40);
  LX.to((ex - fx) * .25); LY.to((ey - fy) * .5);
  X.set(ex); Y.set(ey); pull(dx, dy);
});
const drop = () => { if (!on) return; on = false; ms.classList.remove('is-held'); const r = room(); X.to(hold(mx, r.l, r.r)); Y.to(hold(my, r.t, r.b)); LX.to(0); LY.to(0); letGo(); };
ms.addEventListener('pointerup', drop); ms.addEventListener('pointercancel', drop);
ms.addEventListener('keydown', (e) => {
  const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.key];
  if (!d) return; e.preventDefault(); const r = room();
  X.to(hold(mx + d[0] * 24, r.l, r.r)); Y.to(hold(my + d[1] * 24, r.t, r.b)); pull(d[0] * 60, d[1] * 60); setTimeout(letGo, 120);
});

braid.onload = draw;
new ResizeObserver(size).observe(tt); addEventListener('resize', size); onDensity(size); document.fonts?.ready.then(size); size();
onScreen(tt, (v) => { if (v) draw(); }, 0);
