// the sky over the globe: one small shader, meant to look printed rather than lit. a single run of colour goes from the page's
// own white (or black) down to the edge of the world, bending with it on the way; a flat sun stands behind the edge at the
// height it really has; grain and a slow unevenness keep it from looking machine made. mixed in oklab

// from high up: clean, no grain. the page falls away into black, and all the colour is in a thin band of air on the edge: blue at
// night, orange round a setting sun, a cold blue with a white line in the morning
const O_AT = [0, .12, .25, .42, .66, .86, .96, 1];
const ON = ['#ffffff', '#dfe8f5', '#7089b4', '#15213f', '#050812', '#08183d', '#1552cc', '#c4e8ff'], OD = ['#ffffff', '#e4f0fb', '#9ac3e9', '#3f7ebd', '#174681', '#215fa8', '#77baf0', '#ffffff'];
const O_SET = [[-.5, ON], [-.22, ON], [-.1, ['#ffffff', '#ece8ec', '#907f8a', '#271c26', '#09070b', '#250e08', '#b04812', '#ffd9a8']], [0, ['#ffffff', '#f7ece4', '#b79385', '#38211f', '#0d0707', '#431607', '#ea7119', '#fff4dc']], [.12, ['#ffffff', '#f4eee9', '#b9a9a5', '#4a4a58', '#17223a', '#3a3a4c', '#e0a873', '#ffffff']], [.26, OD], [.9, OD]];
const O_RISE = [[-.5, ON], [-.22, ON], [-.1, ['#ffffff', '#e2eaf4', '#7690b0', '#142540', '#04070f', '#072445', '#2a7fc0', '#ffe9cf']], [0, ['#ffffff', '#e8f0f7', '#89a6bf', '#18324b', '#050b14', '#0b3a60', '#66b4e0', '#fff6e6']], [.12, ['#ffffff', '#e9f2f9', '#96b7d3', '#31608c', '#113253', '#1a5486', '#8ec8ea', '#ffffff']], [.26, OD], [.9, OD]];
// and under a black page there's nothing to fall away from
const inky = (keys) => keys.map(([l, c]) => [l, ['#000000', '#020303', '#040607', '#070a0d', ...c.slice(4)]]);
const O_LAND = [[-.5, ['#0a1328', '#04060d']], [-.22, ['#0a1328', '#04060d']], [-.1, ['#14131b', '#07070c']], [0, ['#1d1614', '#0a090c']], [.12, ['#173354', '#0b1c33']], [.26, ['#1f5792', '#103562']], [.9, ['#1f5792', '#103562']]];

const lin = (v) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), gam = (v) => (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055), memo = {};
const lab = (h) => memo[h] ||= (() => { const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255)), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; })();
const unlab = ([L, a, b], fine) => { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map((v) => { v = Math.max(0, Math.min(1, gam(Math.max(0, v)))) * 255; return fine ? v : Math.round(v); }); };
const blend = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
// meadow: one unbroken field of colour from the page down to the foot of it. there is no hill drawn: the ground is the same light
// going on past the horizon and sinking into something deep. eight colours above the edge, six below, at these places (1 is the
// edge, 2 the foot), joined by a smooth curve in oklab so no stop shows as a line
const M_AT = [0, .15, .3, .45, .6, .74, .88, 1, 1.05, 1.12, 1.23, 1.4, 1.64, 2];
const M_NIGHT = ['#ffffff', '#ebf0f8', '#bdcde4', '#829fc8', '#5274aa', '#3a5d95', '#2f5186', '#284878', '#22406c', '#1b365e', '#152b4c', '#10213b', '#0b182c', '#07101d'];
const M_NOON = ['#ffffff', '#f7fbfe', '#e7f4fc', '#d2e9f8', '#bbddf3', '#a4d0ec', '#8cc2e2', '#76b3d5', '#64a5c9', '#4f93b9', '#387ba1', '#256288', '#184b6e', '#103655'];
const M_SET = [[-.5, M_NIGHT], [-.24, M_NIGHT],
  [-.1, ['#ffffff', '#edf2f8', '#c8d7ea', '#9cb4d4', '#8d9dbb', '#ae959f', '#db947f', '#ee9f76', '#c9775f', '#8f5253', '#563c4a', '#2f2c3f', '#191f31', '#0d1421']],
  [0, ['#ffffff', '#f5f8f9', '#dfeaee', '#d0dedd', '#ecdcba', '#f8cb94', '#f5ae7f', '#f0946f', '#cf6d55', '#9a4a45', '#66343d', '#432833', '#2a1f2c', '#191722']],
  [.07, ['#ffffff', '#f5f8f9', '#dfeaee', '#d0dedd', '#eedfba', '#f9cf95', '#f7b47f', '#f29c70', '#d37657', '#a05347', '#6a3b40', '#462c36', '#2b222e', '#1a1923']],
  [.18, ['#ffffff', '#f7fafa', '#e5f0f1', '#d6e7e3', '#ebe8cd', '#f9dfa9', '#fbcb88', '#f6b375', '#dc9562', '#ad6f58', '#704c4b', '#443843', '#2a2833', '#1a1b26']], [.36, M_NOON], [.9, M_NOON]];
