// night · the light's shaders. Everything here is light, added onto black in linear light, bloomed, then
// screened onto the pixel night (black adds nothing, so with nothing lit the day shows through untouched). css px, y
// down. Every quad is a box in its own units (u_box) mapped to the screen by an affine (u_c + u_m · p), so one vertex
// shader serves the photographs, the glows and the butterflies of light.

const COMMON = `
precision highp float; precision highp int;
uniform vec2 u_res; uniform float u_dpr; uniform vec2 u_view;
// x*x: pow() is undefined for a negative base in GLSL
float sq(float x) { return x * x; }
vec3 toLin(vec3 c) { c = max(c, 0.); return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 toSrgb(vec3 c) { c = max(c, 0.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
vec4 hash4(ivec2 c, uint seed) {
  uint a = pcg(uint(c.x) + pcg(uint(c.y) + seed)), b = pcg(a), d = pcg(b), e = pcg(d);
  return vec4(uvec4(a, b, d, e)) * (1. / 4294967296.);
}
vec2 grad(ivec2 z) { float a = float(pcg(uint(z.x) * 1973u + pcg(uint(z.y) * 9277u + 11u))) * (6.2831853 / 4294967296.); return vec2(cos(a), sin(a)); }
float noise(vec2 p) {
  ivec2 i = ivec2(floor(p)); vec2 f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.);
  float a = dot(grad(i), f), b = dot(grad(i + ivec2(1, 0)), f - vec2(1, 0)), c = dot(grad(i + ivec2(0, 1)), f - vec2(0, 1)), d = dot(grad(i + ivec2(1, 1)), f - vec2(1, 1));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * .7 + .5;
}
float fbm3(vec2 p) { float s = 0., a = .5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6); for (int i = 0; i < 3; i++) { s += a * noise(p); p = m * p; a *= .5; } return s / .875; }
`;

const BEZ = `
// distance to the curve and where along it (iq's exact quadratic bezier)
vec2 bez(vec2 pos, vec2 A, vec2 B, vec2 C) {
  vec2 a = B - A, b = A - 2. * B + C, c = a * 2., d = A - pos;
  // all but straight, the cubic loses its precision: treat it as the segment it nearly is
  if (dot(b, b) < .01 * dot(C - A, C - A)) { vec2 ba = C - A; float h = clamp(dot(pos - A, ba) / max(dot(ba, ba), 1e-6), 0., 1.); return vec2(length(pos - A - ba * h), h); }
  float kk = 1. / max(dot(b, b), 1e-6), kx = kk * dot(a, b), ky = kk * (2. * dot(a, a) + dot(d, b)) / 3., kz = kk * dot(d, a);
  float p = ky - kx * kx, q = kx * (2. * kx * kx - 3. * ky) + kz, h = q * q + 4. * p * p * p;
  if (h >= 0.) {
    h = sqrt(h); vec2 x = (vec2(h, -h) - q) / 2., uv = sign(x) * pow(abs(x), vec2(1. / 3.));
    float t = clamp(uv.x + uv.y - kx, 0., 1.); vec2 r = d + (c + b * t) * t; return vec2(length(r), t);
  }
  float z = sqrt(-p), v = acos(clamp(q / (p * z * 2.), -1., 1.)) / 3., m = cos(v), n = sin(v) * 1.732050808;
  vec3 t = clamp(vec3(m + m, -n - m, n - m) * z - kx, 0., 1.);
  vec2 r1 = d + (c + b * t.x) * t.x, r2 = d + (c + b * t.y) * t.y;
  return dot(r1, r1) < dot(r2, r2) ? vec2(length(r1), t.x) : vec2(length(r2), t.y);
}
`;

// the light dims inside a box (u_hole, screen px) by u_holeK, with a soft edge: the name stays readable when a
// shooting star passes behind it
const HOLE = `
in vec2 v_s; uniform vec4 u_hole; uniform float u_holeK;
float hole() {
  vec2 q = abs(v_s - (u_hole.xy + u_hole.zw) * .5) - (u_hole.zw - u_hole.xy) * .5;
  return 1. - u_holeK * (1. - smoothstep(-8., 26., length(max(q, 0.)) + min(max(q.x, q.y), 0.)));
}
`;

