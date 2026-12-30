// the title, with one white bead running inside its strokes: down and up the V, round the a, through the u, down the l, out
// along the t, and back into the V, where it rocks and settles. the letters never move and nothing leaves them.
// each letter's middle line, measured from Allo Display 500: thousandths of an em from the letter's left edge, y up from the baseline
type Pt = [number, number];
const LINES: { x: number; at: Pt[] }[] = [
  { x: 0, at: [[86, 664], [150, 480], [215, 292], [284, 98], [304, 64], [330, 52], [356, 64], [375, 98], [440, 284], [506, 474], [571, 664]] },
  { x: 553, at: [[102, 396], [128, 432], [180, 460], [240, 471], [300, 466], [360, 440], [396, 396], [407, 340], [384, 296], [320, 276], [240, 260], [160, 236], [104, 194], [82, 146], [98, 92], [148, 52], [220, 38], [290, 48], [350, 82], [394, 142], [410, 100], [410, 54]] },
  { x: 1030, at: [[102, 458], [102, 340], [103, 220], [116, 142], [152, 86], [208, 48], [262, 40], [318, 56], [366, 96], [408, 152], [436, 222], [440, 340], [440, 456]] },
  { x: 1537, at: [[102, 704], [102, 480], [102, 260], [102, 50]] },
  { x: 1709, at: [[160, 622], [160, 460], [160, 300], [160, 160], [170, 92], [204, 50], [240, 41], [274, 38]] },
];
const STEP = 4, WIDE = 48, PULL = 3000;

