// night · flowers of light, standing in the meadow. the moodboard cut-outs (public/assets/night) drawn as light,
// each grown from its foot in the grass: a stem of light draws up, the bloom opens out of a reveal with a bright edge,
// flashes and settles into a slow breath. they sway with the grass (the world's wind and pointer field), light the
// blades round them, and answer taps:
//   a flower    a press tightens it; letting go throws two to four seeds of light that land in the grass nearby and
//               come up as smaller flowers of its kind
//   anywhere    a seed falls from where you tapped into the meadow below and grows there
// every one comes up as a seedling (a = seconds since it landed): the seed rests in the soil and pulses twice, a shoot
// breaks the surface, two seed leaves open, the stem rises with a bud on its tip, and the bud opens and settles
// two are already standing when the night arrives (one on a phone). a full garden (26, 14 on a phone) is let be full:
// once it has been at the cap for TEND.rest seconds, the oldest past it goes back into the soil, one every TEND.every
// seconds, until it's back at the cap (past cap + TEND.over the oldest goes at once). it goes the way it came: the bloom closes and nods, a few petals of light blow off it,
// the stem draws down with the bud on its tip, the seed leaves cup shut, and the seed rests in its ring and dims.
// toggle back, or clear, and they all go that way, in a wave
import { clamp, lerp, EASE, mulberry } from './core.js';

const sstep = (a, b, v) => { const f = clamp((v - a) / (b - a)); return f * f * (3 - 2 * f); };
// a: where the flower stands in the picture. a picture with its own stem stands where that stem meets the ground; a
// bloom on a stem of light stands at its base, under the throat where the petals gather, so the stem runs into it
// k: picture height as a share of the flower's height; stem: the share that's a stem of light
// lum, each one's own light: g the picture's brightness; hold, hot, core, hr how it's shaped (deep colour held under
// the bloom, the brightest parts lifted, a lift round the heart and its radius: see light.sprite); haze the soft light
// round the bloom, foot the light it throws round its foot, grass how far it lights the blades
const FAM = {
  // these two bring a long faint stem of their own that read as nothing at night: it's cut (cut: the share of the
  // picture from the bottom that's let go) and a stem of light runs up into the bloom instead
  'flower-blue': { a: [.47, .29], k: 1.25, stem: .64, cut: .6, lum: { g: 1.05, hold: .45, hot: .4, core: .55, hr: .07, haze: .04, foot: .04, grass: .35 }, sib: ['flower-cobalt', 'lilies-blue'] },
  'flower-cobalt': { a: [.5, .19], k: 1.8, stem: .66, cut: .72, lum: { g: 1, hold: .42, hot: .3, core: 1, hr: .045, haze: .04, foot: .04, grass: .35 }, sib: ['flower-blue', 'lily-xray'] },
  'lilies-blue': { a: [.4, .985], k: .92, stem: 0, lum: { g: 1, hold: .42, hot: .5, core: .5, hr: .1, haze: .04, foot: .04, grass: .35 }, sib: ['flower-blue', 'flower-cobalt'] },
  'lily-prism': { a: [.47, .6], k: .62, stem: .6, lum: { g: .6, hold: .6, hot: 0, core: .5, hr: .14, haze: .04, foot: .04, grass: .4 }, sib: ['lily-glow', 'lily-xray'] },
  'lily-glow': { a: [.45, .68], k: .55, stem: .6, lum: { g: .75, hold: .5, hot: .1, core: .6, hr: .14, haze: .04, foot: .04, grass: .4 }, sib: ['lily-prism', 'lilies-blue'] },
  'lily-xray': { a: [.5, .6], k: .48, stem: .64, lum: { g: .62, hold: .6, hot: 0, core: .4, hr: .14, haze: .04, foot: .04, grass: .4 }, sib: ['lily-prism', 'flower-cobalt'] },
};
// going back into the soil, the growth plays back at this many stages a second (it came up at one)
const OUT = 1.25;
const TEND = { rest: 10, every: [6, 8], over: 8 };
const warm = col => col.map(v => .6 + .4 * v);

