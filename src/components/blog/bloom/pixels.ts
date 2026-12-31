// one real flower on a sheet of its own backdrop, and the pixels it can break into. webgl2, one quad, drawn only while something moves.
// a pixel is a square of the picture in one colour. squares come in halving sizes, all on one grid, and the biggest one that the
// disturbance at its middle can hold wins, so they pack like a mosaic and never overlap
import { getDeviceProfile } from '../../../../js/device.js';
import { onDensity } from '../../../../js/device.js';

const WEAK = getDeviceProfile().lowEnd;
const VS = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D A,B;uniform vec2 res;uniform float dpr,cell,sheet,wave,rest,split,seed;uniform vec2 at,heart;uniform vec4 trail[14];
out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
// css px from the top left to the sheet: it stands on the bottom edge, its middle on the middle
vec2 uv(vec2 p){float s=max(res.y,res.x/sheet);return vec2((p.x-res.x*.5)/(s*sheet)+.5,1.-(res.y-p.y)/s);}
// how broken up it is here, 0 to 1
float field(vec2 c){
  float f=0.;
  for(int i=0;i<14;i++){vec4 t=trail[i];if(t.w>0.){float d=length(c-t.xy)/t.z;f=max(f,t.w*exp(-d*d*2.2));}}
  if(wave>=0.){float d=(wave-length(c-at))/(res.y*.3);f=max(f,smoothstep(-.35,.12,d)*(1.-smoothstep(.12,1.1,d)));}
  // at rest, the tips on one side have come apart
  if(rest>0.){vec2 q=(c-heart)/res.y;float away=dot(q,normalize(vec2(-.72,-.5)));f=max(f,.63*rest*smoothstep(.03,.3,away+(n(c/46.+seed)-.5)*.2)*(1.-smoothstep(.36,.62,length(q))));}
  if(split>=0.){f=max(f,c.x>split?.4+.26*n(c/70.):0.);}
  return f;
}
vec3 pick(vec2 c,float lod){bool b=wave>=0.&&length(c-at)<wave-res.y*.02;vec2 u=uv(c);return b?textureLod(B,u,lod).rgb:textureLod(A,u,lod).rgb;}
// how far a colour is from the backdrop at that height: the flower breaks up, the air round it doesn't
float solid(vec2 c,vec3 q){vec2 u=uv(c);bool b=wave>=0.&&length(c-at)<wave-res.y*.02;vec3 l=b?textureLod(B,vec2(.03,u.y),6.).rgb:textureLod(A,vec2(.03,u.y),6.).rgb,r=b?textureLod(B,vec2(.97,u.y),6.).rgb:textureLod(A,vec2(.97,u.y),6.).rgb;return smoothstep(.09,.2,distance(q,mix(l,r,smoothstep(.3,.7,u.x))));}
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y*dpr-gl_FragCoord.y)/dpr;vec3 col=vec3(-1.);
  for(int l=4;l>=0;l--){
    float s=cell*exp2(float(l));vec2 g=floor(p/s),c=(g+.5)*s;float f=field(c)+(h(g+float(l)*7.1)-.5)*.16;
    if(f>.12+float(l)*.19){
      float k=max(res.y,res.x/sheet),lod=max(0.,log2(s/k*float(textureSize(A,0).y))-.6),r=h(g+9.7);
      vec3 q=pick(c,lod);float on=split>=0.?1.:solid(c,q);
      // off the flower: a few cells carry a colour that came away from it, fewer the further they got
      if(on<.5&&l<4){vec2 from=c-normalize(c-heart)*res.y*(.02+.13*r*r);vec3 w=pick(from,lod);if(solid(from,w)>.6&&h(g+1.9)>.62+.3*r){q=mix(q,w,.92-.5*r);on=1.;}}
      if(on<.5)continue;
      col=q*(1.+(h(g+3.3)-.5)*.13);break;}
  }
  if(col.r<0.){col=textureLod(A,uv(p),0.).rgb;if(wave>=0.)col=mix(textureLod(B,uv(p),0.).rgb,col,smoothstep(wave-res.y*.3,wave,length(p-at)));}
  if(split>=0.&&abs(p.x-split)<.75)col=mix(col,vec3(1),.9);
  // the figure's flower stands in the page's own dark, not on a sheet
  if(split>=0.){vec2 u=uv(p);vec3 bg=mix(textureLod(A,vec2(.03,u.y),6.).rgb,textureLod(A,vec2(.97,u.y),6.).rgb,smoothstep(.3,.7,u.x));if(abs(p.x-split)>=.75)col=max(col-bg*1.12,0.)+vec3(7.,8.,11.)/255.;}
  // a little grain, so the backdrop never bands
  o=vec4(col+(h(floor(gl_FragCoord.xy)+.5)-.5)*.018,1);
}`;
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export type Bloom = { name: string; heart: [number, number]; low: number };   // heart: the middle of the flower on the wide sheet; low: how far down it is on the phone's
export const BLOOMS: Bloom[] = [{ name: 'iris', heart: [.5, 0.56], low: 0.662 }, { name: 'glass', heart: [.5, .59], low: 0.639 }, { name: 'tulip', heart: [.5, .64], low: 0.659 }, { name: 'lotus', heart: [.5, .626], low: 0.635 }];

export class Pixels {
  g: WebGL2RenderingContext; u: Record<string, WebGLUniformLocation | null> = {}; tex = new Map<string, Promise<WebGLTexture>>(); a!: WebGLTexture; b: WebGLTexture | null = null;
  w = 0; hh = 0; dpr = 1; trail: { x: number; y: number; r: number; t: number }[] = []; trailBuf = new Float32Array(56); wave = -1; at = [0, 0]; rest = 0; split = -1; heart: [number, number] = [.5, .55]; phone = false; raf = 0; t0 = 0; ready = false; done: (() => void) | null = null; now: Bloom | null = null; sheet = 2; want = 0;
  constructor(public cv: HTMLCanvasElement, public ext: 'avif' | 'webp') {
    const g = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!g) throw 0; this.g = g;
    const sh = (t: number, s: string) => { const x = g.createShader(t)!; g.shaderSource(x, s); g.compileShader(x); return x; }, P = g.createProgram()!; g.attachShader(P, sh(g.VERTEX_SHADER, VS)); g.attachShader(P, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(P);
    if (!g.getProgramParameter(P, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(P) ?? 'link'); g.useProgram(P); g.bindVertexArray(g.createVertexArray());
    for (const k of ['A', 'B', 'res', 'dpr', 'cell', 'sheet', 'wave', 'rest', 'split', 'seed', 'at', 'heart', 'trail']) this.u[k] = g.getUniformLocation(P, k); g.uniform1i(this.u.A, 0); g.uniform1i(this.u.B, 1);
    new ResizeObserver(() => { const was = this.phone; this.size(); if (this.now && was !== this.phone && this.wave < 0) void this.show(this.now).catch(() => {}); else { this.draw(performance.now()); this.wake(); } }).observe(cv); this.size(); onDensity(() => { this.size(); this.draw(performance.now()); }); cv.addEventListener('webglcontextlost', () => { this.ready = false; cv.style.opacity = '0'; });
  }
  size() { const w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w || !h) return; this.w = w; this.hh = h; this.dpr = Math.min(devicePixelRatio || 1, WEAK ? 1.25 : 2); this.cv.width = Math.round(w * this.dpr); this.cv.height = Math.round(h * this.dpr); this.phone = w / h < .66; }
  mid(b: Bloom): [number, number] { return [b.heart[0], this.phone ? b.low : b.heart[1]]; }
  async pic(key: string, ext: string) { const r = await fetch(`/assets/blog/bloom/${key}.${ext}`); if (!r.ok) throw new Error(key); return createImageBitmap(await r.blob()); }
  load(name: string) {
    const key = name + (this.phone ? '-p' : ''); let t = this.tex.get(key); if (t) return t;
    t = (async () => { const i = await this.pic(key, this.ext).catch(() => this.pic(key, 'webp')); const { g } = this, x = g.createTexture()!; g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, x); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, i); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return x; })();
    this.tex.set(key, t); t.catch(() => this.tex.delete(key)); return t;
  }
  async show(b: Bloom) { const k = ++this.want, t = await this.load(b.name); if (k !== this.want) return; this.a = t; this.now = b; this.fit(b); this.ready = true; this.draw(performance.now()); }
  fit(b: Bloom) { this.heart = this.mid(b); this.sheet = this.phone ? .5 : 2; }
  // a ring of pixels goes out from where you touched, and what it leaves behind is the next flower
  async turn(b: Bloom, x: number, y: number) { if (still) return this.show(b); const shape = this.phone, t = await this.load(b.name); if (shape !== this.phone) return this.show(b);  this.b = t; this.at = [x, y]; this.t0 = performance.now(); this.wave = 0; await new Promise<void>((r) => { this.done = () => { this.now = b; if (shape !== this.phone) void this.show(b).then(r, () => r()); else { this.fit(b); r(); } }; this.wake(); }); }
  touch(x: number, y: number, r = 90) { if (still) return; const l = this.trail[this.trail.length - 1], t = performance.now(); if (l && Math.hypot(l.x - x, l.y - y) < 16 && t - l.t < 260) { l.t = Math.max(l.t, t - 90); this.wake(); return; } this.trail.push({ x, y, r, t }); if (this.trail.length > 14) this.trail.shift(); this.wake(); }
  wake() { if (!this.raf) this.raf = requestAnimationFrame((t) => this.tick(t)); }
  tick(t: number) {
    this.raf = 0; if (!this.ready) return; this.trail = this.trail.filter((k) => t - k.t < 1300);
    if (this.wave >= 0) { const far = Math.hypot(Math.max(this.at[0], this.w - this.at[0]), Math.max(this.at[1], this.hh - this.at[1])) + this.hh * .36, k = Math.min(1, (t - this.t0) / 1500), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; this.wave = Math.max(0, e * far - 1); if (k === 1) { this.a = this.b!; this.b = null; this.wave = -1; const d = this.done; this.done = null; d?.(); } }
    this.draw(t); if (this.trail.length || this.wave >= 0) this.wake();
  }
  draw(t: number) {
    if (!this.ready || !this.w) return; const { g, u } = this; g.viewport(0, 0, this.cv.width, this.cv.height); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.a); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.b ?? this.a);
    const sheet = this.sheet, s = Math.max(this.hh, this.w / sheet), k = this.trailBuf;
    k.fill(0);
    for (let i = 0; i < this.trail.length; i++) {
      const q = this.trail[i], a = (t - q.t) / 1300, up = Math.min(1, a * 9), o = i * 4;
      k[o] = q.x; k[o + 1] = q.y; k[o + 2] = q.r * (.75 + .5 * a); k[o + 3] = Math.max(0, up * (1 - a) ** 1.4);
    }
    g.uniform2f(u.res, this.w, this.hh); g.uniform1f(u.dpr, this.dpr); g.uniform1f(u.cell, this.w < 760 ? 4 : 5); g.uniform1f(u.sheet, sheet); g.uniform1f(u.wave, this.wave); g.uniform2f(u.at, this.at[0], this.at[1]); g.uniform1f(u.rest, this.rest); g.uniform1f(u.split, this.split); g.uniform1f(u.seed, 2.7);
    g.uniform2f(u.heart, this.w / 2 + (this.heart[0] - .5) * s * sheet, this.hh - (1 - this.heart[1]) * s); g.uniform4fv(u.trail, k); g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
