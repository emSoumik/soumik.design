// night · one bloom: a picture of a flower with light in it, redrawn so it reads as living and made of pixels. its petals
// move in slow air about the heart, its rims thin out unevenly into sparse see-through pixels, and it comes in three looks:
// 0 tips (the picture, its upper left in fine dots), 1 whole (all flat pixels), 2 both (smooth at the heart, turning to
// pixels out along every petal). a burst flies it all away as points, one a cell. one quad, a handful of reads.
import { QUAD_VS } from './shaders.js';

// the padded quad's margin, as a share of the flower's size
export const PAD = .25;
// how deep the bowl of a flower is, and how much larger what's near looks (HEAD's fwd, and turned() in blooms.js)
export const BOWL = .85, NEAR = .55;

const HEAD = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D u_tex;
uniform vec2 u_size, u_base, u_turn;  // css px; uv; (cos, sin) of its lean
uniform float u_flip, u_dpr, u_pitch, u_cover, u_scatter, u_time, u_seed, u_gain, u_depth, u_lum, u_whole, u_thin;  // whole: the look, 0 1 2
uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
vec4 hash4(ivec2 c, uint k) {
  uint a = pcg(uint(c.x + 4096) + pcg(uint(c.y + 4096) + k + uint(u_seed * 977.))), b = pcg(a), d = pcg(b), e = pcg(d);
  return vec4(uvec4(a, b, d, e)) * (1. / 4294967296.);
}
float vnoise(vec2 p) {
  ivec2 i = ivec2(floor(p)); vec2 f = fract(p), u = f * f * (3. - 2. * f);
  return mix(mix(hash4(i, 3u).x, hash4(i + ivec2(1, 0), 3u).x, u.x), mix(hash4(i + ivec2(0, 1), 3u).x, hash4(i + ivec2(1, 1), 3u).x, u.x), u.y);
}
// flower uv to upright css px about its base (y down), and back. the screen of dots lives there: it travels with the
// flower but never leans with it
vec2 up(vec2 uv) { vec2 v = (uv - u_base) * u_size; v.x *= u_flip; return vec2(u_turn.x * v.x - u_turn.y * v.y, u_turn.y * v.x + u_turn.x * v.y); }
vec2 back(vec2 s) { vec2 v = vec2(u_turn.x * s.x + u_turn.y * s.y, u_turn.x * s.y - u_turn.y * s.x); v.x *= u_flip; return v / u_size + u_base; }
// the side it's seen from (radians about each axis), and where a burst starts (css px from its base; from.z: is there one)
uniform vec2 u_face; uniform vec3 u_from; uniform float u_fine;
float P;   // css px of the pixel being drawn: u_pitch, or half of it
// a flower is a shallow bowl: seen from another side, its near petals come forward and the far ones close up. fwd: from
// the picture to the eye, in shares of its size from the heart; seen: the way back, in a few steps. the base stays put.
// blooms.js does the same sums for the taps and the spacing (turned, there): change both
vec2 fwd(vec2 d) {
  float r = dot(d, d), z = ${BOWL} * r * (1. - .5 * r); vec2 s = sin(u_face), c = cos(u_face);
  return (d * c + z * s) * (1. + ${NEAR} * dot(d, s));
}
vec2 seen(vec2 uv) {
  if (u_face == vec2(0)) return uv;
  vec2 k = u_size / max(u_size.x, u_size.y), b = (u_base - vec2(.5, .52)) * k, want = (uv - vec2(.5, .52)) * k + fwd(b) - b, d = want;
  for (int i = 0; i < 5; i++) d += (want - fwd(d)) * .85;
  return d / k + vec2(.5, .52);
}
// 0 .. 1 across the bloom from its upper left, upright
vec2 about(vec2 s) { return (s - up(vec2(.5))) / u_size + .5; }
vec3 toLin(vec3 c) { return c * (c * (c * .305306011 + .682171111) + .012522878); }
float value(vec3 c) { return max(c.r, max(c.g, c.b)); }
// the flower's middle in its picture, and uv as seen from there, in shares of its size
const vec2 HEART = vec2(.5, .52);
vec2 fromHeart(vec2 uv) { return (uv - HEART) * u_size / max(u_size.x, u_size.y); }
// the air the petals move in: how far off uv the picture is read. nothing at the stem point or the heart, most at the
// tips; each petal its own phase, and the wave runs outward so a tip curls after its root
vec2 flow(vec2 uv) {
  if (u_time <= 0.) return vec2(0);
  float S = max(u_size.x, u_size.y); vec2 d = fromHeart(uv); float r = max(length(d), 1e-4), a = atan(d.y, d.x);
  float w = smoothstep(.04, .42, r) * smoothstep(.03, .3, length((uv - u_base) * u_size) / S);
  float ph = u_seed * 40. + .8 * sin(d.x * 4. + u_seed * 9.) * sin(d.y * 4. + u_seed * 5.);
  float curl = sin(u_time * 1.15 + 3. * a + ph - r * 5.), reach = sin(u_time * .8 - 2. * a + ph * .7 - r * 4.);
  vec2 off = (vec2(-d.y, d.x) * curl * .042 + d * reach * .022) / r + vec2(sin(u_time * .6 + ph * .3), 0) * .008;
  return off * w * S / u_size;
}
// the one way from the screen to the picture: every read goes through it
vec2 src(vec2 s) { vec2 uv = seen(back(s)); return uv + flow(uv); }
// smooth cheap noise, 0 .. 1
float wave(vec2 p) { return .5 + .25 * (sin(p.x * 1.7 + 2. * sin(p.y * 1.3)) + sin(p.y * 1.9 - 2. * sin(p.x * 1.1))); }
// the picture there, linear, colour not multiplied. px: css px it's read over
vec4 at(vec2 uv, float px) {
  vec2 s = step(vec2(0), uv) * step(uv, vec2(1));
  vec4 t = textureLod(u_tex, uv, max(0., log2(px * float(textureSize(u_tex, 0).x) / u_size.x)));
  return vec4(toLin(t.rgb) * u_lum, min(1., t.a * (1. + 1.6 * u_thin)) * s.x * s.y);
}
// when a cell leaves (0 .. .62 of the scatter): the ones by the finger first, the break running out from there, ragged;
// with no finger, high ones first, in patches
float leaveAt(vec2 cell) {
  if (u_from.z > .5) return .015 + .5 * clamp(length((cell + .5) * u_pitch - u_from.xy) / max(u_size.x, u_size.y) * .95 + (vnoise(cell * u_pitch * .06 + 7.) - .5) * .34 + (hash4(ivec2(cell), 21u).x - .5) * .16, 0., 1.);
  vec2 q = about((cell + .5) * u_pitch);
  return .02 + .6 * clamp(vnoise(cell * u_pitch * .045 + 7.) * .5 + hash4(ivec2(cell), 21u).x * .22 + clamp(q.y, 0., 1.) * .42 - .08, 0., 1.);
}
// how far into dots a cell is
float cellOn(vec2 cell) {
  vec2 q = about((cell + .5) * u_pitch), p = cell * u_pitch;
  float f = 1. - (q.y * .95 + q.x * .45) + (vnoise(p * .055) - .5) * .55 + (vnoise(p * .17 + 5.) - .5) * .2 + .03 * sin(u_time * .5 + q.x * 5.);
  float th = u_cover < .55 ? mix(1.8, .55, u_cover / .55) : mix(.55, -1., (u_cover - .55) / .45);
  return smoothstep(th - .17, th + .17, f) * step(.001, u_cover);
}
// how near a petal's rim, off the picture's wide and nearer alpha
float rimOf(float wide, float near) { return 1. - smoothstep(.25, .9, wide * .55 + near * .45); }
// the picture's own colour, only its brights rolled off well under white, pale kinds lower than the blues
vec3 tone(vec3 c) {
  float v0 = max(value(c), 1e-4), pale = min(c.r, min(c.g, c.b)) / v0;
  float top = mix(.68, .6, smoothstep(.05, .6, pale)), k = .26;
  if (v0 > k) c *= (k + (top - k) * (1. - exp(-(v0 - k) / (top - k)))) / v0;
  float g = dot(c, vec3(.3, .59, .11)); 
  // the blues stay deep; near whites stay white, not beige
  return max(mix(vec3(g), c, mix(1.22, .92, smoothstep(.4, .75, pale))), 0.);
}
// the edge itself fades over a few cells, more on some petals than others
float fade(float near, float uneven) { return mix(1., smoothstep(.12, .85, near), (.45 + .55 * uneven) * (1. - .8 * u_thin)); }
// the colour of a spot from its reads (there, near round it, wide round it): petals shaded apart, a thin rim lit
// from inside, a lamp in the heart, a slow ring of light going out from it
vec3 dress(vec4 c, vec4 m, vec4 n, vec2 s, float rim) {
  // a rim takes its neighbours' light, so no dark line is left round it
  float pale = min(c.r, min(c.g, c.b)) / max(value(c.rgb), 1e-3);
  vec3 base = c.rgb * mix(1., clamp(max(value(m.rgb), value(n.rgb)) / max(value(c.rgb), 1e-3), 1., mix(2.2, 1.2, pale)), rim);
  vec3 q = max(base + ((base - n.rgb * smoothstep(0., .6, n.a)) * .35 + (base - m.rgb * smoothstep(0., .6, m.a)) * .5) * (1. - rim), base * .45);
  vec2 h = about(s) - vec2(.5, .58);
  q = tone(q * (1. + .1 * exp(-dot(h, h) * 9.))) * (1. + .14 * rim * (1. - pale));
  float ring = u_time > 0. ? smoothstep(.09, 0., abs(length(h * u_size) / u_size.x - fract(u_time * .16 + u_seed) * 1.5)) : 0.;
  return q * (1. + .18 * ring);
}
// mode 2: how far along from smooth to pixels a spot is. out from the heart and in from the rims, ragged, breathing.
// under .45 smooth, over .9 squares. cover moves it: 1 all pixels, 0 none
float turnAt(vec2 uv, float rim) {
  vec2 d = fromHeart(uv);
  float x = length(d) / .36 + .38 * rim + (wave(d * 11. + u_seed * 31.) - .5) * .5 + (wave(d * 27. + u_seed * 7.) - .5) * .22;
  x += .035 * sin(u_time * .45 + d.x * 9. + d.y * 7.) * step(.001, u_time);
  return x + (u_cover < .55 ? (u_cover / .55 - 1.) * 2.2 : (u_cover - .55) / .45 * 1.6);
}
// what pix() found at its cell, for the smooth part beside it
vec4 g_n; float g_turn;
// the flower in pixels: each cell one flat colour out of a short ramp, neighbours dithered between two steps the way
// pixel art shades, so the petals keep their folds
float bayer(ivec2 c) { int x = c.x & 3, y = c.y & 3, q = x ^ y; return (float(((q & 1) << 3) | ((y & 1) << 2) | (q & 2) | ((y & 2) >> 1)) + .5) / 16.; }
vec4 pix(vec2 cell) {
  vec2 s = (cell + .5) * P, uv = src(s);
  vec4 c = at(uv, u_pitch * .6), n = at(uv, u_pitch * 8.), m = at(uv, u_pitch * 2.6);
  float rim = rimOf(n.a, m.a); g_n = n; g_turn = turnAt(uv, rim);
  if (c.a < .05) return vec4(0);
  vec3 q = dress(c, m, n, s, rim);
  // the petal's veins and folds, read finer than the pixel and carried in its light
  vec4 f0 = at(uv, P * .3), f1 = at(uv, P * 1.7);
  q *= mix(1., clamp(pow(value(f0.rgb) / max(value(f1.rgb), .004), 1.9), .52, 1.55), smoothstep(.5, .9, f1.a));
  float v = pow(max(value(q), 1e-4), .4545), st = 13.;
  // pale petals barely dither: on them it reads as a grid of dots
  float am = mix(.7, .1, smoothstep(.3, .65, min(q.r, min(q.g, q.b)) / max(value(q), 1e-4)));
  float w = floor(v * st + (bayer(ivec2(cell)) - .5) * am + .5) / st;
  q *= pow(max(w, .08) / v, 2.2);
  // a few pixels glint
  vec4 r = hash4(ivec2(cell), 33u); float gl = u_time > 0. ? step(.982, r.x) * pow(max(0., sin(u_time * (.8 + r.y) + r.z * 6.3)), 8.) : 0.;
  q += (q + .04) * gl * .6;
  // the rim thins out unevenly: some tips go see-through and come apart into single pixels, others stay crisp
  float uneven = smoothstep(.3, .75, wave(fromHeart(uv) * 13. + u_seed * 17.)), loose = rim * uneven * (1. - u_thin);
  float a = smoothstep(.05, .6, c.a) * (1. - .12 * rim - .12 * loose) * fade(m.a, uneven);
  // only the outermost cells drop out, the rest just thin
  vec4 h = hash4(ivec2(cell), 41u);
  if (h.x < (loose - .22) * 1.1) a *= h.y < .6 && m.a < .42 ? 0. : .7;
  return vec4(q, a);
}
vec3 recede(vec3 c) { return mix(c, c * vec3(.55, .7, .85), u_depth) * u_gain; }
`;

const FS = `${HEAD}
in vec2 v_p; out vec4 o;
float aa(float d) { return clamp(d + .5, 0., 1.); }
void main() {
  vec2 uv = v_p + u_base, loc = up(uv), cell = floor(loc / u_pitch), cs = (cell + .5) * u_pitch;
  float t0 = leaveAt(cell), stay = 1. - smoothstep(t0 - .004, t0 + .012, u_scatter);
  vec3 col = vec3(0); float A = 0., on;
  // half-size pixels near the heart, so the folds stay, and whole ones out at the tips
  P = u_pitch;
  if (u_fine > .5) {
    vec2 c0 = src(cs);
    if (turnAt(c0, rimOf(at(c0, u_pitch * 8.).a, at(c0, u_pitch * 2.6).a)) < 1.12) { P = u_pitch * .5; cell = floor(loc / P); cs = (cell + .5) * P; }
  }
  float pd = P * u_dpr;
  if (u_whole > .5) {
    vec4 q = pix(cell); vec2 f = abs((loc - cs) * u_dpr); float hs = floor(pd * .5 - .5);
    // a hairline between pixels, so it reads as made of them
    float in_ = aa(hs + .5 - max(f.x, f.y));
    float both = step(1.5, u_whole), square = mix(1., smoothstep(.48, .9, g_turn), both);
    col = q.rgb * mix(.72, 1., in_) * q.a; A = q.a;
    // the smooth picture, moving with the same air: a faint grain comes up in it, then squares, and between them its
    // soft shading carries on until well out
    float far = mix(1., smoothstep(.95, 1.3, g_turn), both);
    if (far < .999) {
      vec2 su = src(loc);
      vec4 c = at(su, 1. / u_dpr), m = at(su, u_pitch * 2.6);
      float rim = rimOf(g_n.a, m.a), uneven = smoothstep(.3, .75, wave(fromHeart(su) * 13. + u_seed * 17.));
      float a = smoothstep(.05, .7, c.a) * (1. - .12 * rim) * fade(m.a, uneven);
      vec4 soft = vec4(dress(c, m, g_n, loc, rim) * a, a);
      float grain = smoothstep(.25, .55, g_turn) * (1. - in_);
      vec4 gap = mix(soft * vec4(vec3(1. - .34 * grain), 1. - .14 * grain), vec4(col, A), far);
      vec4 v = mix(gap, mix(soft, vec4(col, A), square), in_);
      col = v.rgb; A = v.a;
    }
    col *= stay; A *= stay;
    on = step(.001, u_cover);
  } else {
    vec2 su = src(cs);
    vec4 p = at(src(loc), 1. / u_dpr), c = at(su, u_pitch);
    on = cellOn(cell);
    float k = on * smoothstep(.2, .5, c.a), v = value(c.rgb);
    vec3 lit = tone(p.rgb);
    // under the dots the petal dims to a deep breath of itself
    A = p.a * (1. - .3 * k);
    col = (lit * (1. - .7 * k) + vec3(.002, .02, .13) * (.25 + v) * k) * A;
    // the dots: as big as the petal under them is bright
    float r = pd * (.2 + .32 * pow(min(v * 1.3, 1.), .6));
    float d = aa(r - length((loc - cs) * u_dpr)) * k;
    d *= mix(1., c.a, .5);
    col = mix(col, tone(c.rgb * 1.35) + vec3(.01, .03, .06) * v, d); A = max(A, d);
    col *= stay; A *= stay;
    on *= 1. - step(.15, c.a);
  }
  // what has come loose, on every side: a cell in the air shows the petal it left, back toward the heart. each has
  // its own while
  if (A < .05 && u_scatter < .02 && on > .3) {
    vec4 h = hash4(ivec2(cell), 57u + uint(floor(u_time * .22 + hash4(ivec2(cell), 9u).x)));
    if (h.x < .06) {
      float t = h.y * h.y; vec2 out_ = normalize(cs - up(HEART) + 1e-3);
      vec4 s = at(src(cs - out_ * u_pitch * (2. + 11. * t)), u_pitch);
      if (s.a > .4) {
        float life = sin(3.1416 * fract(u_time * .22 + hash4(ivec2(cell), 9u).x)), half_ = floor(pd * (h.z < .5 ? .5 : .34));
        vec2 f = abs((loc - cs) * u_dpr);
        float b = aa(half_ - max(f.x, f.y)) * (1. - .7 * t) * .8 * (u_time > 0. ? smoothstep(0., .5, life) : 1.) * smoothstep(.02, .4, u_cover);
        col = mix(col, tone(s.rgb * 1.2) * b, b); A = max(A, b);
      }
    }
  }
  if (A <= .002) discard;
  o = vec4(recede(col), A * min(u_gain, 1.));
}`;

// ---- the cells in flight, one point each: a pixel of the petal that lifts off, flares, and goes out
const FLY_VS = `${HEAD}
uniform float u_air;  // which way the air takes them (-1, 1; 0: nowhere)
uniform vec2 u_view, u_c; uniform ivec4 u_grid;  // columns, rows, first cell
out vec3 v_col; out float v_px, v_half, v_shape, v_a, v_glow;
void main() {
  P = u_pitch;
  vec2 cell = vec2(gl_VertexID % u_grid.x, gl_VertexID / u_grid.x) + vec2(u_grid.zw), cs = (cell + .5) * u_pitch;
  float t0 = leaveAt(cell);
  gl_Position = vec4(2, 2, 2, 1); gl_PointSize = 1.;
  if (u_scatter <= t0) return;
  vec4 c = u_whole > .5 ? pix(cell) : at(src(cs), u_pitch);
  if (u_whole < .5) c.rgb = tone(c.rgb);
  if (c.a < .12) return;
  float x = clamp((u_scatter - t0) / (1. - t0), 0., 1.), e = 1. - (1. - x) * (1. - x);
  vec4 h = hash4(ivec2(cell), 71u);
  // out from the heart and up the screen, with its own curl
  vec2 out_ = (about(cs) - vec2(.5, .6)) * vec2(1, -1);
  vec2 s = normalize(out_ + 1e-4) * (.03 + .17 * h.x * h.x) + vec2((h.y - .5) * .08, .05 + .24 * h.z * h.z);
  vec2 curl = vec2(-s.y, s.x) * (h.w - .5) * .9;
  vec2 go = (s * e + curl * sin(x * 3.1416 * (1. + h.w)) * e) * vec2(1, -1) * max(u_size.x, u_size.y) * 1.35;
  float flare = smoothstep(0., .22, x), big = step(.93, h.y), v = value(c.rgb);
  float size = mix(1., big > .5 ? 1.8 : .55 + .6 * h.x, smoothstep(0., .4, x));
  v_half = u_pitch * u_dpr * .5 * size * (1. - x * x * x * x);
  // its own colour, brighter as it goes; a few burn pale
  v_col = c.rgb * (1. + .2 * flare) + mix(c.rgb / max(v, .05), vec3(1), .2 + .3 * big) * flare * (.02 + .45 * big);
  v_a = c.a * (1. - smoothstep(.3, .9, x)); v_glow = 1. - smoothstep(.62, 1., x);
  // some round off into dots, the rest stay square
  v_shape = h.w < .4 ? smoothstep(.04, .3, x) : 0.;
  v_px = gl_PointSize = min(64., ceil(v_half * 3.) + 2.);
  vec2 pos = u_c + cs + go;
  // then the air has them: the light ones go first and furthest, all turning in the same broad eddies; a few only sink
  if (u_air != 0.) {
    vec4 g = hash4(ivec2(cell), 91u);
    float S = max(u_size.x, u_size.y), d = pow(x, 1.5) * (.16 + .84 * g.x * g.x);
    vec2 q = (cs + go) / S * 2.6 + vec2(-d * 1.8 * u_air, u_seed * 31.);
    vec2 eddy = vec2(vnoise(q + 3.), vnoise(q + 19.)) - .5;
    pos += S * d * (vec2(u_air * 1.9, -.2) + eddy * vec2(1., 1.5));
    pos.y += S * .4 * step(.68, g.y) * x * x;
    v_a = c.a * (1. - smoothstep(.3 + .3 * g.z, .72 + .28 * g.z, x)); v_glow = 1. - smoothstep(.55, 1., x);
  }
  gl_Position = vec4(pos.x / u_view.x * 2. - 1., 1. - pos.y / u_view.y * 2., 0., 1.);
}`;
const FLY_FS = `#version 300 es
precision highp float;
uniform float u_gain, u_depth;
in vec3 v_col; in float v_px, v_half, v_shape, v_a, v_glow; out vec4 o;
void main() {
  vec2 f = abs((gl_PointCoord - .5) * v_px); float r = v_half * v_shape; vec2 b = f - (v_half - r);
  float m = clamp(.5 - (length(max(b, 0.)) + min(max(b.x, b.y), 0.) - r), 0., 1.);
  if (m <= 0.) discard;
  o = vec4(mix(v_col, v_col * vec3(.55, .7, .85), u_depth) * u_gain * v_glow * m, v_a * m);
}`;

const NONE = [0, 0];
export function createCells(G) {
  const gl = G.gl, M = new Float32Array(4), vao = gl.createVertexArray();
  const prog = (vs, fs) => {
    const P = G.program(vs, fs, { ways: [['half', 'over']] }); let l;
    P.m2 = (n, m) => { l ??= gl.getUniformLocation(P.p, n); gl.uniformMatrix2fv(l, false, m); return P; };
    return P;
  };
  const BODY = prog(QUAD_VS, FS), FLY = prog(FLY_VS, FLY_FS); let grid;
  // o.face: the side it's seen from; o.from: where it comes apart from (css px from the base).
  // o.x, o.y: where the flower's base sits, css px; it leans and flips about that point. o.cell: css px of one dot
  function draw(place, T, o) {
    const { x, y, w, h, rot = 0, flip = 1, dpr = 1, cell = 2, cover = .55, scatter = 0, gain = 1, time = 0, seed = 0, depth = 0, lum = 1, thin = 0, whole = 0, face = NONE, from = null, air = 0 } = o;
    if (gain <= .001 || w <= 0 || scatter >= 1) return;
    // (a pixel is only halved where half of one is still two of the screen's)
    const fine = whole === 2 && cell * dpr >= 3.5, { base } = T, pitch = (fine ? Math.max(4, 2 * Math.round(cell * dpr / 2)) : Math.max(3, Math.round(cell * dpr))) / dpr, c = Math.cos(rot), s = Math.sin(rot);
    M[0] = c * w * flip; M[1] = s * w * flip; M[2] = -s * h; M[3] = c * h;
    const set = P => {
      P.use(); place(P, x, y, M, [-base[0] - PAD, -base[1] - PAD, 1 - base[0] + PAD, 1 - base[1] + PAD]);
      P.tex('u_tex', 0, T.tex).f('u_size', w, h).f('u_base', ...base).f('u_turn', c, s).f('u_flip', flip)
        .f('u_dpr', dpr).f('u_pitch', pitch).f('u_cover', cover).f('u_scatter', scatter).f('u_thin', thin).f('u_time', time).f('u_seed', seed).f('u_gain', gain).f('u_depth', depth).f('u_lum', lum).f('u_whole', +whole)
        .f('u_face', ...face).f('u_from', from ? from[0] : 0, from ? from[1] : 0, from ? 1 : 0).f('u_fine', +fine);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    };
    set(BODY); G.quad();
    if (scatter > 0) {
      set(FLY); FLY.f('u_air', air);
      // every cell the leaning flower could touch
      const R = Math.ceil(Math.hypot(w, h) * .56 / pitch), mx = w * (.5 - base[0]) * flip, my = h * (.5 - base[1]);
      grid ??= gl.getUniformLocation(FLY.p, 'u_grid');
      gl.uniform4i(grid, R * 2, R * 2, Math.floor((c * mx - s * my) / pitch) - R, Math.floor((s * mx + c * my) / pitch) - R);
      gl.bindVertexArray(vao); gl.drawArrays(gl.POINTS, 0, R * R * 4); gl.bindVertexArray(null);
    }
    // back to adding light
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }
  return { draw };
}