const M_RISE = [[-.5, M_NIGHT], [-.24, M_NIGHT],
  [-.1, ['#ffffff', '#eef4fa', '#cddcee', '#a2bddd', '#9db3d2', '#bfb8c7', '#e5bcb0', '#f5c4a2', '#cb988b', '#8f7a83', '#556176', '#2f455e', '#1a2d44', '#0e1b2c']],
  [0, ['#ffffff', '#f4f8fc', '#e0ebf6', '#cbddf0', '#d8dde6', '#efd8d3', '#fad0bd', '#fcd3b0', '#e2b29f', '#ab8f91', '#6b7486', '#3d5670', '#243b54', '#152638']],
  [.07, ['#ffffff', '#f4f9fc', '#dfedf6', '#c9e0f0', '#d6e1e6', '#efdfd3', '#fbd8be', '#fdd9b2', '#e4bda3', '#af9f97', '#6c7f8b', '#3e6075', '#254358', '#162b3b']],
  [.18, ['#ffffff', '#f4fafc', '#def0f7', '#c6e4f0', '#cde5ea', '#e4ebde', '#f6e7ca', '#fae0b8', '#dccbb0', '#a3b0ac', '#648b9a', '#386783', '#214964', '#143249']], [.36, M_NOON], [.9, M_NOON]];
// under a black page the same light, coming up out of the dark
const DIM = [0, .05, .13, .28, .5, .73, .92];
const hex = (c) => '#' + unlab(c).map((v) => v.toString(16).padStart(2, '0')).join('');
const dim = (keys) => keys.map(([l, c]) => [l, c.map((x, i) => (i < 7 ? hex(lab(x).map((v) => v * DIM[i])) : x))]);
// a curve through the stops that never overshoots them (fritsch and carlson)
const slopes = (r, X) => r.map((_, i) => r[0].map((_, c) => { const d = (n) => (r[n + 1][c] - r[n][c]) / (X[n + 1] - X[n]), z = r.length - 1; if (!i) return d(0); if (i === z) return d(z - 1); const a = d(i - 1), b = d(i); if (a * b <= 0) return 0; const p = X[i] - X[i - 1], q = X[i + 1] - X[i]; return 3 * (p + q) / ((2 * q + p) / a + (q + 2 * p) / b); }));
const curve = (r, m, t, X) => { let j = 1; while (X[j] < t && j < X.length - 1) j++; const w = X[j] - X[j - 1], u = Math.max(0, Math.min(1, (t - X[j - 1]) / w)), v = u * u, x = v * u; return r[j].map((q, c) => (2 * x - 3 * v + 1) * r[j - 1][c] + (x - 2 * v + u) * w * m[j - 1][c] + (3 * v - 2 * x) * q + (x - v) * w * m[j][c]); };
const SKINS = { meadow: { at: M_AT, nx: 256, land: M_SET.map(([l, c]) => [l, [c[9], c[13]]]), runs: [M_SET, M_RISE, dim(M_SET), dim(M_RISE)] }, orbit: { at: O_AT, nx: 96, land: O_LAND, runs: [O_SET, O_RISE, inky(O_SET), inky(O_RISE)] } };
const LO = -.5, HI = .9, NY = 72;
// the row of colours for a height of the sun, then the colour part of the way along it
const row = (keys, l) => { let j = 1; while (keys[j][0] < l && j < keys.length - 1) j++; const [a, p] = keys[j - 1], [b, q] = keys[j], k = Math.max(0, Math.min(1, (l - a) / (b - a))); return p.map((c, i) => blend(lab(c), lab(q[i]), k)); };
const along = (r, t, AT) => { let j = 1; while (AT[j] < t && j < AT.length - 1) j++; const k = (t - AT[j - 1]) / (AT[j] - AT[j - 1]); return blend(r[j - 1], r[j], k); };

