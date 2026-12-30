// night · small flowers of light as sprites, for the seam below the garden. Each kind is
// drawn once by a shader in the spirit of the light butterflies (petals whose reach the noise pushes around, threads
// along them, a hot core, each colour channel a little off for a prismatic fringe), three frames apart in time, then
// crossfaded on a 2d canvas with 'lighter'. dev only, never shipped.

// petal: the falloff tint. heart: the colour near the core. n: petals
export const KINDS = {
  frost: { petal: [.72, .84, 1], heart: [1, .66, .34], n: 6, seed: 1.7 },
  cobalt: { petal: [.3, .5, 1], heart: [.78, .9, 1], n: 5, seed: 4.1 },
  rose: { petal: [1, .5, .68], heart: [1, .86, .62], n: 5, seed: 7.3 },
  amber: { petal: [1, .66, .3], heart: [1, .95, .8], n: 6, seed: 2.9 },
};
const SIZE = 128, FRAMES = 3;

const VS = `#version 300 es
out vec2 v_uv;
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); v_uv = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
in vec2 v_uv; out vec4 o;
uniform vec3 u_petal, u_heart; uniform float u_n, u_seed, u_t;
float sq(float x) { return x * x; }
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 q = v_uv * 2. - 1.;
  float r = length(q), a = atan(q.y, q.x) + u_seed;
  vec3 c;
  for (int k = 0; k < 3; k++) {
    float off = float(k) - 1., ak = a + off * .03, sec = 6.2832 / u_n;
    // the nearest petal's own frame: along its axis and across it
    float id = floor((ak + sec * .5) / sec), dl = ak - id * sec;
    float vane = vn(vec2(id * 3.7 + u_seed, u_t * .7));
    float along = r * cos(dl), across = r * sin(dl);
    // a pointed oval petal, each its own length; a touch wider in red so the edges fringe
    float Lp = (.4 + .14 * vane) * (1. + .05 * off), t = clamp(along / Lp, 0., 1.);
    float w = .13 * (1. + .08 * off) * pow(max(sin(t * 3.1416), 0.), .75) + .004;
    float e = sq(across / w) + sq(max(along - Lp, 0.) / .05);
    float body = exp(-e * 1.3) * step(0., along) * (.35 + .4 * (1. - t));
    // the edges catch the most light
    float rim = exp(-sq(sqrt(e) - 1.) * 9.) * .45 * step(0., along) * smoothstep(.02, .15, t);
    float fine = vn(vec2(dl * 60., along * 9. - u_t * .5));
    float halo = exp(-e * .18) * .16;
    c[k] = (body + rim) * (.8 + .4 * fine) + halo + .75 * exp(-r * r * 420.) + .22 * exp(-r * r * 55.);
  }
  float L = max(c.r, max(c.g, c.b));
  vec3 tint = mix(u_heart, u_petal, smoothstep(.03, .26, r));
  vec3 col = mix(c * tint * tint, c, smoothstep(.5, 1.1, L));
  col += u_petal * u_petal * .2 * exp(-r * r * 7.);
  col *= 1. - smoothstep(.72, .98, r);
  col = min(col, vec3(1.));
  o = vec4(col, max(col.r, max(col.g, col.b)));
}`;

let cache = null;
// { frost: [canvas × 3], ... } or null without webgl2 (then nothing draws; the night still works)
export function blooms() {
  if (cache !== null) return cache;
  const cv = document.createElement('canvas'); cv.width = cv.height = SIZE;
  const gl = cv.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return (cache = false);
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
  gl.bindVertexArray(gl.createVertexArray());
  const u = n => gl.getUniformLocation(p, n);
  cache = {};
  for (const [name, k] of Object.entries(KINDS)) {
    cache[name] = Array.from({ length: FRAMES }, (_, i) => {
      gl.uniform3f(u('u_petal'), ...k.petal); gl.uniform3f(u('u_heart'), ...k.heart);
      gl.uniform1f(u('u_n'), k.n); gl.uniform1f(u('u_seed'), k.seed); gl.uniform1f(u('u_t'), i * 1.4);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const c = document.createElement('canvas'); c.width = c.height = SIZE; c.getContext('2d').drawImage(cv, 0, 0);
      return c;
    });
  }
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return cache;
}

// one bloom at (x, y), size css px across (its glow included), alive: frames crossfade over t (s). call inside
// ctx.globalCompositeOperation = 'lighter'
export function drawBloom(ctx, kind, x, y, size, a = 1, t = 0, spin = 0) {
  const set = blooms()?.[kind];
  if (!set || a <= .004 || size < 1) return;
  const f = ((t * .45) % FRAMES + FRAMES) % FRAMES, i = Math.floor(f), w = f - i;
  ctx.save(); ctx.translate(x, y); if (spin) ctx.rotate(spin);
  ctx.globalAlpha = a * (1 - w); ctx.drawImage(set[i], -size / 2, -size / 2, size, size);
  ctx.globalAlpha = a * w; ctx.drawImage(set[(i + 1) % FRAMES], -size / 2, -size / 2, size, size);
  ctx.restore();
}

const glowSprites = new Map();
function glowSprite(rgb) {
  const key = rgb.join(',');
  let cv = glowSprites.get(key);
  if (cv) return cv;
  const S = 32, h = S / 2;
  cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g2 = cv.getContext('2d'), gr = g2.createRadialGradient(h, h, 0, h, h, h);
  const [R, G, B] = rgb.map(v => Math.round(v * 255));
  gr.addColorStop(0, `rgba(${R},${G},${B},1)`);
  gr.addColorStop(.25, `rgba(${R},${G},${B},.35)`);
  gr.addColorStop(1, `rgba(${R},${G},${B},0)`);
  g2.fillStyle = gr; g2.fillRect(0, 0, S, S);
  glowSprites.set(key, cv);
  return cv;
}
// a point of light: a seed, a firefly, a star's glow (blits cached radial sprite instead of allocating a gradient per seed)
export function drawGlow(ctx, x, y, r, rgb, a = 1) {
  if (a <= .004) return;
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = a;
  ctx.drawImage(glowSprite(rgb), x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = prev;
}

export const ease = v => 1 - Math.pow(1 - Math.min(1, Math.max(0, v)), 3);
export const back = v => { v = Math.min(1, Math.max(0, v)); const c = 1.6; return 1 + (c + 1) * Math.pow(v - 1, 3) + c * Math.pow(v - 1, 2); };
// a 2d canvas that matches its css box at the device's pixel ratio; returns false when nothing changed
export function fit(cv) {
  const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d);
  if (cv.width === w && cv.height === h) return false;
  cv.width = w; cv.height = h; return true;
}
