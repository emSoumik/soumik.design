// night · everything of a night flower but the bloom: the seed, the shoot, the stem and what little leaf it has. the
// day garden is stitched in pixels, so it starts as a few lit squares, and they settle into a fine drawn line of light
// from the foot up. every stage is a pure function of a (seconds since the seed landed), so leaving is the same thing
// run backwards. css px, y down, linear light, premultiplied: lines carry coverage in alpha, cells leave it at 0.
// h is the stem's full length everywhere here (the bloom sits on its tip, drawn elsewhere)
import { QUAD_VS } from './shaders.js';

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, v) => { const f = clamp((v - a) / (b - a)); return f * f * (3 - 2 * f); };
const rnd = (seed, i) => { const v = Math.sin(seed * 91.7 + i * 47.13) * 43758.5453; return v - Math.floor(v); };
// a damped spring from 0 to 1, t seconds after it was let go; exactly 0 before
const spring = (t, d = 5.5, f = 8.5) => t <= 0 ? 0 : 1 - Math.exp(-d * t) * (Math.cos(f * t) + d / f * Math.sin(f * t));

// the stem's length as a share of h: nothing, a short shoot, then two surges with a breath between, a hair past, back
const KEYS = [.45, 0, .7, .07, 1.1, .2, 1.55, .5, 1.8, .58, 2.4, 1.025, 2.85, 1];
export function grow(a) {
  if (a <= KEYS[0]) return 0;
  for (let i = 2; i < KEYS.length; i += 2) if (a < KEYS[i]) return lerp(KEYS[i - 1], KEYS[i + 1], ss(KEYS[i - 2], KEYS[i], a));
  return 1;
}
// how much of that length has turned from cells to line: it chases the climbing cells and catches them by 2.3
export function solid(a) { return a >= 2.3 ? grow(a) : grow(a - .42 * (1 - ss(1.1, 2.3, a))) * ss(1, 1.3, a); }

const KEY = [.13, .3, 1], RIM = [.62, 1, .76], SHOOT = [.66, 1, .66], HOT = [.9, 1, .88];
// the stem down where the grass is, and how much of the bloom's own light it takes near the head
const FOOT = [.05, .23, .15], CATCH = .6;
const ID = new Float32Array([1, 0, 0, 1]), BOX = [0, 0, 1, 1], CELLS = 96;
// the splash: cells of a grid round the seed, flat, nearest first
const RING = [[-2, 0], [2, -1], [3, 0], [-3, -1], [1, 1], [-4, 1], [5, -1]];

