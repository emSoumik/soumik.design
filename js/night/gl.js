// night · a small WebGL2 kit: programs, a fullscreen triangle, half-float targets, textures and a
// bloom chain. programs compile in the background (settle) so the night can be built ahead without a stall.
export function createGL(canvas, { bloom = false, ...opts } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance', ...opts });
  if (!gl) return null;
  gl.getExtension('EXT_color_buffer_float');
  gl.getExtension('OES_texture_float_linear');
  const G = { gl };

  // programs compile in the background: nothing asks for their status until they're needed, so the driver can work
  // on them off the main thread (KHR_parallel_shader_compile says when each is done without waiting for it)
  const par = gl.getExtension('KHR_parallel_shader_compile'), progs = [];
  const WAYS = [['byte', 0], ['half', 0], ['byte', 'over'], ['half', 'over']];
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const fail = (s, src) => {
    const log = gl.getShaderInfoLog(s), lines = src.split('\n').map((l, i) => `${i + 1}: ${l}`).join('\n');
    return new Error(`[night] shader: ${log}\n${lines}`);
  };
  // a program with its uniform locations looked up on first use. it's checked (and throws if broken) the first time
  // it's used, or by G.settle() before then
  // optional: left out of ready() and settle(); it's checked on its first use, so a broken one is only missed.
  // ways: how the night draws it, [target, blend] pairs settle() draws it in once (see warm); draw: its own warm-up
  // draw, for a program fed by a vertex array rather than the fullscreen triangle
  G.program = (vs, fs, { optional = false, ways = WAYS, draw = null } = {}) => {
    const p = gl.createProgram(), sv = sh(gl.VERTEX_SHADER, vs), sf = sh(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, sv); gl.attachShader(p, sf); gl.linkProgram(p);
    const locs = {};
    const loc = n => n in locs ? locs[n] : (locs[n] = gl.getUniformLocation(p, n));
    const P = {
      p, ok: false, ways, draw,
      done: () => P.ok || !par || gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR),
      check() {
        if (P.ok) return P;
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
          for (const [s, src] of [[sv, vs], [sf, fs]]) if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw fail(s, src);
          throw new Error('[night] link: ' + gl.getProgramInfoLog(p));
        }
        P.ok = true; return P;
      },
      use() { if (!P.ok) P.check(); gl.useProgram(p); return this; },
      f(n, ...v) { const l = loc(n); if (l) gl[`uniform${v.length}f`](l, ...v); return this; },
      i(n, v) { const l = loc(n); if (l) gl.uniform1i(l, v); return this; },
      tex(n, unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); return this.i(n, unit); },
      m3(n, m) { const l = loc(n); if (l) gl.uniformMatrix3fv(l, false, m); return this; },
    };
    if (!optional) progs.push(P);
    return P;
  };
  // every program so far compiled and linked? never waits (without the extension it can't tell, and says yes)
  G.ready = () => progs.every(P => P.done());
  // how far the driver has got, 0 … 1, for the loading cue; null where it can't tell (no extension: done() says yes)
  G.par = !!par;
  G.progress = () => par ? progs.filter(P => P.done()).length / Math.max(1, progs.length) : null;
  // resolves once every program is built, checked and drawn once into a 1 x 1 target (a driver may only finish a
  // shader on its first draw, so that happens now, not on the night's first frame). rejects if one is broken
  G.settle = () => G.settling ||= new Promise((res, rej) => {
    // a driver that never says it's done gets asked outright after a while (that waits, but only once)
    const t0 = performance.now();
    const poll = () => {
      if (gl.isContextLost()) return rej(new Error('[night] context lost'));
      if (!G.ready() && performance.now() - t0 < 8000) return setTimeout(poll, 16);
      try { progs.forEach(P => P.check()); warm(); res(G); } catch (e) { rej(gl.isContextLost() ? new Error('[night] context lost') : e); }
    };
    // never inside the caller's task; without the extension, give the driver's own threads a moment first
    setTimeout(poll, par ? 0 : 100);
  });
  // a driver builds a pipeline for each way a program is drawn (the target's kind, the blend; some build the blend
  // into the shader), slowly the first time. so each program is drawn once in just the ways the night draws it, and
  // the canvas only while it's hidden (by day it is; the drift shows it)
  function warm() {
    const T = { byte: G.target(1, 1, { byte: true }), half: G.target(1, 1), canvas: null };
    const hidden = getComputedStyle(gl.canvas).display === 'none';
    // no texture on the units the samplers read: a target's own texture left bound there is a feedback loop, and the draw is dropped
    for (let u = 3; u >= 0; u--) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, null); }
    for (const P of progs) for (const [t, b] of P.ways) {
      if (t === 'canvas' && !hidden) continue;
      G.bind(T[t]);
      if (b === 'light') { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); }
      else if (b) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, b === 'add' ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND);
      gl.useProgram(P.p); (P.draw || G.fullscreen)();
    }
    gl.disable(gl.BLEND); gl.useProgram(null); G.bind(null);
    // (no reads back from the driver here: one would hold the page until every pipeline above is built)
    if (hidden) { gl.clearColor(0, 0, 0, gl.getContextAttributes().alpha ? 0 : 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.clearColor(0, 0, 0, 0); }
    T.byte.free(); T.half.free();
    // send it now: left in the queue it would only be built when the night's first resize waits on it, on the press
    gl.flush();
  }

  // the fullscreen triangle every post pass draws
  G.FS_VS = `#version 300 es
  out vec2 v_uv;
  void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); v_uv = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
  const emptyVao = gl.createVertexArray();
  G.fullscreen = () => { gl.bindVertexArray(emptyVao); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  // a quad whose corners the vertex shader places itself
  G.quad = () => { gl.bindVertexArray(emptyVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  // raw bytes, for the garden's id map and the per-plant state
  G.bytes = (w, h, data) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  G.bytesUpdate = (t, w, h, data) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data); };

  // a render target: rgba16f, linear filtered, clamped. byte: plain rgba8, for a cache of what the canvas itself shows
  G.target = (w, h, { byte = false } = {}) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (byte) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { t, fb, w, h, free() { gl.deleteTexture(t); gl.deleteFramebuffer(fb); } };
  };
  // a target's texture onto whatever is bound, pixel for pixel
  const COPY = G.program(G.FS_VS, `#version 300 es
  precision highp float;
  uniform sampler2D u_src; out vec4 o;
  void main() { o = texelFetch(u_src, ivec2(gl_FragCoord.xy), 0); }`, { ways: [['canvas', 0], ['byte', 0]] });
  G.copy = T => { gl.disable(gl.BLEND); COPY.use().tex('u_src', 0, T.t); G.fullscreen(); };
  G.bind = (T) => { gl.bindFramebuffer(gl.FRAMEBUFFER, T ? T.fb : null); gl.viewport(0, 0, T ? T.w : gl.drawingBufferWidth, T ? T.h : gl.drawingBufferHeight); };

  // an image (or canvas) as a texture. mips for the photographs, so far guests and defocus can sample soft levels
  G.texture = (src, { mips = true, nearest = false } = {}) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    if (mips && !nearest) gl.generateMipmap(gl.TEXTURE_2D);
    const min = nearest ? gl.NEAREST : mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, mag = nearest ? gl.NEAREST : gl.LINEAR;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  G.update = (t, src) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); };

  // ---- bloom: a mip chain down (13-tap, with a soft-knee threshold on the first step), then back up with a tent,
  // each level added onto the one above. compiled only on contexts that use bloom (light.js), never on world.js
  const DOWN_FS = `#version 300 es
  precision highp float;
  in vec2 v_uv; out vec4 o;
  uniform sampler2D u_src; uniform vec2 u_px; uniform float u_first, u_knee, u_thresh;
  vec3 s(vec2 d) { return texture(u_src, v_uv + d * u_px).rgb; }
  void main() {
    vec3 a = s(vec2(-2, -2)), b = s(vec2(0, -2)), c = s(vec2(2, -2)), d = s(vec2(-1, -1)), e = s(vec2(1, -1));
    vec3 f = s(vec2(-2, 0)), g = s(vec2(0, 0)), h = s(vec2(2, 0)), i = s(vec2(-1, 1)), j = s(vec2(1, 1));
    vec3 k = s(vec2(-2, 2)), l = s(vec2(0, 2)), m = s(vec2(2, 2));
    vec3 col = (d + e + i + j) * .125 + (a + c + k + m) * .03125 + (b + f + h + l) * .0625 + g * .125;
    if (u_first > .5) {
      float br = max(col.r, max(col.g, col.b));
      float soft = clamp(br - u_thresh + u_knee, 0., 2. * u_knee); soft = soft * soft / (4. * u_knee + 1e-4);
      col *= max(soft, br - u_thresh) / max(br, 1e-4);
    }
    o = vec4(col, 1.);
  }`;
  const UP_FS = `#version 300 es
  precision highp float;
  in vec2 v_uv; out vec4 o;
  uniform sampler2D u_src; uniform vec2 u_px; uniform float u_r;
  vec3 s(vec2 d) { return texture(u_src, v_uv + d * u_px * u_r).rgb; }
  void main() {
    vec3 c = s(vec2(0)) * 4. + (s(vec2(-1, 0)) + s(vec2(1, 0)) + s(vec2(0, -1)) + s(vec2(0, 1))) * 2.
           + s(vec2(-1, -1)) + s(vec2(1, -1)) + s(vec2(-1, 1)) + s(vec2(1, 1));
    o = vec4(c / 16., 1.);
  }`;
  let DOWN = bloom ? G.program(G.FS_VS, DOWN_FS, { ways: [['half', 0]] }) : null;
  let UP = bloom ? G.program(G.FS_VS, UP_FS, { ways: [['half', 'add']] }) : null;
  let chain = [];
  G.bloomSize = (w, h, levels = 6) => {
    chain.forEach(T => T.free()); chain = [];
    let cw = w, ch = h;
    for (let i = 0; i < levels; i++) { cw = Math.max(1, cw >> 1); ch = Math.max(1, ch >> 1); chain.push(G.target(cw, ch)); }
  };
  // returns the top of the chain: the whole halo at half resolution
  G.bloom = (src, { thresh = 1, knee = .5 } = {}) => {
    DOWN ||= G.program(G.FS_VS, DOWN_FS, { optional: true, ways: [['half', 0]] });
    UP ||= G.program(G.FS_VS, UP_FS, { optional: true, ways: [['half', 'add']] });
    gl.disable(gl.BLEND);
    let from = src;
    chain.forEach((T, i) => {
      G.bind(T);
      DOWN.use().tex('u_src', 0, from.t).f('u_px', 1 / from.w, 1 / from.h).f('u_first', i ? 0 : 1).f('u_thresh', thresh).f('u_knee', knee);
      G.fullscreen(); from = T;
    });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = chain.length - 1; i > 0; i--) {
      const lo = chain[i], hi = chain[i - 1];
      G.bind(hi);
      UP.use().tex('u_src', 0, lo.t).f('u_px', 1 / lo.w, 1 / lo.h).f('u_r', 1);
      G.fullscreen();
    }
    gl.disable(gl.BLEND);
    return chain[0];
  };
  G.free = () => { chain.forEach(T => T.free()); chain = []; };
  return G;
}
