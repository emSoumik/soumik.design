// the forecast. it finds the cleanest two hours still ahead, says so, and lets you check any other hour
import { hue, band, BANDS } from './aqi';
import { AIR, FIRST, HOURS, NAME, TODAY, ask, calm, dayName, hourName, span, type City } from './days';
import { onView } from './view';
import { onDensity } from '../../../../js/device.js';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
export function when4(root: HTMLElement) {
  const plot = root.querySelector<HTMLElement>('.plot')!, cv = plot.querySelector('canvas')!, g = cv.getContext('2d')!, tip = root.querySelector<HTMLElement>('.tip')!, [tn, tt] = [tip.children[0], tip.children[1]], $ = (s: string) => root.querySelector<HTMLElement>(s)!;
  let city: City = FIRST, w = 0, h = 0, pos = TODAY + AIR.now, to = pos, raf = 0, last = 0, rate = 9, mine = false, seen = false;
  let smooth: number[] = [], top = 100, low = 0, bestK = 0, ink: CanvasGradient | null = null, dataKey = '', lastR = -1, half = 56, plotLeft = 0;
  const X = (i: number) => (w * (i + .5)) / HOURS, now = () => TODAY + AIR.now, pick = () => calm(AIR.all[city], Math.min(now(), HOURS - 2), HOURS);
  const prepare = () => {
    const raw = AIR.all[city], key = `${city}:${AIR.live ? 1 : 0}:${AIR.now}:${w}`;
    if (key === dataKey && smooth.length) return;
    dataKey = key; bestK = pick();
    smooth = raw.map((_, i) => { let s = 0, c = 0; for (let j = Math.max(0, i - 2); j <= Math.min(HOURS - 1, i + 2); j++) { const f = 3 - Math.abs(j - i); s += raw[j] * f; c += f; } return s / c; });
    top = Math.max(...smooth); low = Math.min(...smooth);
    ink = g.createLinearGradient(X(0), 0, X(HOURS - 1), 0);
    smooth.forEach((v, i) => ink!.addColorStop(i / (HOURS - 1), hue(v)));
    lastR = -1;
  };
  // the model steps in whole numbers, so the line is drawn a little smoother than its hours. the label keeps the real one
  const draw = () => {
    if (!w) return;
    prepare();
    const raw = AIR.all[city], n = now(), k = bestK, a = smooth, base = h - 34, Y = (v: number) => 76 + (base - 100) * (1 - (v - low) / Math.max(24, top - low)); g.clearRect(0, 0, w, h);
    const font = (s: number, b = 500) => { g.font = `${b} ${s}px Geist, system-ui, sans-serif`; }; g.textBaseline = 'alphabetic';
    // the cleanest hours stand as a column of light
    const l = g.createLinearGradient(0, 56, 0, base); const c = hue(raw[k]); l.addColorStop(0, c.replace(')', ' / 0)')); l.addColorStop(1, c.replace(')', ' / .5)')); g.fillStyle = l; const bw = Math.max(14, X(k + 1) - X(k) + w / HOURS); g.beginPath(); g.roundRect((X(k) + X(k + 1)) / 2 - bw / 2, 56, bw, base - 56, 7); g.fill();
    g.fillStyle = '#e4e6eb'; g.fillRect(0, base, w, 1);
    for (let d = 0; d < 4; d++) { const x = X(d * 24) - w / HOURS / 2; if (d) { g.fillStyle = '#edeff2'; g.fillRect(x, 60, 1, base - 60); } const t = d === 2 ? 'Today' : d === 3 ? 'Tomorrow' : dayName(d - 2, w < 700 ? 'short' : 'long'); g.fillStyle = d === 2 ? '#10162b' : '#6f7484'; font(w < 700 ? 13 : 15, d === 2 ? 600 : 500); g.textAlign = 'center'; g.fillText(t, x + w / 8, h - 8); }
    g.strokeStyle = ink!; g.lineWidth = w < 700 ? 3 : 4; g.lineCap = g.lineJoin = 'round';
    const line = (from: number, end: number) => { g.beginPath(); for (let i = from; i <= end; i++) { if (i === from) { g.moveTo(X(i), Y(a[i])); continue; } const m = (X(i - 1) + X(i)) / 2; g.bezierCurveTo(m, Y(a[i - 1]), m, Y(a[i]), X(i), Y(a[i])); } g.stroke(); };
    line(0, n); g.setLineDash([.1, w < 700 ? 6.5 : 9]); line(n, HOURS - 1); g.setLineDash([]);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(X(n), Y(a[n]), w < 700 ? 8 : 10, 0, 7); g.fill(); g.fillStyle = hue(a[n]); g.beginPath(); g.arc(X(n), Y(a[n]), w < 700 ? 5 : 6.5, 0, 7); g.fill(); font(w < 700 ? 13 : 14, 600); g.fillStyle = '#10162b'; if (Math.abs(X(pos) - X(n)) > 40) g.fillText('Now', X(n), Y(a[n]) - 18);
    const i = clamp(pos, 0, HOURS - 1), lo = Math.floor(i), hi = Math.min(HOURS - 1, lo + 1), v = a[lo] + (a[hi] - a[lo]) * (i - lo); g.fillStyle = 'rgb(16 22 43 / .55)'; g.fillRect(X(i) - .5, 46, 1, base - 46); g.fillStyle = '#10162b'; g.beginPath(); g.arc(X(i), Y(v), w < 700 ? 6 : 7, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X(i), Y(v), 2.5, 0, 7); g.fill();
    const r = Math.round(i);
    if (r !== lastR) {
      lastR = r;
      const d = Math.floor(r / 24) - 2, day = d === 0 ? 'today' : d === 1 ? 'tomorrow' : dayName(d);
      tn.textContent = String(raw[r]); tt.textContent = `${r === n ? 'now' : `${hourName(r % 24)} ${day}`}`;
      half = tip.offsetWidth / 2 + 8;
      plot.setAttribute('aria-valuenow', String(r)); plot.setAttribute('aria-valuetext', `${hourName(r % 24)} ${day}, AQI ${raw[r]}, ${BANDS[band(raw[r])].name}`);
    }
    tip.style.setProperty('--x', `${clamp(X(i), half, w - half)}px`);
  };
  const tell = () => {
    const a = AIR.all[city], k = pick(), d = Math.floor(k / 24) - 2, ahead = a.slice(now()), worst = Math.max(...ahead), best = Math.round((a[k] + a[k + 1]) / 2);
    $('[data-lead]').textContent = `Cleanest hours ahead in ${NAME[city]}`; $('[data-best4]').textContent = `${span(k)} ${d ? 'tomorrow' : 'today'}`; $('[data-gap]').textContent = band(best) > 1 ? `AQI ${best}, still ${BANDS[band(best)].name.toLowerCase()}.` : worst - best < 15 ? `AQI ${best}, only a little better than the rest.` : `AQI ${best}, against ${worst} at its worst.`; $('[data-from]').textContent = AIR.live ? 'Live from\u00a0Open-Meteo.' : 'Saved on 30 December 2026.';
  };
  const tick = (t: number) => { const dt = Math.min(.04, (t - (last || t - 16)) / 1000); last = t; pos += (to - pos) * (1 - Math.exp(-dt * rate)); if (Math.abs(to - pos) < .01) pos = to; draw(); raf = pos === to ? 0 : requestAnimationFrame(tick); if (!raf) last = 0; }, go = (n: number, r = 14) => { to = clamp(n, 0, HOURS - 1); rate = r; if (reduced) { pos = to; draw(); } else if (!raf) raf = requestAnimationFrame(tick); };
  // a finger has to move sideways first, so a scroll that starts here stays a scroll
  let down = false, on = false, x0 = 0, y0 = 0; const at = (e: PointerEvent) => ((e.clientX - plotLeft) / w) * HOURS - .5;
  plot.addEventListener('pointerdown', (e) => { plotLeft = plot.getBoundingClientRect().left; down = true; on = e.pointerType === 'mouse'; x0 = e.clientX; y0 = e.clientY; if (on) { mine = true; plot.setPointerCapture(e.pointerId); go(at(e), 24); } });
  plot.addEventListener('pointermove', (e) => { if (!down) return; if (!on && Math.abs(e.clientX - x0) > 6 && Math.abs(e.clientX - x0) > Math.abs(e.clientY - y0)) { on = mine = true; plot.setPointerCapture(e.pointerId); } if (on) go(at(e), 40); });
  const up = (e: PointerEvent) => { if (!down) return; down = false; if (e.type === 'pointerup' && (on || Math.abs(e.clientY - y0) < 8)) { mine = true; go(Math.round(at(e))); } }; plot.addEventListener('pointerup', up); plot.addEventListener('pointercancel', up);
  plot.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 6, PageDown: -6, Home: -HOURS, End: HOURS }[e.key]; if (!d) return; e.preventDefault(); mine = true; go(Math.round(to) + d); });
  const fresh = () => { tell(); if (!mine) pos = to = seen || reduced ? pick() + .5 : now(); draw(); };
  document.addEventListener('vy:city', (e) => { city = (e as CustomEvent<City>).detail; mine = false; fresh(); });
  const size = () => { w = plot.clientWidth; h = plot.clientHeight; if (!w) return; const d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); draw(); };
  new ResizeObserver(size).observe(plot); onDensity(size);
  fresh(); ask().then(fresh); document.fonts?.ready.then(draw);
  onView(plot, (v) => { if (v && !seen && !mine) { seen = true; window.setTimeout(() => { if (!mine) go(pick() + .5, 2.4); }, 900); } }, .6);
}
