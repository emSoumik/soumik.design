// night · far lights, drawn as light over the night, after the moodboard. shooting stars, after
// meteor photographs: rare, short and hair-thin, falling 30–55° out of the high sky in about half a second, brightest
// late and gone quickly, rose to gold to a white-green head, a faint green wake lingering a moment; now and then two
// from one radiant. once a night the comet: white-hot with a warm coma, falling slowly toward the hills, a long gold
// dust tail curving back from it and a faint blue ion tail. each is planned ahead: the clouds along its path are
// asked to clear first (X.clear, which the sky reads), it fires, and they drift back after. and the train's
// lamp. (the sun's light is painted in the sky now, world-art.js.) reduced motion: no shooting stars; the comet hangs still
import { clamp, lerp, mulberry } from './core.js';
import * as ART from './world-art.js';

const ss = (a, b, v) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const rot = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const norm = ([x, y]) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
const at = (p, d, s) => [p[0] + d[0] * s, p[1] + d[1] * s];
// a point on the quadratic arc a → c → b
const bz = (a, c, b, t) => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; };
// the seconds the clouds get to clear before anything crosses, and to drift back after
const LEAD = 2, BACK = 3;
// linear light: a red has to be this pure to still read red once it's out in srgb
const RED = [1, .05, .06], PINK = [1, .16, .22], EMBER = [1, .2, .03];

