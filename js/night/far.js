// night · far lights, drawn as light over the night. falling stars as a dream you sit inside, not weather: the sky
// hushes and deepens, one long star falls and leaves its trail hanging, and the sky comes back. well after, a thin
// shower takes its time, and after another breath a slower great one closes it. they never pile up. everything falls upper right to lower left along one bowed way, on an
// authored score (SCORE, seconds after the night is fully on) that comes round again every CYCLE. each pose is a pure
// function of the second, nothing is carried between frames, so any moment can be frozen (hold). the world answers:
// the sky hushes (X.hush), clouds near a great star catch its light (X.star) and part along its way (X.clear), the
// river glints under it. and the train's lamp. (the sun's light is painted in the sky now, world-art.js.)
// reduced motion: nothing falls or pulses, one faint still line comes and goes
import { clamp, lerp, mulberry } from './core.js';
import { FALL_EASE } from './shaders.js';
import * as ART from './world-art.js';

const ss = (a, b, v) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const frac = v => v - Math.floor(v);
// the one way: DIP below the horizon, to the left, bowing down as it goes (canvas y down)
const DIP = 25 * Math.PI / 180, DIR = [-Math.cos(DIP), Math.sin(DIP)], DOWN = [Math.sin(DIP), Math.cos(DIP)];
// the point s px along the way from p, bowed by b
const at = (p, s, b) => [p[0] + DIR[0] * s + DOWN[0] * b * s * s, p[1] + DIR[1] * s + DOWN[1] * b * s * s];
// the sky hushes LEAD seconds before a movement, and takes BACK and more to come back
const LEAD = 4, BACK = 3, CYCLE = 140;
const SCORE = { hint: 4.6, hero: 7, shower: 30, finale: 68 };
// the two great ones: seconds hung, run and trailing; core half-width px, brightness, warmth, head glow px
const GREAT = {
  hero: { hang: .9, dur: 4.2, wake: 6.5, w: 1.35, k: 1, warm: .95, r: 11 },
  finale: { hang: .5, dur: 7.4, wake: 9, w: 1.8, k: 1, warm: .8, r: 12 },
};
// the small ones by how near they seem. len: px on a 1440 sky, from and to
const DEPTH = {
  far: { len: [70, 135], dur: 1.2, wake: 2.4, w: .6, k: .8, r: 2.8 },
  mid: { len: [145, 240], dur: 1.5, wake: 3.3, w: .82, k: 1, r: 4.6 },
  near: { len: [270, 370], dur: 1.9, wake: 4.4, w: 1.15, k: 1.15, r: 8 },
};
// a phone's sky is narrow, so the same number reads as a crowd there. swell: how much it bunches mid-way, 0..1
const SHOWER = { n: 26, phone: 14, over: 30, swell: .35 };
// lone ones in the quiet after: [second, x, y of the strip over the name]
const LONE = [[96, .72, .2], [110, .3, .1], [126, .9, .5]];
// reduced motion's still line: in, stay, out (s after the night is on)
const STILL = { at: 8, fade: 2.5, stay: 40 };

// each piece's first moment and last
const lasts = c => (c.hang || 0) + c.dur + c.wake;
const SPAN = {
  hint: [SCORE.hint, SCORE.hint + lasts(DEPTH.far)],
  hero: [SCORE.hero, SCORE.hero + lasts(GREAT.hero)],
  shower: [SCORE.shower, SCORE.shower + SHOWER.over + lasts(DEPTH.near) * 1.2],
  finale: [SCORE.finale, SCORE.finale + lasts(GREAT.finale)],
  lone: [LONE[0][0], LONE[LONE.length - 1][0] + lasts(DEPTH.mid) * 1.2],
};
const NAMES = Object.keys(SPAN), HUSHING = ['hero', 'shower', 'finale'];

