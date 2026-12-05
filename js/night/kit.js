// night · the kit. What the six night pieces share, on top of the v1 engine (../core.js).
// Loaded on localhost only, never part of the live site. Throwaway: once a piece wins, fold it in properly.
//
// v1 knocked the flowers off and went somewhere else. v2 stays in the garden: the night is the same garden in its
// other life, so the way in is a film's time cut. The camera tilts up into the sunset, holds on the first stars,
// and tilts back down to a garden that changed while you weren't looking: its colours gone the way your eyes lose
// them at dusk (Purkinje: reds go black first, blues and greens hold on and turn silver), its flowers folded shut
// for the night (nyctinasty: a daisy is the "day's eye" because it closes). The way out is a dawn: the light comes
// up from the horizon, a few birds, the buds open, the colour comes back.
//
//   const K = kit(N)
//   K.scene({ systems, fold, exposure, title, moon }) → { enter(plants), exit() }   the shared night for 1, 2, 3, 6
//   K.finish()                                         puts the day back (index.js calls it after exit)
//   K.look(hex, exposure) → { day, meso, night, delay, dayU, mesoU, nightU }        one colour's dusk, cached
//   K.prep(plants)        plants with each cell's look, fold timing and a bud for the night
//   K.drawGarden(L, plants, { oy, scot, fold, lights, wash, mirror })             the garden, per cell, at night
//   K.drawGlow(L, lights, oy)                         the pools those lights throw on the ground
//   K.paintRamp(L, fn(y, rgb))                        a sky of your own, with the same fine dither as N.paintSky
//   K.pad(degs, opts), K.cricket(), K.bird(), K.tone(deg, opts)                 sound, all D major pentatonic
//   K.whisper(text, { hold }), K.title({ name, line })                           quiet type, no boxes
//   K.plantAt(clientX, clientY)                       plants a real flower in the day garden (a tap, synthesised)
//
// A light is { x, y, r, k, tint, warm } in screen cells: within r the garden shows its true colours, washed `warm`
// of the way towards `tint`, through an ordered dither so the pool has a stitched edge. k (0..1) is its strength.
import { feel } from '../feel.js';
import { PAL, NIGHT, EASE, BAYER, clamp, lerp, dith, mix, mulberry, note, whoosh, wait, now, reduced } from './core.js';

