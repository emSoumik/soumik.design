// the purple line above the morning mist, drawn live: a viaduct, a ribbon to pull a red ball along, stations, and a train on the other
// track, in the hour before the sun's up. draws only when something changed
export { cx };
export const STATIONS = [0, 80, 160, 240];
const cx = (z: number) => 22 * Math.sin(z * .0105) + 6 * Math.sin(z * .023 + 1) - 6 * Math.sin(1);
export const RAIL = -2.3;
export const LOOKS = 6;
const JIT = [[0, 0], [-.31, .22], [.36, .08], [.05, -.39], [-.17, -.2], [.21, .4]];
export interface View { s: number; cam: number; train: number; ball: number; lift: number }
const FRAG = `#version 300 es
precision highp float; out vec4 o; uniform vec2 R; uniform vec3 E, X, Y, Z; uniform float F, S, T, B, L; uniform sampler2D K; uniform float KO; uniform vec2 J;
float cx(float z){ return 22.*sin(z*.0105)+6.*sin(z*.023+1.)-5.0488; }
float bx(vec3 p, vec3 b, float r){ vec3 d=abs(p)-b+r; return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-r; }
float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
int M; vec3 Q;
vec2 u(vec2 a, vec2 b){ return a.x<b.x?a:b; }
vec2 map(vec3 p){
  vec3 q=vec3(p.x-cx(p.z),p.y,p.z); Q=q; vec2 r=vec2(1e3,0.);
  // the deck, its girder and the two low walls
  float dk=max(abs(q.x)-4.9,abs(q.y+.35)-.35); r=vec2(dk,1.);
  float gw=mix(3.3,1.9,clamp((-q.y-.7)/1.7,0.,1.)); r=u(r,vec2(max(abs(q.x)-gw,abs(q.y+1.5)-.95)*.86,1.));
  r=u(r,vec2(max(abs(abs(q.x)-4.75)-.14,abs(q.y-.38)-.42)-.03,2.));
  float pz=mod(q.z+20.,40.)-20.; r=u(r,vec2(bx(vec3(q.x,q.y+22.,pz),vec3(1.25,20.4,.95),.5),1.)); r=u(r,vec2(bx(vec3(q.x,q.y+2.8,pz),vec3(2.7,.5,1.2),.3),1.));
  // the ribbon
  r=u(r,vec2(bx(vec3(q.x+2.3,q.y-.1,0.),vec3(.62,.12,1.),.1)*.95,3.));
  // stations: a platform beside the far track under one thin roof
  float sz=q.z-clamp(floor(q.z/80.+.5),0.,3.)*80.; vec3 k=vec3(q.x-7.,q.y,sz);
  if(q.x>3.5||abs(sz)<24.){ r=u(r,vec2(bx(k-vec3(0.,.1,0.),vec3(2.,.95,19.),.08),4.)); vec3 c=k-vec3(-.2,5.1+.035*(k.x+2.)*(k.x+2.),0.); r=u(r,vec2(bx(c,vec3(3.,.13,20.),.12)*.85,5.)); float lz=mod(sz+4.5,9.)-4.5; r=u(r,vec2(max(length(vec2(k.x-1.1,lz))-.13,max(abs(q.y-3.)-2.2,abs(sz)-18.5)),4.));
    r=u(r,vec2(max(abs(length(vec2(q.x+2.3,sz))-1.28)-.26,abs(q.y-.2)-.09)-.03,6.)); }
  // the train, on the far track
  if(T>-900.){ float zz=q.z-T+25.; float nose=smoothstep(20.,25.,zz); vec3 t=vec3(q.x-2.2,q.y-2.05-.12*nose*nose,zz); r=u(r,vec2((bx(t,vec3(1.45-.3*nose*nose,1.72-.42*nose*nose,25.),.52))*.92,7.)); }
  if(B>.01){ vec3 b=vec3(cx(S)-2.3,.22+1.18*B+L,S); r=u(r,vec2(length(p-b)-1.18*B,8.)); }
  return r; }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return n2(p)*.5+n2(p*2.1+3.7)*.27+n2(p*4.3+1.3)*.15+n2(p*8.7)*.08; }
vec3 SUN=normalize(vec3(-.5,.085,1.));
vec3 sky(vec3 d){ float y=max(d.y,0.), g=max(dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(-.22,0.,1.))),0.); vec3 c=mix(vec3(.56,.078,.022),vec3(.2,.088,.045),smoothstep(.0,.055,y)); c=mix(c,vec3(.085,.09,.105),smoothstep(.03,.135,y)); c=mix(c,vec3(.026,.036,.078),smoothstep(.1,.27,y)); c=mix(c,vec3(.0045,.006,.014),smoothstep(.2,.62,y)); return c*mix(.62,1.12,pow(g,3.)); }
float shd(vec3 p){ float r=1.,t=.12; for(int i=0;i<26;i++){ float h=map(p+SUN*t).x; r=min(r,9.*h/t); t+=clamp(h,.12,3.); if(r<.01||t>46.) break; } return smoothstep(0.,1.,r); }
void main(){ vec2 uv=((gl_FragCoord.xy+J)*2.-R)/R.y; float ridge=0., over=1.; vec3 d=normalize(X*uv.x+Y*uv.y+Z*F), p; float t=1.5, m=0.; 
  for(int i=0;i<150;i++){ p=E+d*t; vec2 h=map(p); float w=h.x*.93; if(h.x<.0009*t){ m=h.y; break; } t+=max(w,.004*t*.2); if(t>460.||(p.y<-26.&&d.y<0.)||(p.y>14.&&d.y>0.)) break; }
  float glow=0.;
  vec3 far=sky(vec3(d.x,max(d.y,.0),d.z)), c=sky(d);
  if(m>.5){ map(p); vec3 q=Q; vec2 e=vec2(1.,-1.)*max(.0012,.0007*t); vec3 n=normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);
    float px=t/R.y*2./F, ao=1.; { ao=0.; for(int i=1;i<5;i++){ float s=.22*float(i*i); ao+=clamp(map(p+n*s).x/s,0.,1.)*.25; } } vec3 a=vec3(.8,.79,.78); float g=.0, f0=.03, em=0.; vec3 ec=vec3(0.);
    if(m<1.5){ a=vec3(.76,.755,.76); if(n.y>.7){ float r=abs(abs(q.x-2.2)-.75); float rail=1.-smoothstep(.05,.05+px*1.4,r); float bed=1.-smoothstep(1.35,1.35+px*2.,abs(q.x-2.2)); a=mix(a,vec3(.6,.595,.6),bed); float sl=smoothstep(.16,.16+px*1.5,abs(mod(q.z,.9)-.45)); a=mix(a,a*mix(.82,1.,sl),bed*(1.-smoothstep(.12,.3,px))); a=mix(a,vec3(.93,.9,.88),rail*min(1.,.1/px)); g=rail*.8; } }
    else if(m<2.5) a=vec3(.9,.89,.88); else if(m<3.5){ float cut=smoothstep(-px,px,S-q.z)*smoothstep(-px,px,q.z)*B; a=mix(vec3(.3,.07,.5),vec3(.8,.06,.03),cut); g=.8; f0=.05; em=n.y>.5?1.:.35; ec=mix(vec3(.36,.1,.86),vec3(1.5,.075,.02),cut); }
    else if(m<4.5) a=vec3(.6,.6,.62); else if(m<5.5){ a=vec3(.3,.31,.35); g=.55; f0=.12; if(n.y<-.3){ em=1.7; ec=vec3(1.,.7,.4); } } else if(m<6.5){ a=vec3(1.); g=.3; em=n.y>.4?1.1:.2; ec=vec3(1.,.93,.88); }
    else if(m<7.5){ // brushed steel under one long band of glass, and a real room behind it: the ray goes on in and finds the far wall or the seats
      float zz=q.z-T+25., side=step(.6,abs(n.x)), pt=mod(zz+.7,5.56)-2.78, jn=abs(mod(zz+25.+8.33,16.67)-8.33); a=vec3(.34,.345,.37); g=.95; f0=.34;
      float band=smoothstep(0.,.03+px,.56-abs(q.y-2.46))*side, wn=band*smoothstep(0.,.03+px,abs(jn)-.42)*smoothstep(0.,.02+px,abs(abs(pt)-.72)-.035)*smoothstep(0.,.02+px,abs(abs(pt)-2.78)-.03)*smoothstep(0.,.03+px,.49-abs(q.y-2.46)); float fr=step(.35,n.z)*smoothstep(1.7,1.8,q.y);
      a=mix(a,vec3(.012,.013,.018),max(band,fr)); f0=mix(f0,.06,max(band,fr));
      a*=1.-.55*side*(1.-band)*smoothstep(.02+px,0.,abs(abs(pt)-.76)-.012)*step(.95,q.y)*step(q.y,3.1); a*=mix(.12,1.,smoothstep(.05,.16,jn)); // doors, and where the cars meet
      float st=smoothstep(0.,.02+px,.11-abs(q.y-1.5))*side; a=mix(a,vec3(.3,.07,.5),st); g=mix(g,.3,st); f0=mix(f0,.05,st);
      if(wn>.0){ float sx=sign(d.x), tw=(1.3*sx+2.2-q.x)/(abs(d.x)<.01?.01*sx:d.x), tf=(1.35-q.y)/min(d.y,-.001); float th=min(tw,tf); vec3 hp=vec3(q.x,q.y,zz)+d*th; float wall=step(tw,tf); vec3 room=wall>.5?mix(vec3(.5,.24,.09),vec3(1.25,.86,.5),smoothstep(1.4,3.1,hp.y)):mix(vec3(.3,.13,.05),vec3(.62,.34,.15),smoothstep(1.6,3.4,hp.x));
        if(wall>.5) room*=mix(1.,.16,smoothstep(.0,.06,.42-abs(hp.y-2.5))*smoothstep(.0,.06,1.1-abs(mod(hp.z,2.78)-1.39)));
        float rail=smoothstep(.05,.02,abs(mod(hp.z,2.78)-1.39))*wall; room=mix(room,vec3(1.1,1.,.85),rail*.35); em=wn*.92; ec=room; }
      float hl=smoothstep(.2,.15,length(vec2(abs(q.x-2.2)-.75,q.y-1.35))); if(n.z>.3&&hl>0.){ em=6.*hl; ec=vec3(1.,.93,.8); } }
    else if(m<8.5){ a=vec3(.83,.05,.02); g=1.; f0=.05; }
    float nl=max(dot(n,SUN),0.), s=nl>0.?shd(p+n*.03):1.; vec3 sunc=vec3(.62,.17,.055), amb=vec3(.05,.068,.125);
    float up=.5+.5*n.y; vec3 bounce=vec3(.018,.014,.018); c=a*(sunc*nl*s+mix(bounce,amb,up)*ao*1.02); if(m>6.5&&m<7.5) n=normalize(n+vec3(0.,.05*sin(q.y*90.)*smoothstep(.02,.004,px),0.)); vec3 rf=reflect(d,n); if(m>6.5&&m<7.5) rf.y=abs(rf.y)*.72; float fz=f0+(1.-f0)*pow(1.-max(dot(n,-d),0.),5.); c=mix(c,sky(vec3(rf.x,abs(rf.y),rf.z))*mix(.6,1.,ao),fz*(.25+.75*g)*step(.01,g+.2)); c+=sunc*g*s*pow(max(dot(rf,SUN),0.),m>7.5&&m<8.5?420.:120.)*1.6; c+=ec*em;
    { float sz=q.z-clamp(floor(q.z/80.+.5),0.,3.)*80.; float rl=exp(-max(abs(q.x+2.3)-.6,0.)*.95)*exp(-max(q.y,0.)*1.1)*step(q.y,2.6)*step(-.6,q.y); if(m<2.9||(m>5.5&&m<7.5)) c+=a*mix(vec3(.4,.13,.85),vec3(1.4,.15,.06),smoothstep(-1.5,1.5,S-q.z)*smoothstep(-1.,1.,q.z)*B)*rl*.4*ao;
      float in_=smoothstep(24.,15.,abs(sz)), dn=smoothstep(-.4,.7,n.y)+.35*max(-n.x,0.); if(m!=5.) c+=a*vec3(1.6,.98,.5)*in_*exp(-pow(max(abs(q.x-6.9)-1.6,0.)*.4,1.4))*dn*step(q.y,5.)*.3*ao;
      if(T>-900.&&m<6.6){ float al=smoothstep(27.,22.,abs(q.z-T+25.)); c+=a*vec3(1.2,.8,.45)*al*exp(-max(.7-q.x,0.)*.62)*step(q.x,1.)*max(n.y,.25)*.4; float hd=q.z-T; c+=a*vec3(1.6,1.3,.95)*smoothstep(-1.,9.,hd)*exp(-max(hd,0.)*.05)*exp(-pow(abs(q.x-2.2)*(.62-.012*clamp(hd,0.,24.)),2.))*max(n.y,0.)*step(q.y,1.5)*.8; } }
    if(m>7.5&&m<8.5){ c+=vec3(1.2,.3,.1)*pow(1.-max(dot(n,-d),0.),3.)*.35; float hi=smoothstep(.93,.985,dot(rf,normalize(vec3(-.5,.8,-.3)))); c+=hi*.42; c+=vec3(1.,.03,.012)*(.1+.36*up*up)*(.45+.55*max(dot(n,-d),0.)); }
    float hz=1.-exp(-pow(t*.0031,2.)); c=mix(c,vec3(.03,.013,.012),hz); }
  // the mist lies in the valley, thinner where the sun gets in
  float tt=m>.5?t:460.; float y0=E.y+9., k=.3, dy=d.y*k; float den=.03*exp(-y0*k*.55)*(abs(dy)>1e-4?(1.-exp(-tt*dy*.55))/(dy*.55):tt); float low=m>.5?smoothstep(-3.,-15.,p.y):smoothstep(.012,-.03,d.y); float gm=max(dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(-.22,0.,1.))),0.); vec3 mc=vec3(.0035,.0042,.0075);
  if(m<.5){ float az=atan(d.x,d.z), rh=.006+.03*(fb(vec2(az*3.4+4.,2.))-.36); ridge=smoothstep(.0022,-.0022,d.y-rh); over=max(d.y-rh,0.); c=mix(c,vec3(.006,.006,.009),ridge); // one low ridge
    if(d.y>.1){ vec2 sp=vec2(az,d.y)*62., si=floor(sp), sf=fract(sp)-.5; float r=h1(si); vec2 so=(vec2(h1(si+5.),h1(si+9.))-.5)*.7; c+=step(.955,r)*vec3(.8,.86,1.)*smoothstep(1.5,.4,length((sf-so)/62.)*R.y*F*.5)*(.05+.42*pow(h1(si+2.),3.))*smoothstep(.1,.34,d.y); }
    if(d.y<rh){ vec3 h=E+d*((-24.-E.y)/min(d.y,-.0006)); vec2 lp=h.xz/vec2(17.,23.), li=floor(lp), lf=(fract(lp)-.5-(vec2(h1(li+1.),h1(li+4.))-.5)*.5)*vec2(17.,23.); float dd=length(h-E), px=dd/R.y*2./F; float on=step(.8,h1(li))*smoothstep(1250.,420.,dd)*smoothstep(60.,150.,dd); vec2 rd=normalize(h.xz-E.xz); lf=vec2(dot(lf,vec2(rd.y,-rd.x)),dot(lf,rd)*max(abs(d.y),.012)); c+=on*mix(vec3(1.,.5,.2),vec3(.8,.78,.7),step(.8,h1(li+8.)))*exp(-dot(lf,lf)/(px*px*1.6+.04))*.55; c+=on*vec3(1.,.42,.14)*exp(-dot(lf,lf)/(px*px*40.+3.))*.035; } }
  else c=mix(c,mc,low);
  // light hanging in the wet air round each roof, and behind the ball
  for(int i=0;i<4;i++){ float z=float(i)*80.; vec3 l=vec3(cx(z)+6.8,3.6,z)-E; float k2=max(dot(l,d),0.), di=length(l-d*k2); c+=vec3(1.,.56,.26)*.085*smoothstep(-24.,24.,tt-k2)*exp(-di*di*.012)*exp(-k2*.006); }
  c*=1.04; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.16); if(KO>.5&&m<.5){ vec4 k4=texture(K,vec2(gl_FragCoord.x/R.x,1.-gl_FragCoord.y/R.y)); k4*=1.-ridge; k4.rgb+=k4.a*vec3(.16,.045,.01)*exp(-over*26.); c=c*(1.-k4.a)+k4.rgb; } vec2 vv=gl_FragCoord.xy/R-.5; c*=1.-.3*dot(vv,vv); vec2 v=gl_FragCoord.xy/R; c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; o=vec4(c,1.); }`;