const HEAD = `#version 300 es
precision highp float; precision highp int;`;
// one quad: the stem as a fine line on a soft dark sheath (so it parts from the grass blades), and one flat blade (a
// leaf: slim, filled, a midrib; with no width, a single stroke). the stem only ever climbs, so its curve is solved by
// height: a square root, no search
const LINE_FS = `${HEAD}
in vec2 v_p; out vec4 o;
uniform vec2 u_p0, u_p1, u_p2; uniform float u_w, u_end, u_len, u_k, u_dpr;
uniform vec4 u_blade; uniform vec3 u_shape, u_col, u_foot;  // the stem's colour at the head and at the foot
float ink(float d, float w) { return clamp((w * .5 - d) * u_dpr + .5, 0., 1.); }
void main() {
  float a = 0., shade = 0.; vec3 col = vec3(0);
  if (u_end > 0.) {
    float q = u_p0.y - 2. * u_p1.y + u_p2.y, r = u_p1.y - u_p0.y, s = u_p0.y - v_p.y;
    float at = s / max(sqrt(max(r * r - q * s, 0.)) - r, 1e-4), soft = 3. / max(u_len, 1.), t = clamp(at, 0., min(u_end + soft * 3., 1.)), m = 1. - t;
    vec2 p = m * m * u_p0 + 2. * m * t * u_p1 + t * t * u_p2, d = m * (u_p1 - u_p0) + t * (u_p2 - u_p1);
    float n = min(t / u_end, 1.);
    // whole most of the way down: petals hang over its top, so it can't fade out before it's in the open. it goes into
    // the grass at the foot
    float fade = smoothstep(.02, .42, n)
      // a short feather past the front, never past the real tip
      * (1. - smoothstep(u_end - soft, u_end + soft * 3., at)) * clamp((1. - at) * u_len * u_dpr + .5, 0., 1.);
    float off = abs(v_p.x - p.x) * abs(d.y) / max(length(d), 1e-4), w = u_w * mix(1.15, .85, n);
    a = ink(off, w) * fade;
    col = mix(u_foot, u_col, smoothstep(.25, .95, n)) * a;
    shade = .34 * fade * smoothstep(w * .5 + 2.2, w * .5, off);
  }
  if (u_shape.z > 0.) {
    float L = max(length(u_blade.zw), 1e-3); vec2 e = u_blade.zw / L, q = v_p - u_blade.xy;
    float u = dot(q, e) / L, c = clamp(u, 0., 1.), v = dot(q, vec2(-e.y, e.x)) - u_shape.y * c * c;
    float hw = u_shape.x * 4. * c * (1. - c) * (1. - .3 * c), past = max(max(-u, u - 1.), 0.) * L;
    float line = ink(length(vec2(v, past)), .8) * (.55 + .45 * c);
    float fill = .7 * clamp((hw - abs(v)) * u_dpr + .5, 0., 1.) * step(1e-3, hw) * step(0., u) * step(u, 1.);
    float leaf = max(line * (u_shape.x > 0. ? .9 : 1.), fill) * u_shape.z;
    if (leaf > a) { a = leaf; col = mix(u_foot, u_col, .15 + .7 * c * c + .3 * line) * a; }
  }
  o = vec4(col, a + shade * (1. - a)) * u_k;
}`;

// lit marks: squares, + and points, snapped to device pixels
const CELL_VS = `${HEAD}
layout(location = 0) in vec4 a_rect; layout(location = 1) in vec4 a_col;
uniform vec2 u_view; uniform float u_dpr;
out vec2 v_q; out vec3 v_col; flat out int v_kind; flat out float v_px;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1 & 1);
  vec2 size = max(floor(a_rect.zw * u_dpr + .5), 1.), at = floor((a_rect.xy - a_rect.zw * .5) * u_dpr + .5);
  vec2 p = (at + q * size) / u_dpr;
  v_q = q; v_col = a_col.rgb; v_kind = int(a_col.a); v_px = size.x;
  gl_Position = vec4(p.x / u_view.x * 2. - 1., 1. - p.y / u_view.y * 2., 0., 1.);
}`;
const CELL_FS = `${HEAD}
in vec2 v_q; in vec3 v_col; flat in int v_kind; flat in float v_px; out vec4 o;
void main() {
  vec2 q = abs(v_q - .5);
  float m = 1.;
  if (v_px > 3.) {
    if (v_kind == 1) m = step(min(q.x, q.y), .17);
  }
  o = vec4(v_col * m, 0.);
}`;