export function createFar(X) {
  let nightAt = -1, offAt = -1, plays = [], held = null, warmed = false;
  const laid = new Map(), rung = new Set();
  const now = () => X.t / 1000;
  const calm = () => { X.clear = []; X.hush = 0; X.star = null; };
  const reset = () => { nightAt = offAt = -1; plays = []; held = null; laid.clear(); rung.clear(); calm(); };
  calm();

  // the sky as it is now: under the top bar, above the hills; the bar, the buttons and the moon kept clear, and the
  // name (with its little corner words, which hang outside the .mark box) for the light to dim behind
  function sky() {
    const sy = scrollY, box = (el, p) => { const b = el?.getBoundingClientRect(); return b?.width ? [b.left - p, b.top + sy - p, b.right + p, b.bottom + sy + p] : null; };
    const rs = [...document.querySelectorAll('.hero .mark, .hero .mark .cw')].map(el => box(el, 0)).filter(Boolean);
    const m = rs.length ? [Math.min(...rs.map(b => b[0])), Math.min(...rs.map(b => b[1])), Math.max(...rs.map(b => b[2])), Math.max(...rs.map(b => b[3]))]
      : [X.W * .3, X.H * .25, X.W * .7, X.H * .43];
    const top = box(document.querySelector('.hero .top'), 8), nav = box(document.querySelector('body > .nav'), 18), mo = X.P?.moonPx;
    // a phone's sky starts under the bar; a wide one has only the buttons to keep off
    const bar = X.mobile ? [top] : [...document.querySelectorAll('.hero .top a, .hero .top button')].map(el => box(el, 10));
    const hard = [...bar, nav].filter(Boolean);
    // a phone's sky is thin, so a way may slip between the name and its corner words
    const name = X.mobile && rs.length ? rs.map(([x0, y0, x1, y1]) => [x0 - 8, y0 - 8, x1 + 8, y1 + 8]) : [[m[0] - 10, m[1] - 10, m[2] + 10, m[3] + 10]];
    return { mo, name, y0: !X.mobile ? 12 : top ? top[3] + 4 : 70, hard, m, ridge: x => (ART.R1 ? ART.R1(clamp(x / X.W)) * X.H : X.H * .58) };
  }
  const within = (boxes, x, y) => boxes.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
  const byMoon = (S, x, y, pad) => !!S.mo && Math.hypot(x - S.mo.x, y - S.mo.y) < S.mo.r + pad;
  // the way L from a stays in the sky: under the bar's foot, above the hills, clear of the boxes and the moon
  const inSky = (S, a, L, bend, boxes) => {
    for (let i = 0; i <= 20; i++) {
      const [x, y] = at(a, L * i / 20, bend);
      // (it may come in from just off the right edge)
      if (x < 4 || x > X.W * 1.12 || (x < X.W && y < S.y0 - 2) || y > S.ridge(x) - 8 || byMoon(S, x, y, 14) || within(boxes, x, y)) return false;
    }
    return true;
  };
  // a great one's way, made to fit: the start moves down its own line until it's clear, the end draws back; failing
  // that it slides aside. never across the name, the moon or the buttons. a phone's sky is too thin for that, so there
  // it slides behind the big name (dimmed, look()) and only keeps off the small words. null: there's no room for it
  function fit(S, a, len, bend, least) {
    const boxes = [...S.hard, ...S.name.slice(X.mobile ? 1 : 0)];
    for (const k of [.8, least]) for (const dx of [0, -24, 24, -48, 48, -80, 80, -130, 130]) for (const dy of [0, 16, 36]) {
      const p = [a[0] + dx, a[1] + dy];
      let s = 0;
      while (s < len * (1 - k) && !inSky(S, at(p, s, bend), 0, bend, boxes)) s += 4;
      const q = at(p, s, bend);
      let L = len - s;
      while (L >= len * k && !inSky(S, q, L, bend, boxes)) L -= 4;
      if (L >= len * k) return { a: q, L };
    }
    return null;
  }

  // a piece's stars placed in this sky. seeds only touch size, brightness and place, never the great ones' timing
  function place(name, cycle) {
    const S = sky(), W = X.W, H = X.H, mob = X.mobile, strip = Math.max(60, S.m[1] - 8 - S.y0);
    const bend = .13 / Math.max(W, 600), sc = mob ? .6 : clamp(W / 1440, .6, 1.5), stars = [];
    const rand = i => mulberry(1009 * cycle + 131 * NAMES.indexOf(name) + 31 * i + 7);
    const small = (d, r, a, t, k = 1, warm = .12 + .3 * r()) => ({ a, t, warm, L: lerp(d.len[0], d.len[1], r()) * sc, hang: 0,
      dur: d.dur * (.85 + .3 * r()), wake: d.wake, w: d.w * (.9 + .25 * r()), k: d.k * k * (.75 + .4 * r()), r: d.r, seed: r() });
    if (name in GREAT) {
      const g = GREAT[name], hero = name === 'hero';
      const a = mob ? [W * (hero ? 1.03 : 1.08), S.y0 + strip * (hero ? .12 : .6)] : hero ? [W * .535, H * .025] : [W * 1.07, H * .095];
      const len = mob ? W * (hero ? .86 : .8) : hero ? Math.min(W * .46, H * .8) : W * .42;
      const f = fit(S, a, len, bend, .45);
      if (f) {
        stars.push({ ...g, ...f, t: SCORE[name], seed: hero ? .31 : .77 });
      }
    } else if (name === 'shower') {
      // sparse, then full, then sparse; many far and faint, a few between, one near now and then
      const low = H * (mob ? .46 : .32);
      const count = mob ? SHOWER.phone : SHOWER.n;
      for (let i = 0; i < count; i++) {
        const r = rand(i), j = r(), d = i % 12 === 6 ? DEPTH.near : [1, 4, 9].includes(i % 12) ? DEPTH.mid : DEPTH.far;
        const q = (i + .5) / count, t = SCORE.shower + SHOWER.over * (q + SHOWER.swell * Math.sin(2 * Math.PI * q) / (2 * Math.PI)) + (j - .5) * .4;
        const s = small(d, r, null, t, 1, d === DEPTH.near ? .85 : i % 6 === 3 ? .9 : .12 + .3 * r());
        // a low-discrepancy walk, so stars close in time are far apart in the sky; one behind the name is moved
        for (let n = 0; n < 9 && !s.a; n++) {
          const a = [W * (.05 + 1.05 * frac(i * .618 + j * .1 + n * .371)), S.y0 + (low - S.y0) * frac(i * .7549 + j * .2 + n * .529) ** 1.4];
          if ([0, .4, .75].every(v => { const [x, y] = at(a, s.L * v, bend); return !within(S.name, x, y) && !within(S.hard, x, y) && !byMoon(S, x, y, 26); })) s.a = a;
        }
        if (s.a) stars.push(s);
      }
    } else if (name === 'hint') {
      const r = rand(0);
      stars.push(small(DEPTH.far, r, [W * (mob ? .82 : .76), S.y0 + strip * .3], SCORE.hint, .8));
    } else {
      LONE.forEach(([t, x, y], i) => { const r = rand(i); stars.push(small(DEPTH.mid, r, [W * x, S.y0 + strip * y], t)); });
    }
    const data = new Float32Array(stars.length * 12);
    stars.forEach((s, i) => data.set([s.a[0], s.a[1], s.L, s.t, s.dur, s.w, s.k, s.warm, s.wake, s.r, s.hang, s.seed], i * 12));
    const ridge = Float32Array.from({ length: 33 }, (_, i) => S.ridge(W * i / 32));
    return { S, stars, data, ridge, bend, sc };
  }
  // placed once, when the sky first hushes for it, and kept
  function layout(name, cycle) {
    const key = `${name}:${cycle}:${X.W}x${X.H}`;
    if (!laid.has(key)) { if (laid.size > 24) laid.clear(); laid.set(key, place(name, cycle)); }
    return laid.get(key);
  }

  // what's on now: [{ name, T (score time), cycle, id }], from the score, the debug plays or the held moment
  function live(t) {
    if (held) {
      const [a, b] = SPAN[held.name];
      return [{ name: held.name, T: lerp(a, b, held.u), cycle: 0, id: 'held', open: true }];
    }
    const out = [], add = (name, T, cycle, id) => { if (T > SPAN[name][0] - LEAD && T < SPAN[name][1] + BACK) out.push({ name, T, cycle, id }); };
    if (nightAt >= 0 && !X.reduced) {
      const age = t - nightAt, cycle = Math.max(0, Math.floor(age / CYCLE));
      for (const n of NAMES) add(n, age - cycle * CYCLE, cycle, cycle);
    }
    for (const p of plays) for (const n of p.names) add(n, p.from + t - p.t0, 0, `p${p.t0}`);
    return out;
  }
  // going back to day, a star that hadn't appeared yet never does
  const cutAt = (e, t) => offAt < 0 ? 1e9 : e.T - (t - offAt);
  // how far the sky has answered a piece, 0..1
  const env = e => { const [a, b] = SPAN[e.name]; return e.open ? 1 : ss(a - LEAD, a - .4, e.T) * (1 - ss(b - 4, b + BACK, e.T)); };

  // what the world reads: the hush, the lanes the clouds part along (the great ones' ways) and the brightest head
  function answer(t) {
    const lanes = {};
    let hush = 0, star = null;
    for (const e of live(t)) {
      if (!HUSHING.includes(e.name)) continue;
      const p = layout(e.name, e.cycle), cut = cutAt(e, t);
      if (!p.stars.some(s => s.t <= cut)) continue;
      const k = env(e) * X.night;
      hush = Math.max(hush, k);
      const s = p.stars[0];
      if (!(e.name in GREAT)) continue;
      if (k > .003 && k > (lanes[e.name]?.k || 0)) lanes[e.name] = { s, bend: p.bend, k };
      const u = e.T - s.t;
      if (u <= 0 || s.t > cut) continue;
      const lit = ss(0, s.hang + .4, u) * (1 - ss(s.hang + s.dur * .65, s.hang + s.dur + 1.6, u)) * X.night;
      if (lit > (star?.[2] || .003)) { const [x, y] = at(s.a, s.L * clamp((u - s.hang) / s.dur) ** FALL_EASE, p.bend); star = [x, y, lit]; }
    }
    if (X.reduced && !held && nightAt >= 0) {
      const age = t - nightAt, end = STILL.at + STILL.stay + STILL.fade;
      const k = ss(STILL.at - LEAD, STILL.at, age) * (1 - ss(end, end + BACK, age)) * X.night, p = k > .003 && layout('hero', 0);
      if (p && p.stars[0]) lanes.hero = { s: p.stars[0], bend: p.bend, k };
    }
    X.hush = hush; X.star = star;
    X.clear = Object.values(lanes).map(({ s, bend, k }) => {
      const b = at(s.a, s.L, bend);
      return { ax: s.a[0], ay: s.a[1], bx: b[0], by: b[1], r: X.mobile ? 60 : clamp(X.W * .085, 80, 150), k };
    });
  }

  const look = (p, T, more) => {
    const mo = X.P?.moonPx;
    return { T, dir: DIR, bend: p.bend, ridge: p.ridge, moon: mo ? [mo.x, mo.y, mo.r] : undefined,
      hole: X.mobile ? p.S.name[0] : p.S.m, holeK: X.mobile ? .52 : .72, ...more };
  };

  // play some pieces now, as the score would, from the moment the sky starts to hush
  function play(...names) {
    if (X.reduced) return;
    held = null;
    plays.push({ names, t0: now(), from: Math.min(...names.map(n => SPAN[n][0])) - LEAD });
  }

  return {
    mount() { reset(); warmed = false; },
    unmount: reset,
    tick(X) {
      const t = now();
      if (!X.on && X.night <= 0) { reset(); return; }
      offAt = X.on ? -1 : offAt < 0 ? t : offAt;
      if (X.night >= 1 && nightAt < 0) nightAt = t;
      plays = plays.filter(p => p.names.some(n => p.from + t - p.t0 < SPAN[n][1] + BACK));
      answer(t);
      if (!X.on || held) return;
      // a great one's sound starts as it begins to brighten
      for (const e of live(t)) {
        const u = e.T - SPAN[e.name][0], key = `${e.name}:${e.id}`;
        if (!(e.name in GREAT) || u < 0 || u > .5 || rung.has(key)) continue;
        rung.add(key);
        const s = layout(e.name, e.cycle).stars[0];
        if (s) X.sound?.chime?.('star', { x: s.a[0] / X.W, hang: s.hang, dur: s.dur });
      }
    },
    draw(L) {
      const t = now();
      // compile the programs in the quiet, well before the first star (the hint)
      if (!warmed && nightAt >= 0 && t - nightAt > 2) { warmed = true; L.warmFall?.(); }
      for (const e of live(t)) {
        const p = layout(e.name, e.cycle);
        L.falls(p.data, look(p, e.T, { cut: cutAt(e, t), k: X.night }));
      }
      if (X.reduced && !held && nightAt >= 0) {
        // the hero's line, caught near the end of its run
        const age = t - nightAt, k = .6 * ss(STILL.at, STILL.at + STILL.fade, age) * (1 - ss(STILL.at + STILL.stay, STILL.at + STILL.stay + STILL.fade, age)) * X.night;
        const p = k > .002 && layout('hero', 0), s = p && p.stars[0];
        if (s) L.falls(p.data, look(p, s.t + s.hang + s.dur * .8, { k }));
      }
      if (X.star) {
        const [x, y, k] = X.star;
        // the air round a great head
        L.glow(x, y, X.mobile ? 60 : 130, [.3, .48, 1], { core: 0, halo: 1, k: .022 * k });
        // and the river under it, as strong as there's water there (a phone has next to none)
        if (!X.mobile && ART.FT) {
          const yw = ART.LAY().Wl * X.H, shore = ART.FT(clamp(x / X.W)) * X.H, depth = clamp((shore - yw) / (X.H * .08));
          L.glint(x, { yw, shore, w: lerp(10, 24, depth), k: .52 * k * depth, time: t });
        }
      }
      // the train's lamp, once it's dark enough to need one
      const tr = X.world?.train?.();
      if (tr?.lamp && X.T > .6) L.glow(tr.nose - 1, tr.y, 5, [1, .86, .6], { core: 1, halo: .5, k: .5 * tr.lamp * clamp((X.T - .6) / .15) });
    },
    // debug: the long star now, the shower now, the last one now (each after the hush), or the whole movement
    fire() { play('hero'); },
    shower() { play('shower'); },
    comet() { play('finale'); },
    dream() { play('hero', 'shower', 'finale'); },
    // debug: only this piece ('hero', 'shower', 'finale'), frozen at u (0..1) of its length; hold(null) lets go.
    // returns how long each of its stars' ways came out here (one with no room is missing)
    hold(name, u = 0) { held = SPAN[name] ? { name, u: clamp(u) } : null; return held && layout(name, 0).stars.map(s => Math.round(s.L)); },
    lights: () => [],
  };
}