// ---- colour ------------------------------------------------------------------------------------------------------
const rgbOf = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const hexOf = c => '#' + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const U = ([r, g, b]) => ((255 << 24) | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0;
const lin = c => (c /= 255) <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
const gam = v => 255 * (v <= .0031308 ? 12.92 * v : 1.055 * Math.max(0, v) ** (1 / 2.4) - .055);

// the night has its own palette, and every colour lands on one of these: the ramp, then moonlit silvers and the
// blue-greens that leaves turn under the moon
export const NIGHT_PAL = [...NIGHT, '#2b3566', '#3b4a80', '#56689e', '#7385bb', '#95a6d6', '#bcc8ec', '#dfe5f7', '#24414f', '#335a66', '#4a7a7f'];
const NPL = NIGHT_PAL.map(h => rgbOf(h).map(lin));
const FLOOR = rgbOf('#0b0f2c').map(lin), CEIL = rgbOf('#d6def5').map(lin);

const looks = new Map();
// one colour's dusk. scotopic luminance after Larson et al.: what the rods see, which is next to nothing for red and
// most of everything for blue-green. delay is how late in the dusk it lets go of its colour: reds first
export function look(hex, exposure = 1) {
  const key = hex + exposure;
  let o = looks.get(key);
  if (o) return o;
  const [r, g, b] = rgbOf(hex).map(lin);
  const X = .4124 * r + .3576 * g + .1805 * b, Y = .2126 * r + .7152 * g + .0722 * b, Z = .0193 * r + .1192 * g + .9505 * b;
  const V = Math.max(0, .3617 * Z + 1.1821 * Y - .805 * X) / .811;
  const nl = FLOOR.map((f, i) => f + (CEIL[i] * exposure - f) * Math.min(1, V) ** .8);
  let best = 0, bd = Infinity;
  NPL.forEach((p, i) => { const d = (p[0] - nl[0]) ** 2 + (p[1] - nl[1]) ** 2 * 1.4 + (p[2] - nl[2]) ** 2; if (d < bd) { bd = d; best = i; } });
  const night = NIGHT_PAL[best];
  // halfway: the colour is still there but greyed, dimmer, and already leaning to the night it'll become
  const meso = hexOf([r, g, b].map((v, i) => gam(lerp(lerp(v, Y, .55) * .6, NPL[best][i], .35))));
  const delay = .55 * clamp(V / (Y + .04) / 1.7);
  o = { day: hex, meso, night, delay, dayU: U(rgbOf(hex)), mesoU: U(rgbOf(meso)), nightU: U(rgbOf(night)) };
  looks.set(key, o);
  return o;
}
const washes = new Map();
const washU = (hex, tint, w) => {
  const k = hex + tint + (w = Math.round(w * 20) / 20);
  let u = washes.get(k);
  if (u === undefined) { u = U(rgbOf(mix(hex, tint, w))); washes.set(k, u); }
  return u;
};
const dimU = (hex, f) => washU(hex, '#06081a', f);
export const rgb = rgbOf, toU = h => U(rgbOf(h));

// ---- low-res surfaces ----------------------------------------------------------------------------------------------
const surfs = new WeakMap();
function surf(L) {
  const c = L.canvas;
  let s = surfs.get(c);
  if (!s || s.img.width !== c.width || s.img.height !== c.height) {
    const img = L.ctx.createImageData(c.width, c.height);
    s = { img, buf: new Uint32Array(img.data.buffer) };
    surfs.set(c, s);
  }
  return s;
}

// ---- the garden at night -----------------------------------------------------------------------------------------
// a closed bud, drawn by hand in three sizes: the petals wrapped round a darker seam (T), their backs (b) a little
// green, held in a cup of sepals (g). t is the flower's own colour
const BUDS = {
  3: ['.t.', 'tTt', 'tTt', 'gtg', '.g.'],
  5: ['..t..', '.tTt.', '.tTt.', 'tbTbt', 'tbTbt', 'gbtbg', '.ggg.'],
  7: ['...t...', '..tTt..', '.tbTbt.', '.tbTbt.', 'tbbTbbt', 'tbbTbbt', 'gbbTbbg', '.gbtbg.', '..ggg..'],
};
function budShape(bw, tint) {
  const rows = BUDS[bw <= 3 ? 3 : bw <= 5 ? 5 : 7], h = rows.length, o = rows[0].length >> 1;
  const pal = { t: tint, T: mix(tint, '#1f1d1b', .38), b: mix(tint, '#2f6b3a', .42), g: '#2f6b3a' };
  const out = [];
  rows.forEach((row, j) => [...row].forEach((k, i) => { if (pal[k]) out.push({ dx: i - o, dy: j - h + 1, col: pal[k] }); }));
  return out;
}
export function prep(plants, exposure = 1) {
  return plants.map((p, n) => {
    const head = p.cells.filter(c => !c.green);
    const bx = Math.round(p.hx), w = head.length ? Math.max(...head.map(c => c.x)) - Math.min(...head.map(c => c.x)) + 1 : 3;
    const bw = w >= 11 ? 7 : w >= 6 ? 5 : 3;
    // the bud stands on top of its stalk: the highest stitch of green under the head, or the head's foot
    const stalk = p.cells.filter(c => c.green && Math.abs(c.x - p.hx) <= 1.5 && c.y >= p.hy - 1);
    const by = stalk.length ? Math.min(...stalk.map(c => c.y)) - 1 : head.length ? Math.max(...head.map(c => c.y)) : Math.round(p.hy);
    const bud = budShape(bw, p.tint).map(b => ({ x: bx + b.dx, y: by + b.dy, L: look(b.col, exposure) }));
    const bcx = bx, bcy = by - Math.round(bw * .6), md = Math.max(1, ...head.map(c => Math.hypot(c.x - p.hx, c.y - p.hy)));
    const cells = p.cells.map(c => {
      const o = { x: c.x, y: c.y, green: c.green, col: c.col, L: look(c.col, exposure) };
      if (!c.green) {
        const d = Math.hypot(c.x - p.hx, c.y - p.hy) / md;
        // outer petals close first, and each heads for the bud cell on its own side, so it reads as wrapping
        o.fd = (1 - d) * .45;
        const sx = bcx + (c.x - p.hx) * (bw / Math.max(3, w)), sy = bcy + (c.y - p.hy) * (bw / Math.max(3, w));
        let t = bud[0], td = Infinity;
        for (const b of bud) { const e = (b.x - sx) ** 2 + (b.y - sy) ** 2; if (e < td) { td = e; t = b; } }
        o.tx = t.x; o.ty = t.y; o.back = look(mix(c.col, '#2f6b3a', .4), exposure);
      }
      return o;
    });
    return { ...p, n, cells, bud, bx, by, bw };
  });
}

// the light reaching a screen cell, and whose it mostly is
function lightAt(lights, x, y) {
  let a = 0, top = 0, src = null;
  for (const l of lights) {
    const dx = x - l.x, dy = y - l.y, q = (dx * dx + dy * dy) / (l.r * l.r);
    if (q >= 1) continue;
    const f = l.k * (1 - q) * (1 - q);
    a += f;
    if (f > top) { top = f; src = l; }
  }
  return a > 0 ? (A.a = a, A.src = src, A) : null;
}
const A = { a: 0, src: null };

// st: oy (camera offset in cells), scot (0 day → 1 night colours), fold (0 open → 1 budded), lights, wash ({ tint, w }:
// every day colour leans that way, for golden hour), mirror (draw it from the back), dim (0..1 darker overall)
export function drawGarden(L, plants, { oy = 0, scot = 1, fold = 0, lights = [], wash = null, mirror = false, dim = 0 } = {}) {
  const { img, buf } = surf(L), w = img.width, h = img.height;
  buf.fill(0);
  const put = (x, y, Lk) => {
    if (mirror) x = w - 1 - x;
    const sy = y + oy;
    if (x < 0 || x >= w || sy < 0 || sy >= h) return;
    const l = lights.length ? lightAt(lights, x, sy) : null;
    let u;
    if (l && dith(x, sy, l.a)) u = washU(Lk.day, l.src.tint, l.src.warm);
    else {
      const pc = clamp((scot - Lk.delay) / (1 - Lk.delay));
      if (pc <= 0) u = wash && wash.w > 0 ? washU(Lk.day, wash.tint, wash.w) : dim ? dimU(Lk.day, dim) : Lk.dayU;
      else if (pc < .5) u = dith(x, sy, pc * 2) ? Lk.mesoU : wash && wash.w > 0 ? washU(Lk.day, wash.tint, wash.w) : Lk.dayU;
      else u = dith(x, sy, (pc - .5) * 2) ? Lk.nightU : Lk.mesoU;
    }
    buf[sy * w + x] = u;
  };
  for (const p of plants) {
    for (const c of p.cells) {
      if (c.green || fold <= 0) { put(c.x, c.y, c.L); continue; }
      const u = clamp((fold - c.fd) / .55);
      if (u >= 1) continue;
      const e = EASE.inOut(u);
      put(Math.round(lerp(c.x, c.tx, e)), Math.round(lerp(c.y, c.ty, e)), u > .45 ? c.back : c.L);
    }
    if (fold > .45) { const f = (fold - .45) / .4; for (const b of p.bud) if (f >= 1 || dith(b.x, b.y, f)) put(b.x, b.y, b.L); }
  }
  L.ctx.putImageData(img, 0, 0);
}
// the light in the air round each source (draw on a layer behind the garden): the night itself warms towards the
// light's colour. the strength is cut into eight steps and dithered between neighbouring steps, so it reads as a
// soft pool with the sky's own fine grain rather than a grid of dots. overlapping lights add up
let glowA = null;
export function drawGlow(L, lights, oy = 0) {
  const { img, buf } = surf(L), w = img.width, h = img.height;
  buf.fill(0);
  if (!lights.length) { L.ctx.putImageData(img, 0, 0); return; }
  if (!glowA || glowA.length !== w * h) glowA = new Float32Array(w * h); else glowA.fill(0);
  const cols = new Map();
  for (const l of lights) {
    const r = l.r * 1.25, x0 = Math.max(0, Math.floor(l.x - r)), x1 = Math.min(w - 1, Math.ceil(l.x + r));
    const y0 = Math.max(0, Math.floor(l.y + oy - r)), y1 = Math.min(h - 1, Math.ceil(l.y + oy + r));
    const c = rgbOf(l.tint);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const q = ((x - l.x) ** 2 + (y - l.y - oy) ** 2) / (r * r);
      if (q >= 1) continue;
      const i = y * w + x, f = l.k * (1 - q) ** 2.2 * .34;
      if (f > glowA[i] * .5) cols.set(i, c);
      glowA[i] += f;
    }
  }
  for (const [i, c] of cols) {
    const x = i % w, y = (i / w) | 0, v = Math.min(.45, glowA[i]) * 8, lo = Math.floor(v), a = (lo + (BAYER[((y & 3) << 2) | (x & 3)] < v - lo ? 1 : 0)) / 8;
    if (a > 0) buf[i] = ((Math.round(a * 255) << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0;
  }
  L.ctx.putImageData(img, 0, 0);
}
// a whole-layer ramp: fn(y, out) writes the row's [r, g, b] into out. smooth colour, fine 4×4 ordered grain (Q)
export function paintRamp(L, fn, Q = 6) {
  const { img, buf } = surf(L), w = img.width, h = img.height, c = [0, 0, 0], q4 = new Uint32Array(4);
  const step = (v, o) => Math.max(0, Math.min(255, Math.floor(v / Q + o) * Q));
  for (let y = 0; y < h; y++) {
    fn(y, c);
    const br = (y & 3) << 2;
    for (let x = 0; x < 4; x++) { const o = BAYER[br | x]; q4[x] = ((255 << 24) | (step(c[2], o) << 16) | (step(c[1], o) << 8) | step(c[0], o)) >>> 0; }
    const row = y * w;
    for (let x = 0; x < w; x++) buf[row + x] = q4[x & 3];
  }
  L.ctx.putImageData(img, 0, 0);
}
const ramp = (cols, v, out) => {
  const n = clamp(v) * (cols.length - 1.001), i = Math.floor(n), f = n - i, a = cols[i], b = cols[i + 1];
  out[0] = a[0] + (b[0] - a[0]) * f; out[1] = a[1] + (b[1] - a[1]) * f; out[2] = a[2] + (b[2] - a[2]) * f;
  return out;
};
export { ramp };
const NIGHT_RGB = NIGHT.map(rgbOf), DAWN_RGB = ['#9d86b8', '#d2a3bd', '#f2c3b6', '#fde0c8', '#fff3e4'].map(rgbOf);

// ---- sound ---------------------------------------------------------------------------------------------------------
// its own little context (core's is private), muted with the site, a soft echo so the night sounds wide
const PENTA = [0, 2, 4, 7, 9];
export const hz = d => 440 * 2 ** ((74 + PENTA[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5) - 69) / 12);
let ac = null, bus = null, verb = null, noise = null;
function audio() {
  if (feel.muted || feel.away) return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ac) {
    ac = new AC();
    // quiet while the page is away (another tab or window), back when it returns
    feel.onAway(v => (v ? ac.suspend() : ac.resume()).catch(() => {}));
    bus = ac.createGain(); bus.gain.value = .7; bus.connect(ac.destination);
    const dl = ac.createDelay(1.5), fb = ac.createGain(), lp = ac.createBiquadFilter();
    dl.delayTime.value = .37; fb.gain.value = .38; lp.type = 'lowpass'; lp.frequency.value = 1800;
    verb = ac.createGain(); verb.gain.value = .4;
    verb.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(bus);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
export const tone = note;
// a held chord. set(degs, gain, ms) glides to a new one: notes that stay keep sounding, new ones swell in, gone ones
// fade. stop(ms). every voice is two detuned sines through one lowpass, so it hums rather than beeps
export function pad(degs = [], { gain = .02, cutoff = 1400, attack = 1200, type = 'sine' } = {}) {
  const a = audio(), voices = new Map();
  if (!a) return { set() {}, stop() {}, cutoff() {} };
  const lp = a.createBiquadFilter(), g = a.createGain();
  lp.type = 'lowpass'; lp.frequency.value = cutoff; lp.Q.value = .4;
  g.gain.value = gain; lp.connect(g); g.connect(bus); g.connect(verb);
  const add = (d, ms) => {
    const t = a.currentTime, vg = a.createGain(), os = [-4, 4].map(c => { const o = a.createOscillator(); o.type = type; o.frequency.value = hz(d); o.detune.value = c; o.connect(vg); o.start(t); return o; });
    vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(1 / Math.max(2, degs.length), t + ms / 1000);
    vg.connect(lp); voices.set(d, { vg, os });
  };
  const drop = (d, ms) => {
    const v = voices.get(d), t = a.currentTime;
    if (!v) return;
    v.vg.gain.cancelScheduledValues(t); v.vg.gain.setValueAtTime(v.vg.gain.value, t); v.vg.gain.linearRampToValueAtTime(0, t + ms / 1000);
    v.os.forEach(o => o.stop(t + ms / 1000 + .05)); voices.delete(d);
  };
  degs.forEach(d => add(d, attack));
  return {
    set(next, gn = gain, ms = 1500) {
      for (const d of [...voices.keys()]) if (!next.includes(d)) drop(d, ms);
      for (const d of next) if (!voices.has(d)) add(d, ms);
      const t = a.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(gn, t + ms / 1000);
      degs = next;
    },
    cutoff(hzv, ms = 300) { const t = a.currentTime; lp.frequency.cancelScheduledValues(t); lp.frequency.setValueAtTime(lp.frequency.value, t); lp.frequency.linearRampToValueAtTime(hzv, t + ms / 1000); },
    stop(ms = 1500) { for (const d of [...voices.keys()]) drop(d, ms); setTimeout(() => g.disconnect(), ms + 200); },
  };
}
// where a nature sound goes: to = { ac, dry, wet } puts it into another context's buses (the night's sound.js),
// otherwise it plays through the kit's own. dryK scales the direct side so far voices sit back in the trees
function route(to, pan, wet, dryK = 1) {
  const a = to?.ac || audio(); if (!a) return null;
  const p = a.createStereoPanner(), dry = to ? to.dry : bus, room = to ? to.wet : verb;
  p.pan.value = clamp(pan, -1, 1);
  let d = null, w = null;
  if (dryK === 1) p.connect(dry);
  else { d = a.createGain(); d.gain.value = dryK; p.connect(d); d.connect(dry); }
  if (wet && room) { w = a.createGain(); w.gain.value = wet; p.connect(w); w.connect(room); }
  return { a, p, done: () => { try { p.disconnect(); d?.disconnect(); w?.disconnect(); } catch {} } };
}
// one cricket's chirp: warm field-cricket stridulation (~3.7–4.5 kHz) with a soft catch on the first syllable, a faint
// 2nd-harmonic wing resonance, and an exponential release so it never clicks
export function cricket({ gain = .0045, pan = Math.random() * 1.6 - .8, to = null, f = 3760 + Math.random() * 640, pulses = 3 + (Math.random() < .5 ? 1 : 0), gap = .046, when = 0, wet = to ? .28 : 0 } = {}) {
  const r = route(to, pan, wet); if (!r) return;
  const { a, p } = r, t = a.currentTime + when;
  let s = t;
  for (let i = 0; i < pulses; i++) {
    const k = gain * (i === 0 ? .64 : i === pulses - 1 ? .68 : 1);
    const o = a.createOscillator(), o2 = a.createOscillator(), g2 = a.createGain(), g = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f * 1.007, s); o.frequency.exponentialRampToValueAtTime(f * .996, s + .024);
    o2.type = 'sine'; o2.frequency.value = Math.min(a.sampleRate * .45, f * 2); g2.gain.value = .08;
    g.gain.setValueAtTime(.0001, s); g.gain.linearRampToValueAtTime(k, s + .005); g.gain.exponentialRampToValueAtTime(.0001, s + .026);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(p);
    o.start(s); o2.start(s); o.stop(s + .035); o2.stop(s + .035);
    o.onended = () => { try { o.disconnect(); o2.disconnect(); g2.disconnect(); g.disconnect(); } catch {} };
    s += gap * (.96 + Math.random() * .08);
  }
  setTimeout(r.done, (s - a.currentTime + .4) * 1000);
}
// a twilight songbird far in the trees: gentle 1–3 semitone inflections (never a wide slide-whistle), a soft syrinx
// overtone, and a distant wet balance; slow (0..1) draws the evening phrase out and settles downward at the end
export function bird({ gain = .009, pan = Math.random() * 1.3 - .65, to = null, slow = 0, wet = to ? .85 : 1 } = {}) {
  const r = route(to, pan, wet, to ? .42 : 1); if (!r) return;
  const { a, p } = r, t = a.currentTime, base = (1880 + Math.random() * 720) * (1 - slow * .15);
  const steps = [1.06, .95, 1.11, .91, 1.04], n = 2 + Math.floor(Math.random() * 3) + Math.round(slow * 1.5), len = .075 + slow * .1;
  let s = t;
  for (let i = 0; i < n; i++) {
    const o = a.createOscillator(), o2 = a.createOscillator(), g2 = a.createGain(), g = a.createGain(), last = i === n - 1;
    const f0 = base * steps[i % steps.length], f1 = last && slow > .25 ? f0 * .89 : f0 * (i % 2 ? .94 : 1.12 - slow * .05);
    const k = gain * (last ? .78 : .88 + Math.random() * .2);
    o.type = 'sine'; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(f1, s + len);
    o2.type = 'sine'; o2.frequency.setValueAtTime(f0 * 2, s); o2.frequency.exponentialRampToValueAtTime(f1 * 2, s + len); g2.gain.value = .1;
    g.gain.setValueAtTime(.0001, s); g.gain.linearRampToValueAtTime(k, s + .015); g.gain.exponentialRampToValueAtTime(.0001, s + len + .025);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(p);
    o.start(s); o2.start(s); o.stop(s + len + .04); o2.stop(s + len + .04);
    o.onended = () => { try { o.disconnect(); o2.disconnect(); g2.disconnect(); g.disconnect(); } catch {} };
    s += .1 + Math.random() * .055 + slow * .13;
  }
  setTimeout(r.done, (s - t + .6) * 1000);
}
// a breath of filtered noise: a candle blown out, a moth's wings, a page turning
export function breath(ms = 400, { gain = .02, freq = 900, q = .8, type = 'bandpass' } = {}) {
  const a = audio(); if (!a) return;
  const t = a.currentTime, d = ms / 1000, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + d * .25); g.gain.linearRampToValueAtTime(0, t + d);
  s.connect(f); f.connect(g); g.connect(bus); g.connect(verb); s.start(t); s.stop(t + d + .05);
}

// ---- type ----------------------------------------------------------------------------------------------------------
const CSS = `
.k-whisper { position: fixed; left: 50%; bottom: calc(15svh + env(safe-area-inset-bottom)); translate: -50% 0; width: max-content; max-width: calc(100vw - 32px);
  font: 400 13px/1.5 var(--pixel); letter-spacing: .02em; color: #f6efd2; text-align: center; pointer-events: none; }
.k-whisper span { opacity: 0; transition: opacity .6s steps(3); }
.k-whisper span.on { opacity: .82; }
.k-whisper.out span { opacity: 0; transition-duration: 1.2s; }
.k-title { position: fixed; left: var(--gut); bottom: calc(var(--gut) + env(safe-area-inset-bottom)); color: #f6efd2; opacity: 0; transition: opacity 1.6s steps(6); pointer-events: none; }
.k-title.on { opacity: 1; }
.k-title::before { content: ""; display: block; width: 18px; height: 2px; background: currentColor; opacity: .55; margin-bottom: 9px; }
.k-title b { display: block; font: 500 14px/1.2 var(--pixel); letter-spacing: .02em; }
.k-title i { display: block; margin-top: 3px; font: 400 10.5px/1.5 var(--mono); font-style: normal; opacity: .6; max-width: 32ch; }
@media (max-width: 640px) { .k-title { bottom: calc(76px + env(safe-area-inset-bottom)); } }
`;

// ---- the kit -------------------------------------------------------------------------------------------------------
export function kit(N) {
  const root = document.documentElement, garden = document.getElementById('garden');
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const K = { N, look, prep, drawGarden, drawGlow, paintRamp, ramp, pad, cricket, bird, breath, tone, hz, rgb, toU, NIGHT_PAL, after: [] };
  const fast = new URLSearchParams(location.search).has('fast');
  K.fast = fast;

  K.whisper = (text, { hold = 4200 } = {}) => {
    const el = document.createElement('div');
    el.className = 'k-whisper';
    el.innerHTML = [...text].map(ch => `<span>${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
    N.hud.append(el);
    const spans = [...el.children];
    spans.forEach((s, i) => setTimeout(() => s.classList.add('on'), reduced ? 0 : i * 38));
    const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 1300); };
    setTimeout(close, (reduced ? 0 : spans.length * 38) + hold);
    return { el, close };
  };
  // a wall label, like a gallery's: the piece's name and a line on what it's after. comes in once, then goes
  K.title = ({ name, line, hold = 7000 }) => {
    const el = document.createElement('div');
    el.className = 'k-title';
    el.innerHTML = `<b>${name}</b><i>${line}</i>`;
    N.hud.append(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
    setTimeout(() => { el.classList.remove('on'); setTimeout(() => el.remove(), 1800); }, hold);
  };

  // a real tap on the day garden, for a night that leaves something behind
  K.plantAt = (x, y) => {
    const ev = t => new PointerEvent(t, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 77, pointerType: 'mouse', isPrimary: true, button: 0 });
    garden.dispatchEvent(ev('pointerdown')); garden.dispatchEvent(ev('pointerup'));
  };

  // the day comes back: the real garden canvas under everything, every night class off
  K.finish = () => {
    garden.style.visibility = '';
    N.setCam(0, 1);
    N.clearHud();
    N.sky.clear(); N.fx.clear();
    root.classList.remove('nt-on', 'nt-lock', 'nt-dark'); delete root.dataset.theme;
    for (const el of [garden, ...document.querySelectorAll('.hero .ui > :not(.top)')]) el.style.transformOrigin = '';
    N.isNight = false;
    const after = K.after.splice(0);
    for (const f of after) setTimeout(f, 60);
  };

  // ---- the shared night ------------------------------------------------------------------------------------------
  // systems are small objects that live in it; every hook is optional:
  //   start(S)            the camera is coming back down to the night garden: set up (S.oy() still moves for a while)
  //   frame(t, dt, S)     every frame, after the garden: draw on S.fx.ctx (cleared for you each frame)
  //   back(t, dt, S)      every frame, before the garden: draw on S.back.ctx (behind the flowers, cleared for you)
  //   sky(ctx, t, S)      after the stars and the moon, on the sky layer
  //   lights(t, S)        → [light] in screen cells
  //   down(c, e) / move(c, e) / up(c, e)   pointer, c = { x, y } in screen cells
  //   dusk(S) → Promise   the night is ending: close up before the dawn
  //   stop(S)             the dawn has it: drop everything
  //   afterDay(S)         the day garden is back and live
  K.scene = ({ systems = [], fold = true, exposure = 1, title = null, moon = {}, crickets = true, cursor = '' } = {}) => {
    const S = { N, K, systems, p: 0, dawn: 0, scot: 0, fold: 0, plants: [], t: 0, exposure, alive: false };
    let stop = null, unbind = () => {}, chirps = 0, shoot = null, nextShoot = 0, moonImg = null, stars = null, clouds = [];
    S.oy = () => Math.round(N.cam.y);
    S.pointer = { x: -99, y: -99, cx: 0, cy: 0, over: false, down: false, speed: 0, moved: 0, type: 'mouse' };
    S.moonAt = null;   // a system can move the moon: (t) → { x, y } in screen cells at rest

    function build() {
      const C = N.cols, R = N.rows, r = mulberry(31);
      const thin = (seed, n, k, y0, h, opts) => N.starfield(seed, n, 0, y0, C, h, opts).filter(s => r() < .35 + .65 * clamp((R * .7 - s.y) / (R * .9)));
      stars = { far: thin(21, Math.round(C * R * 1.6 / 260), .35, -R * 1.25, R * 2.05, { big: .015, mid: .08 }), near: thin(22, Math.round(C * R * 1.6 / 1400), .6, -R * 1.1, R * 1.8, { big: .08, mid: .3 }) };
      const mr = Math.max(5, Math.round(Math.min(C, R) * .055));
      moonImg = N.moonSprite(mr, { glow: 6, seed: 9 });
      // on a phone the name fills the upper middle, so the moon goes up into the gap under the top bar
      S.moon = { x: Math.round(C * (moon.x ?? (N.mobile ? .76 : .8))), y: Math.round(R * (moon.y ?? (N.mobile ? .105 : .19))), r: mr };
      // long low clouds, the way Hasui laid them across a moon: a few flat strokes, darker than the sky, the ones by
      // the moon caught along their tops
      clouds = [[.05, 1, 1], [-.05, .6, 1], [.3, 1.2, 0], [-.42, .8, 0], [.5, .7, 0]].map(([y, s, lit], i) =>
        ({ x: r() * C, y: Math.round(R * (S.moon.y / R + y)), img: strata(r, Math.round(C * (.14 + r() * .16) * s), lit), v: (.0005 + r() * .0006) * (i % 2 ? -1 : 1) }));
    }
    function strata(r, w, lit) {
      const th = 2 + Math.round(r() * 2), c = document.createElement('canvas'), x = c.getContext('2d');
      c.width = w; c.height = th + 1;
      const ph = r() * 9, tops = [];
      for (let i = 0; i < w; i++) {
        const e = Math.sin(Math.PI * i / (w - 1)) ** .7, t = Math.max(0, Math.round(th * e + Math.sin(i * .21 + ph) * .7 - .3));
        tops.push(t);
        for (let j = 0; j < t; j++) { x.fillStyle = j === 0 && lit ? '#6e5592' : j === 0 ? '#2d3577' : '#1a2156'; x.fillRect(i, th - t + j, 1, 1); }
      }
      // a ragged lower edge, a stitch or two hanging under here and there
      for (let i = 2; i < w - 2; i++) if (tops[i] > 1 && Math.sin(i * .5 + ph * 2) > .55) { x.fillStyle = '#1a2156'; x.fillRect(i, th, 1, 1); }
      return c;
    }
    function drawSky(t) {
      const ctx = N.sky.ctx, C = N.cols, R = N.rows, cam = N.cam.y;
      if (S.dawn > 0) {
        // dawn comes up from the horizon: the bottom warms first, then the whole sky goes back to paper
        const NI = NIGHT_RGB, DA = DAWN_RGB, W = [255, 255, 255], c = [0, 0, 0], d = [0, 0, 0];
        paintRamp(N.sky, (y, o) => {
          ramp(NI, (R - y + cam * .25) / (R / 5) / (NI.length - 1), c);
          ramp(DA, y / R, d);
          const q = clamp(S.dawn * 1.7 - (1 - y / R) * .7);
          const f = q < .8 ? q / .8 : 1, g = q < .8 ? 0 : (q - .8) / .2;
          for (let i = 0; i < 3; i++) o[i] = lerp(lerp(c[i], d[i], f), W[i], g);
        });
      } else N.paintSky(ctx, { p: S.p, k: .25 });
      const sa = clamp((S.p - .45) * 2) * (1 - clamp(S.dawn * 1.6));
      if (sa > 0) { N.drawStars(ctx, stars.far, t, { k: .35, alpha: sa }); N.drawStars(ctx, stars.near, t, { k: .6, alpha: sa }); }
      // the moon, and the cloud strokes over it
      const ma = clamp((S.p - .55) * 3) * (1 - clamp(S.dawn * 2));
      if (ma > 0) {
        const m = S.moonAt ? S.moonAt(t) : S.moon, mx = Math.round(m.x - moonImg.width / 2), my = Math.round(m.y + cam * .3 - moonImg.height / 2);
        ctx.save(); ctx.globalAlpha = Math.round(ma * 4) / 4; ctx.drawImage(moonImg, mx, my); ctx.restore();
        ctx.save(); ctx.globalAlpha = Math.round(ma * 4) / 4;
        for (const cl of clouds) {
          const w = cl.img.width, span = C + w * 2, x0 = Math.round(((cl.x + t * cl.v) % span + span) % span - w), y = Math.round(cl.y + cam * .38);
          if (y > -6 && y < R) ctx.drawImage(cl.img, x0, y);
        }
        ctx.restore();
      }
      N.hills(ctx, { seed: 5, height: Math.round(R * .13), k: .12, col: '#121844', p: S.p * (1 - clamp(S.dawn * 1.5)) });
      // a shooting star now and then, never when you're busy
      if (S.p >= 1 && !S.dawn) {
        if (!shoot && t > nextShoot && nextShoot) shoot = { x: C * (.25 + Math.random() * .7), y: R * (.05 + Math.random() * .25), t0: t, d: Math.random() < .5 ? -1 : 1 };
        if (shoot) {
          const e = (t - shoot.t0) / 650;
          if (e > 1) { shoot = null; nextShoot = t + (fast ? 6000 : 22000) + Math.random() * 30000; }
          else for (let i = 0; i < 11; i++) {
            const k = e * 64 - i;
            if (k < 0 || !dith(i, i, 1 - i / 11)) continue;
            ctx.fillStyle = i ? PAL.starDim : '#fff'; ctx.fillRect(Math.round(shoot.x + k * shoot.d * 1.6), Math.round(shoot.y + k * .65 + cam * .35), 1, 1);
          }
        }
      }
      for (const s of systems) s.sky?.(ctx, t, S);
    }
    S.shootingStar = () => { nextShoot = 1; };

    function frame(t, dt) {
      S.t = t;
      // a hand at rest has no speed, even though no move event says so
      if (t - S.pointer.moved > 60) S.pointer.speed *= .82;
      drawSky(t);
      const oy = S.oy(), lights = S.alive ? systems.flatMap(s => s.lights?.(t, S) || []) : [];
      S.lights = lights;
      S.back.clear();
      for (const s of systems) if (S.alive) s.back?.(t, dt, S);
      drawGlow(S.glow, lights, 0);
      drawGarden(S.garden, S.plants, { oy, scot: S.scot, fold: S.fold, lights });
      N.fx.clear();
      for (const s of systems) if (S.alive) s.frame?.(t, dt, S);
      // the crickets keep their own slow time
      if (crickets && S.p >= 1 && !S.dawn && t > chirps) { cricket(); chirps = t + 700 + Math.random() * 2600; }
    }

    function bind() {
      const st = N.stage, P = S.pointer;
      st.style.cursor = cursor;
      let lt = 0;
      const at = e => { const c = N.toCell(e.clientX, e.clientY); P.cx = e.clientX; P.cy = e.clientY; P.type = e.pointerType; return c; };
      const move = e => {
        const c = at(e), t = now(), d = Math.hypot(c.x - P.x, c.y - P.y), dtm = Math.max(8, t - lt);
        if (P.over) P.speed = lerp(P.speed, d / dtm, .35);
        lt = t; P.x = c.x; P.y = c.y; P.over = true; P.moved = t;
        for (const s of systems) s.move?.(c, e);
      };
      const down = e => { const c = at(e); P.x = c.x; P.y = c.y; P.down = true; P.over = true; P.moved = now(); try { st.setPointerCapture(e.pointerId); } catch {} for (const s of systems) s.down?.(c, e); };
      const up = e => { const c = at(e); P.down = false; for (const s of systems) s.up?.(c, e); if (e.pointerType !== 'mouse') P.over = false; };
      const leave = () => { P.over = false; P.speed = 0; };
      st.addEventListener('pointermove', move); st.addEventListener('pointerdown', down);
      st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up); st.addEventListener('pointerleave', leave);
      unbind = () => {
        st.removeEventListener('pointermove', move); st.removeEventListener('pointerdown', down);
        st.removeEventListener('pointerup', up); st.removeEventListener('pointercancel', up); st.removeEventListener('pointerleave', leave);
        st.style.cursor = '';
      };
    }

    return {
      S,
      async enter(plants) {
        S.plants = prep(plants, exposure);
        S.glow = N.layer(1); S.back = N.layer(2); S.garden = N.layer(3); S.fx = N.fx;
        N.fx.clear();
        build();
        S.p = 0; S.dawn = 0; S.scot = 0; S.fold = 0; nextShoot = 0;
        stop = N.loop(frame);
        const land = () => { S.alive = true; for (const s of systems) s.start?.(S); bind(); };
        if (reduced) {
          S.p = 1; S.scot = 1; S.fold = fold ? 1 : 0; N.dark(true); land();
          if (title) K.title(title);
          return;
        }
        // the tilt up into the sunset. the colour drains out of the garden as it slides out of the bottom of the shot
        const H = Math.round(N.rows * .85);
        whoosh(3200, { up: true, gain: .035 });
        const dusk = N.tween(fast ? 1600 : 3900, EASE.inOut, e => {
          S.p = e; S.scot = clamp(e * 1.3); S.fold = fold ? clamp((e - .1) * 1.35) : 0;
          if (e > .5) N.dark(true);
        });
        await N.crane(H, { ms: fast ? 1500 : 3500, pull: .02, sound: false });
        await dusk;
        // the hold, on the first stars
        const hum = pad([-10, -5, -3], { gain: .018, attack: 1600 });
        await wait(fast ? 300 : 900);
        S.shootingStar();
        await wait(fast ? 200 : 900);
        // and back down: it's night in the garden, and something's already happening there
        land();
        whoosh(2900, { up: false, gain: .03 });
        await N.crane(0, { ms: fast ? 1400 : 3100, pull: .02, sound: false });
        hum.stop(3500);
        if (title) K.title(title);
      },
      async exit() {
        unbind();
        await Promise.all(systems.map(s => s.dusk?.(S)));
        if (reduced) { S.dawn = 1; S.scot = 0; S.fold = 0; N.dark(false); S.alive = false; for (const s of systems) s.stop?.(S); }
        else {
          const dawn = N.tween(2900, EASE.inOut, e => { S.dawn = e; if (e > .55) N.dark(false); });
          setTimeout(() => bird(), 900); setTimeout(() => bird({ gain: .009 }), 1500); setTimeout(() => bird(), 2300);
          whoosh(1500, { up: true, gain: .025 });
          await N.crane(Math.round(N.rows * .42), { ms: 1500, pull: .015, sound: false });
          S.alive = false; for (const s of systems) s.stop?.(S); N.fx.clear();
          const open = N.tween(1900, EASE.inOut, e => { S.scot = 1 - e; S.fold = fold ? 1 - e : 0; });
          await N.crane(0, { ms: 1900, pull: .015, sound: false });
          await dawn; await open;
        }
        stop?.();
        S.glow.remove(); S.back.remove(); S.garden.remove(); N.fx.clear();
        for (const s of systems) if (s.afterDay) K.after.push(() => s.afterDay(S));
      },
    };
  };
  return K;
}