// a box in its own units, placed by an affine: p = u_c + u_m · mix(box.xy, box.zw, q)
export const QUAD_VS = `#version 300 es
precision highp float;
uniform vec2 u_view, u_c; uniform mat2 u_m; uniform vec4 u_box;
out vec2 v_uv; out vec2 v_p; out vec2 v_s;
void main() {
  vec2 q = vec2(gl_VertexID & 1, (gl_VertexID >> 1) & 1); v_uv = q;
  v_p = mix(u_box.xy, u_box.zw, q);
  vec2 p = u_c + u_m * v_p; v_s = p;
  gl_Position = vec4(p.x / u_view.x * 2. - 1., 1. - p.y / u_view.y * 2., 0., 1.);
}`;

// ---- a moodboard photograph shot on black: coloured toward the bud it came from (keeping its own light and shade),
// softened through its mips, its stem let go at the bottom. reveal grows it from the foot: only the part below the
// front shows, and the front itself burns in the flower's tint where the picture has light
export const SPRITE_FS = `#version 300 es
${COMMON}
in vec2 v_uv; out vec4 o;
uniform sampler2D u_tex; uniform float u_amt, u_gain, u_lod, u_fade, u_reveal, u_edge, u_cut, u_hold, u_hot, u_core, u_hr, u_aspect;
uniform vec3 u_tint, u_edgeCol; uniform vec2 u_heart;
void main() {
  vec3 c = toLin(texture(u_tex, v_uv, u_lod).rgb);
  float y = dot(c, vec3(.2126, .7152, .0722));
  c = mix(c, y * u_tint, u_amt);
  c *= smoothstep(0., u_fade, 1. - v_uv.y);
  // cut: the picture's own stem below the bloom let go (a stem of light stands in for it)
  float cut = u_cut > 0. ? smoothstep(u_cut, u_cut + .09, 1. - v_uv.y) : 1.;
  c *= cut;
  // the light lives in the heart and the palest edges, not all over: deep colour (a blue petal's channel at full)
  // is eased down under hold so the bloom passes it by and its veins and shading stay, white and pale light
  // keeps its strength
  float mx = max(c.r, max(c.g, c.b)), pale = smoothstep(.35, .8, y / max(mx, 1e-4));
  if (u_hold > 0.) {
    float k0 = u_hold * .6, r = u_hold - k0, held = mx > k0 ? k0 + r * (1. - exp(-(mx - k0) / r)) : mx;
    c *= mix(held / max(mx, 1e-4), 1., pale);
  }
  // hot: a highlight curve that lifts only the brightest of the picture; core: a soft lift round its heart, where
  // there's light to lift
  vec2 dh = (v_uv - u_heart) * vec2(u_aspect, 1.);
  c *= 1. + u_hot * smoothstep(.25, .95, y) + u_core * exp(-dot(dh, dh) / max(u_hr * u_hr, 1e-5)) * smoothstep(.01, .2, y);
  float th = 1. - u_reveal, m = smoothstep(th - .035, th + .005, v_uv.y);
  float soft = toLin(texture(u_tex, v_uv, 3.5).rgb).g;
  float front = exp(-sq((v_uv.y - th) / .03)) * u_edge * step(.001, u_reveal) * step(u_reveal, .999) * cut;
  o = vec4((c * m + u_edgeCol * front * (y * 3. + soft * 2.)) * u_gain, 1.);
}`;

// a soft light: a tight core and a wide halo
export const GLOW_FS = `#version 300 es
${COMMON}
in vec2 v_p; out vec4 o;
uniform vec3 u_col; uniform float u_core, u_halo, u_k;
void main() {
  float r2 = dot(v_p, v_p);
  float v = u_core * exp(-r2 * 90.) + u_halo * exp(-r2 * 5.) * (1. - smoothstep(.7, 1., r2));
  o = vec4(u_col * v * u_k, 1.);
}`;

