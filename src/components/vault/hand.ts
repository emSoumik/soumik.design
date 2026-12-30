// a note and an arrow, written with a marker on the dock's card: "try me" at the dock while it rests on the board, "click
// here" at Shop once the piece is open and its tabs are out. every stroke is a hand's: it slows into a bend and runs
// on the straights (speed goes with the cube root of the curve, as real writing does), the line is a touch thinner where
// it's quick, and the pen lifts between strokes. only the new bit of ink is painted each frame, and once it's written
// nothing runs at all
type Pt = [number, number];
// in the dock's own box, 392 by 418
const BOX = 392, LEAN = -.075;
export type Note = 'try' | 'shop';
// tip: where the arrow lands; at: where the word starts
const NOTES: Record<Note, { tip: Pt; at: Pt; word: Pt[][]; arrow: Pt[][] }> = {
  try: {
    tip: [61, 327], at: [124, 196],
    word: [
      [[15, -62], [12, -42], [8, -20], [9, -5], [17, -1], [26, -11], [35, -32], [36, -17], [34, -1], [37, -16], [44, -28], [52, -32], [59, -28]],
      [[-4, -38], [9, -42], [29, -46]],
      [[69, -32], [68, -17], [73, -5], [83, -6], [91, -18], [96, -33], [93, -13], [88, 8], [79, 25], [67, 29], [62, 21], [72, 9], [94, -3]],
      [[124, -31], [126, -16], [123, -1], [128, -18], [136, -30], [144, -28], [146, -15], [143, -1], [149, -18], [157, -30], [165, -28], [167, -14], [169, -3], [177, -3], [187, -13], [201, -19], [207, -28], [200, -35], [190, -29], [186, -15], [192, -3], [205, -1], [219, -10]],
    ],
    arrow: [[[156, 218], [124, 226], [94, 247], [72, 281], [61, 325]], [[45, 305], [52, 316], [60, 327], [70, 317], [82, 309]]],
  },
  shop: {
    tip: [132, 327], at: [60, 200],
    word: [
      // the c and the l stand well apart: any closer and they read as a d
      [[22, -27], [14, -33], [4, -26], [0, -13], [6, -2], [15, -1], [24, -7]],
      [[43, -62], [41, -40], [40, -18], [42, -3], [48, -2]],
      [[63, -31], [62, -14], [65, -2], [71, -3]],
      [[65, -48], [66.5, -45]],
      [[105, -27], [97, -33], [87, -26], [83, -13], [89, -2], [99, -1], [108, -8]],
      [[124, -61], [121, -35], [119, -1]],
      [[141, -33], [130, -22], [122, -16], [131, -10], [139, -2], [147, -3]],
      [[181, -61], [177, -34], [175, -1], [179, -18], [187, -30], [195, -28], [197, -14], [198, -3], [205, -3], [214, -13], [228, -19], [234, -28], [227, -35], [217, -29], [213, -15], [219, -3], [232, -1], [243, -10], [251, -32], [251, -17], [249, -1], [253, -17], [261, -29], [270, -31]],
      [[276, -13], [290, -19], [296, -28], [289, -35], [279, -29], [275, -15], [281, -3], [294, -1], [308, -10]],
    ],
    arrow: [[[70, 226], [100, 231], [122, 250], [133, 283], [132, 325]], [[111, 308], [121, 317], [131, 327], [141, 316], [153, 306]]],
  },
};

