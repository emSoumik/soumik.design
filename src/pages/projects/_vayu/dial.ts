// the first screen: the app itself, on today's air. the hours turn under your finger and the page's whole sky turns with them.
// the dial is the app's own (today/face.ts): a near flat row at rest that bends into a wheel while it's held
import { BANDS, band, hue } from './aqi';
import { AIR, FIRST, NAME, ask, calm, hourName, say, span, today, type City } from './days';
import { isNight, sky } from './sky';
import { onView } from './view';
import { onDensity } from '../../../../js/device.js';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n)), mix = (a: number, b: number, t: number) => a + (b - a) * t, soft = (t: number) => t * t * (3 - 2 * t);
export function app(root: HTMLElement) {
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const dial = $('[data-dial]'), cv = dial.querySelector('canvas')!, g = cv.getContext('2d')!, layers = [...root.querySelectorAll<HTMLElement>('[data-sky] > i')], card = dial.querySelector('.box b')!, num = $('[data-num]'), dot = $('[data-dot]'), dc = $<HTMLCanvasElement>('[data-day]'), dg = dc.getContext('2d')!, story = $('[data-story]'), pills = [...root.querySelectorAll('[data-pill]')];
  let city = (root.dataset.start as City | undefined) ?? FIRST, pos: number = AIR.now, to = pos, focus = 0, want = 0, raf = 0, last = 0, W = 0, H = 0, dW = 0, dH = 0, dScale = 1, key = '', shown = '', busy = false, front = 0, night = false, b = -1, lastH = -1, lastV = -1;
  // two sheets of sky take turns: the new one fades in over the old
  const paint = () => {
    if (busy || key === shown) return; const first = !shown; shown = key; const [k, h] = key.split('@').map(Number), next = layers[1 - front], old = layers[front]; next.style.background = sky(k, h); next.style.zIndex = '1'; old.style.zIndex = '0'; front = 1 - front;
    if (first || reduced) { next.style.opacity = '1'; old.style.opacity = '0'; return paint(); }
    busy = true; next.animate([{ opacity: 0 }, { opacity: 1 }], { duration: want ? 240 : 560, easing: 'ease' }).onfinish = () => { next.style.opacity = '1'; old.style.opacity = '0'; busy = false; paint(); }; next.style.opacity = '1';
  };
  const draw = () => {
    g.clearRect(0, 0, W, H); const f = soft(focus), R = 1 / (1 / 920 + f * (1 / 460 - 1 / 920)), ink = night ? '255,255,255' : '16,22,43', aqi = today(city), rim = 24;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const on = (d: number, off: number) => { const a = (d * 72) / R; return { x: W / 2 + (R - off) * Math.sin(a), y: rim + off - (R - off) * (1 - Math.cos(a)) * -1, a }; };
    if (f > .02) for (let k = -30; k <= 30; k++) { const d = k / 6 - (pos - Math.round(pos)), p = on(d, 0), near = soft(clamp(1 - Math.abs(d) / 1.1)), big = k % 6 === 0; g.save(); g.translate(p.x, p.y - 10 * f); g.rotate(p.a); g.globalAlpha = f * clamp(1.25 - Math.abs(d) / 2.6) * (big ? .95 : .55); g.fillStyle = `rgb(${ink})`; g.fillRect(-.8, -(big ? 9 : 6) - near * 6, 1.6, (big ? 9 : 6) + near * 6); g.restore(); }
    for (let h = 0; h < 24; h++) {
      const d = h - pos, m = Math.abs(d); if (m > 4.2) continue; const gap = soft(clamp((m - .62) / .3)), p = on(d, mix(14, 26, f)), q = on(d, 39), al = gap * clamp(1.36 - m / 2.25);
      g.globalAlpha = al; g.fillStyle = `rgb(${ink})`; g.save(); g.translate(p.x, p.y + 6); g.rotate(p.a); g.font = `500 ${mix(15, 13, clamp(m - 1, 0, 1)).toFixed(1)}px Geist, system-ui, sans-serif`; g.fillText(hourName(h), 0, 0); g.restore();
      g.globalAlpha = al * (1 - clamp(f * 2)); g.save(); g.translate(q.x, q.y + 5); g.rotate(q.a); g.font = `600 ${mix(19, 15, clamp(m - 1, 0, 1)).toFixed(1)}px Geist, system-ui, sans-serif`; g.fillText(String(aqi[h]), 0, 0); g.restore();
    }
    g.globalAlpha = 1; day();
  };
  // the whole day under it, in the colours of its own air, with the cleanest two hours marked and a dot at the hour you're on
  const day = () => {
    const w = dW, h = dH; if (!w) return; dg.clearRect(0, 0, w, h); const aqi = today(city), top = Math.max(...aqi), low = Math.min(...aqi), base = h - 22, X = (i: number) => 4 + ((w - 8) * i) / 23, Y = (v: number) => 14 + (base - 30) * (1 - (v - low) / Math.max(16, top - low));
    const k = calm(aqi, AIR.now < 22 ? AIR.now : 0), x0 = X(k) - 4, bw = X(k + 1) - X(k) + 8, tint = dg.createLinearGradient(0, 0, 0, base); const cl = hue(aqi[k]); tint.addColorStop(0, cl.replace(')', ' / .12)')); tint.addColorStop(1, cl.replace(')', ' / .6)')); dg.fillStyle = tint; dg.beginPath(); dg.roundRect(x0, 2, bw, base - 2, 6); dg.fill(); dg.fillStyle = '#10162b'; dg.beginPath(); dg.roundRect(x0, base - 2, bw, 4, 2); dg.fill();
    dg.fillStyle = 'rgb(16 22 43 / .14)'; dg.fillRect(0, base, w, 1); const ink = dg.createLinearGradient(X(0), 0, X(23), 0); aqi.forEach((v, i) => ink.addColorStop(i / 23, hue(v))); dg.strokeStyle = ink; dg.lineWidth = 3; dg.lineJoin = dg.lineCap = 'round'; dg.beginPath(); aqi.forEach((v, i) => { if (!i) return dg.moveTo(X(0), Y(v)); const m = (X(i - 1) + X(i)) / 2; dg.bezierCurveTo(m, Y(aqi[i - 1]), m, Y(v), X(i), Y(v)); }); dg.stroke();
    const p = clamp(pos, 0, 23), i = Math.min(22, Math.floor(p)), y = Y(mix(aqi[i], aqi[i + 1], soft(p - i))); dg.fillStyle = 'rgb(16 22 43 / .3)'; dg.fillRect(X(p) - .5, 2, 1, base - 2); dg.beginPath(); dg.arc(X(p), y, 6.5, 0, 7); dg.fillStyle = '#fff'; dg.fill(); dg.beginPath(); dg.arc(X(p), y, 4.5, 0, 7); dg.fillStyle = hue(mix(aqi[i], aqi[i + 1], p - i)); dg.fill();
    dg.fillStyle = 'rgb(16 22 43 / .72)'; dg.font = '500 12px Geist, system-ui, sans-serif'; dg.textBaseline = 'alphabetic'; [[0, 'left'], [6, 'center'], [12, 'center'], [18, 'center']].forEach(([t, a]) => { dg.textAlign = a as CanvasTextAlign; dg.fillText(hourName(t as number), t ? X(t as number) : 0, h - 5); });
  };
  const show = () => {
    const h = clamp(Math.round(pos), 0, 23), lo = Math.floor(clamp(pos, 0, 23)), hi = Math.min(23, lo + 1), aqi = today(city), name = NAME[city], label = h === AIR.now ? 'Now' : hourName(h), v = Math.round(mix(aqi[lo], aqi[hi], clamp(pos, 0, 23) - lo)), k = band(v), at = (k + (v - (k ? BANDS[k - 1].to : 0)) / (Math.min(500, BANDS[k].to) - (k ? BANDS[k - 1].to : 0))) / 6;
    if (v !== lastV) { lastV = v; num.textContent = String(v); dot.style.setProperty('--at', `${at * 252}px`); }
    if (card.textContent !== label) card.textContent = label;
    const lead = name + (label === 'Now' ? '.' : '');
    if (k !== b || story.dataset.p !== lead) { b = k; story.dataset.p = lead; story.innerHTML = say(k, name, label === 'Now'); if (!reduced && shown) story.animate([{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.23,1,.32,1)' }); pills.forEach((p, i) => p.classList.toggle('on', i === k)); }
    const dark = isNight(h); if (dark !== night) { night = dark; root.toggleAttribute('data-night', night); }
    key = `${k}@${h}`; if (root.dataset.air !== key) root.dataset.air = key;
    paint();
    if (h !== lastH) { lastH = h; dial.setAttribute('aria-valuenow', String(h)); dial.setAttribute('aria-valuetext', `${hourName(h)}, AQI ${aqi[h]}, ${BANDS[band(aqi[h])].name}`); }
  };
  const tick = (now: number) => { const dt = Math.min(.04, (now - (last || now - 16)) / 1000); last = now; const s = held ? 1 : 1 - Math.exp(-dt * rate); pos += (to - pos) * s; focus += (want - focus) * (1 - Math.exp(-dt * 11)); const rest = Math.abs(to - pos) < .003 && Math.abs(want - focus) < .004; if (rest) { pos = to; focus = want; } show(); draw(); raf = rest && !held ? 0 : requestAnimationFrame(tick); if (!raf) last = 0; };
  let held = false, rate = 12; const wake = () => { if (!raf) raf = requestAnimationFrame(tick); }, turn = (h: number, r = 12) => { to = clamp(h, 0, 23); rate = r; if (reduced) { pos = to; show(); draw(); } else wake(); };
  const size = () => { const w = dial.clientWidth; if (!w) return; const rw = dial.getBoundingClientRect().width; dScale = rw / w || 1; const dpr = Math.min(2, devicePixelRatio || 1) * (rw > w * 1.02 ? 1.2 : 1); W = w; H = dial.clientHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); dW = dc.clientWidth; dH = dc.clientHeight; dc.width = dW * dpr; dc.height = dH * dpr; dg.setTransform(dpr, 0, 0, dpr, 0, 0); draw(); };
  new ResizeObserver(size).observe(dial); onDensity(size); document.fonts?.ready.then(draw);
  // it only takes a finger once it moves sideways, so a scroll that starts here stays a scroll
  let mine = false, x0 = 0, p0 = 0, down = false, moved = false, vx = 0, lx = 0, lt = 0; const scale = () => dScale;
  dial.addEventListener('pointerdown', (e) => { dScale = (dial.getBoundingClientRect().width / W) || dScale; down = true; moved = false; x0 = lx = e.clientX; p0 = pos; vx = 0; lt = e.timeStamp; if (e.pointerType === 'mouse') dial.setPointerCapture(e.pointerId); });
  dial.addEventListener('pointermove', (e) => { if (!down) return; const dx = (e.clientX - x0) / scale(); if (!moved && Math.abs(dx) < 5) return; if (!moved) { moved = held = mine = true; stop(); want = 1; dial.setPointerCapture(e.pointerId); } to = clamp(p0 - dx / 72, -.4, 23.4); vx = mix(vx, (e.clientX - lx) / scale() / Math.max(1, e.timeStamp - lt), .5); lx = e.clientX; lt = e.timeStamp; if (reduced) { pos = to; show(); draw(); } else wake(); });
  const up = (e: PointerEvent) => { if (!down) return; down = held = false; want = 0; if (e.timeStamp - lt > 90) vx = 0; if (moved) turn(Math.round(to - vx * 150 / 72)); else if (e.type === 'pointerup') { mine = true; stop(); const r = dial.getBoundingClientRect(); turn(Math.round(pos + (e.clientX - r.left - r.width / 2) / scale() / 72)); } };
  dial.addEventListener('pointerup', up); dial.addEventListener('pointercancel', up);
  dial.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 3, PageDown: -3 }[e.key]; if (d) turn(Math.round(to) + d); else if (e.key === 'Home') turn(0); else if (e.key === 'End') turn(23); else return; mine = true; stop(); e.preventDefault(); });
  const pick = (name: string, v: string) => root.querySelectorAll<HTMLElement>(`[data-${name}] button`).forEach((x) => { const on = x.dataset.v === v; x.setAttribute('aria-checked', String(on)); x.tabIndex = on ? 0 : -1; });
  const best = () => { const a = today(city); $('[data-best]').textContent = span(calm(a, AIR.now < 22 ? AIR.now : 0)); };
  const move = (c: City) => { city = c; pick('city', c); $('[data-place]').textContent = NAME[c]; best(); b = -1; lastH = lastV = -1; show(); draw(); document.dispatchEvent(new CustomEvent('vy:city', { detail: c })); };
  let timers: number[] = []; const stop = () => { timers.forEach(clearTimeout); timers = []; want = 0; if (!reduced) wake(); };
  root.addEventListener('click', (e) => { const x = (e.target as Element).closest<HTMLElement>('[data-city] button'); if (!x) return; mine = true; stop(); move(x.dataset.v as City); });
  root.addEventListener('keydown', (e) => { const x = (e.target as Element).closest<HTMLElement>('[role=radio]'), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!x || !d) return; e.preventDefault(); const all = [...x.parentElement!.querySelectorAll<HTMLElement>('[role=radio]')], n = all[(all.indexOf(x) + d + all.length) % all.length]; n.focus(); n.click(); });
  show(); size();
  // today's air lands and the dial goes to this hour. left alone, it looks a few hours ahead once and comes back
  ask().then((live) => { if (live) { if (!mine) pos = to = AIR.now; b = -1; lastH = lastV = -1; best(); show(); draw(); root.querySelectorAll('[data-live]').forEach((x) => x.textContent = 'Live from Open-Meteo.'); } });
  let seen = false; const later = (f: () => void, ms: number) => timers.push(window.setTimeout(f, ms));
  onView(root, (on) => { if (!on) return stop(); if (seen || mine || reduced || 'still' in root.dataset) return; seen = true; later(() => { want = 1; turn(AIR.now < 18 ? Math.min(23, AIR.now + 5) : Math.max(0, AIR.now - 6), 1.7); }, 3000); later(() => { want = 0; wake(); }, 5600); later(() => turn(AIR.now, 2.2), 7600); }, .3);
}
