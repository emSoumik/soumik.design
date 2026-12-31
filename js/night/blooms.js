// night · the garden: flowers of light built out of pixels, every cell's colour read off a picture. by day the garden is
// stitched in squares; at night they become real, and touched they go back to being pixels:
//   a seed      one bright pixel drops into the grass; a shoot stacks up square by square, a drawn line climbs through it
//               (sprout.js), and at its tip cells gather into a small bloom that widens and settles
//   a flower    a tap bursts it into its pixels, for good: two or three seeds drift off, and those the garden has
//               room for (always one) come up as new flowers
//   anywhere    a seed falls from where you tapped into the meadow below and grows there
// some are shy: left alone they slip further into pixels, and turn whole again as the cursor (or a tap nearby) comes close.
// planting fills the meadow, and nothing is taken for a while: full for TEND.rest seconds, it thins slowly, one every
// TEND.every seconds, from the thickest patch first, until there's room to plant again (TEND.gap). toggle back, or clear,
// and they all go that way, in a wave.
// a flower is one quad (cells.js) and a line
import { clamp, lerp, EASE, mulberry } from './core.js';
import { QUAD_VS } from './shaders.js';
import { createCells, PAD, BOWL, NEAR } from './cells.js';
import { SOLID } from './light.js';
import { createSprout } from './sprout.js';
import { OPT } from './options.js';
import { quality } from './quality.js';

const sstep = (a, b, v) => { const f = clamp((v - a) / (b - a)); return f * f * (3 - 2 * f); };
// w: the bloom's width as a share of its size (size()); base: where the stem meets the picture; gain: how bright its light; col: the
// light it throws, and its seeds'; mid: its middle, if not the picture's; sib: what its seeds may come up as; thin: fine stems in the picture, kept whole.
// lotus, peony, iris, cup, bud: images from MJ Pro by ciguleva (mjpro.ai). the rest are the first garden's
const KIND = {
  lotus: { w: .859, base: [.49, .762], gain: 1.3, col: [.58, .92, 1], sib: ['bud', 'cup'] },
  peony: { w: .817, base: [.518, .701], gain: 0.62, col: [.7, .69, 1], sib: ['lily-glow', 'iris'] },
  iris: { w: .878, base: [.535, .596], gain: 0.95, col: [.72, .75, 1], sib: ['peony', 'lilies-blue'] },
  'lily-glow': { w: .704, base: [.467, .68], gain: 0.72, col: [1, .7, .9], sib: ['peony', 'lily-prism'] },
  bud: { w: .514, base: [.24, .838], gain: 1.3, col: [.93, .95, 1], sib: ['lotus'] },
  cup: { w: .633, base: [.42, .871], gain: 0.8, col: [.2, .68, 1], sib: ['flower-blue', 'flower-cobalt'] },
  'lily-xray': { w: .679, base: [.522, .632], gain: 0.72, col: [.69, .83, 1], sib: ['lotus', 'flower-blue'] },
  'flower-blue': { w: .558, base: [.562, .815], gain: 1.1, col: [.21, .52, 1], sib: ['lily-xray', 'cup'] },
  'lily-prism': { w: .709, base: [.472, .64], gain: 0.82, col: [1, .88, .78], sib: ['lily-glow', 'bud'] },
  'flower-cobalt': { w: .452, base: [.502, .935], gain: 0.75, col: [.12, .42, 1], sib: ['cup', 'lilies-blue'] },
  'lilies-blue': { w: .458, base: [.415, .964], gain: 1.05, col: [.16, .5, 1], sib: ['flower-cobalt', 'iris'], thin: 1 },
};
// the garden is composed, not sprinkled: two drifts either side of the buttons, each a big near flower with smaller ones
// round it at other depths, and a few tiny ones far off by the water. [x (share of the width), depth (0 the bank, 1 the
// foot of the frame), scale]. a flower takes the open place nearest to where it was asked for
const PLACES = {
desk: [[.165, .7, 1.12], [.25, .44, .92], [.085, .4, .86], [.255, .95, .66], [.315, .7, .76], [.825, .7, 1.12], [.735, .48, .88], [.915, .44, .86], [.915, .94, .68], [.695, .84, .72], [.455, .27, .95], [.51, .17, .85], [.4, .14, .85]],
  phone: [[.3, .5, 1.1], [.74, .3, .9], [.14, .2, .85], [.8, .62, .95], [.5, .1, .85], [.17, .74, .72], [.56, .66, .74]],
};
// which colours grow where, so a drift reads as one: blues to the left and by the water, the warm ones to the right,
// the pale ones anywhere
const TONE = { cup: 'blue', 'flower-blue': 'blue', 'flower-cobalt': 'blue', 'lilies-blue': 'blue', peony: 'warm', iris: 'warm', 'lily-glow': 'warm', 'lily-prism': 'warm' };
// a kind's seed, in pixels: [x, y, light]. a tuft hangs under its own down, a key spins, a petal rocks as it falls, a
// bead just drops. slow: how long each takes on its way down
const SEED = {
  tuft: { slow: 1.5, px: [[0, 1, 1], [0, 0, .9], [0, -1, .4], [0, -2, .35], [-1, -3, .4], [1, -3, .4], [0, -4, .5], [-2, -4, .7], [2, -4, .7], [-3, -5, .45], [-1, -5, .6], [1, -5, .6], [3, -5, .45]] },
  key: { slow: 1.25, px: [[0, 0, 1], [0, 1, .8], [1, 0, .7], [2, -1, .6], [3, -1, .6], [4, -1, .5], [5, -1, .35], [3, -2, .4], [4, -2, .4]] },
  petal: { slow: 1.4, px: [[0, 0, .9], [-1, 0, .8], [1, 0, .8], [-2, -1, .6], [2, -1, .6], [0, 1, .5], [-1, 1, .4], [1, 1, .4], [-3, -2, .35], [3, -2, .35]] },
  bead: { slow: 1, px: [[0, 0, 1], [0, -1, .8], [-1, 0, .55], [1, 0, .55], [0, 1, .55], [0, -2, .35]] },
};
// which way a flower faces: turned aside, tipped up or down (radians), and the lean of its stem that goes with it. each has
// its own, off its seed, so the ones beside each other never all look the same way
const FACES = [[0, .62, -.15], [-.55, .2, .18], [.5, -.35, -.24], [0, -.6, .1], [.6, .35, .22], [-.35, .55, -.2], [.3, .6, .05], [-.6, -.1, -.1]];
// these turn less: a sprig is many small flowers up a stem, and an iris's long petals would stretch
const TURN = { 'lilies-blue': .4, iris: .6 };
const faceAt = seed => Math.floor(seed * 53.7 % 1 * FACES.length);
const leanOf = (seed, flip) => (FACES[faceAt(seed)][2] + (seed * 7.31 % 1 - .5) * .1) * flip;
const FORM = { lotus: 'tuft', bud: 'tuft', 'lily-xray': 'tuft', peony: 'petal', 'lily-glow': 'petal', iris: 'key', 'lily-prism': 'key' };
const formOf = fam => SEED[FORM[fam] || 'bead'];
const RIM = [.5, .92, .6];
const NAMES = Object.keys(KIND);
// seconds into its life: the seed lands and shoots 0 - 1.1, the line climbs to 2.4, cells gather at the tip from GATHER,
// the bud opens from BUD to OPEN. going, it plays back at OUT times the speed
const GATHER = 1.75, BUD = 2.3, OPEN = 4.6, OUT = 1.9;
// how long a burst is in the air, and how it lets go: quick at first, then slower and slower
const SPAN = 3.4, RATE = 2.7;
// full: how many fill it. gap: how much room thinning opens. most: planted past this, one leaves as each comes, still
// by sinking, never at once
const TEND = { desk: { full: 36, most: 46, gap: 10 }, phone: { full: 20, most: 26, gap: 6 }, rest: 40, every: [8, 12], quick: .3 };