// a glint: four thin spikes and a hot point, the way a lens draws a pinpoint of light
export const STAR_FS = `#version 300 es
${COMMON}
in vec2 v_p; out vec4 o;
uniform vec3 u_col; uniform float u_k;
void main() {
  vec2 a = abs(v_p);
  float spikes = exp(-a.x * 7.) * exp(-a.y * a.y * 2600.) + exp(-a.y * 7.) * exp(-a.x * a.x * 2600.);
  float core = exp(-dot(v_p, v_p) * 160.) * 2.;
  float halo = exp(-dot(v_p, v_p) * 14.) * .12;
  o = vec4(u_col * (spikes * (1. - smoothstep(.6, 1., max(a.x, a.y))) + core + halo) * u_k, 1.);
}`;

// ---- a stem of light: a quadratic curve from the foot (a) through b to the top (c), thin and hot at its core, tapering
// up. reveal grows it from the foot; the growing tip burns brighter. p is screen px (the box is the curve's bounds)
export const STEM_FS = `#version 300 es
${COMMON}
in vec2 v_p; out vec4 o;
// the curve's three points (u_c is the quad's own centre)
uniform vec2 u_p0, u_p1, u_p2; uniform float u_w, u_k, u_rev, u_front, u_time, u_tail; uniform vec3 u_col, u_hot;
${BEZ}
void main() {
  vec2 dt = bez(v_p, u_p0, u_p1, u_p2); float d = dt.x, t = dt.y;
  float w = u_w * mix(1., .5, t);
  float core = exp(-d * d / (w * w)), halo = exp(-d / (w * 4.5)) * .22;
  float shown = smoothstep(u_rev + .015, u_rev - .015, t);
  // tail: only the last stretch behind the front shows, fading back (a streak, not a stem)
  if (u_tail > 0.) shown *= sq(clamp((t - u_rev + u_tail) / u_tail, 0., 1.));
  float front = exp(-sq((t - u_rev) / .05)) * u_front * step(.002, u_rev);
  // light rising up it now and then, like sap
  float sap = .82 + .18 * pow(.5 + .5 * sin(t * 9. - u_time * 1.7), 6.);
  vec3 c = u_col * (core * 1.1 + halo) * shown * sap + u_hot * front * (core * 3. + halo * 3.);
  o = vec4(c * u_k, 1.);
}`;

// ---- out: bloom on, a gentle shoulder for the highlights, to sRGB with a dither under one step so the dark falloffs
// never band. opaque on black, for the screen blend
export const OUT_FS = `#version 300 es
${COMMON}
in vec2 v_uv; out vec4 o;
uniform sampler2D u_scene, u_bloom; uniform float u_bk, u_fade; uniform vec4 u_shade[4], u_shadeK;
void main() {
  vec3 c = texture(u_scene, v_uv).rgb + texture(u_bloom, v_uv).rgb * u_bk;
  float L = max(c.r, max(c.g, c.b)), k = .7;
  if (L > k) c *= (k + (1. - k) * (1. - exp(-(L - k) / (1. - k)))) / L;
  // the light keeps off the buttons: a soft-edged hollow round each box
  float sh = 0.;
  for (int i = 0; i < 4; i++) {
    vec4 b = u_shade[i]; vec2 ctr = (b.xy + b.zw) * .5, hs = (b.zw - b.xy) * .5;
    vec2 q = abs(gl_FragCoord.xy - ctr) - hs; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
    sh = max(sh, u_shadeK[i] * (1. - smoothstep(-6. * u_dpr, 44. * u_dpr, d)));
  }
  c *= (1. - sh) * u_fade;
  vec2 px = gl_FragCoord.xy;
  vec3 s = toSrgb(c) + (hash4(ivec2(px), 5u).y - .5) / 255.;
  o = vec4(max(s, 0.), 1.);
}`;

