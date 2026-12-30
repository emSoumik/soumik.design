import { clamp } from './core.js';

const CL = new Float32Array(12);
export function skyUniforms(prog, c) {
  const { T, pick, num, X } = c;
  CL.fill(0);
  (X.clear || []).slice(0, 2).forEach((g, i) => { CL.set([g.ax, g.ay, g.bx, g.by], i * 4); CL[8 + i * 2] = g.r || 0; CL[9 + i * 2] = clamp(g.k ?? 1); });
  prog.f('u_clrA', CL[0], CL[1], CL[2], CL[3]).f('u_clrB', CL[4], CL[5], CL[6], CL[7]).f('u_clrK', CL[8], CL[9], CL[10], CL[11]);
  prog.f('u_hush', X.hush || 0).f('u_star', ...(X.star || [0, 0, 0]));
  for (const k of ['pk3', 'pk2', 'flank', 'hill', 'mead', 'house', 'roof', 'win', 'water', 'mistC', 'bridge', 'wf', 'roseC']) prog.f('u_' + k, ...pick(k, T));
  prog.f('u_band', ...pick('band', T)).f('u_rng', ...pick('rng', T)).f('u_cRim', ...pick('cRim', T)).f('u_gTip', ...pick('gTip', T))
    .f('u_mob', X.mobile ? 1 : 0).f('u_rose', num('rose', T)).f('u_lake', num('lake', T)).f('u_high', num('high', T)).f('u_heap', num('heap', T)).f('u_wisp', num('wisp', T));
}

export const K = [0, .18, .36, .52, .66, .8, 1];
export const TAB = {
  top: ['#ffffff', '#e3eaf0', '#e2e2e2', '#5f7cc8', '#172e88', '#0e1b58', '#05204a'],
  mid: ['#ffffff', '#f5f1e8', '#f6dcbc', '#e7b2b4', '#5a62b6', '#24337a', '#24507e'],
  hor: ['#ffffff', '#fde5c6', '#ffcb8c', '#ffb486', '#f09a86', '#5d5a98', '#5c7398'],
  band: ['#ffffff', '#ffe6bc', '#ffc27a', '#ff9d58', '#ff8a52', '#9a6a9a', '#22335f'],
  glow: ['#fff3d6', '#ffe2a8', '#ffcf86', '#ff9a5c', '#ec7c62', '#6f5a92', '#2a3570'],
  rng: ['#ffffff', '#f4dcc0', '#e2bc98', '#a7849f', '#5d5f9e', '#2e3f78', '#1c2a57'],
  far: ['#ffffff', '#f3dcc0', '#e0b690', '#9c7396', '#474a88', '#1e2b60', '#111d46'],
  near: ['#ffffff', '#ecd3b0', '#cc9c74', '#6a4f74', '#2b3164', '#131c48', '#0a1332'],
  fA: ['#ffffff', '#c3c084', '#aba25c', '#6c4a52', '#2e3048', '#132040', '#0b1a24'],
  fB: ['#ffffff', '#8f8e4e', '#726c38', '#4b333c', '#1c2030', '#0b1428', '#040b10'],
  cLit: ['#ffffff', '#fffaf0', '#fff6e4', '#fff2de', '#ffd6b0', '#a8b8e4', '#cfe0f6'],
  cDark: ['#ffffff', '#f3e6da', '#ecd2bb', '#c098b4', '#7c6eaa', '#43528c', '#3f5a8e'],
  cRim: ['#ffffff', '#fffbe8', '#fff3c4', '#ffd98a', '#ffc070', '#d6c4e6', '#eef3ff'],
  gBase: ['#4c5a2c', '#4c5a2c', '#464a22', '#3a2c2a', '#1c2226', '#0b1829', '#041014'],
  gTip: ['#a8b56c', '#a8b56c', '#a2a85a', '#a06a4c', '#585a5c', '#244058', '#245840'],
  gTrans: ['#f4f0b0', '#f4f0b0', '#ffe08a', '#ff9a5c', '#b8687c', '#2a2a50', '#000000'],
  gSeed: ['#e6dcae', '#e6dcae', '#f2cf86', '#e7a27a', '#7b6f98', '#3e5677', '#33586a'],
  fall: ['#ffffff', '#fff3e2', '#ffe2b8', '#efb6a8', '#a19cc6', '#6f78ad', '#5a65a0'],
  pk3: ['#ffffff', '#e4d7cf', '#e2c6b0', '#b892a8', '#6a6fa8', '#40568a', '#1c4c7c'],
  pk2: ['#ffffff', '#cfc4b6', '#cfac92', '#9d7a98', '#525a96', '#2e4174', '#0b3962'],
  flank: ['#ffffff', '#5c6c4c', '#5e5a40', '#4e425a', '#1e2848', '#0e1c30', '#04182c'],
  hill: ['#ffffff', '#6e8250', '#6c6a3e', '#544e4c', '#232e3c', '#13242c', '#072439'],
  mead: ['#ffffff', '#8aa05c', '#868446', '#6a6450', '#2e3840', '#1f2e32', '#0c2c41'],
  house: ['#ffffff', '#ece4d4', '#e8d6bc', '#bea8a0', '#7c7e98', '#68728a', '#34496a'],
  win: ['#ffd28a', '#ffd28a', '#ffcf80', '#ffc472', '#ffbb62', '#ffb458', '#ffb050'],
  water: ['#ffffff', '#d9dccc', '#dcc6a4', '#d9a8a4', '#6c6ca4', '#2c3a68', '#1a3450'],
  mistC: ['#ffffff', '#fff2dc', '#ffe2bc', '#f2c2b4', '#b0aed6', '#7d8ec0', '#6a90b2'],
  roof: ['#ffffff', '#5e4038', '#56382f', '#3a2730', '#1e1c2a', '#121726', '#101c2c'],
  bridge: ['#ffffff', '#6a5848', '#5a4638', '#3e2f3c', '#1a1a30', '#0b1020', '#060a14'],
  wf: ['#fffaf0', '#fffaf0', '#fff2dc', '#f6dccc', '#c8c4dc', '#9ea8c8', '#a4b0cc'],
  roseC: ['#ff9fb4', '#ff9fb4', '#ff9fb4', '#ff9fb4', '#f39ab4', '#e48cac', '#e8a8b0'],
};
export const NUM = {
  glowK: [0, .3, .7, .95, .6, .16, 0], cloudA: [0, .22, .6, .9, .88, .84, .82], transK: [0, .16, .38, .85, .3, 0, 0],
  fogK: [0, .7, .55, .45, .35, .3, .32], mist: [0, .2, .3, .45, .7, .6, .45], wind: [.6, .7, .8, .9, .9, .9, 1],
  high: [0, .1, .55, .9, .85, .7, .62], heap: [0, 0, 0, .1, .4, .75, .85],
  rose: [0, 0, 0, .15, .8, .75, .9], lake: [0, .1, .2, .3, .55, .7, .6],
  wisp: [0, 0, .15, .5, .9, .8, 1],
};
export function key(T) { let i = 0; while (i < K.length - 2 && T > K[i + 1]) i++; const f = clamp((T - K[i]) / (K[i + 1] - K[i])); return [i, f * f * (3 - 2 * f)]; }