export function createFar(X) {
  let r = mulberry(17), next = 0, meteors = [], sparks = [], plans = [], comet = null, cometDone = false, nightAt = -1;
  const now = () => X.t / 1000;
  X.clear = [];

  // the sky as it is now: under the top bar, above the hills; the bar, the buttons and the moon kept clear, and the
  // name (with its little corner words, which hang outside the .mark box) for the light to dim behind
  function sky() {
    const sy = scrollY, box = (el, p) => { const b = el?.getBoundingClientRect(); return b?.width ? [b.left - p, b.top + sy - p, b.right + p, b.bottom + sy + p] : null; };
    const rs = [...document.querySelectorAll('.hero .mark, .hero .mark .cw')].map(el => box(el, 0)).filter(Boolean);
    const m = rs.length ? [Math.min(...rs.map(b => b[0])), Math.min(...rs.map(b => b[1])), Math.max(...rs.map(b => b[2])), Math.max(...rs.map(b => b[3]))]
      : [X.W * .3, X.H * .25, X.W * .7, X.H * .43];
    const top = box(document.querySelector('.hero .top'), 8), nav = box(document.querySelector('body > .nav'), 18), mo = X.P?.moonPx;
    const hard = [top, nav, mo && [mo.x - mo.r - 12, mo.y - mo.r - 12, mo.x + mo.r + 12, mo.y + mo.r + 12]].filter(Boolean);
    return { y0: top ? top[3] + 4 : 70, hard, m, ridge: x => (ART.R1 ? ART.R1(clamp(x / X.W)) * X.H : X.H * .58) - 26 };
  }
  // the path a→b (bent through c, if given) stays in the sky: never above the bar's foot or below the hills, clear of
  // the boxes
  const inSky = (S, a, b, boxes = S.hard, c = null) => {
    for (let i = 0; i <= 18; i++) {
      const [x, y] = c ? bz(a, c, b, i / 18) : [lerp(a[0], b[0], i / 18), lerp(a[1], b[1], i / 18)];
      if (y < S.y0 - 1 || y > S.ridge(x)) return false;
      if (boxes.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1)) return false;
    }
    return true;
  };

  // a short fall out of the high sky, 30–55° below the horizon (rad: a shower's radiant, which they all stream away
  // from), as long as the sky lets it, down to two thirds of what it wanted
  function fall(S, rad) {
    const W = X.W, H = X.H, mob = X.mobile;
    for (let i = 0; i < 48; i++) {
      let a, d;
      if (rad) { a = [W * (.04 + r() * .92), S.y0 + r() * H * (mob ? .05 : .1)]; d = norm([a[0] - rad[0], a[1] - rad[1]]); }
      else {
        const dir = r() < .5 ? -1 : 1, an = (30 + r() * 25) * Math.PI / 180;
        d = [dir * Math.cos(an), Math.sin(an)];
        a = [W * (.06 + r() * .88), S.y0 + r() * H * (mob ? .1 : .2)];
      }
      const ang = Math.atan2(d[1], Math.abs(d[0])) * 180 / Math.PI;
      if (ang < 28 || ang > 58) continue;
      const want = mob ? H * (.09 + r() * .06) : W * (.11 + r() * .08);
      // all but straight: a hair of a bend, steeper toward its end
      const nrm = d[0] > 0 ? [d[1], -d[0]] : [-d[1], d[0]], bend = .015 + r() * .02;
      const arc = dist => { const b = at(a, d, dist); return { b, c: at(at(a, d, dist / 2), nrm, dist * bend) }; };
      let dist = want, g = arc(dist);
      while (dist > want * .66 && !inSky(S, a, g.b, S.hard, g.c)) { dist *= .93; g = arc(dist); }
      if (!inSky(S, a, g.b, S.hard, g.c)) continue;
      return { a, d, dist, b: g.b, c: g.c };
    }
    return null;
  }

  // the clearing that has to open along some falls before they fire: one segment, wide enough for all of them
  function corridor(fs) {
    const A = [0, 1].map(k => fs.reduce((s, f) => s + f.a[k], 0) / fs.length), B = [0, 1].map(k => fs.reduce((s, f) => s + at(f.a, f.d, f.dist)[k], 0) / fs.length);
    const ab = [B[0] - A[0], B[1] - A[1]], L2 = Math.max(1, ab[0] ** 2 + ab[1] ** 2);
    const off = p => { const h = clamp(((p[0] - A[0]) * ab[0] + (p[1] - A[1]) * ab[1]) / L2); return Math.hypot(p[0] - A[0] - ab[0] * h, p[1] - A[1] - ab[1] * h); };
    const spread = Math.max(0, ...fs.flatMap(f => [off(f.a), off(bz(f.a, f.c, f.b, .5)), off(f.b)]));
    return { ax: A[0], ay: A[1], bx: B[0], by: B[1], r: Math.min(240, spread + (X.mobile ? 36 : 50)) };
  }
  // plan a shooting star (n > 1: a shower) to fire once the clouds have cleared
  function plan(n = 1) {
    const S = sky(), mob = X.mobile, rad = n > 1 ? [X.W * (.15 + r() * .7), -X.H * (mob ? .12 + r() * .1 : .18 + r() * .2)] : null, fs = [];
    for (let i = 0, w = 0; i < n; i++) { const f = fall(S, rad); if (f) { f.delay = w; fs.push(f); w += .7 + r() * .9; } }
    if (!fs.length) return false;
    const fire = now() + LEAD;
    fs.forEach(f => { f.dur = .4 + f.dist / (mob ? 900 : 1500); });
    plans.push({ fire, end: fire + Math.max(...fs.map(f => f.delay + f.dur)) + 1.2, fs, S, seg: [corridor(fs)] });
    return true;
  }
  function launch(f) {
    const S = sky();
    for (const g of f.fs) {
      meteors.push({ t0: f.fire + g.delay, dur: g.dur, a: g.a, b: g.b, c: g.c, d: g.d, len: .4 + r() * .15, w: .45 + r() * .2, k: .55 + r() * .3, S });
    }
    X.sound?.chime?.('star', { x: f.fs[0].a[0] / X.W });
  }

  // a small spray of sparks, fanned along d, and the flash it leaves
  function burst(p, d, n, speed, col, alt = PINK, hot = [1, .32, .22]) {
    const t = now(), a0 = Math.atan2(d[1], d[0]);
    sparks.push({ flash: 1, x: p[0], y: p[1], t0: t, life: .45, col, r: 9 });
    for (let i = 0; i < n; i++) {
      const a = a0 + (r() - .5) * 2.6, v = speed * (.45 + r() * .9);
      sparks.push({ x: p[0], y: p[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, t0: t, life: .6 + r() * .8, col: r() < .3 ? alt : col, hot, f: r() * 9 });
    }
  }

  // the comet: its head falls slowly down toward the hills at a steep slant, the tail streaming back up the way it
  // came (out of the top of the frame). desktop: in the sky left of the name; a phone: down the strip above the name
  function cometPlan() {
    const S = sky(), m = S.m, W = X.W, mob = X.mobile;
    let h0, h1;
    if (mob) {
      const mk = document.querySelector('.hero .mark')?.getBoundingClientRect(), y1 = mk ? mk.top + scrollY - 12 : m[1];
      h0 = [W * .6, S.y0 + 2]; h1 = [W * .42, y1];
    } else {
      h0 = [Math.min(W * .27, m[0] - 40), S.y0 + 10];
      const x1 = Math.min(W * .11, m[0] * .4); h1 = [x1, Math.min(S.ridge(x1) - X.H * .08, X.H * .5)];
    }
    const back = norm([h0[0] - h1[0], h0[1] - h1[1]]), side = Math.sign(back[0]) || 1, len = W * (mob ? .8 : .55), wt = W * (mob ? .12 : .1);
    const fire = now() + LEAD + .4, dur = mob ? 9 : 10.5;
    // the clouds part along the whole of it: the head's way and the tail behind it, a little bent
    const mid = at(h0, back, len * .4), tip = at(mid, rot(back, .15 * side), len * .6);
    const seg = [{ ax: h1[0], ay: h1[1], bx: mid[0], by: mid[1], r: wt * .9 + 60 }, { ax: mid[0], ay: mid[1], bx: tip[0], by: tip[1], r: wt * 1.3 + 60 }];
    plans.push({ fire, end: fire + (X.reduced ? 44 : dur), comet: { dur, h0, h1, back, side, len, wt, S, split: X.reduced, frag: null }, seg });
    cometDone = true;
  }
  function pose(c, u) {
    const head = [lerp(c.h0[0], c.h1[0], u), lerp(c.h0[1], c.h1[1], u)], grow = ss(0, .25, u), len = c.len * (.45 + .55 * grow);
    // the dust tail leaves the head along the path and curves a little flatter further out; the ion tail runs straight
    return { head, grow, p1: at(head, c.back, len * .5), p2: at(head, rot(c.back, .15 * c.side), len), len };
  }

  function drawComet(L, t) {
    const c = comet, age = t - c.t0, u = X.reduced ? .5 : age / c.dur;
    const k = (X.reduced ? ss(0, 2.5, age) * (1 - ss(40, 44, age)) : ss(0, .1, u) * (1 - ss(.78, 1, u))) * X.night;
    if (X.reduced ? age > 44 : u > 1.05 && !c.frag) comet = null;
    const P = pose(c, clamp(u)), hole = c.S.m, ang = Math.atan2(c.back[1], c.back[0]);
    if (k > .001) {
      L.comet(P.head, P.p1, P.p2, { wh: 2.5, wt: c.wt * (.5 + .5 * P.grow), core: 1.1, k: k * .85, time: X.reduced ? 0 : t, side: c.side, clip: X.mobile ? c.S.y0 : -1e4, hole, holeK: .7 });
      // the ion tail: thin, faint and cool, straight back
      L.streak(at(P.head, c.back, P.len * .55), at(P.head, rot(c.back, -Math.PI / 2 * c.side), 2), { w: .6, k: .2 * k * (1 - ss(.6, .85, u)), head: 0, col: [.1, .28, 1], hot: [.35, .55, 1], hole, holeK: .7 });
      // the head: a warm coma round a white-hot heart, and a glint
      L.glow(P.head[0], P.head[1], 22, [1, .62, .3], { core: .4, halo: .9, k: .8 * k });
      L.glow(P.head[0], P.head[1], 7, [1, .95, .86], { core: 2, halo: .4, k });
      L.star(P.head[0], P.head[1], 26, [1, .82, .6], { k: .45 * k, rot: ang });
    }
    // an ember breaks away, steeper and quicker, reddening, then bursts; only where the sky has room for it
    if (!c.split && u > .5) {
      c.split = true;
      const speed = X.mobile ? 46 : 70, S = c.S, boxes = [...S.hard, [S.m[0] - 14, S.m[1] - 14, S.m[2] + 14, S.m[3] + 14]];
      for (const turn of [-.22, -.1, .06]) {
        const d = rot([-c.back[0], -c.back[1]], turn * c.side);
        let life = 1.6;
        while (life >= .5 && !inSky(S, P.head, at(P.head, d, speed * life + 36), boxes)) life -= .1;
        if (life >= .5) { c.frag = { t0: t, p0: P.head, d, speed, life }; break; }
      }
    }
    const f = c.frag;
    if (f) {
      const a = t - f.t0, v = a / f.life;
      if (v >= 1) { burst(at(f.p0, f.d, f.speed * f.life), f.d, 20, 100, EMBER, [1, .42, .08], [1, .6, .3]); c.frag = null; return; }
      const p = at(f.p0, f.d, f.speed * a), kk = ss(0, .15, v) * X.night, red = ss(.2, .8, v);
      L.streak(at(p, f.d, -Math.min(f.speed * a, 90)), p, { w: .8, k: .6 * kk, head: .3, col: [1, .4, .12], hot: [1, .8, .55] });
      L.glow(p[0], p[1], 6, [1, lerp(.7, .14, red), lerp(.4, .03, red)], { core: 1.2, halo: .6, k: kk * (1 + red * .5) });
    }
  }

  // every clearing the sky should open now: at most two segments, strongest first
  function clearings(t) {
    const out = [];
    for (const p of plans) {
      const k = ss(p.fire - LEAD, p.fire - .25, t) * (1 - ss(p.end, p.end + BACK, t));
      if (k > .003) for (const s of p.seg) out.push({ ...s, k });
    }
    return out.sort((a, b) => b.k - a.k).slice(0, 2);
  }

  return {
    mount() { r = mulberry(17); meteors = []; sparks = []; plans = []; comet = null; cometDone = false; nightAt = -1; next = 14 + r() * 10; X.clear = []; },
    unmount() { meteors = []; sparks = []; plans = []; comet = null; X.clear = []; },
    tick(X) {
      const t = now();
      if (!X.on && X.night <= 0) { meteors = []; sparks = []; plans = []; comet = null; X.clear = []; return; }
      // going back to day, nothing still waiting fires, and the clouds come back
      if (!X.on) plans = plans.filter(p => p.fire <= t);
      for (const p of plans) {
        if (p.fired || t < p.fire) continue;
        p.fired = true;
        if (p.comet) { comet = { ...p.comet, t0: p.fire }; X.sound?.chime?.('comet', { x: p.comet.h0[0] / X.W }); }
        else launch(p);
      }
      plans = plans.filter(p => t < p.end + BACK);
      X.clear = clearings(t);
      if (X.night >= 1 && nightAt < 0) nightAt = t;
      if (!X.on || X.night < 1) return;
      // once a night: when the garden has a few flowers, or after a while of night either way
      if (!cometDone && (t - nightAt > 40 || ((X.flowers?.count?.() || 0) >= 6 && t - nightAt > 8))) cometPlan();
      if (X.reduced) return;
      // the comet has the sky to itself
      const busy = plans.some(p => p.comet) || comet;
      if (t > next && !busy && !plans.length) {
        plan(r() < .06 ? 2 : 1);
        next = t + 22 + r() * 30;
      }
    },
    draw(L) {
      const t = now();
      for (const m of meteors) {
        const u = (t - m.t0) / m.dur; if (u < 0) continue;
        // the head runs at an even pace, its streak drawing out behind it; it brightens as it goes, brightest late,
        // then drops away fast near the end, the way a real one burns out
        const t1 = Math.min(u, 1), t0 = clamp(u - m.len * ss(0, .35, u)), hole = m.S.m;
        const k = m.k * ss(0, .22, u) * (.5 + .5 * ss(.15, .75, u)) * (1 - ss(.78, 1, u)) * X.night;
        L.meteor(m.a, m.c, m.b, { t0, t1, w: m.w, k, head: .55 * ss(.05, .45, u) * (1 - ss(.82, 1, u)), col: [.85, .38, .52], hot: [.84, 1, .9], hole, holeK: .7 });
        // its wake: a faint green glow along the last of its path, lingering a moment after it's gone
        const gone = t - m.t0 - m.dur;
        L.meteor(m.a, m.c, m.b, { t0: clamp(t1 - m.len * 1.4), t1, w: m.w * 1.5, k: .045 * m.k * ss(.3, .9, u) * (1 - ss(-.1, .9, gone)) * X.night, head: 0, col: [.3, .8, .55], hot: [.5, 1, .7], hole, holeK: .7 });
      }
      meteors = meteors.filter(m => t - m.t0 < m.dur + 1);
      for (const s of sparks) {
        const a = t - s.t0, v = clamp(a / s.life);
        if (s.flash) { L.glow(s.x, s.y, s.r, s.col, { core: 1, halo: .7, k: (1 - v) ** 2 * X.night }); continue; }
        // each a short streak: they fly out, slow in the air and sink a little
        const pos = a => { const g = (1 - Math.exp(-2.4 * a)) / 2.4; return [s.x + s.vx * g, s.y + s.vy * g + 14 * a * a]; };
        L.streak(pos(Math.max(0, a - .12)), pos(a), { w: .8, head: .45, col: s.col, hot: s.hot, k: 1.4 * (1 - v) ** 1.5 * (.7 + .3 * Math.sin(a * 30 + s.f)) * X.night });
      }
      sparks = sparks.filter(s => t - s.t0 < s.life);
      if (comet) drawComet(L, t);
      // the train's lamp, once it's dark enough to need one
      const tr = X.world?.train?.();
      if (tr?.lamp && X.T > .6) L.glow(tr.nose - 1, tr.y, 5, [1, .86, .6], { core: 1, halo: .5, k: .5 * tr.lamp * clamp((X.T - .6) / .15) });
    },
    // debug: plan a shooting star now, a shower now, the comet now (each fires LEAD s later, once the clouds clear)
    fire() { if (!X.reduced) plan(1); },
    shower() { if (!X.reduced) plan(4); },
    comet() { cometPlan(); },
    lights: () => [],
  };
}