export function createFlowers(X) {
  let list = [], seeds = [], motes = [], dust = [], petals = [], id = 0, hov = null, pressed = null, starters = 0, r = mulberry(5), fullAt = -1, nextOut = 0;
  const cap = () => X.mobile ? 14 : 26;
  const now = () => X.t / 1000;
  const L = () => X.light;

  // ---- where a flower may stand: on the meadow, clear of the name, the buttons and the bar, not on top of another
  function size(fy) { const d = X.world.depth(fy); return X.mobile ? lerp(62, 150, d) : lerp(100, 275, d); }
  // the box a bloom's light sits in
  const bloomBox = (fx, fy, h) => { const w = h * .2; return [fx - w, fy - h * .98, fx + w, fy - h * .56]; };
  const area = B => (B[2] - B[0]) * (B[3] - B[1]);
  const overlap = (A, B) => Math.max(0, Math.min(A[2], B[2]) - Math.max(A[0], B[0])) * Math.max(0, Math.min(A[3], B[3]) - Math.max(A[1], B[1]));
  // everything standing or about to: the flowers that aren't leaving, and the seeds still in the air where they'll land
  const standing = () => [...list.filter(f => !f.sink), ...seeds.map(sd => ({ fx: sd.x1, fy: sd.y1, h: size(sd.y1) * sd.scale }))];
  function fits(fx, fy, h, self) {
    if (fx < 20 || fx > X.W - 20 || fy < X.world.ground(fx) + 3 || fy > X.H - 18) return false;
    // only the bloom has to stay clear of the type and the buttons; a stem may pass behind them
    const box = bloomBox(fx, fy, h);
    if (X.avoid(4).some(([a, b, c, d]) => box[0] < c && box[2] > a && box[1] < d && box[3] > b)) return false;
    // no bloom over another, no two stems side by side
    return !standing().some(f => {
      if (f === self) return false;
      const B = bloomBox(f.fx, f.fy, f.h);
      return overlap(box, B) > .1 * Math.min(area(box), area(B)) || (Math.abs(f.fx - fx) < Math.max(16, (f.h + h) * .1) && Math.abs(f.fy - fy) < 60);
    });
  }
  // how crowded a spot looks: close neighbours count, and so do neighbours at the same depth, so they don't line up
  function crowd(fx, fy, h) {
    let c = 0;
    for (const f of standing()) {
      const dx = (f.fx - fx) / ((f.h + h) * .5), dy = (f.fy - fy) / 40;
      c += Math.exp(-(dx * dx + dy * dy) * 1.2) + .35 * Math.exp(-dy * dy * 4) * Math.exp(-dx * dx * .15);
    }
    return c;
  }
  // the best of a few spots round (x0, y0): clear, uncrowded, and as near as pull asks (high: right where you tapped;
  // low: wherever there's room, for thrown seeds). failing that, anywhere across the meadow's depth near x0
  function spot(x0, y0, spread, { tries = 32, pull = 1 } = {}) {
    let best = null, bs = 1e9;
    for (let i = 0; i < tries; i++) {
      const fx = clamp(x0 + (i ? (r() - .5) * 2 * spread * (1 + i * .06) : 0), 24, X.W - 24), g = X.world.ground(fx);
      const fy = i < tries * .7 ? clamp(y0 + (i ? (r() - .5) * spread * .6 : 0), g + 6, X.H - 22) : lerp(g + 6, X.H - 22, r());
      const h = size(fy);
      if (!fits(fx, fy, h)) continue;
      const sc = crowd(fx, fy, h) * 1.4 + pull * Math.hypot((fx - x0) / spread, (fy - y0) / (spread * .6)) * .5;
      if (sc < bs) { bs = sc; best = { fx, fy }; }
    }
    return best;
  }

  // ---- a flower is born, or sinks. sp: how fast it comes up (thrown seeds run a little quicker)
  function plant(fx, fy, fam, { scale = 1, sp = 1, starter = false } = {}) {
    const h = size(fy) * scale, F = FAM[fam], d = X.world.depth(fy), red = X.reduced;
    const f = { id: ++id, fam, F, fx, fy, h, d, sp, starter, born: now(), sink: 0, ph: r() * 6.3, per: 6 + r() * 3, lean: (r() - .5) * .16, flip: r() < .5 ? -1 : 1, hover: 0, flare: 0, press: 0, sw: 0, sv: 0, broke: red, bl: red, motes: red };
    list.push(f);
    const live = list.filter(q => !q.sink);
    // planting never sends one away, unless someone has gone far past full
    while (live.length > cap() + TEND.over) live.shift().sink = now();
    // it lands: the grass bows away, a few specks kick out low and settle
    X.world.nudge?.(fx, fy, .7, 50);
    if (!red) {
      const col = warm(tint(L().img(fam))), n = 5 + Math.floor(r() * 4);
      for (let i = 0; i < n; i++) dust.push({ x: fx + (r() - .5) * 6, y: fy - 1, vx: (i % 2 ? 1 : -1) * (14 + r() * 34), vy: -(16 + r() * 28), t0: now(), life: .7 + r() * .6, s: 1 + r() * 1.1, col, gy: fy });
    }
    return f;
  }
  // every part of a flower at time t: its foot, the top of its stem, its bloom's heart, how grown and how bright
  function pose(f, t) {
    const age = t - f.born, F = f.F, im = L().img(f.fam);
    if (!im) return null;
    // a: seconds into the seedling stages. rest 0-.45, sprout .45-1, rise 1-2.2, bloom 2.2-3, then the settle.
    // leaving, a runs back down to 0 and the seed dims (reduced motion: it just fades)
    const red = X.reduced, leaving = !!f.sink && t >= f.sink;
    let a = red ? 9 : age / f.sp, gone = 1;
    if (leaving) {
      if (red) gone = 1 - clamp((t - f.sink) / .8);
      else { f.a0 ??= Math.min(a, 3.3); a = f.a0 - (t - f.sink) * OUT; gone = 1 - clamp(-a / .45); a = Math.max(a, 0); }
    }
    const vis = sstep((X.EVE || 8.4) - .1, (X.EVE || 8.4) + .5, X.s) * gone;
    if (vis <= 0) return null;
    const fade = red ? EASE.out(clamp(age / .8)) : 1;
    const grow = red ? 1 : a < 1 ? .18 * EASE.out(clamp((a - .45) / .55)) : .18 + .82 * EASE.out(clamp((a - 1) / 1.2));
    const open = red ? 1 : EASE.out(clamp((a - 2.2) / .8));
    // the stem leans a hair toward the moon while it's young, and a hover leans the grown flower toward the cursor
    const moon = X.P?.moonPx ? Math.sign(X.P.moonPx.x - f.fx) : 0, Pp = X.pointer;
    // and closing, it nods
    const target = f.lean + (red ? 0 : X.world.lean(f.fx, f.fy - f.h * .6) * .55 + moon * .04 * (1 - grow) + f.hover * clamp((Pp.x - f.fx) / 160, -1, 1) * .07 + (leaving ? f.flip * .3 * (1 - open) * sstep(1, 2.2, a) : 0));
    // stem:0 pictures bring their own stem, so a thin shoot stands in until the picture's reveal climbs past it
    const imgRev = (red ? 1 : F.stem ? .3 * sstep(1, 2.1, a) + .7 * open : .62 * EASE.out(clamp((a - 1) / 1.2)) + .38 * open) * vis;
    // rot: the stem's lean, foot to top. a stem bends more toward its tip, so the bloom on it turns half as far again
    // (rt) and the stem meets it along its own axis
    const sh = F.stem ? 0 : f.h * .17 * Math.min(1, grow / .18), sl = F.stem ? f.h * F.stem * grow : 0, rot = f.sw, curH = F.stem ? sl : sh;
    const rt = F.stem ? rot * 1.5 : rot;
    const top = [f.fx + Math.sin(rot) * sl, f.fy - Math.cos(rot) * sl], tip = [f.fx + Math.sin(rot) * curH, f.fy - Math.cos(rot) * curH];
    // a bud rides the tip of a lit stem, small, and swells as it opens; then a damped overshoot settles it
    const bud = F.stem ? .3 + .7 * open : 1, settle = red ? 1 : 1 + .06 * Math.sin(Math.PI * clamp((a - 2.4) / .6)) + .02 * (a > 3 ? Math.exp(-(a - 3) * 5) * Math.sin((a - 3) * 14) : 0);
    const ih = f.h * F.k * (.78 + .22 * open) * bud * settle * (1 - f.press * .06), iw = ih * im.aspect;
    // the bloom's heart, from the anchor through the picture's own heart, turned with the stem
    const hx = (im.a[0] - F.a[0]) * iw * f.flip, hy = (im.a[1] - F.a[1]) * ih, c = Math.cos(rt), s = Math.sin(rt);
    const heart = [top[0] + c * hx - s * hy, top[1] + s * hx + c * hy];
    const flash = !red && a > 2.5 ? Math.exp(-(a - 2.5) * 2.2) * (leaving ? .2 : 1) : 0;
    const breath = red ? 1 : 1 + .08 * Math.sin(t * 6.283 / f.per + f.ph) * sstep(2.6, 3.4, a);
    const gain = F.lum.g * (.9 + .2 * f.d) * breath * (1 + f.hover * .3 + f.flare * .7 + flash * .6) * vis * fade * (F.stem ? .6 + .4 * open : 1);
    return { age, a, vis, grow, curH, sh, imgRev, top, tip, rot, rt, ih, iw, heart, gain, target, im, front: grow < 1, open, flash, leaving };
  }

  // ---- drawing
  const tint = im => im.avg.map(v => .25 + .75 * v);
  const SHOOT = [.92, .96, .78], LEAF = [.66, 1, .72];
  // the seedling's own parts: the ring of light where the seed lies, its heartbeat in the soil, the shoot, two seed leaves
  function drawSeedling(Lt, f, p, col) {
    const a = p.a, v = p.vis, hot = warm(col);
    const ring = sstep(0, .5, a) * (1 - sstep(1.4, 3, a));
    Lt.glow(f.fx, f.fy - 1, f.h * .16, col, { halo: .7, k: .2 * ring * v, sx: 3 });
    const beat = a < .45 ? Math.abs(Math.sin(a / .225 * Math.PI)) : 0, sg = a < .45 ? .22 + .6 * beat : .22 * (1 - sstep(.45, 1.3, a));
    // it lands: two small hops on the soil, and a splash of light runs out through the grass
    const hop = p.leaving ? 0 : Math.abs(Math.sin(a / .17 * Math.PI)) * 7 * Math.exp(-a * 7) * (a < .34 ? 1 : 0);
    if (!p.leaving && a < .55) Lt.glow(f.fx, f.fy, 8 + 50 * EASE.out(a / .55), hot, { halo: .7, k: .2 * (1 - a / .55) * v, sx: 2.8 });
    Lt.glow(f.fx, f.fy - 2 - hop, 8, hot, { core: 1, halo: .5, k: sg * 1.5 * v });
    if (a < .5) return;
    if (!f.F.stem && p.curH > 1) {
      const t = X.t / 1000, b = [lerp(f.fx, p.tip[0], .5) + Math.sin(a * 5 + f.ph) * 1.2, lerp(f.fy, p.tip[1], .5)];
      const sk = v * (1 - sstep(0, .35, p.imgRev));
      // the shoot is new and pale, warmer than the grass it comes up through, so it reads against it
      Lt.stem([f.fx, f.fy], b, p.tip, { w: 1.6, k: (p.leaving ? .5 : 1.2) * sk, front: p.leaving ? 0 : 1, col: SHOOT, hot: [1, 1, 1], time: X.reduced ? 0 : t });
      Lt.glow(b[0], b[1], p.curH * .7, SHOOT, { halo: .6, k: .06 * sk });
    }
    // the tip is the hot part while it pushes up
    if (a < 2.3) Lt.glow(p.tip[0], p.tip[1], 8, hot, { core: 1, halo: .4, k: (p.leaving ? .25 : .8) * v * sstep(.5, .7, a) * (1 - sstep(1.6, 2.3, a)) * (f.F.stem ? 1 : 1 - sstep(0, .35, p.imgRev)) });
    // seed leaves open at the tip and stay low on the stem, then fade as the flower takes over
    // (going back, they only come again once the stem is low, and cup shut)
    const lo = EASE.out(clamp((a - .75) / .7)), k = sstep(.7, .95, a) * (p.leaving ? 1 - sstep(1.2, 2, a) : 1 - sstep(3.4, 5.4, a)) * v;
    if (k <= .01) return;
    const lh = Math.min(p.curH, f.h * .06), bx = f.fx + Math.sin(p.rot) * lh, by = f.fy - Math.cos(p.rot) * lh, ll = Math.max(9, f.h * .065);
    // two small leaves cupped upward, opening out from the stem, a little apart in their sway
    for (const sd of [-1, 1]) {
      const th = p.rot + sd * (lo * .85 + .06 * Math.sin(a * 2.6 + f.ph + sd) * lo), dx = Math.sin(th), dy = -Math.cos(th);
      Lt.stem([bx, by], [bx + dx * ll * .55 + sd * ll * .12, by + dy * ll * .55 + ll * .1], [bx + dx * ll, by + dy * ll - ll * .18 * lo],
        { w: 1.05, k: .6 * k, rev: clamp((a - .75) / .35), col: LEAF, hot: hot, time: X.t / 1000 });
    }
  }
  function drawFlower(Lt, f, t) {
    const p = pose(f, t); if (!p) return;
    const col = tint(p.im), front = f.F.stem ? Math.sin(Math.PI * p.open) * .8 : clamp(1 - Math.abs(p.imgRev - .5) * 2) * (p.imgRev < 1 ? 1 : 0);
    if (!X.reduced && p.a < 5.5) drawSeedling(Lt, f, p, col);
    // the light it throws on the grass round its foot, and a haze round the bloom
    // (both paler than the flower, so a blue bloom isn't sat in a blue fog)
    const lm = f.F.lum, pale = col.map(v => lerp(v, 1, .45));
    Lt.glow(f.fx, f.fy - 4, f.h * .4, pale, { halo: .45, k: lm.foot * p.gain * (X.reduced ? 1 : sstep(.45, 1.4, p.a)), sx: 2.4 });
    Lt.glow(p.heart[0], p.heart[1], f.h * .32, pale, { halo: .6, k: lm.haze * p.gain * p.imgRev });
    if (f.F.stem && p.grow > 0) {
      // from the foot, bending, into the base of the bloom along its axis (a hair past it, under the petals, so
      // nothing shows between them)
      const a = [f.fx, f.fy], sl = p.grow * f.h * f.F.stem, ext = p.ih * .04 * p.open, wob = X.reduced ? 0 : Math.sin(p.a * 5 + f.ph) * (1 - p.grow) * f.h * .025;
      const c = [p.top[0] + Math.sin(p.rt) * ext, p.top[1] - Math.cos(p.rt) * ext];
      const b = [a[0] + Math.sin(p.rot * .5) * sl * .5 + wob, a[1] - Math.cos(p.rot * .5) * sl * .5], w1 = lerp(.8, 1.35, f.d);
      // while it rises the stem is young and pale and burns brighter; once open it cools to the flower's own light.
      // going away it keeps that cool light and dims as it draws down, with no hot front
      const young = X.reduced ? 0 : 1 - p.open, yc = p.leaving ? young * .25 : young, sc = col.map((v, i) => lerp(v * .7, SHOOT[i], yc));
      Lt.stem(a, b, c, { w: lerp(1.1, w1, sstep(1, 2.2, p.a)), k: lerp(.36 * (.7 + .3 * f.d), .8, yc) * p.vis * (p.leaving ? .6 + .4 * p.grow : 1), front: p.a < 2.3 && !p.leaving ? 1 : 0, col: sc, hot: [1, 1, 1], time: X.reduced ? 0 : t });
      // the closed bud at the top: a small warm light that swells into the bloom
      if (young > .01) Lt.glow(c[0], c[1], 7 + 6 * p.open, warm(col), { core: 1, halo: .5, k: .55 * yc * sstep(1, 1.4, p.a) * p.vis });
      // where it meets the bloom, a small knot of light ties the two
      Lt.glow(p.top[0], p.top[1], 4 + f.h * .025, warm(col), { core: .5, halo: .6, k: .3 * p.open * p.vis });
    }
    Lt.sprite(f.fam, p.top[0], p.top[1], p.iw, p.ih, { a: f.F.a, rot: p.rt, flip: f.flip, gain: p.gain, reveal: p.imgRev, edge: front * 1.4, edgeCol: col, lod: (1 - f.d) * .25, amt: .04, cut: f.F.cut || 0, hold: lm.hold, hot: lm.hot, core: lm.core, hr: lm.hr });
    // when it opens: a soft flash and a few motes of light rising off it
    if (p.flash > .02) Lt.star(p.heart[0], p.heart[1], f.h * .32, col.map(v => .6 + .4 * v), { k: p.flash * .5 * p.vis, rot: f.ph });
    // the moment it starts to go, a few petals of light blow off it on the breeze
    if (p.leaving && !f.shed && !X.reduced) { f.shed = true; shed(f, p, col); }
    if (!X.reduced && p.a > 2.5 && !f.motes) {
      f.motes = true;
      for (let i = 0; i < 5; i++) motes.push({ x: p.heart[0] + (r() - .5) * f.h * .3, y: p.heart[1], vx: (r() - .5) * 14, vy: -18 - r() * 26, t0: t, life: 1.2 + r() * .9, col, s: 2 + r() * 2.5 });
    }
  }
  function shed(f, p, col) {
    const n = 6 + Math.floor(r() * 4), wind = X.world.lean(f.fx, f.fy - f.h * .6) < -.02 ? -1 : 1;
    for (let i = 0; i < n; i++) petals.push({ x: p.heart[0] + (r() - .5) * p.iw * .45, y: p.heart[1] + (r() - .5) * p.ih * .3, vx: (12 + r() * 30) * (r() < .85 ? wind : -wind), vy: -(4 + r() * 16), t0: now() + r() * .45, life: 1.9 + r() * 1.3, s: (2.6 + r() * 2.6) * (.6 + .6 * f.d), col: col.map(v => .45 + .55 * v), ph: r() * 6.3, spin: (r() - .5) * 3.5 });
  }
  // where a seed is at u (0..1): thrown ones arc, tapped ones fall with a slight sway
  function seedAt(sd, u) {
    const e = sd.fallFrom ? EASE.in(u) : u, x = lerp(sd.x0, sd.x1, sd.fallFrom ? u : e), y = lerp(sd.y0, sd.y1, e) - (sd.fallFrom ? 0 : Math.sin(Math.PI * u) * sd.arc);
    return [sd.fallFrom ? x + Math.sin(u * 9 + sd.ph) * 6 * (1 - u) : x, y];
  }
  function drawSeeds(Lt, t) {
    seeds = seeds.filter(sd => {
      // reduced motion: no flight, the seed is planted where it would land
      const u = X.reduced && t >= sd.t0 ? 1 : (t - sd.t0) / sd.dur;
      if (u >= 1) {
        const f = plant(sd.x1, sd.y1, sd.fam, { scale: sd.scale, sp: sd.fallFrom ? 1 : .8 });
        X.sound?.chime?.('land', { x: sd.x1 / X.W, size: clamp(f.h / 220) });
        X.haptic?.('land');
        return false;
      }
      if (u < 0) return true;
      const [sx, y] = seedAt(sd, u), hot = warm(sd.col);
      // a warm mote with a short soft tail
      for (let j = 3; j >= 1; j--) { const [tx, ty] = seedAt(sd, Math.max(0, u - j * .04)); Lt.glow(tx, ty, 5 - j, hot, { core: 1, halo: .3, k: .26 / j }); }
      Lt.glow(sx, y, 6, hot, { core: 1, halo: .4, k: .55 });
      return true;
    });
  }
  function drawMotes(Lt, t) {
    motes = motes.filter(m => {
      const u = (t - m.t0) / m.life; if (u >= 1) return false;
      const k = Math.sin(Math.PI * u) * .5, dt = t - m.t0;
      Lt.glow(m.x + m.vx * dt + Math.sin(dt * 3 + m.s) * 4, m.y + m.vy * dt, m.s * 2.4, m.col, { core: 1, halo: .3, k });
      return true;
    });
    // petals of light: carried off on the breeze, rocking as they go, sinking slowly, a little light left in them
    petals = petals.filter(m => {
      const u = (t - m.t0) / m.life; if (u >= 1) return false; if (u < 0) return true;
      const dt = t - m.t0, x = m.x + m.vx * dt + Math.sin(dt * 2.6 + m.ph) * 9, y = m.y + m.vy * dt + 10 * dt * dt;
      Lt.glow(x, y, m.s * 2.2, m.col, { core: .8, halo: .35, k: .42 * Math.sin(Math.PI * Math.min(1, u * 1.6)) * (1 - u), sx: 2.3, rot: m.ph + m.spin * dt + Math.sin(dt * 2.6 + m.ph) * .6 });
      return true;
    });
    // the specks a landing kicks up: out sideways, low, and back down
    dust = dust.filter(m => {
      const u = (t - m.t0) / m.life; if (u >= 1) return false;
      const dt = t - m.t0, x = m.x + m.vx * (1 - Math.exp(-4 * dt)) / 4, y = Math.min(m.gy - 1, m.y + m.vy * dt + 60 * dt * dt);
      Lt.glow(x, y, m.s * 2.6, m.col, { core: 1, halo: .3, k: .3 * Math.sin(Math.PI * u) });
      return true;
    });
  }

  // ---- input
  function hit(x, y) {
    const t = now();
    let best = null, bd = 1e9;
    for (const f of list) {
      if (f.sink) continue;
      const p = pose(f, t); if (!p || p.open < .3) continue;
      const rr = Math.max(X.mobile ? 30 : 26, p.ih * .3), d = Math.hypot(x - p.heart[0], y - p.heart[1]);
      if (d < rr && d < bd) { best = f; bd = d; }
    }
    return best;
  }
  function spread(f) {
    const t = now(), p = pose(f, t), n = 2 + Math.floor(r() * 3), F = f.F;
    X.sound?.chime?.('seeds', { x: f.fx / X.W });
    f.flare = 1;
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, s = spot(f.fx + side * (70 + r() * 130), f.fy + (r() - .45) * 80, 70, { pull: .35 });
      if (!s) continue;
      const fam = r() < .55 ? f.fam : F.sib[Math.floor(r() * F.sib.length)];
      seeds.push({ x0: p.heart[0], y0: p.heart[1], x1: s.fx, y1: s.fy, t0: t + i * .14, dur: .7 + r() * .3, arc: 60 + r() * 60, fam, scale: .7 + r() * .2, col: tint(L().img(fam)), ph: r() * 6 });
    }
  }
  function sow(x, y) {
    const g = X.world.ground(x), inField = y > g - 8;
    const s = spot(x, inField ? Math.max(y, g + 8) : g + (X.H - g) * (.25 + r() * .6), inField ? 30 : 80, { pull: inField ? 2 : .8 });
    if (!s) { X.sound?.chime?.('tap', { x: x / X.W }); return; }
    const fams = Object.keys(FAM), fam = fams[Math.floor(r() * fams.length)];
    seeds.push({ x0: x, y0: inField ? s.fy - 40 : y, x1: s.fx, y1: s.fy, t0: now(), dur: inField ? .35 : clamp((s.fy - y) / 600, .5, 1.1), arc: 0, fam, scale: .8 + r() * .25, col: tint(L().img(fam)), ph: r() * 6, fallFrom: true });
    X.sound?.chime?.('tap', { x: x / X.W });
  }

  // send every standing flower back into the soil, the nearest to (x, y) first, the farthest span seconds later
  function send(x, y, span) {
    const t = now(), live = list.filter(f => !f.sink), far = Math.max(1, ...live.map(f => Math.hypot(f.fx - x, f.fy - y)));
    for (const f of live) f.sink = t + Math.hypot(f.fx - x, f.fy - y) / far * span + r() * .08;
    return live.length;
  }
  return {
    mount() { list = []; seeds = []; motes = []; dust = []; petals = []; starters = 0; r = mulberry(5); hov = pressed = null; fullAt = -1; nextOut = 0; },
    unmount() { list = []; seeds = []; motes = []; dust = []; petals = []; },
    resize() {},
    tick(X) {
      const t = now(), EVE = X.EVE || 8.4, dt = Math.min(.05, X.dt / 1000);
      // the first ones, as the night arrives
      if (X.on && starters < (X.mobile ? 1 : 2) && X.s >= EVE + .15 + starters * .8) {
        const G = X.world.ground(X.W * .5), D = X.H - G;
        const at = X.mobile ? [[.72, .78]] : [[.25, .5], [.75, .32]], fam = ['lilies-blue', 'flower-blue'][starters];
        const s = spot(X.W * at[starters][0], G + D * at[starters][1], 70);
        if (s) { plant(s.fx, s.fy, fam, { starter: true }); X.sound?.chime?.('land', { x: s.fx / X.W }); }
        starters++;
      }
      for (const f of list) {
        if (f.sink && t >= f.sink && !f.sunk) { f.sunk = true; X.sound?.chime?.('sink', { x: f.fx / X.W }); }
        const p = pose(f, t);
        if (p) {
          f.sv += (-(f.sw - p.target) * 60 - f.sv * 7.5) * dt;
          // a brush past the stem sets it trembling; a seedling gives more than a grown flower
          const P = X.pointer, dx = Math.abs(P.x - p.tip[0]);
          if (!X.reduced && P.over && (P.type === 'mouse' || P.down) && dx < 30 && P.y < f.fy + 10 && P.y > f.fy - p.curH - 14) f.sv += clamp(P.vx, -900, 900) * dt * .05 * (1 - dx / 30) * (p.a < 3.4 ? 1 : .25);
          f.sw += f.sv * dt;
          // first breaking the soil, then opening: a small nudge on the grass, and the chime and buzz of the bloom
          if (!f.broke && p.a > .5) { f.broke = true; X.world.nudge?.(f.fx, f.fy, .25, 22); }
          if (!f.bl && p.a > 2.2) {
            f.bl = true; X.world.nudge?.(f.fx, f.fy, .4, f.h * .35);
            X.sound?.chime?.('grow', { x: f.fx / X.W, size: clamp(f.h / 220) });
            if (!f.starter) X.haptic?.('bloom');
          }
        }
        f.hover += ((f === hov ? 1 : 0) - f.hover) * Math.min(1, dt * 10);
        f.press += ((f === pressed ? 1 : 0) - f.press) * Math.min(1, dt * 16);
        f.flare *= Math.exp(-dt * 3);
      }
      list = list.filter(f => !f.sink || t < f.sink + (X.reduced ? .8 : (f.a0 ?? 3.3) / OUT + .5));
      // full, it's let be: the wait counts from reaching the cap, and starts again if it drops below
      const live = list.filter(f => !f.sink), c = cap();
      if (live.length < c) fullAt = -1; else if (fullAt < 0) fullAt = t;
      if (live.length > c && t - fullAt >= TEND.rest && t >= nextOut) { live[0].sink = t; nextOut = t + lerp(TEND.every[0], TEND.every[1], r()); }
    },
    // the night going: every flower goes back into the soil, in a wave out from the toggle in the corner
    turn(on) {
      if (!on) { seeds = []; hov = pressed = null; send(X.W, 0, .9); }
      else if (X.s < (X.EVE || 8.4)) starters = Math.min(starters, list.length);
    },
    // clear: the same, in a wave out from (x, y). how many went
    clear(x, y) { seeds = []; hov = pressed = null; return send(x, y, 1.1); },
    // still on their way back into the soil
    leaving: () => list.some(f => f.sink),
    draw(Lt, X) {
      if (!list.length && !seeds.length && !motes.length && !dust.length && !petals.length) return;
      const t = now();
      // far ones first, so the near ones lie over them
      for (const f of [...list].sort((a, b) => a.fy - b.fy)) drawFlower(Lt, f, t);
      drawSeeds(Lt, t); drawMotes(Lt, t);
    },
    lights() {
      const t = now(), c = X.N.cell, out = [];
      for (const f of list) {
        const p = pose(f, t); if (!p) continue;
        if (p.imgRev < .05) {
          // the seedling's own faint light on the grass round it
          const k = p.a < .45 ? .1 + .25 * Math.abs(Math.sin(p.a / .225 * Math.PI)) : .1 * (1 - sstep(.45, 1.3, p.a));
          if (k > .01 && !X.reduced) out.push({ x: f.fx / c, y: (f.fy - 4) / c, r: 26 / c, k: k * p.vis, tint: '#' + tint(p.im).map(v => Math.round(clamp(v) * 255).toString(16).padStart(2, '0')).join(''), warm: 0 });
          continue;
        }
        const col = tint(p.im).map(v => Math.round(clamp(v) * 255).toString(16).padStart(2, '0')).join('');
        out.push({ x: p.heart[0] / c, y: (p.heart[1] + f.h * .25) / c, r: f.h * .5 / c, k: f.F.lum.grass * Math.min(1.4, p.gain) * p.imgRev, tint: '#' + col, warm: 0 });
      }
      return out;
    },
    hover(x, y) { hov = X.night >= .5 ? hit(x, y) : null; return !!hov; },
    press(x, y) { pressed = hit(x, y); },
    tap(x, y) {
      const f = hit(x, y); pressed = null;
      if (f) spread(f); else sow(x, y);
    },
    cancel() { pressed = null; },
    pressing: () => !!pressed,
    presence: () => 1,
    // the blooms, for the guests: where each heart is, how big, how lit
    list() { const t = now(); return list.filter(f => !f.sink).map(f => { const p = pose(f, t); return p && p.open > .6 ? { id: f.id, x: p.heart[0], y: p.heart[1], top: p.top, r: p.ih * .3, k: p.gain, fam: f.fam, rot: p.rot } : null; }).filter(Boolean); },
    count: () => list.filter(f => !f.sink).length,
    cap,
    // debug: one flower of a given kind at (x, y), skipping the seedling if grown
    plantAt(x, y, fam, grown) { const f = plant(x, y, FAM[fam] ? fam : 'lily-glow'); if (grown) f.born -= 9; return f.id; },
  };
}