// ---- a butterfly made of light, after the reference: polar coordinates with the angle folded about the body (so
// both sides mirror), a 3d noise over (angle, radius, time) that sets how far the light reaches along each direction,
// so it gathers into wing lobes threaded with fine streaks round a hot heart, every channel sampled a little apart for
// the prismatic fringes. p: -1 … 1, the head toward -y. open folds the wings out of the picture (their span
// foreshortens), grow brings it out of a point (and takes it back), time drifts the noise so the lobes breathe
export const LUX_FS = `#version 300 es
${COMMON}
in vec2 v_p; out vec4 o;
uniform float u_time, u_seed, u_open, u_k, u_flare, u_grow, u_disp, u_lobe, u_rays, u_streak, u_reach;  // reach: the light's extent, in box halves
uniform vec3 u_tint, u_ring; uniform vec4 u_fore, u_hind;
uniform float u_lean, u_openH;  // ring: a touch [x, y, age 0..1] in the box (age 1: none); lean: the nearer side shows more; openH: the hind pair's own open amount
float h3(ivec3 c) { return float(pcg(uint(c.x) + pcg(uint(c.y) * 7919u + pcg(uint(c.z) + 77u)))) * (1. / 4294967296.); }
float vn3(vec3 p) {
  ivec3 i = ivec3(floor(p)); vec3 f = fract(p), u = f * f * (3. - 2. * f);
  float a = mix(h3(i), h3(i + ivec3(1, 0, 0)), u.x), b = mix(h3(i + ivec3(0, 1, 0)), h3(i + ivec3(1, 1, 0)), u.x);
  float c = mix(h3(i + ivec3(0, 0, 1)), h3(i + ivec3(1, 0, 1)), u.x), d = mix(h3(i + ivec3(0, 1, 1)), h3(i + ivec3(1, 1, 1)), u.x);
  return mix(mix(a, b, u.y), mix(c, d, u.y), u.z);
}
float fbm3d(vec3 p) { float s = 0., a = .5; for (int i = 0; i < 3; i++) { s += a * vn3(p); p = p * 2.03 + 11.7; a *= .5; } return s / .875; }
float lobe(float a, vec4 w) { return w.x * exp(-sq((a - w.y) / w.z)); }
void main() {
  vec2 p = v_p;
  float open = max(u_open, .06), g = max(u_grow, .015);
  // the near wing shows more: an open amount per side, and the hind pair keeps its own
  float side = sign(p.x), openS = clamp(open * (1. + .35 * u_lean * side), .06, 1.);
  float openHS = clamp(max(u_openH, .06) * (1. + .35 * u_lean * side), .06, 1.);
  vec2 q = vec2(p.x / openS, p.y) / g, qh = vec2(p.x / openHS, p.y) / g;
  float r = length(q), a = atan(abs(q.x) + 1e-6, -q.y) / 3.14159265;
  float rh = length(qh), ah = atan(abs(qh.x) + 1e-6, -qh.y) / 3.14159265;
  vec3 c;
  for (int k = 0; k < 3; k++) {
    float off = float(k) - 1., ak = a + off * .012 * u_disp, ahk = ah + off * .012 * u_disp;
    // how far the light reaches by angle: a fore and a hind lobe a side, each on its own fold so the hind pair
    // lags the fore, fanned by the noise into a few vanes, and a fine streak along the body
    float streak = u_streak * (exp(-sq(ak / .022)) * .8 + exp(-sq((1. - ak) / .028)));
    float n = fbm3d(vec3(ak * 8., r * 3.7, u_time) + vec3(.1, -.1, -.05) * off * u_disp + u_seed);
    float nh = fbm3d(vec3(ahk * 8., rh * 3.7, u_time) + vec3(.1, -.1, -.05) * off * u_disp + u_seed + 5.3);
    float R = u_reach * (lobe(ak, u_fore) * (.12 + u_lobe * pow(max(n, 0.), 2.2)) + streak * .55) + .02;
    float Rh = u_reach * lobe(ahk, u_hind) * (.12 + u_lobe * pow(max(nh, 0.), 2.2)) + .02;
    float d = r * (1. + .05 * off * u_disp), dh = rh * (1. + .05 * off * u_disp);
    // threads of light along each vane
    float fine = vn3(vec3(ak * 52., r * 1.4, u_time * .5) + u_seed * 3.1);
    float fineh = vn3(vec3(ahk * 52., rh * 1.4, u_time * .5) + u_seed * 3.1);
    float I = exp(-pow(d / R, 1.15) * 2.6) * (1. - u_rays * .55 + u_rays * 1.1 * fine * fine)
            + exp(-pow(dh / Rh, 1.15) * 2.6) * (1. - u_rays * .55 + u_rays * 1.1 * fineh * fineh);
    c[k] = I + .45 * exp(-d * d * 420.);
    // a touch: a ring of light travelling across the wing (in unfolded wing space, so it folds with the wing),
    // split into colour like the rest, and only where the wing already carries light
    float ra = u_ring.z;
    if (ra < 1.) {
      vec2 rp = vec2((p.x - u_ring.x) / openS, p.y - u_ring.y);
      float rad = .06 + ra * 1.05 + off * .015 * u_disp, w = .045 + ra * .06;
      c[k] += exp(-sq((length(rp) - rad) / w)) * (1. - ra) * (1. - ra) * smoothstep(.03, .25, I);
    }
  }
  // the colour: white where it's hot, the species' tint in the falloff, a breath brighter as the wings come flat
  float L = max(c.r, max(c.g, c.b));
  vec3 col = mix(c * u_tint * u_tint, c, smoothstep(.3, 1., L));
  // folded edge-on, the same light gathers into a narrower, brighter blade
  col *= (.75 + .6 * u_flare) * (1. + .5 * (1. - open)) * smoothstep(0., .25, u_grow);
  float edge = 1. - smoothstep(.6, .98, length(p));
  o = vec4(col * u_k * edge, 1.);
}`;