// each stroke as close points, with the moment the pen reaches each and how wide it is there
type Dot = { x: number; y: number; t: number; w: number };
type Ink = { strokes: { dots: Dot[] }[]; total: number };
const inks: Partial<Record<Note, Ink>> = {};
function inkOf(which: Note): Ink {
  const had = inks[which]; if (had) return had; let clock = 0, from: Pt | null = null;
  const { at: [ax, ay], word, arrow } = NOTES[which], turn = ([x, y]: Pt): Pt => [ax + x * Math.cos(LEAN) - y * Math.sin(LEAN), ay + x * Math.sin(LEAN) + y * Math.cos(LEAN)];
  const strokes = [...word.map((s) => s.map(turn)), ...arrow].map((at) => {
    const g = (i: number) => at[Math.max(0, Math.min(at.length - 1, i))], p: Pt[] = [];
    for (let i = 0; i < at.length - 1; i++) { const n = Math.max(4, Math.round(Math.hypot(at[i + 1][0] - at[i][0], at[i + 1][1] - at[i][1]) / 1.5)); for (let k = 0; k < n; k++) { const t = k / n, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; p.push([0, 1].map((m) => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3)) as Pt); } }
    p.push(at[at.length - 1]);
    // how fast at every point: by how hard it's turning there, easing off the paper at both ends
    const N = p.length, raw = p.map((q, i) => { const a = p[Math.max(0, i - 3)], b = p[Math.min(N - 1, i + 3)], u = Math.atan2(q[1] - a[1], q[0] - a[0]), v = Math.atan2(b[1] - q[1], b[0] - q[0]); let d = Math.abs(v - u); if (d > Math.PI) d = Math.PI * 2 - d; const bend = i && i < N - 1 ? d / (Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 + 1) : 0; return Math.min(1, .3 / Math.cbrt(bend + .012)) * (.4 + .6 * Math.min(1, i / 9, (N - 1 - i) / 7)); });
    const pace = raw.map((_, i) => { let s = 0, n = 0; for (let k = -4; k <= 4; k++) if (raw[i + k] !== undefined) { s += raw[i + k]; n++; } return s / n; });
    if (from) clock += 55 + Math.hypot(p[0][0] - from[0], p[0][1] - from[1]) * .9; from = p[N - 1];
    return { dots: p.map((q, i) => { if (i) clock += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) / pace[i] * 1.35; return { x: q[0], y: q[1], t: clock, w: 5.6 - 1.9 * pace[i] - (i > N - 7 ? (i - N + 7) * .16 : 0) }; }) };
  });
  return (inks[which] = { strokes, total: clock });
}

// small writing goes quicker
const QUICK = 1.3;
export function mountHand(cv: HTMLCanvasElement, reduced: MediaQueryList) {
  const c = cv.getContext('2d')!; let which: Note = 'try', raf = 0, k = 1, done = false, s = 0, i = 0, wide = 0, t0 = 0;
  const fit = () => { const [tx, ty] = NOTES[which].tip; const w = wide = cv.clientWidth, d = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(w * d); cv.height = Math.round(cv.clientHeight * d); k = cv.width / BOX;
    // small, and drawn in toward the arrow's tip so it still lands on the dock. a phone's card is tiny, so it shrinks less there
    const z = Math.min(.68, Math.max(.44, .2 * d / k)); c.setTransform(k * z, 0, 0, k * z, k * tx * (1 - z), k * ty * (1 - z)); k *= z;
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = getComputedStyle(cv).color; min = 1.25 * d / k; s = i = 0; };
  let min = 0;
  // ink from where the pen was up to `t`
  function upTo(t: number) {
    const all = inkOf(which).strokes;
    for (; s < all.length; s++, i = 0) { const d = all[s].dots; for (; i < d.length - 1; i++) { if (d[i + 1].t > t) return; c.lineWidth = Math.max(min, d[i].w); c.beginPath(); c.moveTo(d[i].x, d[i].y); c.lineTo(d[i + 1].x, d[i + 1].y); c.stroke(); } }
  }
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  // a new size is painted again up to where the pen is, and the writing carries on
  new ResizeObserver(() => { if ((done || raf) && cv.clientWidth !== wide) { fit(); upTo(done ? Infinity : (performance.now() - t0) * QUICK); } }).observe(cv);
  return {
    // the note that's up, or being written
    get up(): Note | null { return done || raf ? which : null; },
    write(note: Note) { stop(); which = note; const { total } = inkOf(note); fit(); done = false; if (reduced.matches) { upTo(Infinity); done = true; return; } t0 = performance.now(); const go = (now: number) => { upTo((now - t0) * QUICK); if ((now - t0) * QUICK < total + 20) raf = requestAnimationFrame(go); else { raf = 0; done = true; } }; raf = requestAnimationFrame(go); },
  };
}
