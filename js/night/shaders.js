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
// never band. premultiplied: a body hides what's behind it by its own coverage, light alone only as much as a screen
// blend would
export const OUT_FS = `#version 300 es
${COMMON}
in vec2 v_uv; out vec4 o;
uniform sampler2D u_scene, u_bloom; uniform float u_bk, u_fade; uniform vec4 u_shade[4], u_shadeK;
void main() {
  vec4 sc = texture(u_scene, v_uv);
  vec3 c = sc.rgb + texture(u_bloom, v_uv).rgb * u_bk;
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
  float cov = clamp(sc.a, 0., 1.) * (1. - sh) * u_fade;
  vec2 px = gl_FragCoord.xy;
  vec3 s = toSrgb(c) + (hash4(ivec2(px), 5u).y - .5) / 255.;
  s = clamp(s, 0., 1.);
  o = vec4(s, max(cov, dot(s, vec3(1. / 3.))));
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
uniform vec2 u_beat;  // a beat of light: how far out it has run, how strong (0: none, and nothing changes)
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
    if (u_beat.y > 0.) c[k] += I * u_beat.y * (exp(-sq((r - u_beat.x - .06 * off) / .2)) + .3 * exp(-sq((r - u_beat.x * .5) / .24)));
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

// ---- falling stars, one instance each. a star hangs, lets go and runs down a way that bows a little; nothing is
// carried between frames. every point of the line is lit by how long ago the head passed it: bright and fine just
// behind, then a trail that widens, goes ragged and dissolves, so a whole sky of them draws in one call.
// local space: x along the way from its start, y across it (down is negative); the way is y = -u_bend x²
export const FALL_EASE = 1.25;
export const FALL_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 a_path;   // start x, y (css px), length, the second it appears
layout(location = 1) in vec4 a_look;   // seconds it runs, core half-width px, brightness, warmth
layout(location = 2) in vec4 a_life;   // seconds the trail stays, head glow radius px, seconds it hangs first, seed
uniform vec2 u_view, u_dir; uniform float u_T, u_cut, u_bend;
out vec2 v_p; out vec2 v_s;
flat out vec4 v_look, v_life; flat out vec3 v_run;   // run: length, how far the head is, seconds since it appeared
void main() {
  float u = u_T - a_path.w, hang = a_life.z, L = a_path.z;
  // not yet, long gone, or never to set out: nothing to draw
  if (u < 0. || u > hang + a_look.x + a_life.x || a_path.w > u_cut) { gl_Position = vec4(2., 2., 0., 1.); return; }
  float head = L * pow(clamp((u - hang) / a_look.x, 0., 1.), ${FALL_EASE.toFixed(3)});
  float pad = max(3.1 * a_life.y, 9. * a_look.y + 6.), far = head + pad;
  vec2 q = vec2(gl_VertexID & 1, (gl_VertexID >> 1) & 1);
  v_p = vec2(mix(-pad, far, q.x), mix(-u_bend * far * far - pad, pad, q.y));
  vec2 p = a_path.xy + u_dir * v_p.x + vec2(-u_dir.y, u_dir.x) * v_p.y;
  v_s = p; v_look = a_look; v_life = a_life; v_run = vec3(L, head, u);
  gl_Position = vec4(p.x / u_view.x * 2. - 1., 1. - p.y / u_view.y * 2., 0., 1.);
}`;