// ---- a meteor: a straight streak in its own px frame, x from the tail (0) to the head (u_len), y across. thin and
// cold at the tail, warming to a tiny white head, so it reads as burning out from behind
export const STREAK_FS = `#version 300 es
${COMMON}
in vec2 v_p; out vec4 o;
uniform float u_len, u_w, u_k, u_head; uniform vec3 u_col, u_hot;
${HOLE}
void main() {
  vec2 p = v_p; float h = clamp(p.x / u_len, 0., 1.);
  float d = length(vec2(max(-p.x, 0.) + max(p.x - u_len, 0.), p.y));
  float w = u_w * mix(.3, 1., h);
  // the halo gaussian, so it's gone well inside the quad
  float core = exp(-d * d / (w * w)), halo = exp(-d * d / (w * w * 16.)) * .2;
  vec2 hp = p - vec2(u_len, 0.);
  float head = exp(-dot(hp, hp) / (u_w * u_w * 3.)) * u_head;
  vec3 c = mix(u_col, u_hot, h * h * h) * (core + halo) * pow(h, 1.7) + u_hot * head * 1.6;
  o = vec4(c * u_k * hole(), 1.);
}`;

// ---- a shooting star, after meteor photographs: a hair-thin streak on a near-straight path (p0 → p1 → p2, screen
// px), only the stretch from u_t0 (the tail) to u_t1 (the head) burning. thinnest and faintest at the tail, it runs
// through the colours a real one shows: a faint rose at the tail, pale gold along the body, white touched with green
// at the head (u_col: the tail, u_hot: the head), with a small soft head and no blob. u_w: core width, u_k: brightness
export const METEOR_FS = `#version 300 es
${COMMON}
${BEZ}
${HOLE}
in vec2 v_p; out vec4 o;
uniform vec2 u_p0, u_p1, u_p2; uniform float u_t0, u_t1, u_w, u_k, u_head; uniform vec3 u_col, u_hot;
void main() {
  vec2 dt = bez(v_p, u_p0, u_p1, u_p2); float t = dt.y, d = dt.x;
  float f = clamp((t - u_t0) / max(u_t1 - u_t0, 1e-4), 0., 1.);
  float on = smoothstep(u_t0, u_t0 + (u_t1 - u_t0) * .6, t) * (1. - smoothstep(u_t1, u_t1 + .003, t));
  float w = u_w * mix(.3, 1., f);
  float core = exp(-d * d / (w * w)), halo = exp(-d * d / (w * w * 10.)) * .12;
  vec3 gold = vec3(1., .8, .5);
  vec3 col = f < .55 ? mix(u_col, gold, smoothstep(0., .55, f)) : mix(gold, u_hot, smoothstep(.55, 1., f));
  vec2 hp = mix(mix(u_p0, u_p1, u_t1), mix(u_p1, u_p2, u_t1), u_t1) - v_p;
  float head = exp(-dot(hp, hp) / (u_w * u_w * 1.8)) * u_head;
  vec3 c = col * (core + halo) * on * pow(f, 1.6) + u_hot * head * .9;
  o = vec4(c * u_k * hole(), 1.);
}`;

