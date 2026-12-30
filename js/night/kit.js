import { feel } from '../feel.js';
import { NIGHT, EASE, clamp, lerp, dith, mix } from './core.js';

const rgbOf = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const hexOf = c => '#' + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const U = ([r, g, b]) => ((255 << 24) | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0;
const lin = c => (c /= 255) <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
const gam = v => 255 * (v <= .0031308 ? 12.92 * v : 1.055 * Math.max(0, v) ** (1 / 2.4) - .055);

const NIGHT_PAL = [...NIGHT, '#2b3566', '#3b4a80', '#56689e', '#7385bb', '#95a6d6', '#bcc8ec', '#dfe5f7', '#24414f', '#335a66', '#4a7a7f'];
const NPL = NIGHT_PAL.map(h => rgbOf(h).map(lin));
const FLOOR = rgbOf('#0b0f2c').map(lin), CEIL = rgbOf('#d6def5').map(lin);

const looks = new Map();
function look(hex, exposure = 1) {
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
    const stalk = p.cells.filter(c => c.green && Math.abs(c.x - p.hx) <= 1.5 && c.y >= p.hy - 1);
    const by = stalk.length ? Math.min(...stalk.map(c => c.y)) - 1 : head.length ? Math.max(...head.map(c => c.y)) : Math.round(p.hy);
    const bud = budShape(bw, p.tint).map(b => ({ x: bx + b.dx, y: by + b.dy, L: look(b.col, exposure) }));
    const bcx = bx, bcy = by - Math.round(bw * .6), md = Math.max(1, ...head.map(c => Math.hypot(c.x - p.hx, c.y - p.hy)));
    const cells = p.cells.map(c => {
      const o = { x: c.x, y: c.y, green: c.green, col: c.col, L: look(c.col, exposure) };
      if (!c.green) {
        const d = Math.hypot(c.x - p.hx, c.y - p.hy) / md;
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

const A = { a: 0, src: null };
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

let ac = null, bus = null, verb = null;
function audio() {
  if (feel.muted || feel.away) return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ac) {
    ac = new AC();
    feel.onAway(v => (v ? ac.suspend() : ac.resume()).catch(() => {}));
    bus = ac.createGain(); bus.gain.value = .7; bus.connect(ac.destination);
    const dl = ac.createDelay(1.5), fb = ac.createGain(), lp = ac.createBiquadFilter();
    dl.delayTime.value = .37; fb.gain.value = .38; lp.type = 'lowpass'; lp.frequency.value = 1800;
    verb = ac.createGain(); verb.gain.value = .4;
    verb.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(bus);
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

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

// for the sounds: a number between two, and a sound's level held where it is, so the next change starts from there
export const rnd = (a, b) => a + Math.random() * (b - a);
export function hold(p, t) {
  if (p.cancelAndHoldAtTime) { p.cancelAndHoldAtTime(t); return; }
  const v = p.value; p.cancelScheduledValues(t); p.setValueAtTime(v, t);
}

export function cricket({ gain = .0045, pan = Math.random() * 1.6 - .8, to = null, f = 3760 + Math.random() * 640, pulses = 3 + (Math.random() < .5 ? 1 : 0), gap = .046, when = 0, wet = to ? .28 : 0 } = {}) {
  const r = route(to, pan, wet); if (!r) return;
  const { a, p } = r;
  let s = a.currentTime + when;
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
