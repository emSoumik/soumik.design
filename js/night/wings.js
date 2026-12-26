// night · the other butterfly: flat, thin wings with the light coming through, like a backlit specimen, whose outer
// part is breaking into cells. each kind's wings are painted once on the gpu from its own outline and veins (two
// small tiles, fore and hind, mipped so they never shimmer); a butterfly is then one cheap quad. createWings(G).
// draw(place, x, y, r, o) takes what light.lux() takes, plus o.kind ('ice') and o.dpr
import { QUAD_VS } from './shaders.js';

// wing space: the hinge at 0, x out along the span, y down (the head is -y). fore / hind: the margin (smoothed),
// cell: the two far corners of the closed cell by the root, tips: where the veins meet the margin
const KINDS = {
  ice: {
    fore: { edge: [0, -.04, .24, -.27, .53, -.52, .8, -.72, .95, -.77, .98, -.68, .87, -.47, .72, -.25, .58, -.07, .43, .05, .22, .07, .01, .04], cell: [.44, -.3, .39, -.15], tips: [.68, -.64, .91, -.76, .96, -.66, .86, -.46, .72, -.26, .58, -.08, .4, .05] },
    hind: { edge: [0, -.02, .24, 0, .47, .08, .57, .22, .52, .38, .42, .49, .43, .64, .53, .81, .47, .88, .37, .75, .29, .58, .17, .55, .07, .41, .01, .1], cell: [.29, .18, .2, .25], tips: [.46, .08, .57, .23, .51, .38, .49, .84, .29, .57, .17, .54, .08, .41] },
  },
};
// the quad, in wing units: room above for folded tips, at the sides for the loose marks
const BOX = [-1.24, -1.28, 1.24, 1.1];
const NAMES = Object.keys(KINDS), ORG = { fore: [-.05, -.85], hind: [-.05, -.15] }, SPAN = 1.12, TILE = 384;

// ---- painting a wing (once). light through a membrane: brightest mid-cell, gathering dark along veins and a
// scalloped margin, fine scale streaks out from the root, a row of pale spots. ice: an x-ray, where the veins carry the light
const BAKE_FS = `#version 300 es
precision highp float;
in vec2 v_uv; out vec4 o;
uniform vec4 u_p[64], u_s[72], u_w[18]; uniform vec2 u_tip[10], u_org;
uniform int u_np, u_ns, u_nt, u_hind;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
void main() {
vec2 p = u_org + v_uv * ${SPAN};
float d = 1e3, arc = 0., sgn = 1.;
for (int i = 0, j = u_np - 1; i < u_np; j = i, i++) {
vec2 a = u_p[i].xy, e = u_p[j].xy - a, w = p - a;
float t = clamp(dot(w, e) / dot(e, e), 0., 1.), q = length(w - e * t);
if (q < d) { d = q; arc = mix(u_p[i].z, u_p[j].z, t); }
bvec3 c = bvec3(p.y >= a.y, p.y < u_p[j].y, e.x * w.y > e.y * w.x);
if (all(c) || all(not(c))) sgn = -sgn;
}
d *= sgn;
float tip = 1e3; for (int i = 0; i < u_nt; i++) tip = min(tip, length(p - u_tip[i]));
float outer = smoothstep(.2, .45, length(p));
d += .009 * smoothstep(.01, .075, tip) * outer;
vec2 pv = p + (vec2(vn(p * 14.), vn(p * 14. + 7.)) - .5) * .012;
float vd = 1e3, vw = 1e3;
for (int i = 0; i < u_ns; i++) {
vec2 a = u_s[i].xy, e = u_s[i].zw - a, w = pv - a;
float q = length(w - e * clamp(dot(w, e) / dot(e, e), 0., 1.));
float n = q - u_w[i / 4][i % 4];
if (n < vw) { vw = n; vd = q; }
}
float r = length(p - vec2(0, u_hind == 1 ? .06 : 0.)), an = atan(p.y, p.x + .06);
float fib = vn(vec2(an * 70., r * 7.)) * .6 + vn(vec2(an * 190., r * 18.)) * .4;
float grain = vn(p * 190.);
float depth = -d;
vec3 col; float al, vein = 1. - smoothstep(-.004, .007, vw);
vec3 spotCol; float spots = 0.;
float side = u_hind == 0 ? max(smoothstep(.66, .76, p.x), smoothstep(.4, .5, -p.y) * smoothstep(.35, .6, p.x)) : smoothstep(.11, .2, p.y) * smoothstep(.08, .16, p.x);
float s1 = arc / .052;
float r1 = .0095 + .005 * h(vec2(floor(s1), 3.));
float q1 = length(vec2((fract(s1) - .5) * .052, depth - .027));
float d1 = 1. - smoothstep(r1 - .005, r1 + .003, q1);
float halo = exp(-max(vd, 0.) / .016), line = 1. - smoothstep(-.005, .005, vw);
float ribs = pow(max(vn(vec2(an * 120., r * 4.)), 0.), 3.);
float hem = exp(-abs(depth - .02) / .012);
float veil = .035 + .07 * fib * fib + .12 * ribs * smoothstep(.0, .5, r) + .16 * exp(-max(depth, 0.) / .07);
col = vec3(.24, .52, .82) * veil + vec3(.26, .56, .86) * halo * .16 + vec3(.56, .8, .98) * line * (.46 + .34 * grain) + vec3(.38, .66, .92) * hem * .4;
al = clamp(.2 + veil * .8 + halo * .25 + line * .6 + hem * .2, 0., .95);
spots = d1 * side * .8; spotCol = vec3(.7, .86, 1.);
col = mix(col, spotCol * (.8 + .3 * grain), spots); al = max(al, spots * .95);
float cov = smoothstep(-.004, .005, -d + (vn(p * 150.) - .5) * .008) * smoothstep(-.01, .03, p.x);
o = vec4(col, 1.) * cov * al;
}`;

