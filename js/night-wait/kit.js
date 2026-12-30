// PROTOTYPE · what every night-wait take shares: timing on the expected curve, easings, the night's own geometry
// (copied, never imported from js/night/: that would pull the night's shaders into the home bundle), and helpers
// for pixel elements. a take is (st, k) => ({ pull(p), exit() }); see js/night-wait/index.js

// how long a cold night usually takes on a phone, ms. the scheduled wait runs on 1 - e^(-t/EXP) and never quite ends
export const EXP = 1700;
export const due = f => -EXP * Math.log(1 - Math.min(1, f) * .92);
export const GRAV = 'cubic-bezier(.45,0,.9,.55)', OUT = 'cubic-bezier(.22,1,.36,1)', INOUT = 'cubic-bezier(.65,0,.35,1)';
export const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const rnd = (a, b) => a + Math.random() * (b - a);
// an animation's end, never rejecting (a cancel just ends the wait)
export const fin = a => a.finished.catch(() => {});

// the night meadow's edge, a share of H (world-art.js FT and LAY; keep them in step)
export const fieldTop = (n, mob) => mob ? .576 + .004 * Math.sin(n * 7 + .4) : .668 + .118 * sstep(.1, .72, n) + .006 * Math.sin(n * 9.3 + 1);
// the night bridge's deck, where its train runs, a share of H (world-art.js LAY D)
export const deckTop = mob => mob ? .522 : .598;

export const mk = (tag, cls, style = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (style) e.style.cssText = style; return e; };

