// the land close in, drawn by the graphics chip: tens of thousands of points sit in one buffer and the same projection as
// horizon.js's `put` runs in the shader, so a zoom costs the page nothing. horizon.js stamps the picture onto its own canvas,
// where the labels cut their holes. look and weight follow `dot` over there
const VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 a; layout(location = 1) in float c; // lon, lat, brightness, distance from home; country
uniform vec2 S, C, W, Q, H; uniform vec3 P, A; uniform vec4 V[4]; uniform float D, R, Z, U, O, K, M, E, F; uniform vec2 I, J;
out float al; out float lv; out float px;
const float T = .017453292;
float turn(float d){ return mod(d + 180., 360.) - 180.; }
void main(){
  // on the way in each point comes out of the coarse one it belongs to
  float lo = mix(-180. + (floor((a.x + 180.) / 3.) + .5) * 3., a.x, U), la = mix(84. - (floor((84. - a.y) / 2.88) + .5) * 2.88, a.y, U);
  float deep = Q.y - (la - Q.x) * W.y, an = turn(lo - Z) * W.x / R, rr = R - deep; vec2 p = C + vec2(rr * sin(an), -rr * cos(an));
  float l = sin(a.y * T) * P.x + cos(a.y * T) * P.y * cos((a.x - P.z) * T), lit = smoothstep(-.12, .14, l), sw = 0.;
  if (H.y > .02) { float d = (a.w - H.x) / 4.2; sw = exp(-d * d) * min(1., H.y * 2.2); }
  for (int i = 0; i < 3; i++) if (V[i].w > 0.) { float d = (length(vec2(turn(a.x - V[i].x) * cos(a.y * T), a.y - V[i].y)) / 3. - V[i].z * mix(12., 7., M)) / mix(1.5, .8, M); sw = max(sw, exp(-d * d) * V[i].w); }
  sw = min(sw, 1.);
  float on = abs(c - I.x) < .5 ? J.x : abs(c - I.y) < .5 ? J.y : 0.;
  float v = clamp(mix(a.z * 1.25, 1., lit) * .62 + sw * .5 + on * mix(.4, .2, K), 0., 1.);
  float side = min(1., min((p.x + 10.) / 40., (S.x - p.x + 10.) / 40.)), foot = smoothstep(0., 1., (S.y - p.y + 4.) / 84.);
  al = O * mix(1., mix(E, 1., on), step(.5, F)) * mix(.22, 1., clamp(mix(a.z * a.z, .78, lit) + sw + on * mix(1., .5, K), 0., 1.)) * smoothstep(0., .3, deep / 90.) * max(0., side) * max(0., foot);
  lv = l * .5 + .5; px = A.x * (.5 + v * .85) * mix(1., 1.1, K) * 2. * D;
  bool gone = rr < R * .3 || abs(an) > 1.4 || al < .004 || c < .5; gl_Position = gone ? vec4(2., 2., 2., 1.) : vec4(p.x / S.x * 2. - 1., 1. - p.y / S.y * 2., 0., 1.); gl_PointSize = px + 1.;
}`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D T; uniform float K; in float al; in float lv; in float px; out vec4 o;
void main(){ vec2 q = abs(gl_PointCoord - .5) * (px + 1.); float e = K > .5 ? clamp(px * .5 - length(q) + .5, 0., 1.) : clamp(px * .5 - q.x + .5, 0., 1.) * clamp(px * .5 - q.y + .5, 0., 1.); float a = al * e * min(1., px); o = vec4(texture(T, vec2(lv, .5)).rgb * a, a); }`;

// sets: arrays of [lon, lat, brightness, distance, country]. colours: css colours from darkest to brightest light, evenly spaced
export function makeDots(sets, colour, round) {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true }); if (!gl) return null;
  const pr = gl.createProgram(), sh = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].map(([t, s]) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(pr, x); return x; }); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { if (import.meta.env.DEV) console.error('foot dots', sh.map((x) => gl.getShaderInfoLog(x)).join('\n')); return null; }
  gl.useProgram(pr); const u = {}; for (const k of ['S', 'C', 'W', 'Q', 'H', 'P', 'A', 'V', 'D', 'R', 'Z', 'U', 'O', 'K', 'M', 'E', 'F', 'I', 'J']) u[k] = gl.getUniformLocation(pr, k);
  const vao = sets.map((s) => { const v = gl.createVertexArray(), f = new Float32Array(s); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16); return [v, f.length / 5]; });
  const N = 128, ink = new Uint8Array(N * 4); for (let i = 0; i < N; i++) ink.set([...colour(i / (N - 1) * 2 - 1), 255], i * 4);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, ink); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(u.K, round ? 1 : 0);
  let w = 0, h = 0, d = 1; const api = {
    canvas: cv, lost: false,
    size(a, b, r) { w = a; h = b; d = r; cv.width = Math.round(w * d); cv.height = Math.round(h * d); },
    // G the projection, sun {dec, lon}, rings [lon, lat, how far, strength], wave [front, gust], on [[country, amount] x 2],
    // open 0..1, layers [set, alpha, how far out of the coarse dots, radius, dimming of the rest]
    draw({ G, sun, rings, wave, on, open, layers }) {
      const R = Math.PI / 180, v = new Float32Array(16); rings.slice(-3).forEach((r, i) => v.set(r, i * 4));
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.S, w, h); gl.uniform2f(u.C, G.x, G.y); gl.uniform2f(u.W, G.wx, G.px); gl.uniform2f(u.Q, G.lat, G.down); gl.uniform2f(u.H, ...wave); gl.uniform3f(u.P, Math.sin(sun.dec), Math.cos(sun.dec), sun.lon); gl.uniform4fv(u.V, v); gl.uniform1f(u.D, d); gl.uniform1f(u.R, G.r); gl.uniform1f(u.Z, G.lon); gl.uniform1f(u.M, open);
      gl.uniform2f(u.I, on[0]?.[0] ?? -9, on[1]?.[0] ?? -9); gl.uniform2f(u.J, on[0]?.[1] ?? 0, on[1]?.[1] ?? 0);
      for (const [set, alpha, part, r, rest] of layers) { if (alpha < .004) continue; gl.uniform1f(u.O, alpha); gl.uniform1f(u.U, part); gl.uniform3f(u.A, r, 0, 0); gl.uniform1f(u.E, rest); gl.uniform1f(u.F, rest < 1 ? 1 : 0); gl.bindVertexArray(vao[set][0]); gl.drawArrays(gl.POINTS, 0, vao[set][1]); }
    },
    destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
  cv.addEventListener('webglcontextlost', () => { api.lost = true; }); return api;
}