export const FALL_FS = `#version 300 es
${COMMON}
${HOLE}
in vec2 v_p; out vec4 o;
flat in vec4 v_look, v_life; flat in vec3 v_run;
uniform float u_k, u_bend; uniform float u_ridge[33]; uniform vec3 u_moon;
// the name's ivory and the moon's blue: the only two colours
const vec3 IVORY = vec3(1., .9, .68), ICE = vec3(.84, .91, 1.), BLUE = vec3(.34, .53, 1.);
void main() {
  float px = 1. / u_dpr, x = v_p.x;
  float L = v_run.x, head = v_run.y, u = v_run.z;
  float dur = v_look.x, w = v_look.y, wake = v_life.x, R = v_life.y, hang = max(v_life.z, .15), seed = v_life.w;
  float on = clamp(x, 0., head), f = on / L;
  // seconds since the head passed here, and how old the trail is for its shape
  float age = max(u - v_life.z - dur * pow(f, ${(1 / FALL_EASE).toFixed(4)}), 0.), a = min(age / wake, 1.);
  float bow = v_p.y + u_bend * x * x;
  // most of a quad is empty sky: leave it before any of the costly parts
  if (abs(bow) > (abs(x - head) < 3.1 * R ? max(17. * w, 3.1 * R) : 17. * w)) { o = vec4(0.); return; }
  // high winds pull an old trail out of true
  float rag = (sin(x * .043 + seed * 37.) * .6 + sin(x * .019 + seed * 91.) * .4) * smoothstep(.02, .7, a) * w * 2.6;
  float past = max(-x, 0.) + max(x - head, 0.);
  float d = length(vec2(past, bow)), dw = length(vec2(past, bow - rag));
  // a star's light along its own way: it kindles, burns fullest past the middle and thins to nothing
  float burn = smoothstep(0., .22, f) * (1. - smoothstep(.55, 1., f));
  // ---- the fresh line: a fine core in a tight sheath, narrowing as it cools
  float tau = dur * .17 + .07, hot = exp(-age / tau);
  float wr = w * (.38 + .62 * exp(-age / (tau * 1.8))), wd = max(wr, .7 * px);
  float core = exp(-sq(d / wd)) * (wr / wd) * hot + exp(-sq(d / (w * 3.6))) * hot * .1;
  // ---- the trail: a soft band that spreads and thins, with a fine grain in the big ones
  float sw = w * (1.2 + 4.2 * sqrt(a)), stay = sq(1. - a) * smoothstep(0., tau * 1.5, age);
  float trail = exp(-sq(dw / sw)) * stay * .11 * sqrt(w / sw * 2.) + exp(-sq(dw / max(w * .62, .65 * px))) * stay * .17;
  vec2 cell = floor(vec2(x, v_p.y - rag) / 1.7);
  float grain = R > 5. && a > .1 ? smoothstep(.9, 1., fract(sin(dot(cell, vec2(12.9898, 78.233)) + seed * 91.) * 43758.5453)) * exp(-sq(dw / (sw * .9)))
    * sq(1. - a) * smoothstep(.1, .3, a) * smoothstep(5., 9., R) * (.65 + .35 * sin(u * 4. + x * .37)) : 0.;
  // ---- the head: it swells where it hangs, then burns as it goes and is out before the line's end
  float swell = smoothstep(0., hang, u), run = clamp((u - v_life.z) / dur, 0., 1.);
  float alive = swell * (1. - smoothstep(.72, 1., run));
  vec2 hp = vec2(x - head, v_p.y + u_bend * head * head);
  float r = length(hp), pr = w * .95, pd = max(pr, .7 * px), gr = max(R * mix(.3, 1., swell), .5);
  float point = exp(-sq(r / pd)) * (pr / pd) * 1.25 * alive;
  float glow = (exp(-sq(r / (gr * .5))) * .3 + exp(-r / (gr * .75)) * .055 * (1. - smoothstep(1.6, 3.1, r / gr))) * alive;
  vec3 lit = mix(ICE, IVORY, v_look.w);
  vec3 col = mix(lit, BLUE, smoothstep(0., tau * 2.8, age));
  // the brighter of line and point, never their sum, so the head doesn't stack into a blob
  vec3 c = max(col * core * burn, mix(lit, vec3(1.), .55) * point) + mix(BLUE, lit, .22) * trail * burn
    + mix(BLUE, ICE, .5) * grain * .2 * burn + lit * glow;
  // it sets behind the hills, and dims round the moon
  float i = clamp(v_s.x / u_view.x * 32., 0., 31.999); int k = int(i);
  float ridge = mix(u_ridge[k], u_ridge[k + 1], fract(i));
  float vis = (1. - smoothstep(ridge - 30., ridge + 2., v_s.y)) * smoothstep(u_moon.z * 1.1, u_moon.z * 2.6, length(v_s - u_moon.xy));
  o = vec4(c * v_look.z * u_k * vis * hole(), 1.);
}`;

// the river under a falling star: its light broken on the swells into short glints, spreading toward the bank
export const GLINT_FS = `#version 300 es
${COMMON}
in vec2 v_s; out vec4 o;
uniform float u_time, u_k, u_x, u_yw, u_shore, u_w;
void main() {
  float dw = v_s.y - u_yw, depth = max(u_shore - u_yw, 1.);
  float n = noise(vec2(v_s.x / 13. + sin(v_s.y * .7) * .6, v_s.y / 2.3 - u_time * 1.2)) * .68
    + noise(vec2(v_s.x / 5., v_s.y / 1.4 + u_time * 1.8)) * .32;
  float spread = u_w * (.55 + dw * .022);
  float column = exp(-sq((v_s.x - u_x + (noise(vec2(v_s.y / 5., u_time * .9)) - .5) * spread) / spread));
  float edge = smoothstep(0., 3., dw) * (1. - smoothstep(depth * .5, depth, dw));
  o = vec4(mix(vec3(.6, .73, 1.), vec3(1., .9, .68), .25) * smoothstep(.55, .78, n) * column * edge * u_k, 1.);
}`;