export function mountWord(h1: HTMLElement, reduced: MediaQueryList) {
  const paths = [...h1.querySelectorAll<SVGPathElement>('path')], svg = h1.querySelector('svg')!;
  // the lines as evenly spaced points, so a place on them is one number
  const L = LINES.map(({ x, at }) => {
    const fine: Pt[] = [], g = (i: number) => at[Math.max(0, Math.min(at.length - 1, i))];
    for (let i = 0; i < at.length - 1; i++) for (let k = 0; k < 24; k++) { const t = k / 24, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; fine.push([0, 1].map((n) => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3)) as Pt); }
    fine.push(at[at.length - 1]); const p: Pt[] = [fine[0]]; let left = STEP;
    for (let i = 1; i < fine.length; i++) { let [ax, ay] = fine[i - 1]; const [bx, by] = fine[i]; let d = Math.hypot(bx - ax, by - ay); while (d >= left) { ax += (bx - ax) * left / d; ay += (by - ay) * left / d; p.push([ax, ay]); d -= left; left = STEP; } left -= d; }
    return { p: p.map(([px, py]) => [px + x, py] as Pt), len: (p.length - 1) * STEP, from: 0, top: Math.max(...p.map((q) => q[1])) };
  });
  let end = 0; for (const l of L) { l.from = end; end += l.len; }
  const V = L[0], low = V.p.reduce((m, q, i) => (q[1] < V.p[m][1] ? i : m), 0) * STEP;
  const spot = (l: typeof V, s: number) => l.p[Math.max(0, Math.min(l.p.length - 1, Math.round(s / STEP)))];
  const which = (s: number) => L.find((l) => s < l.from + l.len) ?? L[L.length - 1];

  // s: how far along the word the bead is. it rests in the V, runs the word, drops back in, or follows the cursor
  let mode: 'rest' | 'run' | 'drop' | 'follow' = 'rest', s = low, v = 0, tail = 0, ramp = 0, want = low, raf = 0, last = 0, timer = 0, seen = false, ready = false, quiet = false;
  function step(h: number) {
    if (mode === 'run') {
      // heights set the pace, the way they would for a real bead: quick through the bottoms, slow over the tops
      const l = which(s), y = spot(l, s - l.from)[1]; ramp = Math.min(1, ramp + h / .35); v = Math.sqrt(420 ** 2 + 2 * PULL * (l.top - y)) * ramp * ramp * (3 - 2 * ramp); s += v * h;
      if (s > end + 220) { mode = 'drop'; s = 0; v = 300; tail = 0; }
    } else if (mode === 'drop') {
      const i = Math.max(1, Math.min(V.p.length - 2, Math.round(s / STEP))), slope = (V.p[i + 1][1] - V.p[i - 1][1]) / (2 * STEP);
      v += (-PULL * slope - 2.6 * v) * h; s = Math.max(0, Math.min(V.len, s + v * h)); if (Math.abs(s - low) < 60 && Math.abs(v) < 260) { v += ((low - s) * 180 - 24 * v) * h; }
      if (Math.abs(s - low) < 2 && Math.abs(v) < 14) { s = low; v = 0; mode = 'rest'; later(5200); }
    } else if (mode === 'follow') { v += ((want - s) * 130 - 23 * v) * h; s += v * h; }
    tail += (Math.max(-300, Math.min(300, v * .085)) - tail) * Math.min(1, h * 16);
  }
  // the bead and the streak behind it, cut where a letter ends, so it runs out of one as it comes into the next
  function draw() {
    const a = Math.min(s, s - tail), b = Math.max(s, s - tail);
    L.forEach((l, i) => {
      const from = Math.max(a - l.from, 0), to = Math.min(b - l.from, l.len), on = b >= l.from && a <= l.from + l.len && to >= from; if (!on) { paths[i].setAttribute('d', ''); return; }
      let d = ''; for (let k = Math.round(from / STEP); k <= Math.round(to / STEP); k++) { const q = l.p[k]; if (q) d += `${d ? 'L' : 'M'}${q[0].toFixed(1)} ${(-q[1]).toFixed(1)}`; }
      const edge = Math.min(b - l.from, l.from + l.len - a) / 40; paths[i].setAttribute('d', d + (d.includes('L') ? '' : 'h.1')); paths[i].style.strokeWidth = String(WIDE * Math.max(0, Math.min(1, edge)));
    });
  }
  function frame(now: number) {
    raf = 0; let left = Math.min(.034, (now - last) / 1000); last = now; while (left > 1e-5) { const h = Math.min(1 / 240, left); left -= h; step(h); }
    draw(); if (seen && !(Math.abs(v) < 1 && Math.abs(tail) < 1 && (mode === 'rest' || (mode === 'follow' && Math.abs(want - s) < 1)))) raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (ready && seen && !raf && !reduced.matches) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const run = () => { clearTimeout(timer); if (mode === 'run') return; mode = 'run'; ramp = 0; wake(); };
  function later(ms: number) { clearTimeout(timer); if (!quiet && seen && !reduced.matches) timer = window.setTimeout(run, ms); }

  // a cursor over the word leads the bead to the nearest point inside the letters; a tap sends it round
  let ctm: DOMMatrix | null = null;
  const dropCtm = () => { ctm = null; };
  addEventListener('resize', dropCtm, { passive: true });
  addEventListener('scroll', dropCtm, { passive: true });
  h1.addEventListener('pointerenter', () => { ctm = svg.getScreenCTM(); });
  h1.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || reduced.matches) return; const m = ctm ||= svg.getScreenCTM(); if (!m) return; const x = (e.clientX - m.e) / m.a, y = -(e.clientY - m.f) / m.d;
    let best = Infinity; for (const l of L) l.p.forEach((q, i) => { const at = l.from + i * STEP, d = Math.hypot(q[0] - x, q[1] - y) + Math.abs(at - want) * .02; if (d < best) { best = d; want = at; } });
    clearTimeout(timer); if (s > end) s = end; mode = 'follow'; wake();
  });
  h1.addEventListener('pointerleave', () => { if (mode === 'follow') { mode = 'rest'; v = 0; clearTimeout(timer); timer = window.setTimeout(run, 500); wake(); } });
  h1.addEventListener('click', run);

  const cs = getComputedStyle(h1);
  Promise.resolve(document.fonts?.load(`${cs.fontWeight} 100px ${cs.fontFamily}`, 'Vault')).then((f) => {
    if (!f?.length) return; // the lines only fit this face
    ready = true; if (!reduced.matches) draw();
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { wake(); if (mode === 'rest') later(1000); } else clearTimeout(timer); }).observe(h1);
  }).catch(() => {});
  return { quiet(on: boolean) { quiet = on; if (on) clearTimeout(timer); else if (mode === 'rest') later(1600); } };
}