export function curve(pts) {
  const n = pts.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  return x => {
    let i = 0; while (i < n - 2 && x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = clamp((x - pts[i][0]) / h), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}
export const SUNY = curve([[0, -.1], [.18, .1], [.31, .2], [.43, .3], [.52, .385], [.6, .46], [.68, .545], [1, .8]]);
export const SUNX = curve([[0, .21], [.18, .2], [.52, .175], [.7, .16], [1, .145]]);

let MOB = 0;
export const setGO = v => { MOB = v ? 1 : 0; }, go = () => 0;
const L0 = { Lt: .345, Lb: .592, Lw: .43, Rt: .385, Rb: .596, Rw: .4, L2t: .405, L2b: .566, L2w: .53, L2o: .06, R2t: .33, R2b: .566, R2w: .5,
  A: .556, B: .566, C: .552, VF: .578, HLt: .548, HLw: .2, HRt: .54, HRw: .22, D: .598, Wl: .652, S0: .668, S1: .118, PS: .2, PO: 0 };
const L1 = { Lt: .372, Lb: .512, Lw: .5, Rt: .392, Rb: .515, Rw: .46, L2t: .41, L2b: .494, L2w: .6, L2o: .05, R2t: .36, R2b: .494, R2w: .58,
  A: .49, B: .497, C: .487, VF: .502, HLt: .478, HLw: .26, HRt: .474, HRw: .28, D: .522, Wl: .556, S0: .576, S1: 0, PS: .33, PO: -.03 };
export const LAY = () => MOB ? L1 : L0;
const fallK = 1.7, ez = u => 1 - Math.pow(1 - clamp(u), fallK), st = (a, b, v) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const side = (u, t, b) => u >= 1 ? 9 : t + (b - t) * ez(u);
export const flankL = n => { const L = LAY(); return side(n / L.Lw, L.Lt, L.Lb); };
export const flankR = n => { const L = LAY(); return side((1 - n) / L.Rw, L.Rt, L.Rb); };
const ridgeL = n => { const L = LAY(); return side(Math.max(n - L.L2o, 0) / L.L2w, L.L2t, L.L2b); };
const ridgeR = n => { const L = LAY(); return side((1 - n) / L.R2w, L.R2t, L.R2b); };
export const R1 = n => Math.min(flankL(n), flankR(n), ridgeL(n), ridgeR(n), LAY().A - .1);
export const TRK = (n, H) => LAY().D * H;
export const BU = H => H * (MOB ? .0105 : .0125);
export const FT = n => { const L = LAY(); return L.S0 + L.S1 * st(.1, .72, n) + (MOB ? .004 * Math.sin(n * 7 + .4) : .006 * Math.sin(n * 9.3 + 1)); };
const g = v => (Number.isInteger(v) ? v.toFixed(1) : String(v));
const M = k => `mix(${g(L0[k])}, ${g(L1[k])}, u_mob)`;

export const LINES = `
uniform float u_go, u_mob;
float sq(float x) { return x * x; }
float pk(float x) { return pow(1. - abs(2. * fract(x) - 1.), 1.3); }
float ez(float u) { return 1. - pow(1. - clamp(u, 0., 1.), ${g(1.7)}); }
float band(float y, float a, float b) { return smoothstep(a - .5, a + .5, y) * (1. - smoothstep(b - .5, b + .5, y)); }
float side(float u, float t, float b) { return u >= 1. ? b + sq(u - 1.) * 4. + (u - 1.) * .3 : mix(t, b, ez(u)); }
float flankL(float n) { return side(n / ${M('Lw')}, ${M('Lt')}, ${M('Lb')}); }
float flankR(float n) { return side((1. - n) / ${M('Rw')}, ${M('Rt')}, ${M('Rb')}); }
float ridgeL(float n) { return side(max(n - ${M('L2o')}, 0.) / ${M('L2w')}, ${M('L2t')}, ${M('L2b')}); }
float ridgeR(float n) { return side((1. - n) / ${M('R2w')}, ${M('R2t')}, ${M('R2b')}); }
float hillL(float n) { return side(n / ${M('HLw')}, ${M('HLt')}, ${M('Wl')} + .004); }
float hillR(float n) { return side((1. - n) / ${M('HRw')}, ${M('HRt')}, ${M('Wl')} + .004); }
float vn(vec2 p);
float rd(float x, float s) { float r = 1. - abs(vn(vec2(x, s)) * 2. - 1.); return r * r; }
float jag(float q, float s) { return .022 * rd(q * 7., s) + .009 * rd(q * 17., s + 1.) + .004 * rd(q * 39., s + 2.) + .0018 * rd(q * 90., s + 3.); }
float farA(float q) { return ${M('A')} - .062 * pow(pk(q * 2.7 + .2), 1.6) - jag(q, 1.); }
float farB(float q) { return ${M('B')} - .03 * pk(q * 3.9 + .7) - jag(q * 1.2, 5.) * .8; }
float farC(float q) { return ${M('C')} - .052 * pow(pk(q * 2.2 + .45), 1.5) - jag(q * .9, 9.) * .9; }
float valleyF() { return ${M('VF')}; }
float waterY() { return ${M('Wl')}; }
float deckY() { return ${M('D')}; }
float spanW() { return ${M('PS')}; }
float spanO() { return ${M('PO')}; }
float fieldTop(float n) { return ${M('S0')} + ${M('S1')} * smoothstep(.1, .72, n) + mix(.006 * sin(n * 9.3 + 1.), .004 * sin(n * 7. + .4), u_mob); }
float trk(float n, float H) { return ${M('D')} * H; }`;

export const NOISE = `
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }`;

const NOISE_Q = `
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p) {
  float s = 0., a = .5; int oct = u_qual < .5 ? 2 : 5;
  for (int i = 0; i < 5; i++) { if (i >= oct) break; s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; }
  return s / (oct == 2 ? .75 : .96875);
}`;

export const STITCH = `
uniform float u_cell;
float stOn(vec2 c) {
  vec2 q = (c + .5) * u_cell * 4. / u_view.y;
  float d = 1. - smoothstep(.04, 1.02, q.y), n = vn(q * vec2(2.2, 4.5) + 3.) * .65 + vn(q * vec2(5.5, 9.) + 11.) * .35;
  return .45 * clamp(d * .8 + n * .2, 0., 1.) + .06 * h21(c + 7.3);
}
vec4 stCell(vec2 p, float dev) {
  float C = u_cell; vec2 c4 = floor(p / (C * 4.));
  float t4 = stOn(c4);
  if (dev < t4) return vec4(-1., -1., t4, t4);
  vec2 c2 = floor(p / (C * 2.)), c1 = floor(p / C);
  float t2 = t4 + .05 + .045 * h21(c2 + 1.3), t1 = t2 + .05 + .045 * h21(c1 + 2.7), t0 = t1 + .04 + .045 * h21(c1 + 5.1);
  if (dev < t2) return vec4((c4 + .5) * C * 4., t4, t4);
  if (dev < t1) return vec4((c2 + .5) * C * 2., t2, t4);
  if (dev < t0) return vec4((c1 + .5) * C, t1, t4);
  return vec4(p, t0, t4);
}`;

export const STITCH_FS = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D u_src; uniform vec2 u_view, u_size; uniform float u_dev, u_fw; uniform vec3 u_paper;
${NOISE}
${STITCH}
void main() {
  vec2 p = vec2(gl_FragCoord.x, u_size.y - gl_FragCoord.y) * u_view / u_size;
  vec4 s = stCell(p, u_dev);
  if (s.x < 0.) { o = vec4(u_paper, 1.); return; }
  vec3 c = texelFetch(u_src, ivec2(clamp(vec2(s.x, u_view.y - s.y) * u_size / u_view, vec2(0), u_size - 1.)), 0).rgb;
  float r = mix(.2, 1., smoothstep(0., 1., (u_dev - s.w) / max(1. - s.w, .2)));
  c = u_paper * pow(clamp(c / u_paper, vec3(.003), vec3(1.)), vec3(r));
  float l = dot(c, vec3(.3, .55, .15));
  c = clamp(l + (c - l) * (1. + 1.3 * (1. - r)), 0., 1.);
  c = mix(c, vec3(1., .953, .761), step(u_dev - s.z, u_fw) * (s.z == s.w ? 1. : .35));
  o = vec4(c, 1.);
}`;

export const REVEAL = `
uniform float u_stitch;
uniform vec2 u_wipe; uniform vec3 u_wipeAt;
${STITCH}
float revealAt(vec2 p) {
  if (u_dev >= 1.) return 1.;
  if (u_stitch > .5) return stOn(floor(p / (u_cell * 4.))) <= u_dev ? 1. : 0.;
  if (u_wipe.x > 3.5 && u_wipe.x < 4.5) return clamp(sqrt(u_dev) * (1. + u_wipe.y) - length(p - u_wipeAt.xy) * u_wipeAt.z * u_wipe.y, 0., 1.);
  if (u_wipe.x > .5) {
    float g = u_wipe.x > 4.5 ? clamp(abs(p.y / u_view.y - .55) / .55, 0., 1.) : u_wipe.x < 1.5 ? 0. : u_wipe.x < 2.5 ? p.y / u_view.y : 1. - p.y / u_view.y;
    return clamp(u_dev * (1. + u_wipe.y) - g * u_wipe.y, 0., 1.);
  }
  float H = u_view.y, d = 1. - smoothstep(H * .25, H * 1.02, p.y);
  vec2 q = p / H;
  float n = vn(q * vec2(2.4, 5.) + vec2(u_ft * .018, 0.)) * .62 + vn(q * vec2(6.5, 13.) + vec2(-u_ft * .03, 4.)) * .38;
  return clamp(u_dev * 2.25 - .85 * d - .4 * n, 0., 1.);
}
vec3 develop(vec3 c, vec2 p) {
  if (u_stitch > .5) return c;
  float r = revealAt(p);
  if (r >= 1.) return c;
  r = r * r * (3. - 2. * r);
  return u_paper * pow(clamp(c / u_paper, vec3(.003), vec3(1.)), vec3(r));
}`;

const BRIDGE_FN = `
vec3 bridge(vec2 p, float B) {
  float H = u_view.y, Wv = u_view.x, yD = deckY() * H, yW = waterY() * H, PS = spanW() * Wv, PO = spanO() * Wv;
  if (p.y < yD - 2.4 * B || p.y > yW + B) return vec3(0);
  float k = (p.x - PO) / PS, u = fract(k), dx = min(u, 1. - u) * PS;
  float deck = band(p.y, yD - .3 * B, yD + .45 * B) + band(p.y, yD - .66 * B, yD - .58 * B) * .8;
  float a0 = yW - .2 * B, a1 = yD + .55 * B, e = .004;
  float ay = a0 - (a0 - a1) * pow(max(1. - sq(2. * u - 1.), 0.), .55);
  float ay2 = a0 - (a0 - a1) * pow(max(1. - sq(2. * (u + e) - 1.), 0.), .55), sl = (ay2 - ay) / (e * PS);
  float rib = 1. - smoothstep(.28 * B - .5, .28 * B + .5, abs(p.y - ay) / sqrt(1. + sl * sl));
  float sd = abs(fract(u * 16.) - .5) * PS / 16.;
  float strut = (1. - smoothstep(.07 * B, .07 * B + .7, sd)) * step(yD, p.y) * step(p.y, ay) * .9;
  float hw = .42 * B + (p.y - yD) / max(yW - yD, 1.) * .2 * B;
  float pier = (1. - smoothstep(hw - .5, hw + .5, dx)) * step(yD, p.y) * step(p.y, yW + .3 * B);
  float tuft = (1. - smoothstep(.8, 1., length(vec2(dx / (1.9 * B), (p.y - yW - .1 * B) / (.8 * B))))) * step(yW - B, p.y) * step(p.y, yW + .25 * B);
  tuft *= .8 + .2 * step(.45, vn(p * vec2(.9, .25)));
  float pcx = p.x - (floor(k) + .5) * PS - PO, pc = abs(pcx);
  float pole = (1. - smoothstep(.07 * B, .07 * B + .6, pc)) * band(p.y, yD - 2.2 * B, yD - .3 * B);
  float arm = band(p.y, yD - 2.06 * B, yD - 1.96 * B) * step(-.1 * B, pcx) * step(pcx, .8 * B);
  float wire = band(p.y, yD - 1.8 * B, yD - 1.8 * B + .9) * .5;
  float cov = clamp(max(max(deck, rib), max(max(strut, pier), max(pole, max(arm, wire)))), 0., 1.);
  return vec3(cov, tuft, band(p.y, yD - .66 * B, yD - .66 * B + 1.) + band(p.y, yD - .3 * B, yD - .3 * B + 1.));
}`;

// cached static layer: mountains (front-to-back culled), viaduct (no train), far meadow strokes + wildflowers
export const LAND_FS = `#version 300 es
precision highp float;
in vec2 v_uv; out vec4 o;
uniform vec2 u_view;
uniform vec3 u_hor, u_glow, u_fA, u_fB, u_rim, u_gTip, u_pk3, u_pk2, u_flank, u_hill, u_mead, u_house, u_roof, u_win, u_mistC, u_bridge, u_wf, u_sunCol, u_sunCore, u_sun, u_moon;
uniform float u_glowK, u_sunA, u_rimK, u_lw, u_lit, u_lake, u_sunRim;
${NOISE}
${LINES}
float sdBox(vec2 q, vec2 a, vec2 b) { vec2 d = max(a - q, q - b); return max(d.x, d.y); }
float canopy(vec2 p, float cs, float seed) {
  vec2 gi = floor(p / cs); float v = 0.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 cc = gi + vec2(i, j);
    float h = h21(cc + seed), h2 = h21(cc + seed + 3.3);
    vec2 d = (p - (cc + .5 + .8 * (vec2(h, h2) - .5)) * cs) / (cs * (.6 + .3 * h2));
    d.y *= 1.15;
    float q = 1. - dot(d, d);
    if (q > 0.) v = max(v, sqrt(q) * (.72 + .28 * clamp(-d.y, -1., 1.)) * (.7 + .3 * h));
  }
  return v;
}
float spires(float x, float w, float seed) {
  float i = floor(x / w), best = 0.;
  for (int j = -1; j <= 1; j++) {
    float c = i + float(j), h = h21(vec2(c, seed)), h2 = h21(vec2(seed, c + 4.1));
    float cx = (c + .5 + (h - .5) * .7) * w, hh = w * (.5 + 1.7 * h2 * h2), hw = w * (.5 + .35 * h);
    best = max(best, hh * (1. - abs(x - cx) / hw));
  }
  return best;
}
float tn3(vec2 p, float S, float seed) { return vn(p / (S * 1.3) + seed * 5.) * .55 + vn(p / (S * .5) + seed * 7.) * .3 + vn(p / (S * .2) + seed) * .15; }
vec2 woods(vec2 p, float S, float seed, float k, float px) {
  if (k < .02) return vec2(0);
  float t0 = .8 - .36 * clamp(k, 0., 1.4), w = .015 + px / S * .06;
  float m = smoothstep(t0 - w, t0 + w, tn3(p, S, seed));
  if (m <= 0.) return vec2(0);
  float mu = smoothstep(t0 - w, t0 + w, tn3(p - vec2(0., S * .35), S, seed));
  return vec2(m, m * (1. - mu));
}
struct Hs { float wall, side, roof, pale, win, on, glow, base; };
Hs chalets(vec2 p, float sz, float dens, float seed, float T, float lit, float px) {
  Hs o = Hs(0., 0., 0., 0., 0., 0., 0., -1e9);
  if (dens < .02) return o;
  float RH = sz * 2.3, CW = sz * 4.4, r0 = floor((p.y - p.x * T) / RH);
  for (int k = 1; k >= -1; k--) {
    float r = r0 + float(k), off = h21(vec2(r, seed)) * CW, c = floor((p.x + off) / CW);
    vec2 id = vec2(c, r);
    float h = h21(id + seed), h2 = h21(id + seed + 2.7), h3 = h21(id.yx + seed + 5.1), h4 = h21(id + seed + 8.3);
    if (h > dens) continue;
    float w = CW * (.38 + .42 * h2), cx = (c + .5 + (h3 - .5) * (.85 - w / CW)) * CW - off, by = (r + .85) * RH + T * cx;
    vec2 q = vec2(p.x - cx, by - p.y);
    float hw = sz * (.62 + .4 * h3), flip = h4 > .5 ? 1. : -1., sw = w * .22, ov = sz * .2, rt = sz * (.2 + .1 * h2);
    float rr = h4 < .3 ? 0. : sz * (.12 + .3 * fract(h4 * 7.));
    q.x *= flip;
    float x0 = -w * .5, x1 = w * .5 - sw;
    float dark = step(.66, fract(h * 17.3)), lw0 = x0 + (x1 - x0) * (.25 + .5 * h2);
    vec2 dh = q - vec2(lw0, hw * .5);
    o.glow += (1. - dark) * step(h21(id * 1.7 + vec2(1., seed)), lit * 1.15 - .1) * lit * exp(-dot(dh, dh) / (sz * sz * 1.6)) * .22;
    if (q.y < -sz * .2 || q.y > hw + rt + rr + sz * .2 || abs(q.x) > w * .5 + ov + sz * .2) continue;
    float xm = (x0 + x1 + sw) * .5, tri = rr * (1. - abs(q.x - xm) / (w * .5 + ov));
    float dF = sdBox(q, vec2(x0, 0.), vec2(x1, hw)), dS = sdBox(q, vec2(x1, 0.), vec2(x1 + sw, hw));
    float dR = max(sdBox(q, vec2(x0 - ov, -1e3), vec2(x1 + sw + ov, 1e3)), max(hw - sz * .04 + tri * .7 - q.y, q.y - (hw + rt + tri)));
    float aF = clamp(.5 - dF / px, 0., 1.), aS = clamp(.5 - dS / px, 0., 1.), aR = clamp(.5 - dR / px, 0., 1.);
    if (max(max(aF, aS), aR) <= 0.) continue;
    o.wall = max(aF, aS); o.side = aS; o.roof = aR; o.pale = step(.6, h2); o.base = by;
    float nw = clamp(floor((x1 - x0) / (sz * .95)), 1., 4.), sp = (x1 - x0) / nw, wi = clamp(floor((q.x - x0) / sp), 0., nw - 1.);
    float wc = x0 + (wi + .5) * sp, ww = sp * (.2 + .18 * h3), wy = hw * .36, wh = hw * .24;
    float dW = sdBox(q, vec2(wc - ww * .5, wy), vec2(wc + ww * .5, wy + wh));
    o.win = clamp(.5 - dW / (px * .8), 0., 1.) * aF * (1. - aR);
    o.on = step(h21(id * 1.7 + vec2(wi, seed)), lit * 1.15 - .1) * (1. - dark);
    vec2 dg = q - vec2(wc, wy + wh * .5);
    o.glow += o.on * lit * exp(-dot(dg, dg) / (sz * sz * .25)) * .6;
    return o;
  }
  return o;
}
vec3 lamps(vec2 p, float sz, float seed, float T, float k, float px) {
  float RH = sz * 2.3, LW = sz * 3.1, r0 = floor((p.y - p.x * T) / RH);
  vec3 acc = vec3(0);
  for (int j = 0; j <= 1; j++) {
    float r = r0 + float(j);
    if (h21(vec2(r, seed + 7.)) > .7) continue;
    float off = h21(vec2(seed, r)) * LW, c = floor((p.x + off) / LW);
    vec2 id = vec2(c, r);
    float h = h21(id + seed + 11.), h2 = h21(id + seed + 13.);
    if (h > k) continue;
    float lx = (c + .5 + (h2 - .5) * .6) * LW - off, ly = (r + 1.) * RH + T * lx - sz * .1;
    vec2 d = p - vec2(lx, ly); float dd = dot(d, d);
    vec3 lc = fract(h2 * 9.1) < .3 ? vec3(.86, .92, 1.) : u_win;
    acc += lc * (exp(-dd / (px * px * .9 + .35)) * 1.3 + exp(-dd / (sz * sz * .3)) * .2 + exp(-dd / (sz * sz * 2.2)) * .05);
  }
  return acc;
}
float crest(float x, float y0b, float seed, float S, float R, float det, float px) {
  return y0b + (vn(vec2(x / (S * 60.), seed + 2.)) - .5) * S * 7. * R + (vn(vec2(x / (S * 14.), seed)) - .5) * S * 2. * R
    - spires(x, max(S * mix(.22, .3, det), px * 1.3), seed) * (.6 + .4 * vn(vec2(x / (S * 8.), seed + 4.)));
}
vec4 layer(vec2 p, float px, float y0b, float seed, vec3 top, vec3 low, float S, float R, float vill, float fz, float lk, float sd, float fog, float lf, float det) {
  float H = u_view.y, yW = waterY() * H;
  if (p.y < y0b - S * 6. * R - S * 2. - 4.) return vec4(0);
  float y0 = crest(p.x, y0b, seed, S, R, det, px);
  float a = smoothstep(y0 - px * .7, y0 + px * .7, p.y);
  if (a <= 0.) return vec4(0);
  float dep = max(p.y - y0, 0.), u = clamp(dep / max(yW - y0, 1.), 0., 1.);
  vec3 lc = mix(u_glow, u_rim, u_lw);
  float T = .3 * sd;
  float ry = p.y - p.x * T + (vn(vec2(p.x / (S * 26.), seed + 8.)) - .5) * S * 3.;
  float edge = u + (vn(vec2(p.x / (S * 7.), ry / (S * 9.)) + seed * 3.) - .5) * .45 + (vn(vec2(p.x / (S * 2.5), ry / (S * 2.)) + seed) - .5) * .12;
  float pch = vn(p / (S * 7.) + seed * 1.3) * .6 + vn(p / (S * 2.6) + seed + 6.) * .4;
  float cv = det > 0. && edge < fz + .12 ? canopy(p, max(S * .42, px * 2.2), seed) : .5 + (vn(p / max(S * .5, px * 2.) + seed) - .5) * .5;
  float fo = det > 0. ? smoothstep(-.04, .03, fz - edge + (cv - .45) * .09) : 1. - smoothstep(fz - .04, fz + .04, edge);
  vec3 forest = mix(top, low, smoothstep(.25, .95, u)) * (.62 + .55 * cv) * (.86 + .28 * pch);
  forest += lc * lk * lf * cv * cv * .035;
  float fld = vn(vec2(p.x / (S * 9.), ry / (S * 2.3)) + seed * 2.), terr = fract(ry / (S * 2.3));
  vec3 mead = u_mead * (.82 + .3 * fld) * (.9 + .2 * pch) * (.94 + .12 * smoothstep(.1, .5, terr));
  mead += lc * lk * lf * .03;
  vec3 col = mix(mead, forest, fo);
  vec2 fd = normalize(vec2(.55 * sd, 1.)), fp = vec2(fd.y, -fd.x);
  float ac = dot(p, fp) / (S * 9.), al = dot(p, fd) / (S * 40.);
  float r1 = vn(vec2(ac, al) + seed * 4.) * .7 + vn(vec2(ac * 2.3, al * 1.7) + seed) * .3;
  float r2 = vn(vec2(ac + .18, al) + seed * 4.) * .7 + vn(vec2(ac * 2.3 + .41, al * 1.7) + seed) * .3;
  col *= .9 + .2 * r1 + clamp((r1 - r2) * sd * 2.2, -.12, .12) * lf * smoothstep(.02, .2, u);
  col *= mix(1., .85 + .25 * u, 1. - fo);
  if (det > 0. && fo < .99) {
    float vm = vill * smoothstep(.15, .42, vn(vec2(p.x / (S * 16.), ry / (S * 7.)) + seed * 3.)) * smoothstep(fz - .15, fz + .15, u) * (1. - fo * .6);
    float sz = S * 1.2;
    float hedge = exp(-sq((terr - .88) / .07)) * step(.5, vn(vec2(p.x / (S * 5.), floor(ry / (S * 2.3))) + seed));
    float grp = smoothstep(.45, .8, vn(p / (S * 4.) + seed * 6.));
    vec2 tr = woods(p, S, seed + 3., (.15 + .7 * grp + .5 * (1. - smoothstep(fz, fz + .3, edge)) + .6 * hedge + .25 * vm) * (1. - fo), px);
    Hs hs = chalets(p, sz, min(vm * (.55 + .6 * vn(p / (S * 5.) + seed * 4.)), .72), seed, T, u_lit, px);
    float hk = max(hs.wall, hs.roof) * (1. - tr.x * .85);
    if (hk > 0.) {
      vec3 wallC = mix(col, u_house, .42) * mix(.9, .55, hs.side) * (1. - fog * .3);
      vec3 hc = mix(wallC, mix(u_house * .4, u_win * 1.7, hs.on * u_lit), hs.win);
      hc += u_win * hs.glow * u_lit * (1. - hs.win) * .45;
      vec3 rc = hs.pale > .5 ? mix(u_roof, mix(u_hor, u_mistC, .5), .55) : u_roof;
      hc = mix(hc, rc, hs.roof);
      col = mix(col, hc, hk);
    }
    vec3 tcol = mix(top, low, .5) * (.7 + .2 * pch) + (lc * lk * lf * .06 + mead * .25) * tr.y;
    col = mix(col, tcol, tr.x * (1. - hk));
    col += u_win * hs.glow * u_lit * (1. - hk) * .6;
    col += lamps(p, sz, seed, T, (.22 + .95 * vm) * (1. - fo * .7), px) * u_lit * (1. - fog * .5);
    col += u_win * vm * .01 * u_lit;
  }
  if (vill > 0. && u_lit > 0.) {
    float cs = S * 1.4;
    vec2 fc = floor(p / cs), fo2 = (fc + .25 + .5 * vec2(h21(fc + seed + 9.), h21(fc + seed + 4.))) * cs, df = p - fo2;
    float fl = step(h21(fc + seed * 1.3), (det > 0. ? .012 : .03) * smoothstep(.15, .6, u)) * step(h21(fc + 2.2), u_lit * 1.1 - .1);
    col += u_win * fl * (exp(-dot(df, df) / (px * px * .8 + .2)) * .9 + exp(-dot(df, df) / (S * S * .3)) * .06) * u_lit;
  }
  vec3 haze = mix(u_hor, u_pk3, .55);
  col = mix(col, haze, fog * (.5 + .5 * u) + .05 * smoothstep(.7, 1., u));
  col = mix(col, u_mistC * .8 + top * .2, smoothstep(.86, 1., u) * u_lake * .32);
  return vec4(col * a, a);
}
vec4 rangeA(vec2 p, vec4 acc, float y, vec3 base, float k, float lk, vec3 lc, float px) {
  if (p.y < y - 1.) return acc;
  float dep = p.y - y, H = u_view.y;
  float rel = vn(vec2(p.x * .045 + dep * .035, dep * .012)) * .6 + vn(vec2(p.x * .11 - dep * .05, dep * .03) + 3.) * .4;
  vec3 rc = base * (.9 + .2 * rel) + lc * lk * exp(-dep / 1.5) * .25;
  rc = mix(rc, mix(u_hor, u_pk3, .6), k * (.25 + .75 * smoothstep(0., H * .05, dep)));
  float a = smoothstep(y - px * .7, y + px * .7, p.y);
  return vec4(acc.rgb * (1. - a) + rc * a, acc.a + (1. - acc.a) * a);
}
vec3 sunRim(vec2 p, float y0, float px) {
  float dep = p.y - y0;
  if (dep < 0. || dep > 12. * px || abs(p.x - u_sun.x) > u_sun.z * 4.) return vec3(0);
  float k = u_sunA * u_glowK * exp(-dep / (px * 1.5 + .4)) * exp(-sq((p.x - u_sun.x) / (u_sun.z * 1.7))) * exp(-sq((y0 - u_sun.y) / (u_sun.z * 1.3)));
  return mix(u_sunCore, u_sunCol, .7) * (1. - exp(-k * 2.4));
}
#define LAYER(L) if (rem > .004) { vec4 l_ = L; acc += rem * l_.rgb; rem *= 1. - l_.a; }
vec2 strokes(vec2 p, float y, float px) {
  float a = 1.5, b = .065, U = log(1. + b * y / a) / b, R = floor(U);
  vec2 res = vec2(0);
  for (int k = 0; k < 3; k++) {
    float rk = R + float(k), y0 = a / b * (exp(b * (rk + 1.)) - 1.), hr = a + b * y0, sx = hr * .55;
    float up = y0 - y;
    for (int m = 0; m < 2; m++) {
      float ci = floor(p.x / sx + float(m) * .5 + rk * .37), h = h21(vec2(ci, rk) + float(m) * 9.1), h2 = h21(vec2(rk, ci) + 3.7);
      float len = hr * (1.5 + 1.6 * h2);
      if (up < 0. || up > len) continue;
      float u = up / len, x0 = (ci + .5 + (h - .5) * .8 - float(m) * .5 - rk * .37) * sx;
      float xs = x0 + (h - .5) * hr * 1.2 * u * u, wd = max(hr * .16, px * .9) * (1. - u * .8);
      float on = 1. - smoothstep(wd - px * .2, wd + px * .7, abs(p.x - xs));
      if (on > res.x * .99) res = vec2(max(on, res.x), u);
    }
  }
  return res;
}
${BRIDGE_FN}
void main() {
  if (u_view.x <= 0. || u_view.y <= 0.) { o = vec4(0.); return; }
  vec2 p = vec2(v_uv.x, 1. - v_uv.y) * u_view;
  float px = max(fwidth(p.x), .25);
  float H = u_view.y, Wv = u_view.x, n = p.x / Wv, yW = waterY() * H, fy = fieldTop(n) * H;
  if (p.y > yW + 1. && p.y < fy - 10.) { o = vec4(0.); return; }
  float grain = 1. + (vn(p * .45) - .5) * .03;
  if (p.y >= fy - 10.) {
    float te = fy - (pow(vn(vec2(p.x * .42, 2.)), 2.) * 4. + pow(vn(vec2(p.x * 1.3, 5.)), 3.) * 3.);
    float ma = smoothstep(te - .7, te + .7, p.y);
    if (ma <= .001) { o = vec4(0.); return; }
    float y = max(p.y - te, 0.), z = clamp(y / max(H - fy, 1.), 0., 1.);
    vec2 sw = vec2(p.x * .006 - p.y * .004, p.y * .03) + 4.;
    float swell = vn(sw) * .62 + vn(sw * 2.03 + 17.1) * .38;
    vec3 fc = mix(u_fA, u_fB, smoothstep(0., 1., z * 1.3)) * (.86 + .3 * swell) * grain;
    vec2 st = strokes(p, y, px);
    float fine = smoothstep(.3, 3.5, y * .065 + 1.5);
    vec3 tipc = mix(u_fA, u_gTip, .55) * (.9 + .35 * swell) + u_rim * u_rimK * .6;
    fc = mix(fc * mix(1., .72, fine), mix(fc * .95, tipc, st.y * st.y), st.x * fine);
    float wcs = 2. + y * .05; vec2 gq = floor(vec2(p.x, y) / wcs), fq = vec2(p.x, y) / wcs - gq - .5;
    float wfk = step(h21(gq + 51.), .08 * smoothstep(.45, .8, vn(vec2(p.x * .004, y * .012) + 7.)) * mix(.4, 1., u_mob));
    fc = mix(fc, u_wf * .8, wfk * (1. - smoothstep(.12, .3, length(fq))) * u_lw);
    o = vec4(fc * ma, ma);
    return;
  }
  if (p.y < H * .2) { o = vec4(0.); return; }
  float q = p.x / max(Wv, H * .9);
  float moonSide = exp(-abs(p.x - u_moon.x) / (Wv * .3)), sunSide = exp(-abs(p.x - u_sun.x) / (Wv * .2));
  float lk = u_rimK * (.4 + .6 * moonSide) + u_glowK * .35 * sunSide;
  float lfL = mix(.25, .9, u_lw), lfR = mix(.95, .35, u_lw), S = H * mix(.0125, .0105, u_mob);
  vec3 ridge = mix(u_flank, u_pk2, .38), lc = mix(u_glow, u_rim, u_lw);
  vec3 acc = vec3(0); float rem = 1.;
  // front-to-back culling: evaluate foreground hills first so occluded pixels skip flanks and far ranges
  float hLy = hillL(n) * H, hRy = hillR(n) * H;
  LAYER(layer(p, px, hLy, 23., u_hill, u_hill, S * .62, .5, 1., .25, lk, 1., 0., lfL, 1.))
  LAYER(layer(p, px, hRy, 29., u_hill, u_hill, S * .62, .5, 1., .25, lk, -1., 0., lfR, 1.))
  if (rem > .004) {
    LAYER(layer(p, px, flankL(n) * H, 11., u_flank, u_hill, S * .55, 1., 1., .36, lk, 1., .02, lfL, 1.))
    LAYER(layer(p, px, flankR(n) * H, 17., u_flank, u_hill, S * .55, 1., 1., .32, lk, -1., .02, lfR, 1.))
    LAYER(layer(p, px, ridgeL(n) * H, 5., ridge, mix(ridge, u_hill, .3), S * .5, 1.2, .12, .8, lk * .7, 1., .2, lfL, 0.))
    if (u_sunRim > 0. && abs(p.x - u_sun.x) < u_sun.z * 4. && abs(p.y - u_sun.y) < u_sun.z * 5.) {
      float yF = crest(p.x, flankL(n) * H, 11., S * .55, 1., 1., px), yR = crest(p.x, ridgeL(n) * H, 5., S * .5, 1.2, 0., px);
      acc += sunRim(p, yF, px) + sunRim(p, yR, px) * (1. - smoothstep(yF - px, yF + px, p.y));
    }
    LAYER(layer(p, px, ridgeR(n) * H, 7., ridge, mix(ridge, u_hill, .3), S * .5, 1.2, .12, .8, lk * .7, -1., .2, lfR, 0.))
  }
  if (rem > .004) {
    vec4 fc = vec4(0);
    fc = rangeA(p, fc, farC(q + .61) * H + (vn(vec2(p.x * .1, 8.)) - .5) * 1.5 + (vn(vec2(p.x * .02, 5.)) - .5) * H * .01, mix(u_pk3, u_hor, .3), .55, lk * .6, lc, px);
    fc = rangeA(p, fc, farA(q) * H + (vn(vec2(p.x * .08, 1.3)) - .5) * 2. + (vn(vec2(p.x * .022, 7.)) - .5) * H * .012, u_pk3, .32, lk, lc, px);
    fc = rangeA(p, fc, farB(q + .37) * H + (vn(vec2(p.x * .12, 4.)) - .5) * 2. + (vn(vec2(p.x * .028, 2.)) - .5) * H * .009, u_pk2, .18, lk, lc, px);
    float vf = valleyF() * H;
    if (p.y > vf - 1.) {
      float va = smoothstep(vf - .5, vf + 1.5, p.y);
      vec3 vc = mix(u_pk2, u_hill, .5) * grain;
      float cx = floor(p.x / 5.), ly = vf + 1.5 + h21(vec2(cx, 3.)) * max(yW - vf - 3., 1.);
      vc += vec3(1., .78, .5) * step(h21(vec2(cx, 9.)), .16) * exp(-(sq(p.x - (cx + .5) * 5.) + sq(p.y - ly)) / .6) * u_lit;
      fc = vec4(fc.rgb * (1. - va) + vc * va, fc.a + (1. - fc.a) * va);
    }
    acc += rem * fc.rgb;
    rem *= 1. - fc.a;
  }
  vec4 L = vec4(acc, 1. - rem);
  vec3 br = bridge(p, S);
  if (br.y > 0.) {
    vec3 tc = u_hill * mix(.7, 1.15, step(.5, vn(p * .7)));
    L.rgb = L.rgb * (1. - br.y) + tc * br.y;
    L.a = L.a + (1. - L.a) * br.y;
  }
  if (br.x > 0.) {
    vec3 bc = u_bridge + lc * (u_rimK * (.4 + .6 * moonSide) + u_glowK * .3) * br.z * .45;
    L.rgb = L.rgb * (1. - br.x) + bc * br.x;
    L.a = L.a + (1. - L.a) * br.x;
  }
  o = L;
}`;

// sky shader: reads cached u_land, fast-paths opaque land/meadow, skips water band, draws moving train only when active
export const SKY_FS = `#version 300 es
precision highp float;
in vec2 v_uv; out vec4 o;
uniform sampler2D u_land;
uniform vec2 u_view; uniform float u_time, u_T, u_dith, u_qual;
uniform vec3 u_top, u_mid, u_hor, u_glow, u_cLit, u_cDark, u_moonCol, u_sunCol, u_sunCore, u_rim;
uniform float u_glowK, u_stars, u_moonA, u_sunA, u_cloudA, u_rimK, u_squash, u_drift, u_lw, u_lit, u_train, u_tlen, u_car;
uniform vec3 u_sun, u_moon;
uniform vec3 u_band, u_cRim, u_win, u_mistC, u_bridge, u_roseC, u_paper;
uniform float u_high, u_heap, u_wisp, u_sunLow, u_rose, u_lake, u_dev, u_ft;
uniform vec4 u_clrA, u_clrB, u_clrK;
uniform float u_hush; uniform vec3 u_star;
${NOISE_Q}
${LINES}
${REVEAL}
float vn1(float x, float s) { float i = floor(x), f = fract(x); return mix(h21(vec2(i, s)), h21(vec2(i + 1., s)), f * f * (3. - 2. * f)); }
float fade_w(float a) { return smoothstep(0., .35, a); }
vec3 deepSky(vec2 p, float px, float across) {
  float wide = exp(-across * across / .034), m = 0., river = 0.;
  if (wide > .02) {
    m = vn(p * .0105 + 31.) * .62 + vn(p * .027 + 7.) * .38;
    float lane = 1. - .55 * exp(-sq((across + (vn(p * .006 + 3.) - .5) * .16) / .03));
    river = wide * lane * smoothstep(.22, .82, m);
  }
  vec3 acc = mix(vec3(.3, .44, .9), vec3(.55, .66, .92), m) * river * .17;
  vec2 g = floor(p / 4.5);
  float h = h21(g + 53.7);
  if (h < .026 + .2 * river) {
    vec2 d = p - (g + .2 + .6 * vec2(h21(g + 11.3), h21(g + 29.9))) * 4.5;
    float q = h21(g + 3.9), r = max(.55, px * .62);
    acc += mix(vec3(.75, .84, 1.), vec3(1., .93, .8), step(.86, h21(g + 8.8))) * exp(-dot(d, d) / (r * r)) * (.12 + .5 * q * q) * sq(.55 / r);
  }
  return acc;
}
vec3 stars(vec2 p, float px) {
  vec3 acc = vec3(0);
  float across = dot(p / u_view.y - vec2(u_view.x / u_view.y * .62, .16), vec2(.5, .866));
  float drift = smoothstep(.34, .7, vn(p * .004 + 2.) * .65 + vn(p * .0081 + 19.) * .35), dense = drift * drift;
  float band = exp(-across * across / .022) * (.12 + .88 * drift);
  for (int L = 0; L < 4; L++) {
    float cs = L == 0 ? 7. : L == 1 ? 17. : L == 2 ? 61. : mix(180., 130., u_mob);
    vec2 g = floor(p / cs);
    float fl = float(L), h = h21(g + (L == 3 ? 126.1 : fl * 31.7));
    float th = L == 0 ? .02 + .26 * dense + .25 * band : L == 1 ? .015 + .18 * dense + .15 * band : L == 2 ? .05 + .09 * drift : .2;
    if (h > th) continue;
    float h2 = h21(g + 7.1 + fl), h3 = h21(g + 13.9 - fl), h4 = h21(g + 3.3 + fl * 5.), q = h4 * h4;
    float b = L == 0 ? .1 + .5 * q * q : L == 1 ? .16 + .7 * q * q * h4 : L == 2 ? .34 + .46 * q : .9 + .35 * h4;
    float r0 = L == 0 ? .5 : L == 1 ? .55 + .25 * q : L == 2 ? .75 + .35 * h4 : 1.15 + .45 * h4, r = max(r0, px * .62);
    float R = L == 3 ? 11. + 5. * h4 : r * (L == 0 ? 1.5 : 1.9);
    vec2 d = p - (g * cs + R + (cs - 2. * R) * vec2(h2, h3));
    float dd = dot(d, d), v = exp(-dd / (r * r));
    if (L == 3) { float o2 = max(1. - dd / (R * R), 0.); v += o2 * o2 * o2 * o2 * .13; }
    float s0 = (3. - fl) * .2 + .15 * fract(h3 * 7.), show = smoothstep(s0, s0 + .2, u_stars);
    float tw = fract(h2 * 29.) < .2 ? 1. - (L == 3 ? .3 : .2) * (.5 + .5 * sin(u_time * 6.2832 / (4. + 5. * fract(h4 * 23.)) + h2 * 40.)) : 1.;
    vec3 tint = fract(h3 * 17.3) < .125 ? vec3(1., .87, .64) : mix(vec3(.97, .98, 1.), vec3(.72, .83, 1.), fract(h2 * 13.7));
    float in_ = L == 3 ? 1. : smoothstep(0., .02, th - h);
    acc += tint * (v * b * show * tw * in_ * sq(r0 / r));
  }
  acc *= 1. + .35 * u_hush;
  acc += vec3(.42, .55, .95) * band * .034 * smoothstep(.4, 1., u_stars);
  if (u_hush > 0.) acc += deepSky(p, px, across) * u_hush * smoothstep(.6, 1., u_stars);
  return acc;
}
vec3 hushed(vec3 c, float t) { return c * mix(vec3(1), vec3(.55, .62, .8), u_hush * (1. - .65 * smoothstep(.15, 1., t))); }
float D_; vec2 G_;
float chole(float xs, float hole) { return 1. - hole * (1. - .55 * u_mob) * exp(-sq((xs / u_view.x - .5) / mix(.25, .2, u_mob))); }
float nhole(vec2 c, float hole) {
  return 1. - hole * exp(-sq((c.x / u_view.x - .5) / mix(.25, .5, u_mob)) - sq((c.y / u_view.y - mix(.33, .27, u_mob)) / mix(.16, .11, u_mob)));
}
float cenv(int kind, vec2 c, vec4 E, float sx) {
  if (kind == 0) {
    float m = smoothstep(.28 - .1 * u_mob, .7, vn1(c.x / E.z, 3.)) * chole(sx, .78), h = E.y * m;
    return h <= 1. ? 0. : clamp(1. - (E.x - c.y) / h, 0., 1.) * (1. - smoothstep(E.x - E.y * .05, E.x + E.y * .35, c.y));
  }
  float v = (c.y - E.x) / (E.y - E.x), band = smoothstep(0., .25, v) * (1. - smoothstep(.6, 1., v));
  band *= mix(1., smoothstep(u_moon.z * 2., u_moon.z * 6., length(vec2(sx, c.y) - u_moon.xy)), u_moonA);
  if (kind == 1) return band * smoothstep(.6 - .1 * u_mob, .84, vn(c / E.z + 5.)) * nhole(vec2(sx, c.y), 1.);
  return band * smoothstep(.64, .82, vn(c * vec2(1., 2.6) / E.z + 9.)) * nhole(vec2(sx, c.y), .95);
}
void puffGrid(vec2 w, float S, float asp, float seed, float grow, float k) {
  vec2 gi = floor(vec2(w.x, w.y * asp) / S);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 cc = gi + vec2(i, j);
    float h = h21(cc + seed), h2 = h21(cc + seed + 3.1), h3 = h21(cc.yx + seed * 1.7);
    vec2 ctr = (cc + .2 + .6 * vec2(h2, h3)) * S; ctr.y /= asp;
    float R = S * (.78 + .4 * h), a = k * smoothstep(h3 * .8, h3 * .8 + .2, grow) * (.7 + .5 * h2);
    vec2 d = (w - ctr) * vec2(1., asp); float q = dot(d, d) / (R * R);
    if (q >= 1.) continue;
    float f = 1. - q;
    D_ += a * f * f * f; G_ -= a * 6. * f * f * d / (R * R);
  }
}
float billow(vec2 p) {
  float s = 0., a = .5; int oct = u_qual < .5 ? 2 : 4;
  for (int i = 0; i < 4; i++) { if (i >= oct) break; s += a * abs(vn(p) * 2. - 1.); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; }
  return s / (oct == 2 ? .75 : .9375);
}
float segD(vec2 p, vec4 s) { vec2 a = s.xy, d = s.zw - a; float h = clamp(dot(p - a, d) / max(dot(d, d), 1.), 0., 1.); return length(p - a - d * h); }
float clearing(vec2 p) {
  float m = 1.;
  if (u_clrK.y > 0. && u_clrK.x > 0.) m *= 1. - u_clrK.y * (1. - smoothstep(u_clrK.x * .3, u_clrK.x, segD(p, u_clrA)));
  if (u_clrK.w > 0. && u_clrK.z > 0.) m *= 1. - u_clrK.w * (1. - smoothstep(u_clrK.z * .3, u_clrK.z, segD(p, u_clrB)));
  return m;
}
vec3 cloudLayer(vec2 p, float dx, float S, float asp, float seed, int kind, vec4 E, float grow, vec2 lp, float warp, float tear) {
  D_ = 0.; G_ = vec2(0);
  vec2 q = vec2(p.x + dx, p.y);
  float e = cenv(kind, q, E, p.x);
  if (e < .05) return vec3(0);
  vec2 w = q + warp * S * .45 * (vec2(vn(q / (S * 2.2) + seed), vn(q / (S * 2.2) + seed + 5.2)) - .5);
  float em = (.12 + 1.1 * e) * smoothstep(.05, .2, e) * clearing(p) * (1. - .34 * u_hush);
  if (em < .04) return vec3(0);
  puffGrid(w, S, asp, seed, grow, em);
  if (D_ < .06) return vec3(0);
  vec2 Gb = G_;
  if (u_qual >= .5) puffGrid(w + 17.3, S * .45, asp, seed + 40., grow, .38 * em);
  float fs = max(S * .42, 15.);
  vec2 l2 = normalize(lp - p + vec2(0., .001)), fq = vec2(q.x, q.y * asp) / fs + seed;
  float st = S * .09, f1 = billow(fq), f2 = u_qual < .5 ? f1 : billow(fq + vec2(l2.x, l2.y * asp) * st / fs);
  float amp = .5 + .25 * tear;
  float D = D_ + (f1 - .55) * amp, Dl = D_ + dot(G_, l2 * st) + (f2 - .55) * amp;
  float cov = smoothstep(.36, .8, D);
  if (cov <= 0.) return vec3(0);
  vec2 nb = -Gb / max(length(Gb), .002);
  float face = clamp(.5 + (D - Dl) * 2.6, 0., 1.);
  float broad = dot(nb, l2) * .5 - nb.y * mix(.15, .8, u_lw) * .5;
  float deep = 1. - exp(-max(D - .5, 0.) * 1.3);
  float tone = clamp(.47 + .5 * (face - .5) + .25 * broad - .2 * deep, 0., 1.);
  float edge = (1. - smoothstep(.45, .9, D)) * smoothstep(.45, .85, face + broad * .5);
  return vec3(cov, tone, edge);
}
float SN_ = 0., SL_ = 0.;
vec3 cloudCol(vec3 L, vec3 sky, float air, vec3 rimC) {
  vec3 cc = mix(u_cDark, u_cLit, smoothstep(.08, .92, L.y));
  cc = mix(cc, rimC, clamp(L.z, 0., 1.) * mix(.85, .55, u_lw));
  if (SN_ > .002) cc = 1. - (1. - cc) * exp(-u_sunCol * SN_ * (.2 + 1.4 * clamp(L.z, 0., 1.) + .4 * L.y));
  if (SL_ > .002) cc = 1. - (1. - cc) * exp(-vec3(.5, .64, .95) * SL_ * (.12 + .8 * clamp(L.z, 0., 1.) + .2 * L.y));
  return mix(cc, sky, clamp(air + (1. - L.x) * .35, 0., 1.));
}
vec3 rose(vec2 p) {
  float H = u_view.y, dy = p.y - valleyF() * H, dx = p.x / u_view.x - .5;
  return u_roseC * u_rose * (exp(-sq(dy / (H * .11))) * exp(-sq(dx / .26)) * .5 + exp(-sq(dy / (H * .035))) * exp(-sq(dx / .1)) * .45);
}
vec3 lit(vec3 c, vec3 g) { return 1. - (1. - c) * exp(-g); }
vec3 sunLight(vec3 c, vec2 p, float bloom) {
  if (u_glowK <= 0.) return c;
  float H = u_view.y, SR = u_sun.z, A = u_sunA * u_glowK;
  vec2 d = p - u_sun.xy; d.y /= u_squash;
  float r = length(d) / SR;
  float scat = exp(-length((p - u_sun.xy) * vec2(1., 1.6)) / (H * .3));
  float aur = 1. / (1. + sq(r / 2.6));
  c *= mix(vec3(1), u_sunCol / max(u_sunCol.r, .01), clamp(aur * A * .5 + scat * u_glowK * .22, 0., .75));
  vec3 g = u_glow * scat * u_glowK * .4 + mix(u_sunCol, u_glow, .45) * aur * A * .36;
  if (bloom > 0. && r < 3.) g += mix(u_sunCol, u_sunCore, .35) * exp(-sq(max(r - .9, 0.) / .55)) * smoothstep(.7, 1., r) * A * .3 * bloom;
  return lit(c, g);
}
vec3 trainOnly(vec2 p, vec3 c) {
  float H = u_view.y, B = H * mix(.0125, .0105, u_mob);
  float tx = u_train - p.x, y1 = deckY() * H - .3 * B, y0 = y1 - 1.2 * B;
  if (tx < -2. * B || tx > u_tlen + 2. * B || p.y < y0 - 2.5 * B || p.y > y1 + 2. * B) return c;
  float gap = .2 * B, car = mod(tx, u_car), cw = u_car - gap, ci = floor(tx / u_car);
  float ym = (y0 + y1) * .5, hh = (y1 - y0) * .5;
  vec2 d = vec2(car - gap - cw * .5, p.y - ym);
  float r = ci >= floor(u_tlen / u_car + .01) - 1. ? .6 * B : .22 * B;
  vec2 e = abs(d) - vec2(cw * .5, hh) + r;
  float sdv = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - r;
  float body = (1. - smoothstep(-.6, .6, sdv)) * step(0., tx) * step(tx, u_tlen);
  float win = band((p.y - y0) / (2. * hh) * 20., 6., 13.5) * step(.2, fract((car - gap) / (.62 * B))) * step(abs(d.x), cw * .5 - .35 * B) * body;
  float roof = band(p.y, y0, y0 + .14 * B) * body;
  float glow = exp(-sq((p.y - (y0 + hh * .95)) / (1.1 * B))) * smoothstep(-2. * B, 0., tx) * (1. - smoothstep(u_tlen, u_tlen + 2. * B, tx));
  vec3 lc = mix(u_glow, u_rim, u_lw);
  float lk = u_rimK * (.4 + .6 * exp(-abs(p.x - u_moon.x) / (u_view.x * .3))) + u_glowK * .3;
  vec3 tc = mix(u_bridge * .85, u_bridge * 2.2 + vec3(.02, .025, .035), smoothstep(.5, .75, u_T));
  c = mix(c, tc + lc * lk * roof * .6, body);
  c = mix(c, mix(tc * .75, u_win * 1.3, u_lit), win);
  c += u_win * glow * .1 * u_lit;
  return c;
}
void main() {
  if (u_view.x <= 0. || u_view.y <= 0.) { o = vec4(0.); return; }
  vec2 p = vec2(v_uv.x, 1. - v_uv.y) * u_view;
  float px = max(fwidth(p.x), .25);
  if (u_dev < 1. && revealAt(p) <= 0.) { o = vec4(u_paper, 1.); return; }
  float H = u_view.y, Wv = u_view.x, n = p.x / Wv, yW = waterY() * H;
  vec4 ld = texture(u_land, v_uv);
  // water band (and semi-transparent shoreline edge) is drawn by WATER_FS
  if (p.y > yW + 1. && ld.a < .999) { o = vec4(0., 0., 0., 1.); return; }
  vec3 c;
  if (ld.a >= .999) {
    c = ld.rgb;
  } else {
    float hz = H * mix(.585, .515, u_mob), t = clamp(p.y / hz, 0., 1.);
    c = t < .55 ? mix(u_top, u_mid, smoothstep(0., 1., t / .55)) : mix(u_mid, u_hor, smoothstep(0., 1., (t - .55) / .45));
    float sunSide = exp(-abs(p.x - u_sun.x) / (Wv * .45));
    c = mix(c, u_band, u_glowK * exp(-sq((t - .87) / .085)) * (.55 + .45 * sunSide));
    c = hushed(c, t);
    if (u_stars > 0. && p.y < hz * .95) c += stars(p, px) * (1. - smoothstep(hz * .55, hz * .95, p.y)) * smoothstep(0., .3, u_stars);
    vec2 dm = p - u_moon.xy; float dmo = length(dm), MR = u_moon.z;
    c += u_moonCol * u_moonA * (exp(-dmo / (MR * 1.3)) * .3 + exp(-dmo / (MR * 7.)) * .14);
    float md = (1. - smoothstep(MR - .9, MR + .9, dmo)) * u_moonA;
    if (md > 0.) {
      vec2 q = dm / MR; float mu = sqrt(max(0., 1. - dot(q, q)));
      float sea = smoothstep(.48, .74, fbm(q * 2.1 + 4.1)) * .2 + smoothstep(.55, .8, fbm(q * 4.7 + 1.7)) * .08;
      c = mix(c, u_moonCol * (1. - sea) * (.8 + .2 * mu), md);
    }
    vec2 dd = p - u_sun.xy; dd.y /= u_squash; float SR = u_sun.z, rs = length(dd) / SR;
    c = sunLight(c, p, 1.);
    if (u_sunA > 0. && rs < 1.02) {
      float sd = (1. - smoothstep(.86, 1.01, rs)) * u_sunA, mu = sqrt(max(1. - rs * rs, 0.));
      vec3 sc = mix(u_sunCol, u_sunCore, .38 + .62 * pow(mu, 1.3));
      sc *= mix(vec3(1), vec3(.98, .68, .52), clamp(dd.y / SR * .8 + .25, 0., 1.) * u_sunLow);
      c = mix(c, sc, sd);
    }
    vec2 lp = mix(u_sun.xy, u_moon.xy, u_lw);
    SN_ = u_glowK > 0. ? u_sunA * u_glowK * exp(-length(p - u_sun.xy) / (SR * 5.)) : 0.;
    SL_ = u_star.z > 0. ? u_star.z * exp(-sq(length(p - u_star.xy) / (H * .3))) : 0.;
    if (u_cloudA > 0.) {
      float ck = clamp(Wv / H, .5, 1.), sc = H * ck, fade = smoothstep(0., .35, u_cloudA);
      float hy0 = H * (.05 + .02 * u_mob), hy1 = H * (u_mob > .5 ? .25 : .45);
      if (u_qual >= .5 && u_high > 0. && p.y > hy0 - sc * .05 && p.y < hy1 + sc * .03) {
        float S = sc * mix(.034, .05, u_lw), asp = mix(2.6, 1.35, u_lw);
        vec3 L = cloudLayer(p, u_drift * 1.3, S, asp, 61., 2, vec4(hy0, hy1, sc * mix(.07, .13, u_lw), 0.), u_high, lp, mix(.5, .9, u_lw), mix(.25, .38, u_lw));
        if (L.x > 0.) c = mix(c, cloudCol(L, c, .22, u_cRim), L.x * fade);
      }
      float ky0 = H * (u_mob > .5 ? .09 : .03), ky1 = H * (u_mob > .5 ? .2 : .34);
      if (u_heap > 0. && p.y > ky0 - sc * .1 && p.y < ky1 + sc * .1) {
        vec3 L = cloudLayer(p, u_drift * .8, sc * .07, 1.15, 23., 1, vec4(ky0, ky1, sc * mix(.3, .22, u_mob), 0.), u_heap, lp, .75, .45);
        if (L.x > 0.) c = mix(c, cloudCol(L, c, .1, u_cRim), L.x * fade);
      }
      float yb = H * mix(.555, .49, u_mob), hm = sc * mix(.23, .29, u_lw);
      if (p.y < yb + hm * .4 && p.y > yb - hm * 1.25 - sc * .1) {
        vec3 L = cloudLayer(p, u_drift, sc * .072, 1.1, 3., 0, vec4(yb, hm, sc * mix(.5, .34, u_mob), 0.), u_cloudA, lp, .7, .4);
        if (L.x > 0.) c = mix(c, cloudCol(L, c, .06, u_cRim), L.x * fade);
      }
    }
    if (u_cloudA > 0. && u_wisp > 0.) {
      float wy = H * mix(.462, .43, u_mob), wh = H * mix(.05, .04, u_mob), dy = (p.y - wy) / wh;
      if (abs(dy) < 2.2) {
        vec2 wq = vec2((p.x + u_drift * .6) / (Wv * .11), p.y / (wh * .9));
        float f = fbm(wq + vec2(0., 3.)) * .75 + vn(wq * vec2(3.2, 2.1) + 9.) * .25;
        float m = exp(-dy * dy * 1.1) * exp(-sq((n - .5) / mix(.3, .45, u_mob))) * clearing(p);
        float cov = smoothstep(.4, .62, f) * m;
        if (cov > 0.) {
          float under = 1. - smoothstep(-.6, .4, dy);
          vec3 wc = mix(mix(u_cDark, u_roseC, .68), mix(u_cLit, u_roseC, .6), under * .7 + .3 * smoothstep(.55, .8, f));
          c = mix(c, wc, cov * u_wisp * fade_w(u_cloudA));
        }
      }
    }
    c += rose(p);
    c = c * (1. - ld.a) + ld.rgb;
  }
  if (u_train > -5000. && p.y <= yW + 1.) c = trainOnly(p, c);
  if (u_lake > 0. && p.y <= yW + 1.) {
    c = mix(c, u_mistC, u_lake * exp(-sq((p.y - valleyF() * H) / (H * .016))) * exp(-sq((n - .5) / .2)) * .45);
  }
  c = develop(c, p);
  c += (h21(p * 1.37 + fract(u_time * 7.)) - .5) * 2. / 255. * u_dith;
  o = vec4(c, 1.);
}`;

// scissored lake pass: mirrors u_sky (handles any skyScale), adds glints/mist/pier bases, composites crisp meadow shore from u_land
export const WATER_FS = `#version 300 es
precision highp float;
in vec2 v_uv; out vec4 o;
uniform sampler2D u_sky, u_land;
uniform vec2 u_view; uniform float u_time, u_dith, u_dev, u_ft;
uniform vec3 u_water, u_hor, u_glow, u_rim, u_mistC, u_moonCol, u_moon, u_hill, u_bridge, u_paper;
uniform float u_moonA, u_lake, u_lw, u_rimK, u_glowK;
${NOISE}
${LINES}
${REVEAL}
${BRIDGE_FN}
void main() {
  if (u_view.x <= 0. || u_view.y <= 0.) { o = vec4(0.); return; }
  vec2 p = vec2(v_uv.x, 1. - v_uv.y) * u_view;
  if (u_dev < 1. && revealAt(p) <= 0.) discard;
  float H = u_view.y, Wv = u_view.x, n = p.x / Wv, yW = waterY() * H, fy = fieldTop(n) * H;
  vec4 ld = p.y > fy - 12. ? texture(u_land, v_uv) : vec4(0.);
  if (p.y > fy - 12. && ld.a >= .999) discard;
  float mf = vn(vec2(p.x * .006 - u_time * .03, p.y * .03)) * .6 + vn(vec2(p.x * .017 + u_time * .05, p.y * .07)) * .4;
  float mA = u_lake * exp(-sq((p.y - yW + H * .006) / (H * .028))) * smoothstep(.12, .7, mf) * .8;
  // above waterline: feather animated lake mist softly with alpha blending
  if (p.y < yW - 1.2) {
    if (mA <= .002) discard;
    vec3 mc = u_dev < 1. && u_stitch < .5 ? develop(u_mistC, p) : u_mistC;
    o = vec4(mc * mA, mA);
    return;
  }
  float dw = max(p.y - yW, 0.), tt = u_time;
  float sw = sin(p.y * .9 - tt * .9 + vn(vec2(p.x * .012, p.y * .05)) * 6.) * .12 + (vn(vec2(p.x * .03, p.y * .35 - tt * .3)) - .5) * 1.5;
  float sm = (vn(vec2(p.x * .011 + 3., p.y * .07 - tt * .1)) - .5) * (1. + dw * .09);
  vec2 pm = vec2(clamp(p.x + sw * (.2 + dw * .018), .5, Wv - .5), clamp(yW - 1.5 - dw - sm * smoothstep(0., 8., dw), 1., yW - 1.));
  vec3 rc = texture(u_sky, vec2(pm.x / Wv, 1. - pm.y / H)).rgb;
  float fres = mix(.9, .62, smoothstep(0., H * .09, dw));
  vec3 wc = mix(u_water, rc * vec3(.82, .88, .98), fres);
  vec3 lc = mix(u_glow, u_rim, u_lw);
  wc += mix(u_hor, lc, .5) * .045 * exp(-dw / 2.6) * smoothstep(0., 2., dw);
  float gl = smoothstep(.6, .92, vn(vec2(p.x * .07, p.y * 1.25 - tt * .8)) * .7 + vn(vec2(p.x * .2, p.y * 2.6 + tt)) * .3);
  wc += u_moonCol * u_moonA * gl * exp(-sq((p.x - u_moon.x) / (u_moon.z * (1. + dw * .05)))) * .5 * smoothstep(0., 5., dw);
  float B = H * mix(.0125, .0105, u_mob);
  if (p.y <= yW + B) {
    vec3 br = bridge(p, B);
    if (br.y > 0.) wc = mix(wc, u_hill * mix(.7, 1.15, step(.5, vn(p * .7))), br.y);
    if (br.x > 0.) {
      float lk = u_rimK * (.4 + .6 * exp(-abs(p.x - u_moon.x) / (Wv * .3))) + u_glowK * .3;
      wc = mix(wc, u_bridge + lc * lk * br.z * .45, br.x);
    }
  }
  wc = mix(wc, u_mistC, mA);
  if (p.y > fy - 12. && ld.a > 0.) wc = wc * (1. - ld.a) + ld.rgb;
  float alpha = smoothstep(yW - 1.2, yW + 1.4, p.y);
  vec3 mc = u_dev < 1. && u_stitch < .5 ? develop(u_mistC, p) : u_mistC;
  if (u_dev < 1. && u_stitch < .5) wc = develop(wc, p);
  wc += (h21(p * 1.37 + fract(u_time * 7.)) - .5) * 2. / 255. * u_dith;
  float outA = alpha + (1. - alpha) * mA;
  o = vec4(wc * alpha + mc * ((1. - alpha) * mA), outA);
}`;

// per-blade lighting moved into vertex shader; fragment shader handles analytical edge AA, vein highlight, and reveal
export const GRASS_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_v;
layout(location = 1) in vec4 a_b;
layout(location = 2) in vec4 a_c;
layout(location = 3) in vec2 a_g;
uniform vec2 u_view; uniform float u_time, u_wind, u_top, u_bot;
uniform sampler2D u_push; uniform vec4 u_box;
uniform vec3 u_base, u_tip, u_trans, u_fog, u_rim, u_seed, u_wf;
uniform float u_transK, u_rimK, u_fogK, u_sunX, u_moonX;
uniform vec4 u_L[12]; uniform vec3 u_Lc[12]; uniform int u_nL;
out vec3 v_col; out float v_a, v_side, v_vein, v_t, v_tone; flat out vec2 v_wf; out vec2 v_p;
float sq2(float x) { return x * x; }
float n1(float x) { float i = floor(x), f = fract(x); float a = fract(sin(i * 127.1) * 43758.5), b = fract(sin((i + 1.) * 127.1) * 43758.5); return mix(a, b, f * f * (3. - 2. * f)); }
void main() {
  float t = a_v.x, side = a_v.y;
  float hl = a_c.w > 1.5 ? clamp(min(max(a_b.w * 2., 2.6), 7.) / max(a_b.z, 1.), .03, .4) : 0.;
  if (hl > 0.) t = t < .5 ? t / .5 * (1. - hl) : 1. - hl + (t - .5) / .5 * hl;
  vec2 base = a_b.xy; float h = a_b.z, w = a_b.w;
  float z = clamp((base.y - u_top) / max(u_bot - u_top, 1.), 0., 1.);
  float ph = a_c.y;
  float gust = n1(base.x * .0032 - u_time * .5) * .7 + n1(base.x * .01 - u_time * 1.2) * .3;
  float wind = u_wind * (.065 * sin(u_time * 1.05 + base.x * .009 + ph) + .03 * sin(u_time * 2.3 + base.x * .023 + ph * 1.7) + (gust - .45) * .22) * (.5 + .65 * z);
  vec2 uv = (vec2(base.x, base.y - h * .55) - u_box.xy) / max(u_box.zw - u_box.xy, vec2(1.));
  float L = a_c.x + wind + texture(u_push, uv).r * (.7 + .5 * z);
  float th = L * pow(t, 1.25);
  vec2 c0 = base + vec2(h * L * pow(t, 2.25) / 2.25 * 1.15, -h * t * (1. - .14 * L * L * t * t));
  float wt = a_c.w < .5 ? w * pow(1. - t, .9) + .3 : a_c.w < 1.5 ? (t < .72 ? w * .4 + .3 : w * 1.35 * pow(max(sin(3.14159 * (t - .72) / .28), 0.), .6) + .3)
    : (t < 1. - hl ? w * .25 + .3 : min(max(w * 2., 2.6), 7.) * sqrt(max(1. - sq2((t - 1. + hl) / hl * 2. - 1.), 0.)) + .3);
  vec2 p = c0 + vec2(cos(th), sin(th)) * side * wt * .5;
  float tone = a_c.z;
  vec3 c = mix(u_base, u_tip, pow(t, .85)) * (.74 + .5 * tone);
  if (a_c.w > .5 && a_c.w < 1.5 && t > .7) c = mix(c, u_seed, .6);
  float sunNear = exp(-abs(p.x - u_sunX) / max(u_view.x * .42, 1.));
  c += u_trans * u_transK * pow(t, 1.6) * (.3 + .7 * sunNear) * (.55 + .45 * tone);
  c += u_rim * u_rimK * pow(t, 1.8) * smoothstep(-.15, 1., side * sign(u_moonX - p.x)) * (.45 + .55 * z);
  if (u_nL > 0) {
    for (int i = 0; i < 12; i++) {
      if (i >= u_nL) break;
      vec2 d = p - u_L[i].xy; float r2 = u_L[i].z * u_L[i].z;
      c += u_Lc[i] * u_L[i].w * r2 / (r2 + dot(d, d)) * (.2 + .8 * t);
    }
  }
  c = mix(c, u_fog, u_fogK * pow(1. - z, 2.4));
  v_col = c;
  v_a = smoothstep(0., .11, z) * (.35 + .65 * smoothstep(0., .05, z + tone * .03));
  v_side = side;
  v_vein = .22 * z * (1. - t);
  v_t = t;
  v_tone = tone;
  v_wf = vec2(hl, hl > 0. ? 1. : 0.);
  v_p = p;
  gl_Position = vec4(p / max(u_view, vec2(1.)) * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;

export const GRASS_FS = `#version 300 es
precision highp float;
in vec3 v_col; in float v_a, v_side, v_vein, v_t, v_tone; flat in vec2 v_wf; in vec2 v_p; out vec4 o;
uniform vec2 u_view; uniform vec3 u_base, u_tip, u_wf, u_paper; uniform float u_dev, u_ft;
${NOISE}
${REVEAL}
void main() {
  float fw = max(fwidth(v_side), .001);
  float a = v_a * (1. - smoothstep(max(0., 1. - fw * 1.35), 1., abs(v_side)));
  if (a <= .002) discard;
  vec3 c = v_col;
  if (v_wf.y > .5 && v_t > 1. - v_wf.x * .98) c = u_wf * (.62 + .3 * v_tone) * (.8 + .35 * exp(-v_side * v_side * 2.));
  c += (u_tip - u_base) * (v_vein * exp(-v_side * v_side * 22.));
  if (u_dev < .999) c = develop(c, v_p);
  o = vec4(c * a, a);
}`;

export const GARD_FS = `#version 300 es
precision highp float;
in vec2 v_uv; out vec4 o;
uniform sampler2D u_tex; uniform vec2 u_view, u_size; uniform vec3 u_tint;
void main() {
  vec4 s = texture(u_tex, vec2(v_uv.x, 1. - v_uv.y) * u_view / u_size);
  o = vec4(s.rgb * u_tint * s.a, s.a);
}`;