// ---- a butterfly: two tiles folded about the body (each side its own amount, lit from the upper left), a soft body,
// antennae. only the outer cells come loose: blocks, then dots, then hollow squares, then loose marks past the margin
// (an empty cell with wing a step toward the root). grow flings the cells wide and gathers them in from the body.
// cells too fine to hold their shape hand back to the smooth wing. the first fetch comes before any early out, so the
// mip choice has all of its 2 x 2
const FS = `#version 300 es
precision highp float; precision highp int;
in vec2 v_p; out vec4 o;
uniform sampler2D u_f, u_h;
uniform float u_spill, u_px, u_dpr, u_cell, u_open, u_openH, u_lean, u_time, u_grow, u_vis, u_flare, u_seed;
uniform vec3 u_ring, u_mark, u_fur, u_lo, u_hi, u_tone;
const float TILE = ${TILE}., SPAN = ${SPAN};
vec4 h4(vec2 c, float s) { uvec3 v = uvec3(ivec3(c, s)) * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; return vec4(uvec4(v, v.x + v.y)) * (1. / 4294967296.); }
float box(vec2 p, float s) { return max(abs(p.x), abs(p.y)) - s; }
float shp(vec2 q, int k, float z) {
if (k == 0) return box(q, .47 * z);
if (k == 1) return length(q) - .36 * z;
if (k == 2) return max(box(q, .3 * z), -box(q, .3 * z - .13));
vec2 a = abs(q) / max(z, .01);
return min(max(a.x - .34, a.y - .09), max(a.y - .34, a.x - .09)) * z;
}
vec4 wing(sampler2D tex, vec2 org, vec2 w, float c, float hind, float sideId, out vec3 glow) {
vec2 uv = (w - org) / SPAN;
glow = vec3(0);
// a sharper mip than it asks for, so the veins stay fine lines on a small one
vec4 smooth_ = texture(tex, uv, -.8);
if (any(greaterThan(abs(uv - .5), vec2(.62)))) return vec4(0);
vec2 gu = abs(uv - .5);
glow = textureLod(tex, uv, 5.).rgb * smoothstep(.62, .42, max(gu.x, gu.y));
float cu = u_cell / u_px, aa = 1. / (u_px * u_dpr * max(c, .25));
float fade = smoothstep(1.6, 3.2, u_cell * u_dpr * c);
vec2 id = floor(w / cu), f = w / cu - id - .5, ctr = (id + .5) * cu;
float salt = hind * 31. + sideId * 77. + u_seed;
float far = hind > .5 ? smoothstep(.48, .9, length(ctr - vec2(0, .02))) : smoothstep(.56, 1.08, length(ctr * vec2(1, .9)) + max(ctr.y, 0.) * .5);
vec4 h = vec4(0), s = vec4(0); float loose = -1., here = 1., whole = 1.;
if (far > 0. || u_grow < 1.) {
h = h4(id, salt); s = h4(id, salt + 101. + floor(u_time * 4. + h.y * 9.));
loose = far * (1.05 + u_flare * .5) + (s.x - .5) * .16 - h.x - .09;
here = clamp((u_grow * 1.7 + .2 - length(ctr) * .55 - h.z * .8) * 4., 0., 1.);
whole = clamp((u_grow - .55 - h.z * .3) * 8., 0., 1.);
}
vec4 res = smooth_ * whole;
if (loose > 0. || whole < 1.) {
float lod = log2(cu / SPAN * TILE) - 1.;
vec4 m = textureLod(tex, (ctr - org) / SPAN, lod);
if (m.a > .08) {
float px = aa / cu;
vec2 q = f + (h.zw - .5) * (1. - whole) * .5;
float pick = fract(h.w * 7.3 + floor(s.y * 1.2) * .37) + max(far - .55, 0.) * .9;
vec3 own = m.rgb / m.a;
vec3 lum = mix(u_lo, u_hi, clamp(s.z * s.z + dot(own, vec3(.25, .4, .25)) - .12, 0., 1.));
float solid = s.w < .16 ? .5 : .94;
vec4 ink = vec4(mix(lum, own, s.w > .72 ? .85 : .2), 1.) * solid * smoothstep(.08, .5, m.a);
int k = pick < .62 ? 0 : pick < .98 ? 1 : 2;
float z = k == 1 ? .55 + .45 * s.z : 1.;
ink *= k == 0 ? 1. : k == 1 ? 1.15 : 1.25;
float shape = pick < 1.14 ? 1. - smoothstep(-px, px, shp(q, k, z * here)) : 0.;
shape *= smoothstep(0., .3, here);
res = mix(res, ink * shape, fade * (loose > 0. ? 1. : 1. - whole));
} else res = mix(res, vec4(0), fade * step(0., loose));
}
float mu = cu * 1.45; vec2 mi = floor(w / mu), mf = w / mu - mi - .5, mc = (mi + .5) * mu;
float reach = hind > .5 ? smoothstep(.45, .75, length(mc)) : smoothstep(.62, .95, length(mc));
if (reach <= 0.) return res;
vec4 mh = h4(mi, salt + 7.), ms = h4(mi, salt + 201. + floor(u_time * 3. + mh.y * 9.));
if (ms.x < (.2 + u_flare * .25) * reach) {
float ml = log2(mu / SPAN * TILE);
vec4 out_ = textureLod(tex, (mc - org) / SPAN, ml - 1.);
vec4 inw = textureLod(tex, (mc * (.86 - mh.z * .06) - org) / SPAN, ml);
if (out_.a < .2 && inw.a > .3) {
float px = aa / mu, z = .55 + .45 * mh.z;
int t = mh.w < .45 ? 3 : mh.w < .68 ? 2 : 0;
float sh = shp(mf, t, mh.w < .68 ? z : mh.w < .8 ? .4 * z : .2 * z);
float k = (1. - smoothstep(-px, px, sh)) * fade * whole * (.55 + .45 * ms.z);
vec3 mk = mh.y < .4 ? u_hi : mix(inw.rgb / inw.a, u_mark, .7);
res += vec4(mk * 1.15, .8) * k * (1. - res.a);
}
}
return res;
}
float seg(vec2 p, vec2 a, vec2 b) { vec2 e = b - a, w = p - a; return length(w - e * clamp(dot(w, e) / dot(e, e), 0., 1.)); }
void main() {
vec2 p = v_p;
float side = p.x < 0. ? -1. : 1.;
float skew = 1. + .05 * side * sin(u_seed * 2.7) + .3 * u_lean * side;
float cf = clamp(mix(.12, 1., u_open) * skew, .1, 1.), ch = clamp(mix(.12, 1., u_openH) * skew, .1, 1.);
float sf = sqrt(1. - cf * cf), sh = sqrt(1. - ch * ch);
float x = max(abs(p.x) - .02, -.03);
vec2 wf = vec2(x / cf, p.y + .04); wf.y += .36 * sf * max(wf.x, 0.);
vec2 wh = vec2(x / ch, p.y - .0); wh.y += .2 * sh * max(wh.x, 0.);
vec3 gf, gh;
float gather = mix(.8, 1., smoothstep(0., .9, u_grow)); wf *= gather; wh *= gather;
vec4 F = wing(u_f, vec2(${ORG.fore}), wf, cf, 0., side, gf);
vec4 H = wing(u_h, vec2(${ORG.hind}), wh, ch, 1., side, gh);
float litF = 1. - side * sf * .42 + sf * .1, litH = .9 - side * sh * .38;
H.rgb *= litH; F.rgb *= litF;
if (H.a > 0.) H.rgb *= 1. - .25 * smoothstep(0., .1, textureLod(u_f, (wf - vec2(0, .035) - vec2(${ORG.fore})) / SPAN, 4.).a);
vec4 c = F + H * (1. - F.a);
float aa = 1. / (u_px * u_dpr);
if (abs(p.x) < .45 && p.y > -.66 && p.y < .5) {
float body = smoothstep(.15, .5, u_grow);
float fz = .6 + .4 * sin(p.y * 83. + side) * sin(p.y * 31. + p.x * 57.);
float th = (length((p - vec2(0, -.05)) / vec2(.042, .12)) - 1.) * .042;
float hd = length(p - vec2(0, -.195)) - .037;
float ab = (length((p - vec2(0, .19)) / vec2(.028 - .012 * smoothstep(.1, .36, p.y), .19)) - 1.) * .024;
float d = min(min(th, hd), ab);
float a = (1. - smoothstep(-.012 - aa, .012 + aa, d)) * body;
float fuzz = exp(-abs(d) / .016) * fz * (side < 0. ? 1. : .4) * body;
c = vec4(vec3(.008, .01, .018) * a, a) + c * (1. - a);
c.rgb += u_fur * fuzz * .3;
vec2 q = vec2(abs(p.x), p.y), a0 = vec2(.016, -.22), a1 = vec2(.05, -.47), a3 = vec2(.19 + .012 * side * sin(u_seed), -.555), prev = a0;
float l = 1e3;
for (int i = 1; i < 7; i++) { float t = float(i) / 6., v = 1. - t; vec2 at = v * v * a0 + 2. * v * t * a1 + t * t * a3; l = min(l, seg(q, prev, at)); prev = at; }
float wr = .0032, k = (1. - smoothstep(wr - aa, wr + aa, l)) * min(1., wr / aa * 1.5);
k = max(k, 1. - smoothstep(-aa, aa, seg(q, a3, a3 + vec2(.02, -.012)) - .008)) * body;
c = vec4(u_fur * .28 * k, k * .9) + c * (1. - k * .9);
}
if (u_ring.z < 1.) c.rgb *= 1. + 1.1 * exp(-pow((length(p - u_ring.xy) - u_ring.z * 1.3) / .09, 2.)) * (1. - u_ring.z);
c.rgb *= 1. + .35 * u_flare;
vec3 spill = (gf * litF + gh * litH) * u_spill * smoothstep(.1, .8, u_grow) * (1. + u_flare);
vec2 ed = min(p - vec2(${BOX.slice(0, 2)}), vec2(${BOX.slice(2)}) - p);
float edge = smoothstep(0., .05, min(ed.x, ed.y));
o = vec4((c.rgb + spill * (1. - c.a * .6)) * u_tone, c.a) * u_vis * edge;
}`;