export function createSprout(G) {
  const gl = G.gl, mats = new Map();
  const prog = (vs, fs) => {
    const P = G.program(vs, fs, { ways: [['half', 'over']] });
    // place() (light.js) sets the quad's uniforms through this
    P.m2 = (n, m) => { let l = mats.get(P); if (l === undefined) mats.set(P, l = gl.getUniformLocation(P.p, n)); gl.uniformMatrix2fv(l, false, m); return P; };
    return P;
  };
  const LINE = prog(QUAD_VS, LINE_FS), CELL = prog(CELL_VS, CELL_FS);
  const vao = gl.createVertexArray(), buf = gl.createBuffer(), data = new Float32Array(CELLS * 8);
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.STREAM_DRAW);
  for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); }
  gl.bindVertexArray(null);

  // place() first (the frame's first draw binds the scene and sets its own blend), then ours; done() puts it back
  const begin = (place, P, dpr) => { place(P.use(), 0, 0, ID, BOX); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); P.f('u_dpr', dpr); return P; };
  const done = () => { gl.bindVertexArray(null); gl.blendFunc(gl.ONE, gl.ONE); };

  // ---- the curve. o: { x, y (foot), h, lean, rot (radians from up), grow, wobble (px sideways), age, seed }.
  // returns the curve as far as it has grown: { a, b, c, angle } (angle: the tip's, radians from up, clockwise)
  function path(o, out = { a: [0, 0], b: [0, 0], c: [0, 0], angle: 0 }) {
    const { x, y, h, lean = 0, rot = 0, wobble = 0, seed = 1, age = 9 } = o, g = o.grow ?? grow(age), th = lean + rot;
    // it leans and corrects itself while it rises, the tip a little behind the middle
    const k = ss(.45, 1, age) * (1 - ss(1.6, 2.9, age)), ph = seed * 6.3;
    const nod = age > 2.4 ? Math.sin((age - 2.4) * 8) * Math.exp(-(age - 2.4) * 3.2) * ss(2.4, 2.55, age) * (1 - ss(2.9, 3.3, age)) : 0;
    const crook = (rnd(seed, 1) - .5) * h * .09;
    const bx = x + Math.sin(th * .2) * h * .56 + crook + wobble + Math.sin(age * 5.2 + ph) * h * .04 * k;
    const by = y - Math.cos(th * .2) * h * .56;
    const cx = x + Math.sin(th) * h + Math.sin(age * 5.2 + ph - 1.9) * h * .06 * k + nod * h * .025 + wobble * .5;
    const cy = y - Math.cos(th) * h;
    const mx = lerp(x, bx, g), my = lerp(y, by, g);
    out.a[0] = x; out.a[1] = y; out.b[0] = mx; out.b[1] = my;
    out.c[0] = lerp(mx, lerp(bx, cx, g), g); out.c[1] = lerp(my, lerp(by, cy, g), g);
    out.angle = Math.atan2(lerp(bx - x, cx - bx, g), -lerp(by - y, cy - by, g));
    return out;
  }

  // the point and direction of the last curve asked for
  const Q = [0, 0, 0];
  function on(ax, ay, bx, by, cx, cy, t) {
    const m = 1 - t;
    Q[0] = m * m * ax + 2 * m * t * bx + t * t * cx; Q[1] = m * m * ay + 2 * m * t * by + t * t * cy;
    Q[2] = Math.atan2(lerp(bx - ax, cx - bx, t), -lerp(by - ay, cy - by, t));
    return Q;
  }

  // the line's colour: the two lights, mostly the pale one
  const COL = [0, 0, 0];
  const tone = (key, rim, k) => { for (let i = 0; i < 3; i++) COL[i] = (key[i] * .35 + rim[i] * .65) * k; return COL; };
  // the quad round what's drawn
  const span = () => { BOX[0] = BOX[1] = 1e5; BOX[2] = BOX[3] = -1e5; };
  const take = (x, y, pad) => { BOX[0] = Math.min(BOX[0], x - pad); BOX[1] = Math.min(BOX[1], y - pad); BOX[2] = Math.max(BOX[2], x + pad); BOX[3] = Math.max(BOX[3], y + pad); };

  // ---- the stem, and on many near plants one slim leaf. a, b, c: the curve as grown (from path()); w: width px
  // (.9 … 1.7); h: full length; leaves: 0 or 1; col: the bloom's light, caught near the head
  function stalk(place, o) {
    const { a, b, c, h, age = 9, seed = 1, depth = 1, vis = 1, dpr = 1, key = KEY, rim = RIM, col } = o;
    const g = o.grow ?? grow(age), front = Math.min(solid(age), g), end = g > 0 ? front / g : 0;
    if (vis <= 0 || end <= 0) return;
    span(); take(a[0], a[1], 3); take(b[0], b[1], 3); take(c[0], c[1], 3);
    // the leaf waits for the line to reach its node, then lifts away from the stem
    const has = (o.leaves ?? (depth > .5 && rnd(seed, 2) < .5 ? 1 : 0)) > 0, at = .36 + .16 * rnd(seed, 4), t = age - 1.9;
    let lx = 0, ly = 0, ax = 0, ay = 0, wide = 0, bend = 0, show = 0;
    if (has && t > 0 && front > at) {
      const side = rnd(seed, 3) < .5 ? -1 : 1, open = spring(t, 4.5, 7), len = h * (.24 + .08 * rnd(seed, 5)) * (.3 + .7 * ss(0, .7, t));
      on(a[0], a[1], b[0], b[1], c[0], c[1], at / g);
      const th = Q[2] + side * lerp(.1, .55 + .3 * rnd(seed, 6), open);
      lx = Q[0]; ly = Q[1]; ax = Math.sin(th) * len; ay = -Math.cos(th) * len;
      wide = len * .085; bend = side * len * .2 * open; show = .85 * ss(0, .3, t) * ss(at, at + .1, front);
      take(lx + ax, ly + ay, len * .3);
    }
    const P = begin(place, LINE, dpr), head = tone(key, rim, .56);
    if (col) for (let i = 0; i < 3; i++) head[i] = lerp(head[i], col[i] * .56, CATCH);
    P.f('u_p0', a[0], a[1]).f('u_p1', b[0], b[1]).f('u_p2', c[0], c[1]).f('u_w', o.w ?? lerp(.9, 1.7, depth)).f('u_end', end)
      .f('u_len', Math.hypot(c[0] - a[0], c[1] - a[1])).f('u_k', vis * lerp(.7, .95, depth)).f('u_col', ...head).f('u_foot', ...FOOT)
      .f('u_blade', lx, ly, ax, ay).f('u_shape', wide, bend, show);
    G.quad();
    done();
  }

  // ---- the cells
  let count = 0;
  function cell(x, y, s, col, k, kind = 0, sh = s) {
    if (k <= .004 || count >= CELLS) return;
    const i = count++ * 8;
    data[i] = x; data[i + 1] = y; data[i + 2] = s; data[i + 3] = sh;
    data[i + 4] = col[0] * k; data[i + 5] = col[1] * k; data[i + 6] = col[2] * k; data[i + 7] = kind;
  }

  // ---- the seedling. o: { x, y (foot), tip: [x, y], b (path()'s control point, so cells and seed leaves follow the
  // curve), age, h, grow, seed, vis, dpr, leaving, cell (css px of one shoot cell), depth }
  function seedling(place, o) {
    const { x, y, tip, age: a = 9, h, seed = 1, vis = 1, dpr = 1, leaving = false, depth = 1, key = KEY, rim = RIM } = o;
    if (vis <= 0 || a < 0 || a >= 3.3) return;
    const g = o.grow ?? grow(a), s = o.cell || lerp(2, 2.5, depth);
    const tx = tip ? tip[0] : x, ty = tip ? tip[1] : y, bx = o.b ? o.b[0] : (x + tx) / 2, by = o.b ? o.b[1] : (y + ty) / 2;

    // two seed leaves: a tiny stroke each, opening from the shoot and fading as the flower takes over
    const t = a - 1.08, show = ss(0, .2, t) * (1 - ss(1.9, 2.9, a));
    if (show > 0 && g > 0) {
      on(x, y, bx, by, tx, ty, clamp(.24 / g));
      const nx = Q[0], ny = Q[1], dir = Q[2], len = clamp(h * .055, 4, 12) * (.35 + .65 * spring(t, 5, 9));
      for (let sd = -1; sd <= 1; sd += 2) {
        const open = spring(t - (sd > 0 ? .11 : 0), 4.2, 9), th = dir + sd * lerp(.08, sd > 0 ? 1.08 : .94, open);
        const ax = Math.sin(th) * len, ay = -Math.cos(th) * len;
        span(); take(nx, ny, len * .4 + 2); take(nx + ax, ny + ay, len * .4 + 2);
        const P = begin(place, LINE, dpr);
        P.f('u_end', 0).f('u_k', vis * lerp(.65, .9, depth)).f('u_col', ...tone(key, rim, .47)).f('u_foot', ...tone(key, rim, .47)).f('u_blade', nx, ny, ax, ay).f('u_shape', 0, sd * len * .13, show);
        G.quad();
        done();
      }
    }

    count = 0;
    // the seed: one bright square drops, lands flat, makes one small hop, and waits for the shoot
    if (a < 1.1) {
      let sy = y - 2, sw = 4, sh = 4;
      if (!leaving) {
        if (a < .13) { const u = a / .13; sy -= h * .16 * (1 - u * u); sw = 3.5; sh = 5; }
        else if (a < .28) { const u = (a - .13) / .15; sy -= h * .045 * 4 * u * (1 - u); }
        const hit = a >= .13 ? Math.exp(-(a - .13) * 38) + .5 * (a >= .28 ? Math.exp(-(a - .28) * 40) : 0) : 0;
        sw *= 1 + .6 * hit; sh *= 1 - .4 * hit; sy += hit;
      }
      const k = (leaving ? ss(0, .4, a) : ss(0, .03, a)) * (1 - ss(.75, 1.1, a)) * vis;
      cell(x, sy, sw, HOT, .62 * k, 0, sh);
    }
    // the splash: marks on an even grid, stepping out over the soil and going out one by one
    if (a > .13 && a < 1) {
      const t = a - .13, pitch = clamp(h * .03, 4.5, 7), flip = rnd(seed, 8) < .5 ? -1 : 1;
      for (let i = 0; i < RING.length; i++) {
        const [gx, gy] = RING[i];
        if (t < i * .04 || t > .3 + .065 * i + .12 * rnd(seed, i + 70)) continue;
        cell(x + gx * flip * pitch, y - 1 + gy * pitch * .6, i % 3 === 1 ? 3.5 : i % 3 ? 1.5 : 2, SHOOT, .28 * vis, i % 3 === 1 ? 1 : 0);
      }
    }
    // the shoot: a slightly crooked column, one square at a time. as the line climbs through it the squares draw in,
    // shrink and go out
    if (g > 0 && a < 2.5) {
      const len = (y - ty) || 0, step = s * 1.45, front = Math.min(solid(a), g);
      const n = Math.min(CELLS - count, Math.ceil(len / step));
      for (let i = 0; i < n; i++) {
        const u = (i + .5) * step / len;
        if (u > 1) break;
        const above = (u * g - front) * h / step;
        // thinning: every other one has already gone near the line
        const top = (1 - u) * len / step;
        if (above < -1.2 || (above < 1.5 && i & 1 && top >= 1.2)) continue;
        on(x, y, bx, by, tx, ty, u);
        const free = clamp(above / 4), j = Math.round((rnd(seed, i + 100) - .5) * 2.4) * s * .4;
        const k = (.22 + .3 * Math.exp(-top * .7)) * ss(-1.2, .8, above) * ss(.45, .55, a) * (1 - ss(2.2, 2.5, a)) * vis;
        cell(Q[0] + j * free, Q[1], s * (.5 + .5 * free), top < 1.2 ? HOT : SHOOT, k);
      }
    }
    if (!count) return;
    begin(place, CELL, dpr);
    gl.bindVertexArray(vao);
    // (a fresh store each plant, so it never waits on the one still being drawn)
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW, 0, count * 8);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    done();
  }

  return {
    path, stalk, seedling, grow, solid,
    free() { gl.deleteBuffer(buf); gl.deleteVertexArray(vao); },
  };
}
