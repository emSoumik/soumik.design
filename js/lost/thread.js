// embroidery as data: an item is what you sewed in one go ({ k: stitch, c: colour, p: [x, y, ...] css px from the
// screen's centre, n/a for a daisy flower }). build() turns it into marks (straight stitches, loops, knots) with a
// little seeded wobble so it looks handmade and comes out the same every time; draw() lays them down as real thread
export const W = 2.6; // thread width, css px
export const L = 9; // stitch length

// a stable wobble per item
const rng = (seed) => { let s = (Math.abs(seed | 0) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
// items carry their own seed (s), so a piece looks the same after it's saved and rounded; older ones fall back to their points
const seedOf = (it) => it.s ?? Math.round((it.p[0] || 0) * 131 + (it.p[1] || 0) * 977 + it.p.length * 31);

// colours: the thread, a shade for its twist, a light for its sheen
const mix = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), t = k < 0 ? 0 : 255, a = Math.abs(k);
  return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (t - v) * a)).join(',')})`;
};
const tones = new Map();
const tone = (hex) => {
  if (!tones.has(hex)) tones.set(hex, { body: hex, dark: mix(hex, -0.3), deep: mix(hex, -0.5), light: mix(hex, 0.5), dim: mix(hex, 0.3) });
  return tones.get(hex);
};

// points every `steps` (cycling) of the way along a polyline
function resample(p, steps) {
  const out = [];
  if (p.length < 2) return out;
  let px = p[0], py = p[1], k = 0, need = steps[0];
  out.push({ x: px, y: py });
  for (let i = 2; i < p.length; i += 2) {
    const x = p[i], y = p[i + 1];
    let d = Math.hypot(x - px, y - py);
    while (d >= need) {
      const f = need / d;
      px += (x - px) * f; py += (y - py) * f;
      out.push({ x: px, y: py });
      k = (k + 1) % steps.length; need = steps[k];
      d = Math.hypot(x - px, y - py);
    }
    need -= d; px = x; py = y;
  }
  return out;
}

const seg = (a, b) => ({ t: 'seg', a, b });
const shove = (q, r, j) => ({ x: q.x + (r() - 0.5) * j, y: q.y + (r() - 0.5) * j });
// a lazy daisy petal: a loop from base to tip, tied down over the tip
const petal = (base, ang, len, fat = 1.45) => {
  const tip = { x: base.x + Math.cos(ang) * len, y: base.y + Math.sin(ang) * len };
  return [{ t: 'loop', a: base, b: tip, r: W * fat }, seg({ x: tip.x - Math.cos(ang) * 0.6, y: tip.y - Math.sin(ang) * 0.6 }, { x: tip.x + Math.cos(ang) * 2.2, y: tip.y + Math.sin(ang) * 2.2 })];
};
export const PETALS = 6;

// satin: parallel stitches straight across the shape's short side
function satin(p, r) {
  const n = p.length / 2;
  if (n < 3) return [];
  let mx = 0, my = 0;
  for (let i = 0; i < n; i++) { mx += p[i * 2]; my += p[i * 2 + 1]; }
  mx /= n; my /= n;
  let xx = 0, yy = 0, xy = 0;
  for (let i = 0; i < n; i++) { const dx = p[i * 2] - mx, dy = p[i * 2 + 1] - my; xx += dx * dx; yy += dy * dy; xy += dx * dy; }
  const th = 0.5 * Math.atan2(2 * xy, xx - yy); // the long axis
  const cu = Math.cos(th), su = Math.sin(th);
  const pts = [];
  for (let i = 0; i < n; i++) { const dx = p[i * 2] - mx, dy = p[i * 2 + 1] - my; pts.push({ u: dx * cu + dy * su, v: -dx * su + dy * cu }); }
  let lo = Infinity, hi = -Infinity;
  for (const q of pts) { lo = Math.min(lo, q.u); hi = Math.max(hi, q.u); }
  let gap = 2.1;
  if ((hi - lo) / gap > 360) gap = (hi - lo) / 360;
  const out = [];
  const back = (u, v) => ({ x: mx + u * cu - v * su, y: my + u * su + v * cu });
  for (let u = lo + gap / 2, row = 0; u < hi; u += gap, row++) {
    const hits = [];
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      if ((a.u - u) * (b.u - u) < 0) hits.push(a.v + ((u - a.u) / (b.u - a.u)) * (b.v - a.v));
    }
    hits.sort((a, b) => a - b);
    for (let i = 0; i + 1 < hits.length; i += 2) {
      if (hits[i + 1] - hits[i] < 1) continue;
      // satin runs back and forth: alternate the direction so the back of the work looks right
      const a = back(u + (r() - 0.5) * 0.3, hits[i] + 0.3), b = back(u + (r() - 0.5) * 0.3, hits[i + 1] - 0.3);
      out.push(row % 2 ? seg(b, a) : seg(a, b));
    }
  }
  return out;
}

// an item's marks. `live` skips the satin (it's only filled once you let go)
export function build(it, live = false) {
  const r = rng(seedOf(it)), p = it.p, one = p.length <= 2 || (p.length === 4 && Math.hypot(p[2] - p[0], p[3] - p[1]) < 2);
  const at = { x: p[0], y: p[1] };
  switch (it.k) {
    case 'run':
    case 'back':
    case 'chain': {
      // a tap with a line stitch leaves a seed stitch: one short stitch at a slant
      if (one) { const a = it.a ?? r() * Math.PI; return [seg({ x: at.x - Math.cos(a) * 2.6, y: at.y - Math.sin(a) * 2.6 }, { x: at.x + Math.cos(a) * 2.6, y: at.y + Math.sin(a) * 2.6 })]; }
      if (it.k === 'run') {
        const q = resample(p, [L, L * 0.6]), out = [];
        for (let i = 0; i + 1 < q.length; i += 2) out.push(seg(shove(q[i], r, 0.5), shove(q[i + 1], r, 0.5)));
        return out;
      }
      if (it.k === 'back') {
        const q = resample(p, [L * 0.8]), out = [];
        for (let i = 0; i + 1 < q.length; i++) {
          const a = q[i], b = q[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
          out.push(seg({ x: a.x + ux * 0.5, y: a.y + uy * 0.5 }, shove({ x: b.x - ux * 0.5, y: b.y - uy * 0.5 }, r, 0.4)));
        }
        return out;
      }
      const q = resample(p, [L * 0.85]), out = [];
      for (let i = 0; i + 1 < q.length; i++) {
        const a = q[i], b = q[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
        // each link starts inside the last one, the way the needle comes back up through the loop
        out.push({ t: 'loop', a: { x: a.x - ux * 1.8, y: a.y - uy * 1.8 }, b, r: W * 1.2 });
      }
      if (out.length) { const z = out[out.length - 1].b, a = out[out.length - 1].a, d = Math.hypot(z.x - a.x, z.y - a.y) || 1; out.push(seg(z, { x: z.x + ((z.x - a.x) / d) * 2.2, y: z.y + ((z.y - a.y) / d) * 2.2 })); }
      return out;
    }
    case 'knot': {
      if (one) return [{ t: 'knot', x: at.x, y: at.y, r: W * 1.15 }];
      return resample(p, [7.5]).map((q) => ({ t: 'knot', ...shove(q, r, 2.4), r: W * (1 + r() * 0.3) }));
    }
    case 'daisy': {
      if (!it.vine) {
        // a flower: petals grow round the centre one by one while you hold; four or more get a knot in the middle
        const out = [], n = Math.max(1, it.n || 1), a0 = it.a ?? -Math.PI / 2;
        for (let i = 0; i < n; i++) {
          const ang = a0 + (i * Math.PI * 2) / PETALS + (r() - 0.5) * 0.12;
          out.push(...petal({ x: at.x + Math.cos(ang) * 2.6, y: at.y + Math.sin(ang) * 2.6 }, ang, 10.5 + r() * 1.5));
        }
        if (n >= 4) out.push({ t: 'knot', x: at.x, y: at.y, r: W * 1.3, c: it.c2 || '#ffd23a' });
        return out;
      }
      // dragged: a stem in back stitch with leaves off alternate sides
      const out = [], q = resample(p, [L * 0.8]);
      for (let i = 0; i + 1 < q.length; i++) out.push(seg(q[i], q[i + 1]));
      const lv = resample(p, [12]);
      for (let i = 1; i < lv.length; i++) {
        const a = lv[i - 1], b = lv[i], dir = Math.atan2(b.y - a.y, b.x - a.x), side = i % 2 ? 1 : -1;
        out.push(...petal(b, dir + side * (0.75 + r() * 0.25), 8.5 + r() * 2, 1.35));
      }
      return out;
    }
    case 'fill': {
      if (live) return [];
      return satin(p, r);
    }
  }
  return [];
}

// where the thread comes out after an item: the end of its last stitch
export function endOf(marks) {
  const m = marks[marks.length - 1];
  if (!m) return null;
  return m.t === 'knot' ? { x: m.x, y: m.y } : m.b;
}

// ---- drawing (g is a 2d context already set to css px from the screen's centre)

const line = (g, ax, ay, bx, by) => { g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); };

function drawSeg(g, a, b, t, w) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6, ux = dx / d, uy = dy / d;
  // n points to the light (top left)
  let nx = -uy, ny = ux;
  if (nx + ny > 0) { nx = -nx; ny = -ny; }
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(70, 50, 30, .2)'; g.lineWidth = w + 0.9; line(g, a.x + 0.6, a.y + 0.8, b.x + 0.6, b.y + 0.8);
  g.strokeStyle = t.body; g.lineWidth = w; line(g, a.x, a.y, b.x, b.y);
  // the strands twist: short slants all along it
  if (d > 2.4) {
    g.strokeStyle = t.dark; g.lineWidth = Math.max(0.45, w * 0.17);
    g.beginPath();
    for (let s = 1.6; s < d - 0.8; s += 2.1) {
      const cx = a.x + ux * s, cy = a.y + uy * s, h = w * 0.36;
      g.moveTo(cx - nx * h - ux * 0.8, cy - ny * h - uy * 0.8); g.lineTo(cx + nx * h + ux * 0.8, cy + ny * h + uy * 0.8);
    }
    g.stroke();
  }
  if (d > w * 1.2) {
    const o = w * 0.2, e = Math.min(d * 0.3, w * 0.7);
    g.strokeStyle = t.light; g.lineWidth = w * 0.26;
    line(g, a.x + nx * o + ux * e, a.y + ny * o + uy * e, b.x + nx * o - ux * e, b.y + ny * o - uy * e);
  }
}

function loopPath(g, a, b, r, dx = 0, dy = 0) {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1e-6, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d, nx = -uy, ny = ux;
  g.beginPath();
  g.moveTo(a.x + dx, a.y + dy);
  g.bezierCurveTo(a.x + nx * r * 0.9 + ux * d * 0.15 + dx, a.y + ny * r * 0.9 + uy * d * 0.15 + dy, b.x + nx * r * 1.1 - ux * d * 0.2 + dx, b.y + ny * r * 1.1 - uy * d * 0.2 + dy, b.x + dx, b.y + dy);
  g.bezierCurveTo(b.x - nx * r * 1.1 - ux * d * 0.2 + dx, b.y - ny * r * 1.1 - uy * d * 0.2 + dy, a.x - nx * r * 0.9 + ux * d * 0.15 + dx, a.y - ny * r * 0.9 + uy * d * 0.15 + dy, a.x + dx, a.y + dy);
}
function drawLoop(g, m, t, w) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = 'rgba(70, 50, 30, .2)'; g.lineWidth = w * 0.85 + 0.9; loopPath(g, m.a, m.b, m.r, 0.6, 0.8); g.stroke();
  g.strokeStyle = t.body; g.lineWidth = w * 0.85; loopPath(g, m.a, m.b, m.r); g.stroke();
  g.strokeStyle = t.light; g.lineWidth = w * 0.22; loopPath(g, m.a, m.b, m.r, -0.35, -0.4); g.stroke();
}
function drawKnot(g, m, t) {
  const { x, y, r } = m;
  g.fillStyle = 'rgba(70, 50, 30, .22)';
  g.beginPath(); g.arc(x + 0.7, y + 0.9, r + 0.4, 0, Math.PI * 2); g.fill();
  const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  gr.addColorStop(0, t.light); gr.addColorStop(0.45, t.body); gr.addColorStop(1, t.dark);
  g.fillStyle = gr;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  // the wraps round the needle
  g.strokeStyle = t.deep; g.lineWidth = 0.5;
  g.beginPath(); g.arc(x, y, r * 0.55, 0.3, 2.2); g.stroke();
  g.beginPath(); g.arc(x, y, r * 0.55, 3.4, 5.2); g.stroke();
}

// draw marks [from, to) of an item
export function draw(g, it, marks, from = 0, to = marks.length) {
  const t = tone(it.c), w = it.k === 'fill' ? W * 0.95 : W;
  for (let i = from; i < to; i++) {
    const m = marks[i];
    if (m.t === 'seg') drawSeg(g, m.a, m.b, t, w);
    else if (m.t === 'loop') drawLoop(g, m, t, w);
    else drawKnot(g, m, m.c ? tone(m.c) : t);
  }
}

// the back of the work, as if the cloth were turned over (the caller mirrors it): the thread travels from where each
// stitch went down to where the next comes up, and each piece starts and ends in a little tie
export function drawBack(g, it, marks) {
  const t = tone(it.c), dim = { body: t.dim, dark: t.body, light: t.light, deep: t.dark }, w = W * 0.8;
  if (it.k === 'fill') { draw(g, { ...it, c: it.c }, marks); return; }
  let prev = null;
  for (const m of marks) {
    const a = m.t === 'knot' ? m : m.a, b = m.t === 'knot' ? m : m.b;
    if (prev && Math.hypot(a.x - prev.x, a.y - prev.y) > 0.5) drawSeg(g, prev, a, dim, w);
    if (m.t === 'knot') drawKnot(g, { x: m.x, y: m.y, r: m.r * 0.5 }, dim);
    prev = b;
  }
  const s = marks[0], e = endOf(marks);
  if (s) drawKnot(g, { x: s.t === 'knot' ? s.x : s.a.x, y: s.t === 'knot' ? s.y : s.a.y, r: W * 0.7 }, dim);
  if (e) drawKnot(g, { x: e.x, y: e.y, r: W * 0.7 }, dim);
}

// the box round some items, padded for petals and knots
export function bounds(items) {
  let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
  for (const it of items) for (let i = 0; i < it.p.length; i += 2) {
    l = Math.min(l, it.p[i]); r = Math.max(r, it.p[i]); t = Math.min(t, it.p[i + 1]); b = Math.max(b, it.p[i + 1]);
  }
  if (l === Infinity) return null;
  const pad = 16;
  return { l: l - pad, t: t - pad, r: r + pad, b: b + pad, cx: (l + r) / 2, cy: (t + b) / 2 };
}

// a finished piece in its wooden hoop, on a canvas `size` css px across (drawn at `scale` device px per css px)
export function hoop(items, size, { back = false, scale = 2 } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = Math.round(size * scale);
  const g = c.getContext('2d');
  g.scale(scale, scale);
  const R = size / 2, ring = Math.max(6, size * 0.055), inner = R - ring - 1;
  // the cloth, with the faintest weave
  g.save();
  g.beginPath(); g.arc(R, R, inner + 1, 0, Math.PI * 2); g.clip();
  g.fillStyle = '#fff'; g.fillRect(0, 0, size, size);
  g.strokeStyle = 'rgba(31, 29, 27, .035)'; g.lineWidth = 0.5;
  g.beginPath();
  for (let v = 0; v < size; v += 3) { g.moveTo(v, 0); g.lineTo(v, size); g.moveTo(0, v); g.lineTo(size, v); }
  g.stroke();
  const bx = bounds(items);
  if (bx) {
    const k = Math.min(1.6, (inner * 1.55) / Math.max(bx.r - bx.l, bx.b - bx.t));
    g.translate(R, R);
    if (back) g.scale(-1, 1);
    g.scale(k, k);
    g.translate(-bx.cx, -bx.cy);
    for (const it of items) { const m = build(it); back ? drawBack(g, it, m) : draw(g, it, m); }
  }
  g.restore();
  // a soft shadow the hoop casts on the cloth
  const sh = g.createRadialGradient(R, R, inner - 7, R, R, inner + 1);
  sh.addColorStop(0, 'rgba(70, 50, 30, 0)'); sh.addColorStop(1, 'rgba(70, 50, 30, .16)');
  g.fillStyle = sh; g.beginPath(); g.arc(R, R, inner + 1, 0, Math.PI * 2); g.fill();
  // the wooden ring
  const wood = g.createLinearGradient(0, 0, size, size);
  wood.addColorStop(0, '#e6c49b'); wood.addColorStop(0.5, '#d1a374'); wood.addColorStop(1, '#b98754');
  g.strokeStyle = wood; g.lineWidth = ring;
  g.beginPath(); g.arc(R, R, R - ring / 2 - 0.5, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(90, 55, 25, .35)'; g.lineWidth = 0.75;
  g.beginPath(); g.arc(R, R, R - ring * 0.5, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(R, R, R - 0.6, 0, Math.PI * 2); g.stroke();
  // the brass screw at the top
  const cw = ring * 1.5;
  g.fillStyle = '#c9a25c'; g.strokeStyle = 'rgba(90, 60, 20, .5)';
  g.beginPath(); g.roundRect(R - cw / 2, 0.5, cw, ring * 1.25, 2); g.fill(); g.stroke();
  g.fillStyle = '#9c7a3c'; g.beginPath(); g.arc(R, ring * 0.62, ring * 0.28, 0, Math.PI * 2); g.fill();
  return c;
}

// ---- the transfer: faint blue lines printed on the cloth to sew over, like a real kit's pattern

const loopPts = (cx, cy, ang, len, fat, n = 14) => {
  const pts = [], ux = Math.cos(ang), uy = Math.sin(ang);
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2, along = (1 - Math.cos(t)) / 2, side = Math.sin(t) * fat * Math.sin(along * Math.PI) * 1.1;
    pts.push(cx + ux * along * len - uy * side, cy + uy * along * len + ux * side);
  }
  return pts;
};
const ring = (cx, cy, r, n = 18) => { const p = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; p.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } return p; };
const curve = (pts, n = 16) => {
  // a smooth line through a few points (catmull-rom)
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push(0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3));
    }
  }
  out.push(...pts[pts.length - 1]);
  return out;
};

// a daisy on a stem with two leaves, about 200 css px tall at k = 1, centred on (0, 0)
export function flowerPattern(k = 1) {
  const s = (v) => v * k, lines = [];
  const hx = 0, hy = s(-48);
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 3; lines.push(loopPts(hx + Math.cos(a) * s(11), hy + Math.sin(a) * s(11), a, s(30), s(10))); }
  lines.push(ring(hx, hy, s(8)));
  lines.push(curve([[0, s(-38)], [s(4), s(10)], [s(-6), s(60)], [s(2), s(100)]].map(([x, y]) => [x + hx, y])));
  lines.push(loopPts(s(-2), s(24), Math.PI + 0.55, s(34), s(10)));
  lines.push(loopPts(s(-3), s(62), -0.5, s(30), s(9)));
  return lines;
}

export function drawPattern(g, lines, alpha = 1) {
  g.save();
  g.globalAlpha = alpha;
  g.strokeStyle = '#3d7be0'; g.lineWidth = 1.3; g.lineCap = 'round'; g.lineJoin = 'round';
  g.setLineDash([3.5, 4]);
  for (const p of lines) { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }
  g.restore();
}