// ---- the comet: a long tail curving back from the head (p0) out through p1 to p2, from a hair at the head to u_wt
// across at the end. white-hot by the head; further out it fans into soft parallel bands, the way the painted comets
// split their light, but in gentle colours: ice blue on the inner side, pale aqua, white down the middle, champagne
// gold, a dusty rose on the outer edge. combed into faint striae, a hot line down its middle near the head and a
// little dust glinting in it. p: screen px
export const COMET_FS = `#version 300 es
${COMMON}
${BEZ}
${HOLE}
in vec2 v_p; out vec4 o;
uniform vec2 u_p0, u_p1, u_p2; uniform float u_wh, u_wt, u_core, u_k, u_time, u_spark, u_side, u_clip;
void main() {
  vec2 dt = bez(v_p, u_p0, u_p1, u_p2); float t = dt.y;
  vec2 B = mix(mix(u_p0, u_p1, t), mix(u_p1, u_p2, t), t);
  vec2 T = normalize(mix(u_p1 - u_p0, u_p2 - u_p1, t) + 1e-5), q = v_p - B;
  float s = (T.x * q.y - T.y * q.x) * u_side, a = dot(q, T);
  float w = mix(u_wh, u_wt, pow(t, .6));
  // past either end, the light rounds off
  float cap = exp(-a * a / (w * w * .6 + 4.));
  float u = s / w;
  float comb = noise(vec2(u * 4. + t * 1.2, t * 4. - u_time * .05)), fine = noise(vec2(u * 11., t * 9. + 2.));
  float str = .5 + .62 * comb + .2 * fine;
  float body = exp(-u * u * 1.25);
  float env = pow(1. - t, 2.) * (.35 + .65 * smoothstep(0., .05, t)) * cap;
  // the bands part as the tail widens: five soft stripes across it, each its own colour
  float sp = mix(.2, 1., smoothstep(0., .45, t)), ws = 0.; vec3 cb = vec3(0);
  for (int i = 0; i < 5; i++) {
    float ui = (float(i) - 2.) * .4 * sp, gi = exp(-sq((u - ui) / .19));
    vec3 ci = i == 0 ? vec3(.5, .68, 1.) : i == 1 ? vec3(.55, .95, .9) : i == 2 ? vec3(1., .97, .93) : i == 3 ? vec3(1., .82, .55) : vec3(1., .58, .66);
    cb += mix(ci, vec3(1.), .3) * gi; ws += gi;
  }
  vec3 col = mix(vec3(1., .96, .9), cb / max(ws, 1e-3), smoothstep(.04, .3, t));
  vec3 c = col * body * str * env * (.7 + .4 * min(ws, 1.)) * 1.1;
  float cw = u_core * (1. + t * 4.);
  c += vec3(1., .94, .82) * exp(-s * s / (cw * cw)) * exp(-t * 9.) * 1.6 * cap;
  vec2 cell = floor(v_p / 5.);
  vec4 h = hash4(ivec2(cell) + ivec2(8192), 9u);
  float sd = length(v_p - (cell + .2 + .6 * h.xy) * 5.), tw = .5 + .5 * sin(u_time * (1. + 2. * h.w) + h.z * 60.);
  c += vec3(1., .78, .5) * step(.9, h.z) * exp(-sd * sd / .7) * tw * exp(-u * u) * pow(1. - t, .8) * smoothstep(.03, .15, t) * cap * u_spark * 1.2;
  c *= mix(.22, 1., smoothstep(u_clip - 30., u_clip + 10., v_p.y)) * hole();
  o = vec4(c * u_k, 1.);
}`;