const VS = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D T; uniform vec2 S, C, M; uniform float D, R, L, U, P, A, K; uniform vec3 G, X, Y;
out vec4 o;
float hour = 0.;
vec3 sky(float t, float page){ float x = K > .5 ? (clamp(t, 0., 1.) * 95. + .5) / 96. : (clamp(t, 0., 2.) * 127.5 + .5) / 256., y = (clamp((hour + .5) / 1.4, 0., 1.) * 71. + .5) / 288.; return mix(texture(T, vec2(x, y + page)).rgb, texture(T, vec2(x, y + page + .25)).rgb, U); }
float n(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float v(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(n(i), n(i + vec2(1, 0)), f.x), mix(n(i + vec2(0, 1)), n(i + 1.), f.x), f.y); }
float star(vec2 p, float g, float few){ vec2 i = floor(p / g), f = p / g - i; if (n(i + 7.) > few) return 0.; vec2 at = .2 + .6 * vec2(n(i + 19.), n(i + 43.)); float m = n(i + 91.); return smoothstep(.75 + m * .85, .1, length((f - at) * g)) * (.4 + .6 * m); }
void field(vec2 p, float edge){
  float dx = p.x - C.x, off = dx / S.x, under = p.y - edge, pg = P > .5 ? 0. : .5;
  hour = L - G.z * min(off * off * .22, .07);
  // two slow swells lean on the light so it is never a ruler's gradient, more in the sky than in the ground
  float t = under < 0. ? p.y / max(edge, 1.) : 1. + under / max(S.y - edge, 1.);
  float lean = (v(vec2(p.x / S.x * 2.6 + 3., p.y * .0045)) - .5) * .11 + (v(vec2(p.x / S.x * 1.3 + 11., p.y * .002 + 5.)) - .5) * .09;
  t += lean * smoothstep(.04, .45, t) * mix(.22, 1., smoothstep(1.02, .7, t));
  vec3 r = sky(t, pg);
  float night = smoothstep(-.02, -.22, L) * smoothstep(P > .5 ? .12 : .22, P > .5 ? .35 : .5, t) * smoothstep(1.02, .72, t);
  if (night > .01) { vec2 e = p + M; r += night * vec3(.95, .97, 1.) * (star(e, 13., .1) * .55 + star(e + 300., 41., .5) * .95); }
  // the sun goes down into the haze, not behind an edge: its foot takes the colour of the air and thins out
  float s = length(p - G.xy), sink = smoothstep(edge + A * .05, edge - A * 1.05, p.y);
  float air = exp(-s * s / (A * A * 9.)); r = mix(r, vec3(1., .93, .78), G.z * .3 * air * smoothstep(edge + A * 1.6, edge - A * .4, p.y));
  vec3 disc = mix(sky(.93, pg), vec3(1., .965, .86), smoothstep(A * 1.1, -A * .7, p.y - G.y));
  r = mix(r, disc, G.z * sink * smoothstep(.9, -.9, s - A));
  float g = n(gl_FragCoord.xy) + n(gl_FragCoord.xy + 57.) - 1.;
  o = vec4(r + g * .024 * smoothstep(.03, .4, t) * mix(1., .6, smoothstep(1.1, 1.6, t)), 1.);
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, S.y * D - gl_FragCoord.y) / D; float dx = p.x - C.x, edge = C.y - sqrt(max(0., R * R - dx * dx)), under = p.y - edge;
  if (K < .5) { field(p, edge); return; }
  // away from the sun it's already later: the warm light gathers round it and the ends of the edge cool toward night
  float off = dx / S.x; hour = L - G.z * mix(min(off * off * .1, .1), .17 * (1. - exp(-off * off * 7.)) * smoothstep(.35, 1., p.y / max(edge, 1.)), K);
  // every column runs its whole length from the page to the edge, so the colour is flat at the top and bends to the globe below
  float t = p.y / max(edge, 1.);
  float soft = t + (v(vec2(p.x * .0021 + 3., p.y * .009)) - .5) * mix(.03, .09, smoothstep(-.2, 0., L)) * smoothstep(0., .4, t) * smoothstep(1., .8, t) * (1. - K);
  // the page breaks up into the dark as grain, not as a band of grey
  float gr = n(floor(p * 1.5)) + n(floor(p * 1.5) + 57.) - 1.; soft += gr * .035 * (1. - K) * smoothstep(.03, .2, t) * smoothstep(.66, .36, t);
  float glow = K > .5 ? exp(-length((p - G.xy) * vec2(.75, 1.15)) / (S.x * .035 + 26.)) : exp(-dot((p - G.xy) * vec2(.8, 1.25), (p - G.xy) * vec2(.8, 1.25)) / (S.x * 60. + 9000.));
  vec3 r = sky(soft, P > .5 ? 0. : .5);
  float night = smoothstep(.0, -.2, L) * smoothstep(P > .5 ? .4 : .1, P > .5 ? .62 : .3, t) * smoothstep(1., .86, t);
  if (night > .01) { vec2 e = p + M; r += night * vec3(1., .95, .85) * (star(e, mix(11., 8., K), mix(.11, .2, K)) * .75 + star(e + 300., 37., .55) * 1.1); }
  // the sun: a flat disc with a soft air round it
  float s = length(p - G.xy); if (K > .5 && P < 2.) r += (1. - r) * vec3(1., .5, .2) * G.z * (1. - U * .75) * .42 * exp(-s / (S.x * .1 + 60.));
  vec3 disc = mix(vec3(1., .93, .74), vec3(1., .985, .93), smoothstep(0., .3, L));
  r = mix(r, disc, G.z * mix(.34, .92, K) * glow); r = mix(r, disc, G.z * smoothstep(mix(.8, A, K), -.8, s - A));
  if (under > -1.) {
    vec3 land = mix(X, Y, smoothstep(0., 1., clamp(under / (S.y - C.y + R) * 1.5, 0., 1.)));
    land = mix(land, sky(1., P > .5 ? 0. : .5), K * (.8 * exp(-under / 2.2) + .15 * exp(-under / 60.) + G.z * .6 * glow));
    // the hill is one clean surface: the air lies on it near the edge, and the sun, when it's low, leaves a soft pool of light under itself
    if (K < .5) { vec3 air = sky(1., P > .5 ? 0. : .5); land = mix(land, air, .12 * exp(-under / 34.) + .16 * exp(-under / 120.)); land = mix(land, air, G.z * .3 * exp(-off * off * 14.) * exp(-under / 80.)); }
    r = mix(r, land, smoothstep(-.6, .6, under));
  }
  r += K * G.z * step(0., under) * vec3(1., .62, .34) * .2 * exp(-off * off * 60.) * exp(-under / 90.);
  float g = n(gl_FragCoord.xy) + n(gl_FragCoord.xy + 57.) - 1.;
  o = vec4(r + g * mix(.05 * smoothstep(.04, .5, t), .008, K), 1.);
}`;

export function makeSky(cv, skin = 'meadow') {
  const { at, land, runs, nx: NX } = SKINS[skin], top = at[at.length - 1];
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  let w = 0, h = 0, dpr = 1, dead = !gl, last = '';
  const u = {};
  if (gl) {
    const pr = gl.createProgram(), sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(pr, x); return x; };
    const f = [sh(gl.VERTEX_SHADER, VS), sh(gl.FRAGMENT_SHADER, FS)]; gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { dead = true; if (import.meta.env.DEV) console.error('foot sky', f.map((x) => gl.getShaderInfoLog(x)).join('\n')); }
    else {
      gl.useProgram(pr); for (const k of 'TSCMDRLUPAKGXY') u[k] = gl.getUniformLocation(pr, k);
      // half floats: eight bits show as steps when a gradient is this long
      const px = new Float32Array(NX * NY * 4 * 4); let q = 0;
      for (const keys of runs) for (let y = 0; y < NY; y++) { const r = row(keys, LO + (HI - LO) * y / (NY - 1)), m = skin === 'meadow' ? slopes(r, at) : null; for (let x = 0; x < NX; x++) { const t = x / (NX - 1) * top; px.set([...unlab(m ? curve(r, m, t, at) : along(r, t, at), m ? 1 : 0).map((v) => v / 255), 1], q); q += 4; } }
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, NX, NY * 4, 0, gl.RGBA, gl.FLOAT, px);
      for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    }
  }
  cv.addEventListener('webglcontextlost', () => { dead = true; last = ''; });
  return {
    size(a, b) { w = a; h = b; dpr = Math.min(1.5, devicePixelRatio || 1); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); last = ''; },
    // x, y the globe's middle; r its radius; l the sun's height; up 1 in the morning; sun [x, y, strength]; disc its radius;
    // drift the stars' shift; page 1 white, 0 black
    draw(o) {
      const key = JSON.stringify(o); if (key === last || !w) return; last = key;
      const [a, b] = row(land, o.l).map((x) => unlab(x));
      if (dead) { // no webgl: the same colours as a plain gradient
        const keys = runs[(o.page > .5 ? 0 : 2) + (o.up > .5 ? 1 : 0)], c = row(keys, o.l).map((x) => `rgb(${unlab(x).join(' ')})`), y = o.y - o.r; cv.style.visibility = 'hidden';
        cv.parentElement.style.background = `radial-gradient(circle at ${o.x}px ${o.y}px, rgb(${b.join(' ')}) ${o.r - 260}px, rgb(${a.join(' ')}) ${o.r}px, ${at.slice(0, 8).reverse().map((t, i) => `${c[7 - i]} ${o.r + 1 + (1 - t) * y}px`).join(', ')})`; return;
      }
      gl.viewport(0, 0, cv.width, cv.height); gl.uniform1i(u.T, 0); gl.uniform2f(u.S, w, h); gl.uniform2f(u.C, o.x, o.y); gl.uniform2f(u.M, ...o.drift); gl.uniform3f(u.G, ...o.sun); gl.uniform3f(u.X, ...a.map((v) => v / 255)); gl.uniform3f(u.Y, ...b.map((v) => v / 255));
      for (const [k, x] of Object.entries({ D: dpr, R: o.r, L: o.l, U: o.up, P: o.page, A: o.disc, K: skin === 'orbit' ? 1 : 0 })) gl.uniform1f(u[k], x);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() { gl?.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