// every take animates through play(), never el.animate(). safari keeps an animation moving while the page is busy
// (a phone compiling the night's shaders) only if it has no delay and no steps() easing; one with either freezes, or
// never starts, until the page is free (tested in the ios simulator). so play() starts everything at once: a delay
// becomes the first keyframe held, a steps() easing becomes held keyframes. the old delay stays on the animation as
// nwDelay (pull and hurry use it); a loop just starts at once
const NUM = /-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/gi, EPS = 1e-4;
const META = new Set(['offset', 'easing', 'composite']);
// a value between two: numbers in a's text moved towards b's (both written the same way), else a until the end
const mix = (a, b, t) => {
  if (typeof a === 'number' && typeof b === 'number') return lerp(a, b, t);
  const as = String(a).match(NUM) || [], bs = String(b).match(NUM) || [];
  if (as.length !== bs.length) return t >= 1 ? b : a;
  // written the same or not ('0' and '0px'), the numbers line up: the spelling with units carries them
  const tpl = String(b).replace(NUM, '').length >= String(a).replace(NUM, '').length ? String(b) : String(a);
  let i = 0;
  return tpl.replace(NUM, () => { const v = lerp(+as[i], +bs[i], t); i++; return String(Math.round(v * 1e4) / 1e4); });
};
const props = k => Object.fromEntries(Object.entries(k).filter(([p]) => !META.has(p)));
// keyframes with every offset written out
function spread(kf) {
  const out = kf.map(k => ({ ...k })), n = out.length;
  out[0].offset ??= 0; out[n - 1].offset ??= 1;
  for (let i = 0; i < n - 1;) { let j = i + 1; while (out[j].offset == null) j++; for (let m = i + 1; m < j; m++) out[m].offset = out[i].offset + (out[j].offset - out[i].offset) * (m - i) / (j - i); i = j; }
  return out;
}
// the values at progress q through the keyframes (straight between them)
function valueAt(kf, q) {
  const v = {}, all = new Set(kf.flatMap(k => Object.keys(props(k))));
  for (const p of all) {
    const has = kf.filter(k => k[p] != null);
    let a = has[0], b = has[has.length - 1];
    for (const k of has) { if (k.offset <= q) a = k; if (k.offset >= q) { b = k; break; } }
    const t = b.offset > a.offset ? Math.min(1, Math.max(0, (q - a.offset) / (b.offset - a.offset))) : 1;
    v[p] = mix(a[p], b[p], t);
  }
  return v;
}
// steps(n, pos) as a function of progress, or null for any other easing
function stepsOf(e) {
  if (!e) return null;
  if (e === 'step-end') e = 'steps(1, end)'; else if (e === 'step-start') e = 'steps(1, start)';
  const m = /^steps\(\s*(\d+)\s*(?:,\s*([\w-]+))?\s*\)$/.exec(e.trim()); if (!m) return null;
  const n = +m[1], pos = m[2] || 'end';
  if (pos === 'start' || pos === 'jump-start') return { n, f: p => Math.min(1, (Math.floor(p * n) + 1) / n) };
  if (pos === 'jump-none') return { n, f: p => Math.min(1, Math.floor(p * n) / Math.max(1, n - 1)) };
  if (pos === 'jump-both') return { n, f: p => Math.min(1, (Math.floor(p * n) + 1) / (n + 1)) };
  return { n, f: p => Math.min(1, Math.floor(p * n) / n) };
}
// held keyframes for steps across [o0, o1] of the frames kf (offsets in kf's own 0..1)
function holds(kf, s, o0 = 0, o1 = 1) {
  const out = [];
  for (let i = 0; i < s.n; i++) {
    const v = valueAt(kf, lerp(o0, o1, s.f((i + .5) / s.n)));
    out.push({ offset: lerp(o0, o1, i / s.n), ...v }, { offset: lerp(o0, o1, (i + 1) / s.n) - EPS, ...v });
  }
  return out;
}
// an ease as a function (cubic-bezier, the keywords), for baking an easing into keyframes
function easeOf(e) {
  const K = { ease: [.25, .1, .25, 1], 'ease-in': [.42, 0, 1, 1], 'ease-out': [0, 0, .58, 1], 'ease-in-out': [.42, 0, .58, 1] };
  const m = /^cubic-bezier\(([^)]+)\)$/.exec((e || '').trim()), c = K[e] || (m && m[1].split(',').map(Number));
  if (!c) return t => t;
  const [x1, y1, x2, y2] = c, B = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return x => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; B(x1, x2, mid) < x ? lo = mid : hi = mid; } return B(y1, y2, (lo + hi) / 2); };
}
export function play(el, keyframes, o = {}) {
  if (!Array.isArray(keyframes) || keyframes.length < 2) { const a = el.animate(keyframes, o); a.nwDelay = 0; return a; }
  const opt = typeof o === 'number' ? { duration: o } : { ...o }, delay = Math.max(0, opt.delay || 0);
  const loop = (opt.iterations ?? 1) !== 1;
  let kf = spread(keyframes), e = opt.easing || 'linear';
  // steps on a keyframe: held keyframes for that stretch
  if (kf.some((k, i) => i < kf.length - 1 && stepsOf(k.easing))) {
    const out = [];
    kf.forEach((k, i) => {
      const s = i < kf.length - 1 && stepsOf(k.easing);
      if (s) out.push(...holds(kf, s, k.offset, kf[i + 1].offset)); else { const c = { ...k }; out.push(c); }
    });
    kf = out.map(k => { const c = { ...k }; if (stepsOf(c.easing)) delete c.easing; return c; });
  }
  // steps on the whole: held keyframes throughout
  const s = stepsOf(e);
  if (s) { kf = [...holds(kf, s), { offset: 1, ...valueAt(kf, s.f(1)) }]; e = 'linear'; }
  // a delay: the first frame held, then the move; its easing moves onto the keyframes (or is baked in when there are many)
  if (delay > 0 && !loop) {
    if (e !== 'linear') {
      if (kf.length === 2 && !kf[0].easing) kf[0] = { ...kf[0], easing: e };
      else { const ez = easeOf(e), N = 32; kf = Array.from({ length: N + 1 }, (_, i) => ({ offset: i / N, ...valueAt(kf, ez(i / N)) })); }
      e = 'linear';
    }
    const dur = opt.duration || 0, T = delay + dur;
    kf = [{ offset: 0, ...props(kf[0]) }, ...kf.map(k => ({ ...k, offset: (delay + k.offset * dur) / T }))];
    opt.duration = T;
    if (opt.fill === 'none' || !opt.fill) opt.fill = 'backwards';
    else if (opt.fill === 'forwards') opt.fill = 'both';
  }
  // a loop keeps a positive delay as its phase: it starts at once, at the point it would reach then. a negative delay
  // (a phase already) starts at once anyway and stays
  if (opt.delay > 0 && loop) { const P = (opt.duration || 1) * (/alternate/.test(opt.direction || '') ? 2 : 1); opt.delay = (opt.delay % P) - P; }
  else if (opt.delay > 0) delete opt.delay;
  opt.easing = e;
  const a = el.animate(kf, opt);
  a.nwDelay = loop ? 0 : delay;
  return a;
}

// items: [{ f, a }], a scheduled to start (its delay) at due(f). what the night says it has got past starts now
export function pull(items, p) {
  for (const it of items) {
    const d = it.a.nwDelay ?? it.a.effect.getTiming().delay;
    if (it.f <= p && it.a.currentTime < d) it.a.currentTime = d;
  }
}
// the night is ready: whatever is still waiting goes, quickly and in order (all of it inside about a quarter second),
// and what's mid-move finishes fast
export function hurry(items, gap = 60) {
  const D = a => a.nwDelay ?? a.effect.getTiming().delay;
  const wait = items.filter(it => it.a.currentTime < D(it.a));
  const step = Math.min(gap, 240 / Math.max(1, wait.length));
  wait.forEach((it, k) => { it.a.currentTime = D(it.a) - k * step; });
  for (const it of items) if (it.a.playState !== 'finished') it.a.updatePlaybackRate(3);
}