// ---- a butterfly taken apart into its own pixels, and put together again: one point a cell of each wing's painting, so
// at the start they stand exactly where the wings were. they are thrown out, swirl, and come home to the same cell of a
// wing somewhere else, so one can become several (or several one). up to 6 to leave from and 6 to arrive at
const GRID = 26, MANY = 6;
const SWARM_VS = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D u_f, u_h;
uniform vec2 u_view; uniform float u_wide, u_keep, u_dpr, u_t, u_dur, u_spin, u_seed, u_vis;
uniform int u_ns, u_nd;
uniform vec4 u_src[${MANY}], u_dst[${MANY}];    // x, y (css px), wing unit px, lean
uniform vec4 u_srcC[${MANY}], u_dstC[${MANY}];  // colour, how open
out vec3 v_col; out float v_a, v_px, v_half;
vec4 h4(int n, float s) { uvec3 v = uvec3(uint(n), uint(s), 7u) * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; return vec4(uvec4(v, v.x + v.y)) * (1. / 4294967296.); }
vec2 turn(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
// a cell of a wing on a butterfly, on screen: the wing shader's fold, run the other way
vec2 onWing(vec4 B, float open, vec2 w, int hind, float side) {
  float cf = clamp(mix(.12, 1., open), .1, 1.), sf = sqrt(1. - cf * cf), x = max(w.x, 0.);
  vec2 p = vec2(side * (x * cf + .02), hind == 1 ? w.y - .2 * sf * x : w.y - .04 - .36 * sf * x);
  return B.xy + turn(p, B.w) * B.z;
}
void main() {
  gl_Position = vec4(2, 2, 2, 1); gl_PointSize = 1.; v_col = vec3(0); v_a = v_px = v_half = 0.;
  int part = gl_VertexID / ${GRID * GRID}, n = gl_VertexID % ${GRID * GRID}, hind = part / 2;
  float side = part % 2 == 0 ? 1. : -1., i = float(gl_InstanceID);
  vec4 h = h4(gl_VertexID, u_seed), g = h4(gl_VertexID, u_seed + 13.);
  if (i > 0. && g.x > .45 || h4(gl_VertexID, u_seed + 29.).x > u_keep) return;
  vec2 uv = (vec2(n % ${GRID}, n / ${GRID}) + .5 + (h.xy - .5) * .5) / ${GRID}.;
  float lod = log2(${TILE}. / ${GRID}.) - 1.;
  vec4 m = hind == 1 ? textureLod(u_h, uv, lod) : textureLod(u_f, uv, lod);
  if (m.a < .16) return;
  vec2 w = (hind == 1 ? vec2(${ORG.hind}) : vec2(${ORG.fore})) + uv * ${SPAN};
  if (w.x < 0.) return;
  int s = min(int(h.z * float(u_ns)), u_ns - 1), d = min(int(h.w * float(u_nd)), u_nd - 1);
  vec4 A = u_src[s], B = u_dst[d];
  vec2 S = onWing(A, u_srcC[s].a, w, hind, side), E = onWing(B, u_dstC[d].a, w, hind, side);
  float delay = g.y * .14, u = clamp((u_t - delay - i * .05) / (u_dur - .14 - g.z * .12), 0., 1.);
  // out hard along its own wing, round, and in to its place from outside it
  vec2 out_ = normalize(S - A.xy + vec2(g.w - .5, h.x - .5) * 6. + 1e-3), in_ = E - B.xy;
  vec2 P1 = S + turn(out_, u_spin * (.5 + g.w)) * A.z * (1.6 + 2.6 * g.z) * u_wide;
  vec2 P2 = E + turn(in_ * 2.2 + normalize(A.xy - B.xy + 1e-3) * B.z * 1.2, -u_spin * (1.1 + g.w)) * u_wide;
  float e = 1. - pow(1. - u, 2.1), f = 1. - e;
  vec2 pos = f * f * f * S + 3. * f * f * e * P1 + 3. * f * e * e * P2 + e * e * e * E;
  pos.y += sin(u * 3.1416) * (g.x - .5) * A.z * .8;
  float cellA = ${SPAN} / ${GRID}. * A.z, cellB = ${SPAN} / ${GRID}. * B.z, air = sin(u * 3.1416);
  float size = max(1.6, mix(cellA, cellB, e) * 1.2) * (1. + (g.w > .86 ? 1.5 : .25) * air) * (1. - .22 * i);
  vec3 own = m.rgb / m.a;
  v_col = own * mix(u_srcC[s].rgb, u_dstC[d].rgb, e) * (1.15 + .9 * air * step(.7, h.y) + .3 * air);
  v_a = min(1., m.a * 1.7) * u_vis * (i > 0. ? (.5 - .16 * i) * step(.001, u) * step(u, .96) : 1.) * (1. - smoothstep(.9, 1., u) * .9);
  v_half = size * u_dpr * .5; v_px = gl_PointSize = min(64., ceil(v_half * 2.) + 2.);
  gl_Position = vec4(pos.x / u_view.x * 2. - 1., 1. - pos.y / u_view.y * 2., 0., 1.);
}`;
const SWARM_FS = `#version 300 es
precision highp float;
in vec3 v_col; in float v_a, v_px, v_half; out vec4 o;
void main() {
  vec2 f = abs((gl_PointCoord - .5) * v_px);
  float m = clamp(v_half + .5 - max(f.x, f.y), 0., 1.);
  if (m <= 0.) discard;
  o = vec4(v_col * v_a, v_a * .7) * m;
}`;

const LOOK = {
  ice: { mark: [.74, .88, 1], fur: [.3, .55, .75], lo: [.07, .2, .38], hi: [.4, .7, .94], spill: .024 },
};
// wing units to half-box: the tips sit about two thirds of the way out, leaving the marks their room
const SCALE = .7;

// a closed catmull-rom through the outline's points, with the length run so far in z
function outline(pts) {
  const n = pts.length / 2, at = i => [pts[(i + n) % n * 2], pts[(i + n) % n * 2 + 1]];
  const out = new Float32Array(256);
  const steps = Math.floor(64 / n);
  let k = 0, len = 0, last = at(0);
  for (let i = 0; i < n; i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      // the root stays a corner
      const q = i === 0 || i === n - 1 ? [0, 1].map(m => b[m] + (c[m] - b[m]) * t) : [0, 1].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t));
      len += Math.hypot(q[0] - last[0], q[1] - last[1]); last = q;
      out.set([q[0], q[1], len, 0], k++ * 4);
    }
  }
  return { data: out, count: k };
}
// the closed cell, then a vein from its far wall to each point of the margin, leaving radially and bending out
function veins({ cell: [ax, ay, bx, by], tips }) {
  const s = new Float32Array(288), w = new Float32Array(72);
  let k = 0;
  const curve = (p, c, q, w0, w1, n = 4) => {
    let prev = p;
    for (let i = 1; i <= n && k < 72; i++) {
      const t = i / n, u = 1 - t, at = [u * u * p[0] + 2 * u * t * c[0] + t * t * q[0], u * u * p[1] + 2 * u * t * c[1] + t * t * q[1]];
      s.set([...prev, ...at], k * 4); w[k++] = (w0 + (w1 - w0) * (i - .5) / n) * 1.35; prev = at;
    }
  };
  const root = [.02, ay < 0 ? -.02 : .05], A = [ax, ay], B = [bx, by];
  curve(root, [ax * .5, ay * .5 - .06], A, .013, .007, 3);
  curve(root, [bx * .55, by * .5 + .02], B, .012, .006, 3);
  curve(A, [(ax + bx) / 2 - .03, (ay + by) / 2], B, .005, .005, 2);
  const n = tips.length / 2;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), from = [ax + (bx - ax) * u - Math.sin(u * Math.PI) * .025, ay + (by - ay) * u];
    const to = [tips[i * 2], tips[i * 2 + 1]], len = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const rl = Math.hypot(...from) || 1, c = [from[0] + from[0] / rl * len * .5, from[1] + from[1] / rl * len * .5];
    curve(from, c, to, .0085, .0035);
  }
  curve(root, [bx * .4, by + .08], [tips[n * 2 - 2] * .55, tips[n * 2 - 1] + .0], .007, .003, 3);
  return { s, w, count: k };
}

export function createWings(G) {
  const gl = G.gl, tiles = {}, M = new Float32Array(4);
  // built with the night (gl.js settles them), checked on the first use
  const P = G.program(QUAD_VS, FS, { ways: [['half', 'over']] }), bake = G.program(G.FS_VS, BAKE_FS, { ways: [['byte', 0]] });
  const SW = G.program(SWARM_VS, SWARM_FS, { ways: [['half', 'over']] }), vao = gl.createVertexArray(), locs = {};
  const A = [0, 1, 2, 3].map(() => new Float32Array(MANY * 4));
  const at = n => locs[n] ??= gl.getUniformLocation(SW.p, n);
  SW.m2 = () => SW;
  let ok = null, mLoc = null;

  function paint(name, part, bk) {
    const tex = gl.createTexture(), fb = gl.createFramebuffer(), K = KINDS[name][part];
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, Math.log2(TILE) | 0, gl.SRGB8_ALPHA8, TILE, TILE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.viewport(0, 0, TILE, TILE);
    const E = outline(K.edge), V = veins(K), loc = n => gl.getUniformLocation(bk.p, n);
    bk.use().i('u_np', E.count).i('u_ns', V.count).i('u_nt', K.tips.length / 2).i('u_hind', part === 'hind' ? 1 : 0).f('u_org', ...ORG[part]);
    gl.uniform4fv(loc('u_p'), E.data); gl.uniform4fv(loc('u_s'), V.s); gl.uniform4fv(loc('u_w'), V.w); gl.uniform2fv(loc('u_tip'), K.tips);
    G.fullscreen();
    gl.deleteFramebuffer(fb);
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.generateMipmap(gl.TEXTURE_2D);
    return tex;
  }
  // may run in the middle of a scene pass, so it leaves the state as it found it
  function tile(name) {
    if (tiles[name]) return tiles[name];
    const fb = gl.getParameter(gl.FRAMEBUFFER_BINDING), vp = gl.getParameter(gl.VIEWPORT), vao = gl.getParameter(gl.VERTEX_ARRAY_BINDING), blend = gl.isEnabled(gl.BLEND);
    gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE0);
    const t = tiles[name] = [paint(name, 'fore', bake), paint(name, 'hind', bake)];
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(...vp); gl.bindVertexArray(vao); if (blend) gl.enable(gl.BLEND);
    return t;
  }
  function ready() {
    if (ok === null) {
      try {
                P.check(); bake.check(); mLoc = gl.getUniformLocation(P.p, 'u_m');
        P.m2 = (n, m) => { gl.uniformMatrix2fv(mLoc, false, m); return P; };
        ok = true;
      } catch (e) { console.warn(e.message); ok = false; }
    }
    return ok;
  }

  return {
    kinds: NAMES,
    // paint a kind's tiles ahead of its first flight (all of them without a name)
    prepare(name) { if (ready()) (name ? [name] : NAMES).forEach(tile); },
    draw(place, x, y, r, o) {
      const vis = Math.min(1, o.k / 1.4), grow = o.grow ?? 1;
      if (vis <= .001 || grow <= .001 || !ready()) return;
      const name = KINDS[o.kind] ? o.kind : NAMES[0], T = tile(name), look = LOOK[name];
      const c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0), e = r * SCALE;
      M[0] = c * e; M[1] = s * e; M[2] = -s * e; M[3] = c * e;
      place(P.use(), x, y, M, BOX);
      const ring = o.ring || [0, 0, 1];
      P.tex('u_f', 0, T[0]).tex('u_h', 1, T[1]).f('u_px', e).f('u_dpr', o.dpr || 1).f('u_cell', Math.max(r * .042, 4 / (o.dpr || 1)))
        .f('u_open', o.open).f('u_openH', o.openH ?? o.open).f('u_lean', o.lean || 0).f('u_time', o.time).f('u_seed', Math.floor(o.seed * 7) % 997)
        .f('u_grow', grow).f('u_vis', vis).f('u_flare', Math.min(1, o.flare || 0)).f('u_ring', ring[0] / SCALE, ring[1] / SCALE, ring[2])
        .f('u_mark', ...look.mark).f('u_lo', ...look.lo).f('u_hi', ...look.hi).f('u_spill', look.spill).f('u_fur', ...look.fur).f('u_tone', ...(o.tone || [1, 1, 1]));
      G.quad();
    },
    // src, dst: [{ x, y, r, rot, open, tone }]; t: seconds since they broke; dur: seconds to be home
    swarm(place, { src, dst, t, dur, seed = 0, dpr = 1, vis = 1, spin = 1, wide = 1, keep = 1 }) {
      if (vis <= .001 || !src.length || !dst.length || !ready()) return;
      const T = tile(NAMES[0]);
      const fill = (list, pos, col) => list.slice(0, MANY).forEach((b, i) => { pos.set([b.x, b.y, b.r * SCALE, b.rot || 0], i * 4); col.set([...(b.tone || [1, 1, 1]), b.open ?? 1], i * 4); });
      fill(src, A[0], A[1]); fill(dst, A[2], A[3]);
      place(SW.use(), 0, 0, A[0], [0, 0, 1, 1]);
      SW.tex('u_f', 0, T[0]).tex('u_h', 1, T[1]).f('u_dpr', dpr).f('u_t', t).f('u_dur', dur).f('u_spin', spin).f('u_seed', Math.floor(seed) % 997).f('u_vis', vis).f('u_wide', wide).f('u_keep', keep);
      gl.uniform1i(at('u_ns'), Math.min(MANY, src.length)); gl.uniform1i(at('u_nd'), Math.min(MANY, dst.length));
      gl.uniform4fv(at('u_src[0]'), A[0]); gl.uniform4fv(at('u_srcC[0]'), A[1]); gl.uniform4fv(at('u_dst[0]'), A[2]); gl.uniform4fv(at('u_dstC[0]'), A[3]);
      gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.POINTS, 0, GRID * GRID * 4, 3); gl.bindVertexArray(null);
      gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
    },
    free() { Object.values(tiles).flat().forEach(t => gl.deleteTexture(t)); for (const k in tiles) delete tiles[k]; },
  };
}