const PIX_FS = `#version 300 es
precision highp float;
in vec2 v_p; out vec4 o; uniform vec3 u_col; uniform float u_k, u_e;
void main() { vec2 a = abs(v_p); float m = 1. - smoothstep(1. - u_e, 1., max(a.x, a.y)); o = vec4(u_col * u_k * m, 0.); }`;

// a settled bloom kept as a picture (press(), below)
const KEPT_FS = `#version 300 es
precision highp float;
in vec2 v_uv; out vec4 o; uniform sampler2D u_t; uniform float u_k;
void main() { o = texture(u_t, vec2(v_uv.x, 1. - v_uv.y)); o = vec4(o.rgb * u_k, o.a * min(u_k, 1.)); }`;

export function createBlooms(X) {
  let lands = [], calling = false;
  let list = [], seeds = [], bits = [], id = 0, hov = null, pressed = null, starters = 0, r = mulberry(5), fullAt = -1, nextOut = 0, outAt = -9, thinning = false, woke = { x: -1e4, y: -1e4, t: -1e4 };
  const room_ = () => TEND[X.mobile ? 'phone' : 'desk'], cap = () => room_().full;
  const now = () => X.t / 1000;
  const L = () => X.light;
  const G = X.light.G, gl = G.gl, cells = createCells(G), sprout = createSprout(G);
  const PIX = G.program(QUAD_VS, PIX_FS, { ways: [['half', 'light']] }); let pixM = null;
  PIX.m2 = (n, m) => { pixM ??= gl.getUniformLocation(PIX.p, n); gl.uniformMatrix2fv(pixM, false, m); return PIX; };
  const U = [-1, -1, 1, 1];
  // a square of light, s px across
  const pixel = (x, y, s, col, k) => { if (k > .004) L().light(place => { place(PIX.use(), x, y, L().aff(0, s / 2, s / 2), U).f('u_col', ...col).f('u_k', k).f('u_e', Math.min(1, 1.4 / s)); G.quad(); }); };
  // a kind's picture, once it's in
  const TILE = {};
  function tile(n) {
    if (TILE[n]) return TILE[n];
    const im = L().img('bloom-' + n);
    return im?.tex ? TILE[n] = { tex: im.tex, base: KIND[n].base, aspect: im.w / im.h, solid: im.solid, at: now() } : null;
  }
  // where a spot of a kind's picture is seen, turned to face [a, b]: from the heart, in shares of its size (cells.js, fwd)
  const turned = ([a, b], x, y) => {
    const sa = Math.sin(a), sb = Math.sin(b), q = x * x + y * y, z = BOWL * q * (1 - .5 * q), n = 1 + NEAR * (x * sa + y * sb);
    return [(x * Math.cos(a) + z * sa) * n, (y * Math.cos(b) + z * sb) * n];
  };
  const FACE = {};
  const faceOf = (fam, seed) => (FACE[fam] ||= FACES.map(([a, b]) => { const k = TURN[fam] ?? 1; return [a * k, b * k]; }))[faceAt(seed)];
  // px from the stem's end to a spot (u, v) of the picture, on a bloom w by h
  const from_ = (F, face, w, h, u, v) => {
    const S = Math.max(w, h), kx = w / S, ky = h / S, [bx, by] = turned(face, (F.base[0] - .5) * kx, (F.base[1] - .52) * ky), [x, y] = turned(face, (u - .5) * kx, (v - .52) * ky);
    return [(x - bx) * S, (y - by) * S];
  };
  const drop = f => { f.K?.free(); f.K = null; };
  // where the quality governor has had to turn the light down (and in reduced motion), a bloom that has settled is kept
  // as one flat picture and that's what's drawn as it sways; everywhere else its petals move every frame. its petals hold still in it (taken again and again, they'd step),
  // and pick up from there when they move again
  const KEPT = G.program(QUAD_VS, KEPT_FS, { ways: [['half', 'over']] }); let keptM = null, KW = 0, KH = 0;
  KEPT.m2 = (n, m) => { keptM ??= gl.getUniformLocation(KEPT.p, n); gl.uniformMatrix2fv(keptM, false, m); return KEPT; };
  const still = (f, p) => (X.reduced || quality.T.light < 1.5 || quality.tier >= 2 || quality.low) && f.burst < 0 && f.hover < .004 && f.press < .004 && f.loose < .004 && !p.leaving && p.T && (X.reduced || p.a > OPEN + 1.4) && (f.awake > .97 || f.awake < .03);
  const inKept = (P, x, y, m, box) => P.f('u_view', KW, KH).f('u_c', x, y).m2('u_m', m).f('u_box', ...box);
  const sig = f => OPT.size + '|' + OPT.cover + '|' + (f.awake > .5);
  function press(f, p, t) {
    const dpr = L().dpr, w = p.w * (1 + 2 * PAD), h = p.bh * (1 + 2 * PAD), pw = Math.ceil(w * dpr), ph = Math.ceil(h * dpr), s = sig(f);
    if (f.K && f.K.w === pw && f.K.h === ph && f.K.sig === s) return false;
    if (!f.K || f.K.w !== pw || f.K.h !== ph) { f.K?.free(); f.K = G.target(pw, ph); }
    f.K.sig = s; f.K.rot = p.rot; KW = pw / dpr; KH = ph / dpr;
    G.bind(f.K); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND);
    bloom(inKept, f, p, { x: ((f.flip > 0 ? p.T.base[0] : 1 - p.T.base[0]) + PAD) * p.w, y: (p.T.base[1] + PAD) * p.bh, rot: p.rot, flip: f.flip, gain: 1, t, held: true });
    G.bind(null); gl.disable(gl.BLEND);
    return true;
  }
  // a flower's own clock: it stops while its picture is held
  const clock = (f, t, held) => { if (held && f.ht != null) f.lag = t - f.ht; else f.ht = t - (f.lag || 0); return f.ht; };
  const bloom = (place, f, p, { x, y, rot, flip, gain, t, held }) => cells.draw(place, p.T, {
    x, y, w: p.w, h: p.bh, rot, flip, dpr: L().dpr, cell: OPT.size * (X.mobile ? lerp(.7, .88, f.d) : lerp(.72, 1, f.d)),
    cover: p.cover, scatter: p.scatter, gain, time: X.reduced ? 0 : clock(f, t, held), seed: f.seed, face: f.face, from: f.from, air: f.air, lum: f.F.gain, thin: f.F.thin || 0, depth: (1 - f.d) * .42,
  });
  // the next kind for a spot at x: one whose picture is in (a slow line brings them one by one), at home there, and the
  // one seen least lately
  const seen = {}; let turn_ = 0;
  const strange = (n, x) => { const u = x / X.W; return TONE[n] === 'warm' && u < .56 || TONE[n] === 'blue' && u > .6 ? 1 : 0; };
  function pick(x, among = NAMES) {
    const has = among.filter(tile), from = has.length ? has : NAMES.slice(0, 4);
    const n = from.map(n => [n, (seen[n] ?? -9) + r() * 3 + 7 * strange(n, x)]).sort((a, b) => a[1] - b[1])[0][0];
    seen[n] = ++turn_;
    return n;
  }

  // ---- where a flower may stand: on the meadow, clear of the name, the buttons and the bar, not on top of another
  // a phone's are fewer and larger for its screen. they shrink into the distance the way the grass does: tiny by the
  // water, a few big near ones
  function size(fy) {
    const d = X.world.depth(fy), k = clamp(Math.min(X.H / 900, X.W / 1240), .74, 1.25);
    return X.mobile ? lerp(74, 172, d ** .85) : lerp(66, 262, d ** .85) * k;
  }
  // how long a stem is, each its own: the same here as where it's drawn
  const stem = (fy, h, seed) => h * lerp(.46, .54, X.world.depth(fy)) * lerp(.86, 1.2, seed);
  // the box a bloom's petals fill, measured off its picture as it's turned and tilted: some hang well below their stem,
  // some lean far to one side
  const REST = { a: [0, 0], b: [0, 0], c: [0, 0], angle: 0 }, EDGE = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [.5 + .5 * Math.cos(i * Math.PI / 4), .5 + .5 * Math.sin(i * Math.PI / 4)]);
  const bloomBox = ({ fx, fy, h, fam, flip, seed = .5 }) => {
    const F = KIND[fam], w = h * F.w * .94, H = w / (tile(fam)?.aspect || 1.1), face = faceOf(fam, seed);
    const { c: top, angle } = sprout.path({ x: fx, y: fy, h: stem(fy, h, seed), lean: leanOf(seed, flip), age: 9, seed }, REST), c = Math.cos(angle * .8), s = Math.sin(angle * .8), B = [1e9, 1e9, -1e9, -1e9];
    for (const [u, v] of EDGE) {
      const [dx, dy] = from_(F, face, w, H, u, v), x = top[0] + c * dx * flip - s * dy, y = top[1] + s * dx * flip + c * dy;
      B[0] = Math.min(B[0], x); B[1] = Math.min(B[1], y); B[2] = Math.max(B[2], x); B[3] = Math.max(B[3], y);
    }
    return B;
  };
  const area = B => (B[2] - B[0]) * (B[3] - B[1]);
  const overlap = (A, B) => Math.max(0, Math.min(A[2], B[2]) - Math.max(A[0], B[0])) * Math.max(0, Math.min(A[3], B[3]) - Math.max(A[1], B[1]));
  // everything standing or about to: the flowers that aren't leaving, and the seeds still in the air where they'll land
  const up_ = f => !f.sink && f.burst < 0;
  const standing = () => [...list.filter(up_), ...seeds.filter(sd => !sd.dud).map(sd => ({ fx: sd.x1, fy: sd.y1, h: size(sd.y1) * sd.scale, fam: sd.fam, flip: sd.flip, seed: sd.seed }))];
  // loose: how much closer than it likes it may stand to another, when there's nowhere better
  function fits(q, loose = 0) {
    const { fx, fy, h } = q; if (fy < X.world.ground(fx) + 3 || fy > X.H - 14) return false;
    // only the bloom has to stay clear of the type and the buttons; a stem may pass behind them
    const box = bloomBox(q);
    if (box[0] < 4 || box[2] > X.W - 4) return false;
    // it belongs to the meadow: never a head hung out over the water
    if (X.world.ground(clamp((box[0] + box[2]) / 2, 0, X.W)) - box[1] > (box[3] - box[1]) * .72) return false;
    if (X.avoid(4).some(([a, b, c, d]) => box[0] < c && box[2] > a && box[1] < d && box[3] > b)) return false;
    // one may stand a little in front of another, never level with it, and never over its heart
    return !standing().some(f => {
      const B = bloomBox(f), apart = Math.abs(f.fy - fy), [F, K] = f.fy > fy ? [B, box] : [box, B], mx = (F[2] - F[0]) * .16, my = (F[3] - F[1]) * .16, hx = (K[0] + K[2]) / 2, hy = (K[1] + K[3]) / 2;
      return overlap(box, B) > ((apart > 22 ? .2 : .05) + loose) * Math.min(area(box), area(B))
        || !loose && hx > F[0] + mx && hx < F[2] - mx && hy > F[1] + my && hy < F[3] - my
        || Math.abs(f.fx - fx) < Math.max(14, (f.h + h) * .1) && apart < 40;
    });
  }
  // how well a spot off the plan sits with the rest: near others but not level with them
  function company(fx, fy, h) {
    let near = 9, level = 0;
    for (const f of standing()) {
      const u = (f.h + h) * .5, dx = Math.abs(f.fx - fx) / u, dy = Math.abs(f.fy - fy) / u;
      near = Math.min(near, Math.hypot(dx, dy)); level += Math.exp(-dy * dy * 40) * Math.exp(-dx * dx * .2);
    }
    return level * .5 + (near < 9 ? clamp((near - 1) * .25) * .6 : 0);
  }
  // where a flower asked for at (x0, y0) comes up: the nearest open place of the plan, if one is within reach; else
  // clear ground close by; else, closer to its neighbours than it likes. it may face either way
  const plan = () => PLACES[X.mobile ? 'phone' : 'desk'];
  function spot(x0, y0, reach, fam) {
    let best = null, bs = 1e9; const beside = standing();
    const at = (fx, fy, s, extra, loose) => {
      const q = { fx, fy, h: size(fy) * s, scale: s, fam, flip: r() < .5 ? -1 : 1, seed: r() };
      // not the way the one beside it faces
      for (let i = 0; i < 6 && beside.some(f => faceAt(f.seed) === faceAt(q.seed) && Math.abs(f.fx - fx) < X.W * .2); i++) q.seed = r();
      if (!fits(q, loose)) { q.flip *= -1; if (!fits(q, loose)) return; }
      const sc = Math.hypot(fx - x0, (fy - y0) * .7) / reach + extra;
      if (sc < bs) { bs = sc; best = q; }
    };
    const room = (x, d) => { const g = X.world.ground(x); return lerp(g + 8, X.H - 20, d); };
    for (const [u, d, s] of plan()) {
      const fx = u * X.W, fy = room(fx, d);
      if (Math.hypot(fx - x0, (fy - y0) * .7) > reach) continue;
      for (let i = 0; i < 3; i++) at(fx + (r() - .5) * X.W * .02, fy + (r() - .5) * 16, s * lerp(.95, 1.05, r()), s > 1 ? KIND[fam].w > .6 ? -.45 : .3 : 0, 0);
    }
    if (best) return best;
    // (the last lets it stand in among them: a tap on open ground always grows something)
    for (const loose of [0, .25, .6, 1.4]) {
      for (let i = 0; i < 30; i++) {
        const fx = clamp(x0 + (r() - .5) * reach * (.5 + i * .06), 24, X.W - 24), y = i < 18 ? y0 + (r() - .5) * reach : room(fx, r());
        const fy = clamp(y, X.world.ground(fx) + 8, X.H - 20);
        at(fx, fy, lerp(.76, .95, r()), company(fx, fy, size(fy) * .85), loose);
      }
      if (best) return best;
    }
    return null;
  }

  // ---- a flower is born. sown: from a seed that has just landed, so its own doesn't drop again
  function plant(fx, fy, fam, { scale = 1, sp = 1, starter = false, flip = r() < .5 ? -1 : 1, seed = r(), sown = false, mine = false } = {}) {
    const h = size(fy) * scale, F = KIND[fam], d = X.world.depth(fy), red = X.reduced;
    const f = { id: ++id, fam, F, fx, fy, h, d, sp, starter, seed, born: now() - (sown ? .13 : 0), sink: 0, ph: r() * 6.3, lean: leanOf(seed, flip), face: faceOf(fam, seed), flip, shy: r() < .34 && !starter, awake: 1, hover: 0, press: 0, loose: 0, from: null, air: 0, mine, call: 0, sw: 0, sv: 0, burst: -1, broke: red, bl: red, path: undefined, P: {}, _pf: -1, _pr: null };
    list.push(f); seen[fam] = ++turn_;
    X.world.nudge?.(fx, fy, .7, 50);
    return f;
  }
  // cached once per frame per flower so tick(), draw(), lights(), and list() share one pose
  function pose(f, t) {
    if (f._pf === X.frame) return f._pr;
    f._pf = X.frame;
    const red = X.reduced, leaving = !!f.sink && t >= f.sink, F = f.F, p = f.P;
    let a = red ? 9 : (t - f.born) / f.sp, gone = 1;
    if (leaving) {
      if (red) gone = 1 - clamp((t - f.sink) / .8);
      else { f.a0 ??= Math.min(a, OPEN + .4); a = f.a0 - (t - f.sink) * OUT; gone = 1 - clamp(-a / .45); a = Math.max(a, 0); }
    }
    p.vis = sstep((X.EVE || 8.4) - .1, (X.EVE || 8.4) + .5, X.s) * gone * (red ? EASE.out(clamp((t - f.born) / .8)) : 1);
    if (p.vis <= 0) return f._pr = null;
    const T = tile(f.fam), asp = T?.aspect || 1.2, heart = F.mid || [.5, .48];
    p.a = a; p.leaving = leaving; p.T = T;
    const o0 = red ? 1 : clamp((a - BUD) / (OPEN - BUD)), op = 1 - (1 - o0) ** 2.6;
    p.open = op;
    const W = f.h * F.w * (1 - f.press * .05 + f.hover * .04), H = W / asp, settle = red ? 1 : 1 + .035 * Math.exp(-Math.max(0, a - OPEN) * 3) * Math.sin((a - OPEN) * 7) * (a > OPEN ? 1 : 0);
    // it starts small and narrow, and widens faster than it rises
    p.w = W * lerp(.34, 1, op) * settle; p.bh = H * lerp(.55, 1, Math.sqrt(op)) * settle;
    p.stem = stem(f.fy, f.h, f.seed);
    f.path = sprout.path({ x: f.fx, y: f.fy, h: p.stem, lean: f.lean, rot: f.sw, age: a, seed: f.seed }, f.path);
    p.rot = f.path.angle * .8;
    const top = f.path.c, c = Math.cos(p.rot), s = Math.sin(p.rot), [h0, hy] = from_(F, f.face, p.w, p.bh, heart[0], heart[1]), hx = h0 * f.flip;
    p.top = top; p.x = top[0] + c * hx - s * hy; p.y = top[1] + s * hx + c * hy;
    // cells: it gathers out of them, rests at OPT.cover, and a burst takes it all the way back
    const k = red ? 1 : sstep(GATHER, BUD + .5, a);
    p.scatter = red ? 0 : .55 * (1 - EASE.out(k));
    p.cover = lerp(1, lerp(Math.min(1, OPT.cover + .14), OPT.cover, f.awake), red ? 1 : sstep(BUD + .5, OPEN + .5, a));
    p.gain = k * (.86 + .14 * f.d) * (1 + f.hover * .22 + f.call * (.16 + .16 * Math.sin(t * 3.1))) * (red || !T ? 1 : clamp((t - T.at) / .5));
    // held, the petals by the finger come loose
    if (!red) p.scatter = Math.max(p.scatter, .16 * f.loose);
    if (f.burst >= 0) {
      const u = t - f.burst, x = clamp(u / SPAN);
      p.scatter = Math.max(p.scatter, 1 - (1 - x) ** RATE); p.cover = lerp(p.cover, 1, sstep(0, .14, u)); p.stalk = 1 - sstep(.1, .45, x);
      p.halo = 1 - sstep(0, .3, x);
      // coming apart, it dims rather than flashes
      p.gain *= 1 - .35 * sstep(0, .2, u);
    } else p.stalk = p.halo = 1;
    p.k = p.gain * p.vis;
    const moon = X.P?.moonPx ? Math.sign(X.P.moonPx.x - f.fx) : 0;
    p.target = red ? 0 : X.world.lean(f.fx, f.fy - f.h * .6) * .5 + moon * .05 * (1 - op) + f.hover * clamp((X.pointer.x - f.fx) / 160, -1, 1) * .06;
    return f._pr = p;
  }

  // ---- drawing
  function drawFlower(Lt, f, t) {
    const p = pose(f, t); if (!p) return;
    const F = f.F, dpr = Lt.dpr, q = f.path, T = p.T;
    // a breath of light behind the bloom and on the grass at its foot, never a fog
    if (p.a > GATHER) Lt.glow(p.x, p.y, p.w * .95, F.col, { halo: .5, k: .015 * p.k * p.halo * lerp(.5, 1, p.open) });
    Lt.body(place => {
      sprout.stalk(place, { a: q.a, b: q.b, c: q.c, h: p.stem, age: p.a, seed: f.seed, depth: f.d, vis: p.vis * p.stalk, dpr, rim: RIM, col: F.col });
      if (!X.reduced && p.a < 3.3) sprout.seedling(place, { x: f.fx, y: f.fy, tip: q.c, b: q.b, age: p.a, h: p.stem, seed: f.seed, vis: p.vis * p.stalk, dpr, leaving: p.leaving, depth: f.d });
      if (!T || p.k <= .002 || p.a <= GATHER) return;
      if (f.K && still(f, p) && f.K.sig === sig(f)) {
        const bx = f.flip > 0 ? T.base[0] : 1 - T.base[0];
        place(KEPT.use(), q.c[0], q.c[1], Lt.aff(p.rot - f.K.rot, p.w, p.bh), [-bx - PAD, -T.base[1] - PAD, 1 - bx + PAD, 1 - T.base[1] + PAD]);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); KEPT.tex('u_t', 0, f.K.t).f('u_k', p.k); G.quad(); gl.bindTexture(gl.TEXTURE_2D, null);
      } else bloom(place, f, p, { x: q.c[0], y: q.c[1], rot: p.rot, flip: f.flip, gain: p.k, t });
    });
  }
  // where a seed is at u (0..1), and how it hangs there: thrown ones float up and out, then settle; the rest come
  // straight down. each kind of seed has its own way of falling
  // held up by the air: it slows at the top of its throw, comes down evenly, and touches down softly
  const glide = u => lerp(u * u, u * u * (3 - 2 * u), u);
  const AT = [0, 0, 0];
  function seedAt(sd, u) {
    const S = sd.form, e = u * u * (3 - 2 * u), air = Math.sin(Math.PI * Math.min(1, u)) ** .7, T = sd.dur, sway = clamp(T / 2.2);
    let x = lerp(sd.x0, sd.x1, e), y = lerp(sd.y0, sd.y1, sd.big ? glide(u) : sd.arc ? u * u : S === SEED.bead ? u * u : lerp(u, e, .5)) - Math.sin(Math.PI * Math.min(1, u * 1.15)) * sd.arc, tilt = 0;
    if (S === SEED.tuft) { const a = u * T * 2.1 + sd.ph; x += Math.sin(a) * 15 * air * sway; y -= Math.abs(Math.cos(a)) * 5 * air; tilt = Math.cos(a) * .42 * air; }
    else if (S === SEED.petal) { const a = u * T * 3.4 + sd.ph; x += Math.sin(a) * 20 * air * sway; y -= Math.cos(a * 2) * 5 * air; tilt = Math.cos(a) * .85 * air; }
    else if (S === SEED.key) { const a = u * T * 5 + sd.ph; x += Math.sin(a) * 7 * air * sway; tilt = -.25 * air; }
    // all of them in the one breeze
    if (sd.big) { const g = Math.sin(now() * 1.3) * .6 + Math.sin(now() * .7 + 1) * .4; x += g * 16 * air; tilt += g * .16 * air; }
    AT[0] = x; AT[1] = y; AT[2] = tilt;
    return AT;
  }
  function drawSeeds(Lt, t) {
    seeds = seeds.filter(sd => {
      const u = X.reduced && t >= sd.t0 ? 1 : (t - sd.t0) / sd.dur;
      if (u >= 1) {
        if (sd.dud) return false;
        const f = plant(sd.x1, sd.y1, sd.fam, { scale: sd.scale, flip: sd.flip, seed: sd.seed, sown: !X.reduced, mine: sd.mine });
        X.sound?.chime?.('land', { x: sd.x1 / X.W, size: clamp(f.h / 260) });
        if (sd.big && !X.reduced) { X.world.nudge?.(sd.x1, sd.y1, .8, 44); lands.push({ x: sd.x1, y: sd.y1, t, col: sd.col }); }
        return false;
      }
      if (u < 0) return true;
      // one the garden has no room for floats off and winks out
      const out = (sd.dud ? 1 - sstep(.4, .95, u) : 1) * sstep(0, .06, u), T = sd.dur, every = .17;
      // the dust it lets go of on the way, hanging where it was shed
      for (let n = Math.floor(u * T / every), i = n; i > 0 && i > n - (sd.big ? 9 : 6); i--) {
        const age = u * T - i * every, [x, y] = seedAt(sd, i * every / T), w = Math.sin(i * 12.9 + sd.ph) * 6;
        pixel(x + w * age, y + 9 * age, sd.big ? 2.6 : 2, sd.col, (sd.big ? .7 : .5) * (1 - age / ((sd.big ? 9 : 6) * every)) * out);
      }
      // it draws in to the one bright pixel the shoot comes out of (sprout.js)
      const [x, y, tilt] = seedAt(sd, u), S = sd.form, whole = sd.dud ? 1 : 1 - sstep(.9, 1, u), c = Math.cos(tilt), s = Math.sin(tilt);
      const px = sd.px * (sd.big ? 1.4 : 1), turn = S === SEED.key ? Math.cos(u * T * 15 + sd.ph) : 1;
      sd.big ? Lt.glow(x, y, 26, sd.col, { halo: .6, k: .2 * out }) : Lt.glow(x, y, 13, sd.col, { halo: .6, k: .07 * out });
      for (const [a, b, k] of S.px) {
        const ax = a * turn * whole, ay = b * whole, gx = Math.round(ax * c - ay * s), gy = Math.round(ax * s + ay * c), hot = a || b > 1 || b < 0 ? (sd.big ? .3 : .06) : (sd.big ? .8 : .55);
        if ((a || b) && whole < .3) continue;
        pixel(x + gx * px, y - 2 + gy * px, a || b ? px * .92 : lerp(4, px, whole), sd.col.map(v => lerp(v, 1, hot)), k * .95 * out);
      }
      return true;
    });
    // where one touches down, its light runs out a little way over the grass
    lands = lands.filter(l => {
      const u = (t - l.t) / 1.3; if (u >= 1) return false;
      const e = 1 - (1 - u) ** 3, k = (1 - u) ** 1.7;
      Lt.glow(l.x, l.y - 4, 20 + 54 * e, l.col, { halo: .7, k: .4 * k });
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + l.x, R = (8 + 28 * e) * (.75 + .25 * Math.sin(i * 7)); pixel(l.x + Math.cos(a) * R, l.y - 5 + Math.sin(a) * R * .36 - 12 * Math.sin(Math.PI * u), 2.6, l.col, .8 * k); }
      return true;
    });
    bits = bits.filter(b => {
      const u = (t - b.t0) / b.life; if (u >= 1) return false; if (u < 0) return true;
      const e = 1 - (1 - u) ** 2;
      pixel(b.x + b.vx * e, b.y + b.vy * e + 26 * u * u, b.s, b.col, .7 * (1 - u) * (u * 9 % 1 < .85 ? 1 : .4));
      return true;
    });
  }

  // ---- input
  // is there petal there, or within a finger's slack of it
  function onPetal(f, p, x, y) {
    const T = p.T; if (!T?.solid) return false;
    const dx = x - p.top[0], dy = y - p.top[1], c = Math.cos(p.rot), s = Math.sin(p.rot), pad = X.mobile ? 10 : 5;
    const lx = (c * dx + s * dy) * f.flip, ly = c * dy - s * dx;
    // off the screen and back onto the picture, however it's turned
    const S = Math.max(p.w, p.bh), kx = p.w / S, ky = p.bh / S, [bx, by] = turned(f.face, (T.base[0] - .5) * kx, (T.base[1] - .52) * ky);
    for (const [ox, oy] of [[0, 0], [pad, 0], [-pad, 0], [0, pad], [0, -pad]]) {
      const wx = (lx + ox) / S + bx, wy = (ly + oy) / S + by; let u = wx, v = wy;
      // (well clear of it: the sum back only holds near the flower)
      if (Math.abs(wx) > 1.2 || Math.abs(wy) > 1.2) continue;
      for (let n = 0; n < 5; n++) { const [a, b] = turned(f.face, u, v); u += (wx - a) * .85; v += (wy - b) * .85; }
      const i = Math.floor((u / kx + .5) * SOLID), j = Math.floor((v / ky + .52) * SOLID);
      if (i >= 0 && j >= 0 && i < SOLID && j < SOLID && T.solid[j * SOLID + i] > 70) return true;
    }
    return false;
  }
  // where on it the finger is, for the petals to come loose from. still loose from the last touch, it keeps that one
  const touch = (f, x, y) => { if (!X.reduced && !f.from) { const p = f.P; f.from = [x - p.top[0], y - p.top[1]]; } };
  // its neighbours feel one go: they lean away as it reaches them, and settle
  const own = () => list.find(f => f.mine && up_(f));
  let kicks = [];
  function ripple(f) {
    if (X.reduced) return;
    const t = now(), p = f.P;
    for (const q of list) {
      if (q === f || !up_(q) || !q.P.top) continue;
      const dx = q.P.x - p.x, d = Math.hypot(dx, q.P.y - p.y);
      if (d < 520) kicks.push({ f: q, t: t + .12 + d / 850, v: Math.sign(dx || 1) * 4.8 * Math.exp(-d / 300) });
    }
  }
  // did one just come apart there: the second tap of a double one shouldn't plant in its wake
  const justBurst = (x, y) => list.some(f => now() - (f.tapped ?? -9) < .45 && Math.hypot(x - f.at[0], y - f.at[1]) < (X.mobile ? 44 : 40));
  function hit(x, y) {
    const t = now();
    let best = null, bd = 1e9;
    for (const f of list) {
      if (f.sink) continue;
      const p = pose(f, t); if (!p || p.open < .3 || f.burst >= 0) continue;
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < bd && (d < (X.mobile ? 30 : 26) || onPetal(f, p, x, y))) { best = f; bd = d; }
    }
    return best;
  }
  // a tap: it comes apart, and that's the end of it: a few of its pixels carry on as seeds and grow into the next
  // ones. a full garden takes only what it has room for, but always one (at the spot it left if it must), so it
  // never taps itself empty. the rest float off
  // a seed on its way to the spot at
  const send_ = (sd, at) => seeds.push({ ...sd, form: formOf(sd.fam), px: lerp(2.3, 3.4, X.world.depth(at.fy)), x1: at.fx, y1: at.fy, flip: at.flip, scale: at.scale, seed: at.seed });
  const taken = () => list.filter(up_).length + seeds.filter(sd => !sd.dud).length;
  function spread(f) {
    const t = now(), p = pose(f, t), n = X.mobile ? 2 : 2 + Math.floor(r() * 2); let left = 0;
    X.sound?.chime?.('seeds', { x: f.fx / X.W });
    f.tapped = t; f.at = [p.x, p.y]; hov = null;
    if (X.reduced) { f.sink = t; f.sunk = true; } else { f.burst = t; f.air = f.fx < X.W * .2 ? 1 : f.fx > X.W * .8 ? -1 : Math.sign(X.world.lean?.(f.fx, f.fy - f.h) || 0) || 1; }
    f._pf = -1;
    const room = Math.max(1, cap() - taken());
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, fam = pick(f.fx + side * 150, [f.fam, ...f.F.sib]);
      const x0 = p.x + side * p.w * .2, y0 = p.y - p.bh * .15, go = { x0, y0, t0: t + .3 + i * .22, fam, col: KIND[fam].col, ph: r() * 6, burst: true };
      const s = left < room && spot(f.fx + side * (90 + r() * 200), f.fy + (r() - .5) * 120, X.mobile ? 190 : 260, fam);
      const at = s || (i === n - 1 && !left ? { fx: f.fx, fy: f.fy, flip: f.flip, seed: f.seed, scale: f.h / size(f.fy) } : null), slow = formOf(fam).slow;
      if (at) { left++; send_({ ...go, dur: (2.4 + r() * .7) * slow, arc: 34 + r() * 30, big: 1 }, at); }
      else if (!X.reduced) seeds.push({ ...go, form: formOf(fam), px: 2.7, x1: x0 + side * (70 + r() * 130), y1: y0 + (r() - .3) * 90, dur: (1.4 + r() * .4) * slow, arc: 40 + r() * 50, dud: true });
    }
  }
  // a grain of pollen let go in the air at (x, y): it drifts down and comes up as a flower. false: no room, or enough
  function pollinate(x, y, fam, col) {
    if (taken() >= cap()) return false;
    const n = pick(x, KIND[fam] ? [fam, ...KIND[fam].sib] : NAMES);
    const g = X.world.ground(x), s = spot(x, Math.max(y + 60, g + (X.H - g) * (.15 + r() * .6)), X.mobile ? 170 : 240, n);
    if (!s) return false;
    send_({ x0: x, y0: y, t0: now(), dur: clamp((s.fy - y) / 150, 1.2, 2.6) * formOf(n).slow, arc: 0, fam: n, col: col || KIND[n].col, ph: r() * 6 }, s);
    return true;
  }
  function sow(x, y) {
    const g = X.world.ground(x), inField = y > g - 8, fam = pick(x);
    const s = spot(x, inField ? Math.max(y, g + 8) : g + (X.H - g) * (.2 + r() * .5), X.mobile ? 110 : 170, fam);
    if (!s) { X.sound?.chime?.('tap', { x: x / X.W }); return; }
    const y0 = Math.min(y, s.fy - 40), far = Math.hypot(s.fx - x, s.fy - y0);
    send_({ x0: x, y0, t0: now(), dur: clamp(far / 260, .55, 1.5) * lerp(1, formOf(fam).slow, .5), arc: 0, fam, col: KIND[fam].col, ph: r() * 6, mine: true }, s);
    X.sound?.chime?.('tap', { x: x / X.W });
  }

  // the one to go: out of the thickest patch and the fullest third of the screen, so what stays is spread evenly. a fresh
  // one is left alone, and between equals the older goes
  function crowded(live, t) {
    const settled = live.filter(f => t - f.born > 12 && f !== hov && f !== pressed);
    const third = f => Math.min(2, Math.floor(f.fx / X.W * 3)), n = [0, 0, 0];
    for (const f of live) n[third(f)]++;
    let best = null, bs = -1;
    for (const f of settled.length ? settled : live) {
      let s = n[third(f)] / live.length * 2 + Math.min(1, (t - f.born) / 120) * .5;
      for (const q of live) { const u = (f.h + q.h) * .5; if (q !== f) s += Math.exp(-(((q.fx - f.fx) / u) ** 2 + ((q.fy - f.fy) / u * 1.4) ** 2)); }
      if (s > bs) { bs = s; best = f; }
    }
    return best;
  }

  // send every standing flower back into the soil, the nearest to (x, y) first, the farthest span seconds later
  function send(x, y, span) {
    const t = now(), live = list.filter(up_), far = Math.max(1, ...live.map(f => Math.hypot(f.fx - x, f.fy - y)));
    for (const f of live) { f.sink = t + Math.hypot(f.fx - x, f.fy - y) / far * span + r() * .08; f._pf = -1; }
    return live.length;
  }
  return {
    // the night's clock starts again from 0, so a picture that's already in is in from the start
    mount() { for (const n in TILE) TILE[n].at = -9; list.forEach(drop); list = []; seeds = []; bits = []; kicks = []; lands = []; starters = 0; r = mulberry(5); hov = pressed = null; fullAt = -1; nextOut = 0; outAt = -9; thinning = false; },
    unmount() { list.forEach(drop); list = []; seeds = []; bits = []; kicks = []; },
    resize() {},
    tick(X) {
      const t = now(), EVE = X.EVE || 8.4, dt = Math.min(.05, X.dt / 1000);
      let pressed1 = false;
      kicks = kicks.filter(k => { if (t < k.t) return true; k.f.sv += k.v; return false; });
      // the first ones, as the night arrives
      if (X.on && starters < (X.mobile ? 1 : 2) && X.s >= EVE + .1 + starters * .3) {
        const G = X.world.ground(X.W * .5), D = X.H - G;
        const at = X.mobile ? [plan()[0]] : [plan()[0], plan()[5]], fam = ['lotus', 'peony'][starters % 2];
        const s = spot(X.W * at[starters][0], G + D * at[starters][1], 120, fam);
        if (s) { plant(s.fx, s.fy, fam, { starter: true, flip: s.flip, seed: s.seed, scale: s.scale }); X.sound?.chime?.('land', { x: s.fx / X.W }); }
        starters++;
      }
      for (const f of list) {
        if (f.sink && t >= f.sink && !f.sunk) { f.sunk = true; X.sound?.chime?.('sink', { x: f.fx / X.W }); }
        const p = pose(f, t);
        if (p && !pressed1 && still(f, p)) pressed1 = press(f, p, t);
        if (p) {
          f.sv += (-(f.sw - p.target) * 60 - f.sv * 7.5) * dt;
          // a brush past the stem sets it trembling; a seedling gives more than a grown flower
          const P = X.pointer, dx = Math.abs(P.x - p.top[0]);
          if (!X.reduced && P.over && (P.type === 'mouse' || P.down) && dx < 30 && P.y < f.fy + 10 && P.y > p.top[1] - 14) f.sv += clamp(P.vx, -900, 900) * dt * .04 * (1 - dx / 30) * (p.a < 3.4 ? 1 : .25);
          f.sw += f.sv * dt;
          if (!f.broke && p.a > .5) { f.broke = true; X.world.nudge?.(f.fx, f.fy, .25, 22); }
          if (!f.bl && p.a > BUD) {
            f.bl = true; X.world.nudge?.(f.fx, f.fy, .4, f.h * .35);
            X.sound?.chime?.('grow', { x: f.fx / X.W, size: clamp(f.h / 260) });
          }
          // a shy one half closes once it's been left alone a while; someone near, or a tap close by, opens it
          const near = P.over && Math.hypot(P.x - p.x, P.y - p.y) < 90 + f.h * .5 || t - woke.t < 9 && Math.hypot(woke.x - p.x, woke.y - p.y) < 220;
          const up = !OPT.shy || !f.shy || X.reduced || near || p.a < OPEN + 9 || f.burst >= 0;
          f.awake += ((up ? 1 : 0) - f.awake) * Math.min(1, dt * (up ? 2.6 : .7));
        }
        f.call += ((calling && f === own() ? 1 : 0) - f.call) * Math.min(1, dt * 2);
        f.hover += ((f === hov ? 1 : 0) - f.hover) * Math.min(1, dt * 10);
        // (going, it stays as loose as it was: the burst carries on from there)
        if (f.burst < 0) { f.loose += ((f === pressed ? 1 : 0) - f.loose) * Math.min(1, dt * (f === pressed ? 3.2 : 9)); if (f !== pressed && f.loose < .004) { f.loose = 0; f.from = null; } }
        f.press += ((f === pressed ? 1 : 0) - f.press) * Math.min(1, dt * 16);
      }
      list = list.filter(f => { const stay = f.burst >= 0 && !f.sink ? t < f.burst + SPAN : !f.sink || t < f.sink + (X.reduced ? .8 : (f.a0 ?? OPEN + .4) / OUT + .5); if (!stay) drop(f); return stay; });
      // full, it's let be: the wait counts from filling up. then it thins, slowly, until there's room again
      const live = list.filter(up_), { full, most, gap } = room_();
      if (live.length >= full && fullAt < 0) fullAt = t;
      if (live.length < full && !thinning) fullAt = -1;
      if (fullAt >= 0 && t - fullAt >= TEND.rest) thinning = true;
      if (thinning && live.length <= full - gap) { thinning = false; fullAt = -1; }
      const over = live.length > most;
      if (over && t - outAt >= TEND.quick || thinning && t >= nextOut) {
        crowded(live, t).sink = t; outAt = t; nextOut = t + lerp(TEND.every[0], TEND.every[1], r());
      }
    },
    // the night going: every flower goes back into the soil, in a wave out from the toggle in the corner
    turn(on) {
      if (!on) { seeds = []; kicks = []; hov = pressed = null; send(X.W, 0, .9); }
      else if (X.s < (X.EVE || 8.4)) starters = Math.min(starters, list.length);
    },
    // clear: the same, in a wave out from (x, y). how many went
    clear(x, y) { seeds = []; kicks = []; hov = pressed = null; return send(x, y, 1.1); },
    // still on their way back into the soil
    leaving: () => list.some(f => f.sink),
    draw(Lt, X) {
      const t = now();
      if (!list.length && !seeds.length && !bits.length && !lands.length) return;
      // far ones first, so the near ones lie over them
      for (const f of [...list].sort((a, b) => a.fy - b.fy)) drawFlower(Lt, f, t);
      drawSeeds(Lt, t);
    },
    lights() {
      const t = now(), c = X.N.cell, out = [];
      for (const f of list) {
        const p = pose(f, t); if (!p) continue;
        const tint = f.tint ||= '#' + f.F.col.map(v => Math.round(clamp(v) * 255).toString(16).padStart(2, '0')).join('');
        if (p.a < GATHER) { if (!X.reduced) out.push({ x: f.fx / c, y: (f.fy - 4) / c, r: 24 / c, k: .16 * p.vis * (1 - sstep(.6, GATHER, p.a)), tint, warm: 0 }); continue; }
        out.push({ x: p.x / c, y: (p.y + f.h * .25) / c, r: f.h * .5 / c, k: .34 * p.k * p.halo * lerp(.5, 1, p.open) * (1 - .5 * p.scatter), tint, warm: 0 });
      }
      return out;
    },
    hover(x, y) { hov = X.night >= .5 ? hit(x, y) : null; return !!hov; },
    at: (x, y) => !!hit(x, y),
    press(x, y) { pressed = hit(x, y); if (pressed) touch(pressed, x, y); woke = { x, y, t: now() }; },
    tap(x, y) {
      const f = hit(x, y); pressed = null;
      if (f) { touch(f, x, y); ripple(f); spread(f); } else if (!justBurst(x, y)) sow(x, y);
    },
    cancel() { pressed = null; },
    pollinate, pixel,
    // the flower they planted themselves, once it's open: the help line speaks of it, and it breathes while it does
    ready: () => { const f = own(); return !!f && f.P.a > OPEN; },
    call(on) { calling = on; },
    pressing: () => !!pressed,
    presence: () => 1,
    // the blooms, for the guests: where each heart is, how big, how lit
    list() { const t = now(); return list.filter(up_).map(f => { const p = pose(f, t); return p && p.open > .55 && f.burst < 0 ? { id: f.id, x: p.x, y: p.y, top: [p.x, p.y], r: Math.min(p.w, p.bh) * .42, k: p.gain, fam: f.fam, col: f.F.col, rot: p.rot } : null; }).filter(Boolean); },
    // (seeds in the air count: they're flowers already on their way)
    count: taken,
    cap,
    // debug: one flower of a given kind at (x, y), skipping the seedling if grown
    plantAt(x, y, fam, grown) { const f = plant(x, y, KIND[fam] ? fam : NAMES[0]); if (grown) { f.born -= 9; f._pf = -1; } return f.id; },
  };
}
