// the sky over the globe: one small shader. a single run of colour goes from the page's own white (or black) down to the edge of the
// world, bending with it on the way, mixed in oklab. from up here space is black at every hour, noon too: the page falls away into it
// and the hour is all in the thin band of air on the edge and in the ground under it. blue at night, orange round a setting sun, a
// cold blue with a white line in the morning, a clear bright blue by day
const O_AT = [0, .12, .25, .42, .66, .86, .96, 1];
const ON = ['#ffffff', '#dfe8f5', '#7089b4', '#15213f', '#050812', '#08183d', '#1552cc', '#c4e8ff'], OD = ['#ffffff', '#e2ebf7', '#7893c2', '#182a50', '#060d1e', '#0a2a62', '#2b84ec', '#f4fbff'];
const O_SET = [[-.5, ON], [-.22, ON], [-.1, ['#ffffff', '#ece8ec', '#907f8a', '#271c26', '#09070b', '#250e08', '#b04812', '#ffd9a8']], [0, ['#ffffff', '#f7ece4', '#b79385', '#38211f', '#0d0707', '#431607', '#ea7119', '#fff4dc']], [.12, ['#ffffff', '#f4eee9', '#b9a9a5', '#332a34', '#0a0c18', '#33222c', '#dc9c66', '#fffaf0']], [.26, OD], [.9, OD]];
const O_RISE = [[-.5, ON], [-.22, ON], [-.1, ['#ffffff', '#e2eaf4', '#7690b0', '#142540', '#04070f', '#072445', '#2a7fc0', '#ffe9cf']], [0, ['#ffffff', '#e8f0f7', '#89a6bf', '#18324b', '#050b14', '#0b3a60', '#66b4e0', '#fff6e6']], [.12, ['#ffffff', '#e9f2f9', '#7f9dc0', '#17304f', '#06101f', '#0c3a68', '#5cb0ec', '#fbfdff']], [.26, OD], [.9, OD]];
// and under a black page there's nothing to fall away from
const inky = (keys) => keys.map(([l, c]) => [l, ['#000000', '#020303', '#040607', '#070a0d', ...c.slice(4)]]);
const O_LAND = [[-.5, ['#0a1328', '#04060d']], [-.22, ['#0a1328', '#04060d']], [-.1, ['#14131b', '#07070c']], [0, ['#1d1614', '#0a090c']], [.12, ['#17396a', '#071327']], [.26, ['#1b5cb0', '#061734']], [.9, ['#1b5cb0', '#061734']]];

const lin = (v) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), gam = (v) => (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055), memo = {};
const lab = (h) => memo[h] ||= (() => { const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255)), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; })();
const unlab = ([L, a, b]) => { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map((v) => { v = Math.max(0, Math.min(1, gam(Math.max(0, v)))) * 255; return Math.round(v); }); };
const blend = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
const LO = -.5, HI = .9, NY = 72, NX = 96;
// the row of colours for a height of the sun, then the colour part of the way along it
const row = (keys, l) => { let j = 1; while (keys[j][0] < l && j < keys.length - 1) j++; const [a, p] = keys[j - 1], [b, q] = keys[j], k = Math.max(0, Math.min(1, (l - a) / (b - a))); return p.map((c, i) => blend(lab(c), lab(q[i]), k)); };
const along = (r, t, AT) => { let j = 1; while (AT[j] < t && j < AT.length - 1) j++; const k = (t - AT[j - 1]) / (AT[j] - AT[j - 1]); return blend(r[j - 1], r[j], k); };