export function lineGL(cv: HTMLCanvasElement) {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!gl) return null;
  const sh = (t: number, s: string) => { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const pr = gl.createProgram()!; gl.attachShader(pr, sh(gl.VERTEX_SHADER, `#version 300 es\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`)); const fs = sh(gl.FRAGMENT_SHADER, FRAG); gl.attachShader(pr, fs); gl.linkProgram(pr);
  const par = gl.getExtension('KHR_parallel_shader_compile'); let u: Record<string, WebGLUniformLocation | null> | null = null, bad = false;
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); bad = true; });
  const sub = (a: number[], b: number[]) => a.map((v, i) => v - b[i]), dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = (a: number[]) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let tex: WebGLTexture | null = null; let W = 1, H = 1, E = [0, 0, 0], X = E, Y = E, Z = E, F = 1.7;
  return {
    get dead() { return bad; },
    ready() { if (u) return true; if (bad) return false; if (par && !gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR)) return false; if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { bad = true; console.error(gl.getShaderInfoLog(fs)); return false; } gl.useProgram(pr); u = Object.fromEntries(['R', 'E', 'X', 'Y', 'Z', 'F', 'S', 'T', 'B', 'L', 'K', 'KO', 'J'].map((k) => [k, gl.getUniformLocation(pr, k)])); return true; },
    size(w: number, h: number, q: number) { W = w; H = h; const a = Math.round(w * q), b = Math.round(h * q); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; } },
    aim(cam: number, away = 0) { const tall = H > W, back = (tall ? 25 : 19) + away * 13, a = cam - back; E = [cx(a) + RAIL - (tall ? .6 : 2.4), (tall ? 13 : 8.6) + away * 7, a]; const l = cam + (tall ? 13 : 22), to = [cx(l) + RAIL + (tall ? 1.2 : 2.6), tall ? .6 : 1.4, l]; Z = norm(sub(to, E)); X = norm(cross([0, 1, 0], Z)); Y = cross(Z, X); F = tall ? 1.75 : 1.85; },
    // any other way of looking at it: from here, at there
    look(from: number[], to: number[], f: number) { E = from; Z = norm(sub(to, E)); X = norm(cross([0, 1, 0], Z)); Y = cross(Z, X); F = f; },
    horizon() { const l = Math.hypot(Z[0], Z[2]), v = [Z[0] / l, .006, Z[2] / l]; return H / 2 - dot(v, Y) / dot(v, Z) * F * H / 2; },
    // something drawn on another canvas, standing behind the line and in front of the sky
    behind(c: HTMLCanvasElement) { if (!u || bad) return; if (!tex) { tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.uniform1i(u.K, 0); gl.uniform1f(u.KO, 1); } gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); },
    // where a point on the line lands on the stage, in css px, and how big a metre is there
    at(z: number, y = 1.4, x = RAIL): [number, number, number] { const v = sub([cx(z) + x, y, z], E), d = dot(v, Z); return [W / 2 + dot(v, X) / d * F * H / 2, H / 2 - dot(v, Y) / d * F * H / 2, d > 1 ? F * H / 2 / d : 0]; },
    // n: the nth look at the same picture, a fraction of a pixel over and averaged in. six of them and every edge is clean
    draw(v: View, n = 0) { if (!u || bad) return; const [jx, jy] = JIT[n % 6]; gl.uniform2f(u.J, jx, jy); if (n) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 / (n + 1)); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); } else gl.disable(gl.BLEND); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(u.R, cv.width, cv.height); gl.uniform3fv(u.E, E); gl.uniform3fv(u.X, X); gl.uniform3fv(u.Y, Y); gl.uniform3fv(u.Z, Z); gl.uniform1f(u.F, F); gl.uniform1f(u.S, v.s); gl.uniform1f(u.T, v.train); gl.uniform1f(u.B, v.ball); gl.uniform1f(u.L, v.lift); gl.drawArrays(gl.TRIANGLES, 0, 3); },
  };
}