const VS = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D T; uniform vec2 S, C, M; uniform float D, R, L, U, P, A; uniform vec3 G, X, Y;
out vec4 o;
float hour = 0.;
vec3 sky(float t){ float x = (clamp(t, 0., 1.) * 95. + .5) / 96., y = (clamp((hour + .5) / 1.4, 0., 1.) * 71. + .5) / 288. + (P > .5 ? 0. : .5); return mix(texture(T, vec2(x, y)).rgb, texture(T, vec2(x, y + .25)).rgb, U); }
float n(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float star(vec2 p, float g, float few){ vec2 i = floor(p / g), f = p / g - i; if (n(i + 7.) > few) return 0.; vec2 at = .2 + .6 * vec2(n(i + 19.), n(i + 43.)); float m = n(i + 91.); return smoothstep(.75 + m * .85, .1, length((f - at) * g)) * (.4 + .6 * m); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, S.y * D - gl_FragCoord.y) / D; float dx = p.x - C.x, edge = C.y - sqrt(max(0., R * R - dx * dx)), under = p.y - edge;
  // every column runs its whole length from the page to the edge, so the colour is flat at the top and bends to the globe below
  float off = dx / S.x, t = p.y / max(edge, 1.);
  // away from the sun it's already later: the warm light gathers round it and the ends of the edge cool toward night
  hour = L - G.z * .17 * (1. - exp(-off * off * 7.)) * smoothstep(.35, 1., t);
  vec3 r = sky(t);
  // the stars are there by day too, only fainter
  float night = mix(.5, 1., smoothstep(.0, -.2, L)) * smoothstep(P > .5 ? .4 : .1, P > .5 ? .62 : .3, t) * smoothstep(1., .86, t);
  if (under < 0. && night > .01) { vec2 e = p + M; r += night * vec3(1., .95, .85) * (star(e, 8., .2) * .75 + star(e + 300., 37., .55) * 1.1); }
  // the sun: a flat disc with a soft air round it
  float s = length(p - G.xy), glow = exp(-length((p - G.xy) * vec2(.75, 1.15)) / (S.x * .035 + 26.));
  r += (1. - r) * vec3(1., .5, .2) * G.z * (1. - U * .75) * .42 * exp(-s / (S.x * .1 + 60.));
  vec3 disc = mix(vec3(1., .93, .74), vec3(1., .985, .93), smoothstep(0., .3, L));
  r = mix(r, disc, G.z * .92 * glow); r = mix(r, disc, G.z * smoothstep(A, -.8, s - A));
  if (under > -1.) {
    vec3 land = mix(X, Y, smoothstep(0., 1., clamp(under / (S.y - C.y + R) * 1.5, 0., 1.)));
    land = mix(land, sky(1.), .8 * exp(-under / 2.2) + .15 * exp(-under / 60.) + G.z * .6 * glow);
    r = mix(r, land, smoothstep(-.6, .6, under));
  }
  r += G.z * step(0., under) * vec3(1., .62, .34) * .2 * exp(-off * off * 60.) * exp(-under / 90.);
  o = vec4(r + (n(gl_FragCoord.xy) + n(gl_FragCoord.xy + 57.) - 1.) * .008, 1.);
}`;

export function makeSky(cv) {
  const runs = [O_SET, O_RISE, inky(O_SET), inky(O_RISE)];
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  let w = 0, h = 0, dpr = 1, dead = !gl, last = '', ready = !gl, asked = null, gone = false;
  const u = {};
  // built in three short tasks, so a weak phone keeps scrolling while it's still a screen away: the shaders go off to compile,
  // then the colours, then the first picture. a draw that comes early waits for the last of them
  const later = (fn) => setTimeout(() => { if (!gone) fn(); }, 0);
  if (gl) {
    const pr = gl.createProgram(), sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(pr, x); return x; };
    const f = [sh(gl.VERTEX_SHADER, VS), sh(gl.FRAGMENT_SHADER, FS)]; gl.linkProgram(pr);
    const px = new Float32Array(NX * NY * 4 * 4);
    const colours = (n) => {
      let q = n * NX * NY * 4;
      for (let y = 0; y < NY; y++) { const r = row(runs[n], LO + (HI - LO) * y / (NY - 1)); for (let x = 0; x < NX; x++) { const c = unlab(along(r, x / (NX - 1), O_AT)); px[q] = c[0] / 255; px[q + 1] = c[1] / 255; px[q + 2] = c[2] / 255; px[q + 3] = 1; q += 4; } }
      if (n < runs.length - 1) later(() => colours(n + 1)); else later(finish);
    };
    const finish = () => {
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { dead = true; if (import.meta.env.DEV) console.error('foot sky', f.map((x) => gl.getShaderInfoLog(x)).join('\n')); }
      else {
        gl.useProgram(pr); for (const k of 'TSCMDRLUPAGXY') u[k] = gl.getUniformLocation(pr, k);
        // half floats: eight bits show as steps when a gradient is this long
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, NX, NY * 4, 0, gl.RGBA, gl.FLOAT, px);
        for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
      }
      ready = true; if (asked) api.draw(asked);
    };
    later(() => colours(0));
  }
  cv.addEventListener('webglcontextlost', () => { dead = true; last = ''; });
  const api = {
    size(a, b) { w = a; h = b; dpr = Math.min(1.5, devicePixelRatio || 1); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); last = ''; },
    // x, y the globe's middle; r its radius; l the sun's height; up 1 in the morning; sun [x, y, strength]; disc its radius;
    // drift the stars' shift; page 1 white, 0 black
    draw(o) {
      if (!ready) { asked = o; return; }
      const key = JSON.stringify(o); if (key === last || !w) return; last = key;
      const [a, b] = row(O_LAND, o.l).map((x) => unlab(x));
      if (dead) { // no webgl: the same colours as a plain gradient
        const keys = runs[(o.page > .5 ? 0 : 2) + (o.up > .5 ? 1 : 0)], c = row(keys, o.l).map((x) => `rgb(${unlab(x).join(' ')})`), y = o.y - o.r; cv.style.visibility = 'hidden'; cv.parentElement.setAttribute('data-drawn', '');
        cv.parentElement.style.background = `radial-gradient(circle at ${o.x}px ${o.y}px, rgb(${b.join(' ')}) ${o.r - 260}px, rgb(${a.join(' ')}) ${o.r}px, ${[...O_AT].reverse().map((t, i) => `${c[7 - i]} ${o.r + 1 + (1 - t) * y}px`).join(', ')})`; return;
      }
      gl.viewport(0, 0, cv.width, cv.height); gl.uniform1i(u.T, 0); gl.uniform2f(u.S, w, h); gl.uniform2f(u.C, o.x, o.y); gl.uniform2f(u.M, ...o.drift); gl.uniform3f(u.G, ...o.sun); gl.uniform3f(u.X, ...a.map((v) => v / 255)); gl.uniform3f(u.Y, ...b.map((v) => v / 255));
      for (const [k, x] of Object.entries({ D: dpr, R: o.r, L: o.l, U: o.up, P: o.page, A: o.disc })) gl.uniform1f(u[k], x);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      cv.parentElement.setAttribute('data-drawn', '');
    },
    destroy() { gone = true; gl?.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
  return api;
}
