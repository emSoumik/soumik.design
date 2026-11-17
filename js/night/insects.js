// night · the guests: butterflies made of light (shaders.js · LUX_FS), after the reference films:
// no body or wings drawn as such, just light folded about an axis, gathering into wing lobes threaded with streaks,
// split into colour at the edges. a beat folds the wings out of the picture (the light narrows to a bright blade) and
// opens them flat again (it spreads and flares); the noise under it drifts, so the lobes breathe as it flies.
//   flutterers fly the day's flight model (garden/flight.js): bursts of beats and glides, a path that kinks on the
//   beat, the body lifting on each downstroke and sinking between. they come in to flowers, flare and drop onto them,
//   rest there breathing their wings, shy from a fast cursor, turn toward a slow one, and come to a cursor that rests
//   in the grass or a finger held still, and settle on it
//   the needle (a dragonfly's cousin) hovers, turns and darts, and perches on a flower tip
//   the moth circles the brightest flower, as moths do: an uneven, wobbling orbit, flown in beats
// they arrive as the garden of light grows: 3 flowers bring the first (out of the newest flower), then one more at
// each two flowers. at most 6 (3 on a phone). they light the grass round them and fold back into points as the night
// goes
import { clamp, lerp, EASE, mulberry } from './core.js';
import { flyer, fly, land, settle, rest, takeoff, crouching, breeze, TEMPER } from '../garden/flight.js';

const sstep = (a, b, v) => { const f = clamp((v - a) / (b - a)); return f * f * (3 - 2 * f); };
// fore / hind: a lobe of light a side (strength, angle from the head 0 … 1, width), tint: the colour of its falloff,
// disp: how far it splits into colour, lobe: how lobed, rays: how streaked, streak: the line along its body.
// temper: how it flies (flight.js), speed: its cruising pace (px/s)
const SP = {
  amber: { fly: 'flutter', temper: 'playful', speed: 96, size: 100, tint: [1, .66, .34], fore: [1, .28, .16, 0], hind: [.75, .7, .15, 0], disp: 1.3, lobe: 1.7, rays: .45, streak: .5, at: 3 },
  // the darter is an ember, a red dragonfly of light, so it never reads as one of the blue flowers
  needle: { fly: 'dart', temper: 'skittish', speed: 120, size: 92, tint: [1, .42, .2], fore: [1, .43, .06, 0], hind: [.95, .57, .06, 0], disp: .7, lobe: 1.1, rays: .7, streak: 1.4, at: 5 },
  frost: { fly: 'flutter', temper: 'skittish', speed: 100, size: 94, tint: [.66, .84, 1], fore: [1, .43, .17, 0], hind: [.6, .6, .12, 0], disp: 1.8, lobe: 1.4, rays: .3, streak: .3, at: 7 },
  prism: { fly: 'flutter', temper: 'playful', speed: 104, size: 88, tint: [.95, .74, 1], fore: [1, .19, .11, 0], hind: [.25, .8, .1, 0], disp: 2.6, lobe: 1.9, rays: .55, streak: 1.3, at: 9 },
  moth: { fly: 'drift', temper: 'lazy', speed: 78, size: 108, tint: [1, .82, .58], fore: [.6, .3, .16, 0], hind: [1, .6, .22, 0], disp: 1.1, lobe: 1.3, rays: .25, streak: .3, at: 11 },
  rose: { fly: 'flutter', temper: 'lazy', speed: 90, size: 90, tint: [1, .6, .78], fore: [1, .3, .17, 0], hind: [.85, .74, .14, 0], disp: 2, lobe: 1.6, rays: .5, streak: .6, at: 13 },
};
const ORDER = ['amber', 'needle', 'frost', 'prism', 'moth', 'rose'];
const hexOf = c => '#' + c.map(v => Math.round(clamp(v) * 255).toString(16).padStart(2, '0')).join('');

export function createInsects(X) {
  let G = [], motes = [], r = mulberry(91), lastSpawn = -9, labOn = false;
  const F = () => X.flowers;
  const now = () => X.t / 1000;
  const scale = () => X.mobile ? .7 : 1;
  const most = () => X.mobile ? 3 : 6;

  // ---- places in the air over the meadow, clear of the name and the buttons
  function air(near, spread = 260) {
    for (let i = 0; i < 20; i++) {
      const x = clamp(near ? near.x + (r() - .5) * 2 * spread : 40 + r() * (X.W - 80), 30, X.W - 30), g = X.world.ground(x);
      const y = clamp(near ? near.y + (r() - .5) * spread * .6 : g - 20 - r() * X.H * .3, X.H * .14, g + (X.H - g) * .55);
      if (X.free(x, y, 30)) return { x, y };
    }
    return { x: X.W * (r() < .5 ? .15 : .85), y: X.world.ground(X.W * .5) - 60 };
  }
  // a guest is a flyer (flight.js) with its species on it
  function guest(name, x, y, t) {
    const sp = SP[name];
    return Object.assign(flyer(TEMPER[sp.temper], r, { x, y }), { name, sp, born: t, state: 'fly', until: t + 2 + r() * 2, h: -Math.PI / 2, seed: r() * 9, flare: 0, perch: null,
      orbit: r() * 6.3, look: 0, ring: null });
  }
  function spawn(name) {
    const sp = SP[name], t = now(), fl = F().list();
    const g = guest(name, 0, 0, t);
    if (!G.length && fl.length) {
      // the first lifts out of the newest flower as a point of light, opens its wings and climbs away in a burst
      const f = fl[fl.length - 1]; g.x = f.x; g.y = f.y; takeoff(g, -Math.PI / 2, .8);
      g.target = { x: clamp(f.x + (f.x < X.W / 2 ? 1 : -1) * (140 + r() * 120), 40, X.W - 40), y: Math.max(X.H * .2, f.y - 90 - r() * 80) };
    } else {
      const left = r() < .5; g.x = left ? -60 : X.W + 60; g.y = X.world.ground(X.W * .5) - 80 - r() * 120; g.vx = left ? 140 : -140; g.head = left ? -.2 : Math.PI + .2;
      g.target = air(null);
      if (sp.fly === 'dart') { g.state = 'dart'; g.p0 = { x: g.x, y: g.y }; g.p1 = g.target; g.t0 = t; g.dur = 1; g.h = Math.atan2(g.p1.y - g.y, g.p1.x - g.x); }
    }
    // reduced motion: it simply appears where it would have flown to, and stays
    if (X.reduced) { g.x = g.target.x; g.y = g.target.y; g.vx = g.vy = 0; g.crouch = 0; g.state = sp.fly === 'dart' ? 'hover' : 'fly'; g.ax = g.x; g.ay = g.y; }
    G.push(g); lastSpawn = t;
    X.sound?.guest?.(sp.fly === 'dart' ? 'dart' : 'flutter', g.x / X.W);
  }

  // ---- the pointer as a perch: a cursor resting in the grass, or a finger held still
  const P = () => X.pointer;
  function perchSpot() {
    const p = P(); if (!p.over || X.night < .9) return null;
    if (p.type === 'mouse') {
      const still = X.t - (p.stillAt ?? p.at ?? 0);
      return still > 1200 && p.speed < .05 && p.y > X.world.ground(p.x) - 140 && X.free(p.x, p.y, 20) ? { x: p.x + 9, y: p.y - 12, hand: 'cursor' } : null;
    }
    if (!(p.down && p.hold)) return null;
    // just above the fingertip, or beside it when that's under the name or a button
    const o = [[0, -44], [-42, -26], [42, -26]].find(([dx, dy]) => X.free(p.x + dx, p.y + dy, 16)) || [0, -44];
    return { x: p.x + o[0], y: p.y + o[1], hand: 'finger' };
  }
  const onHand = () => G.find(g => g.perch === 'hand');

  // ---- the air: the grass's own wind where the scene has one, else the flight model's breeze; both slow and shared
  function wind(g, t) {
    const b = breeze(g.x, g.y, t), lean = X.world?.lean;
    if (!lean) return b;
    const gy = X.world.ground(g.x);
    return [lean(g.x, gy - 10) * 120 + b[0] * .4, b[1]];
  }

  // ---- behaviour
  // a frame in the air toward `to`, shying from the pointer. returns the distance left
  function air1(g, to, dt, t, o = {}) {
    const dx = to.x - g.x, dy = to.y - g.y, d = Math.hypot(dx, dy) || 1;
    let wx = dx / d, wy = dy / d, hurry = o.hurry || 0;
    const p = P();
    if (p.over && !to.hand) {
      const qx = g.x - p.x, qy = g.y - p.y, q = Math.hypot(qx, qy) || 1, rr = p.speed > .25 ? 150 : 90;
      if (q < rr) { wx += qx / q * 2.6 * (1 - q / rr); wy += qy / q * 2.6 * (1 - q / rr); if (p.speed > .25) hurry = Math.max(hurry, .7 * (1 - q / rr)); }
    }
    // steadier as it comes in to a hand
    const calm = to.hand ? 1 - clamp(d / 160) : o.calm || 0;
    fly(g, dt, [wx, wy], { wind: wind(g, t), hurry, speed: o.speed ?? g.sp.speed, scale: scale(), calm });
    if (g.down && !X.reduced && !labOn) trail(g);
    return d;
  }
  // off a perch: a crouch and a burst (startled: no crouch, a harder burst)
  function leave(g, t, startled) {
    g.state = 'fly'; g.perch = null; g.landing = null;
    takeoff(g, -Math.PI / 2 + (r() - .5) * 1.2, startled ? 1 : .6);
    if (startled) g.crouch = 0;
    g.target = air(g, 280);
    X.sound?.guest?.('flutter', g.x / X.W);
  }
  // perched: breathing wings, a slow pointer drawing its near wing round, a touch sending a ring of light across them
  function sit(g, t, dt) {
    rest(g, t);
    const p = P();
    let look = 0;
    if (p.over) {
      const dx = p.x - g.x, d = Math.hypot(dx, p.y - g.y);
      if (d < 140 && p.speed < .25) look = Math.sign(dx) * (1 - d / 140);
      // a touch (the cursor over it, or a finger on it): a ring of light from that point across the wings
      if (d < 30 && (p.down || p.speed < .25) && (!g.ring || t - g.ring.t0 > 1.1)) g.ring = { t0: t, dx, dy: p.y - g.y };
    }
    g.look += (look - g.look) * Math.min(1, dt * 5);
  }
  function flutter(g, t, dt) {
    const fl = F().list(), p = P(), hand = perchSpot();
    if (g.state === 'settle') {
      const to = g.perch === 'hand' ? hand : fl.find(q => q.id === g.perch);
      if (!to) { leave(g, t, false); return; }
      const [tx, ty] = g.perch === 'hand' ? [to.x, to.y] : [to.x + Math.sin(to.rot) * 6, to.y - to.r * .3];
      if (settle(g, t, tx, ty)) {
        g.state = 'perch';
        if (g.perch === 'hand') { X.haptic?.('perch'); X.sound?.guest?.('land', g.x / X.W); }
        else g.until = t + (4 + r() * 5) * g.T.sit;
      }
      return;
    }
    if (g.state === 'perch') {
      if (g.perch === 'hand') {
        if (!hand) { leave(g, t, false); return; }
        g.x += (hand.x + g.sx - g.x) * Math.min(1, dt * 10); g.y += (hand.y + g.sy - g.y) * Math.min(1, dt * 10); g.bank *= .9;
        sit(g, t, dt);
        return;
      }
      const f = fl.find(q => q.id === g.perch);
      const scared = p.over && Math.hypot(p.x - g.x, p.y - g.y) < 70 && p.speed > .2;
      if (!f || t > g.until || scared || (hand && !onHand() && g === nearest(hand))) { leave(g, t, scared); return; }
      g.x = f.x + Math.sin(f.rot) * 6 + g.sx; g.y = f.y - f.r * .3 + g.sy;
      // it sits along the flower, turned a little toward a cursor it's watching
      g.bank += (f.rot + g.look * .2 - g.bank) * Math.min(1, dt * 4);
      sit(g, t, dt);
      return;
    }
    if (crouching(g, dt)) return;
    // a resting cursor or a held finger calls the nearest one over
    if (hand && !onHand() && g === nearest(hand)) g.target = hand;
    // only one comes: any other on its way gives up
    if (g.target?.hand && (!hand || g !== nearest(hand) || (onHand() && onHand() !== g))) g.target = air(g, 200);
    if (!g.target) g.target = air(g);
    if (g.target.id) { const f = fl.find(q => q.id === g.target.id); g.target = f || air(g); }
    const to = g.target.id ? { x: g.target.x + Math.sin(g.target.rot) * 6, y: g.target.y - g.target.r * .3, id: g.target.id } : g.target;
    const d = air1(g, to, dt, t, { calm: to.id ? 1 - clamp(Math.hypot(to.x - g.x, to.y - g.y) / 200) : 0 });
    g.look *= .9;
    // close in: it slows, flares its wings wide and drops onto the hand or the flower
    if (to.hand && d < 40) { g.state = 'settle'; g.perch = 'hand'; land(g, to.x, to.y, t); return; }
    if (to.id && d < 46 && t - g.born > 4) { g.state = 'settle'; g.perch = to.id; land(g, to.x, to.y, t); return; }
    if (!to.id && !to.hand && d < 30) {
      const free = fl.filter(f => !G.some(o => o.perch === f.id));
      g.target = free.length && r() < .55 && t - g.born > 3 ? free[Math.floor(r() * free.length)] : air(g, 300);
    }
  }
  // reduced motion: no flight, but a held finger or a resting cursor still gets its visitor, which simply appears there
  function stillHand() {
    const hand = perchSpot(), on = onHand();
    if (on && !hand) { on.state = 'fly'; on.perch = null; on.x = on.home.x; on.y = on.home.y; }
    else if (on) { on.x = hand.x; on.y = hand.y; }
    else if (hand) {
      const g = nearest(hand); if (!g) return;
      g.home = { x: g.x, y: g.y }; g.state = 'perch'; g.perch = 'hand'; g.x = hand.x; g.y = hand.y;
      X.haptic?.('perch'); X.sound?.guest?.('land', g.x / X.W);
    }
  }
  function nearest(spot) {
    let best = null, bd = 1e9;
    for (const g of G) if (g.sp.fly === 'flutter' && !g.leave) { const d = Math.hypot(g.x - spot.x, g.y - spot.y); if (d < bd) { bd = d; best = g; } }
    return best;
  }
  // the moth: loops round the brightest flower, unevenly: the pace and the reach wander, and it flies them in beats
  function drift(g, t, dt) {
    const fl = F().list();
    const f = fl.reduce((b, q) => (!b || q.k > b.k ? q : b), null);
    if (crouching(g, dt)) return;
    if (!f) { if (!g.target || Math.hypot(g.target.x - g.x, g.target.y - g.y) < 30) g.target = air(g, 200); air1(g, g.target, dt, t, { speed: 70 }); return; }
    g.orbit += dt * (.75 + .35 * Math.sin(t * .37 + g.seed) + .25 * Math.sin(t * 1.3 + g.seed * 2));
    const rr = f.r * 1.4 + 26 + 18 * Math.sin(t * .7 + g.seed) + 10 * Math.sin(t * 1.9 + g.seed * 3);
    air1(g, { x: f.x + Math.cos(g.orbit) * rr, y: f.y - 10 + Math.sin(g.orbit) * rr * .55 }, dt, t);
  }
  function dart(g, t, dt) {
    const fl = F().list(), p = P();
    if (g.state === 'dart') {
      const u = clamp((t - g.t0) / g.dur), e = EASE.out(u);
      g.x = lerp(g.p0.x, g.p1.x, e); g.y = lerp(g.p0.y, g.p1.y, e);
      if (u >= 1) {
        if (g.p1.id) { g.state = 'perch'; g.perch = g.p1.id; g.until = t + 3 + r() * 4; }
        else { g.state = 'hover'; g.until = t + 1.4 + r() * 2; g.ax = g.x; g.ay = g.y; }
      }
      return;
    }
    if (g.state === 'turn') {
      let dh = Math.atan2(Math.sin(g.ht - g.h), Math.cos(g.ht - g.h));
      g.h += dh * Math.min(1, dt * 16);
      if (Math.abs(dh) < .05 || t > g.until) { g.state = 'dart'; g.t0 = t; g.p0 = { x: g.x, y: g.y }; X.sound?.guest?.('dart', g.x / X.W); }
      return;
    }
    if (g.state === 'perch') {
      const f = fl.find(q => q.id === g.perch);
      if (!f || t > g.until || (p.over && Math.hypot(p.x - g.x, p.y - g.y) < 60)) { g.state = 'hover'; g.perch = null; g.until = t + .4; g.ax = g.x; g.ay = g.y - 20; return; }
      const top = f.top || [f.x, f.y]; g.x = top[0] + Math.sin(f.rot) * 4; g.y = top[1] - f.r * .3;
      return;
    }
    // hover: hang in the air with a fine jitter, carried a touch by the air, then turn and dart somewhere new
    const w = wind(g, t);
    g.ax += w[0] * dt * .3; g.ay += w[1] * dt * .3;
    g.x = g.ax + Math.sin(t * 7.1 + g.seed) * 1.6 + Math.sin(t * 2.3 + g.seed) * 3;
    g.y = g.ay + Math.cos(t * 6.3 + g.seed) * 1.4 + Math.sin(t * 1.7 + g.seed * 3) * 2.5;
    if (t < g.until) return;
    const free = fl.filter(f => !G.some(o => o !== g && o.perch === f.id));
    const to = free.length && r() < .3 ? free[Math.floor(r() * free.length)] : air(g, 280);
    const tx = to.top ? to.top[0] : to.x, ty = to.top ? to.top[1] - to.r * .3 : to.y;
    g.p1 = to.id ? { x: tx, y: ty, id: to.id } : to; g.ht = Math.atan2(ty - g.y, tx - g.x); g.dur = .3 + Math.min(.14, Math.hypot(tx - g.x, ty - g.y) / 2400);
    g.state = 'turn'; g.until = t + .35;
  }

  // ---- drawing
  // the wings as the shader takes them: open (1 flat, toward 0 folded edge-on), the flare as they come flat, how hard
  // they're pushing, and how far the hind pair trails the fore
  function beat(g, t) {
    if (X.reduced) return { open: .85, hind: .85, flare: 0, push: 0 };
    if (g.sp.fly === 'dart') {
      // a shimmer of fast wings, steadier while it hovers
      const s = .5 + .5 * Math.sin(t * 2 * Math.PI * 21 + g.seed);
      const open = g.state === 'dart' ? lerp(.55, 1, s) : lerp(.75, 1, s);
      return { open, hind: open, flare: g.state === 'dart' ? .25 : 0, push: 0 };
    }
    // at rest the light swells a little as the wings come flat; in the air each downstroke flares it
    const flare = g.state === 'perch' ? Math.pow(g.fore, 12) * .45 : g.push * .8;
    // the tips keep a small life even when it holds still
    const life = g.state === 'perch' ? .015 * Math.sin(t * 3.1 + g.seed) + .01 * Math.sin(t * 7.3 + g.seed * 2) : 0;
    return { open: clamp(g.fore + life, .06, 1), hind: g.hind, flare, push: g.push };
  }
  function nearName(g) { return X.free(g.x, g.y, 24) ? 1 : .5; }
  function drawGuest(Lt, g, t, vis) {
    const sp = g.sp, R = sp.size * scale() * (labOn ? 1.6 : 1), b = beat(g, t), k = vis * nearName(g);
    g.open = b.open;
    g.flare = Math.max(b.flare, g.flare * .88);
    const grow = Math.min(EASE.out(clamp((now() - g.born) / 1.1)), Math.sqrt(vis));
    // it leans into its turns (and, perched, along its flower)
    const rot = sp.fly === 'dart' && g.state !== 'perch' ? g.h + Math.PI / 2 : g.state === 'perch' ? g.bank : clamp(g.bank * .55 + g.look * .15, -.55, .55);
    // a ring of light crossing the wings from where it was touched: [x, y (in its own turned box, -1 … 1), age 0 … 1].
    let ring = [0, 0, 1];
    if (g.ring && !X.reduced && t - g.ring.t0 < .9) { const c = Math.cos(rot), s = Math.sin(rot); ring = [(g.ring.dx * c + g.ring.dy * s) / R, (g.ring.dy * c - g.ring.dx * s) / R, (t - g.ring.t0) / .9]; }
    g.lit = vis * grow;
    Lt.glow(g.x, g.y, R * .9, sp.tint, { halo: .5, k: (.05 + .06 * g.flare) * k * grow });
    Lt.lux(g.x, g.y, R, {
      time: (X.reduced ? 0 : t * .3) + g.seed * 7, seed: g.seed * 13, open: b.open, k: 1.5 * k * (1 + .15 * b.push), flare: g.flare, grow,
      disp: sp.disp, lobe: sp.lobe, rays: sp.rays, streak: sp.streak, tint: sp.tint, fore: sp.fore, hind: sp.hind, openH: b.hind, rot,
      ring, lean: X.reduced ? 0 : g.look,
    });
    // the needle still leaves a faint dust as it darts; the others shed theirs on the beat (trail)
    if (sp.fly === 'dart' && g.state === 'dart' && !X.reduced && !labOn && r() < .35) motes.push({ x: g.x + (r() - .5) * 8, y: g.y + (r() - .5) * 8, vx: (r() - .5) * 8, vy: 5 + r() * 6, t0: now(), life: .7 + r() * .5, c: sp.tint });
  }
  // a downstroke throws a little prismatic dust off the wingtips, down and behind
  function trail(g) {
    const R = g.sp.size * scale() * .26 * g.fore, n = 1 + (r() < .6 ? 1 : 0), c = Math.cos(g.bank * .55), s = Math.sin(g.bank * .55);
    for (let i = 0; i < n; i++) {
      const side = r() < .5 ? -1 : 1, ox = side * R * c, oy = side * R * s + 4;
      motes.push({ x: g.x + ox, y: g.y + oy, vx: -g.vx * .15 + side * (6 + r() * 8), vy: -g.vy * .1 + 14 + r() * 10, t0: now(), life: .6 + r() * .5, c: g.sp.tint });
    }
  }
  function drawMotes(Lt) {
    const t = now();
    motes = motes.filter(m => {
      const u = (t - m.t0) / m.life; if (u >= 1) return false;
      const dt = t - m.t0;
      Lt.glow(m.x + m.vx * dt, m.y + m.vy * dt, 3.5, m.c, { core: 1, halo: .2, k: (1 - u) * .28 });
      return true;
    });
    if (motes.length > 70) motes.splice(0, motes.length - 70);
  }

  return {
    mount() { G = []; motes = []; r = mulberry(91); lastSpawn = -9; },
    unmount() { G = []; motes = []; },
    tick(X) {
      const t = now(), dt = Math.min(.05, X.dt / 1000);
      if (labOn) return;
      // they leave with the night
      if (X.s < X.EVE) { G = []; return; }
      const n = F().count();
      // they go as the light they came for goes: the last to come leaves first, out over the nearest edge
      const stay = X.on ? ORDER.filter(nm => n >= SP[nm].at - 2).length : 0;
      G.forEach((g, i) => {
        if (i >= stay && !g.leave) {
          if (g.state === 'perch' || g.state === 'settle') takeoff(g, -Math.PI / 2, .6);
          g.leave = t; g.perch = null; g.landing = null; g.crouch = 0; g.state = 'fly'; g.target = { x: g.x < X.W / 2 ? -120 : X.W + 120, y: g.y - 80 - r() * 80, away: true };
        }
      });
      G = G.filter(g => !g.leave || (t - g.leave < 5 && g.x > -100 && g.x < X.W + 100 && !(X.reduced && t - g.leave > .6)));
      if (X.on && t - lastSpawn > 1.4 && G.length < most() && G.every(g => !g.leave)) { const next = ORDER[G.length]; if (next && n >= SP[next].at) spawn(next); }
      if (X.reduced) stillHand();
      else for (const g of G) {
        if (g.leave) { if (g.sp.fly === 'dart') { g.x += (g.target.x - g.x) * Math.min(1, dt * 1.5); g.y += (g.target.y - g.y) * Math.min(1, dt * 1.5); g.h = Math.atan2(g.target.y - g.y, g.target.x - g.x); } else air1(g, g.target, dt, t, { hurry: .5, speed: 150 }); }
        else ({ flutter, dart, drift })[g.sp.fly](g, t, dt);
      }
    },
    draw(Lt, X) {
      if (!G.length && !motes.length) return;
      const t = labOn ? now() * .5 : now(), vis = sstep(X.EVE + .05, X.EVE + .6, X.s);
      // the lab: they beat their wings in place
      if (labOn && !X.reduced) for (const g of G) { const dt = Math.min(.05, X.dt / 1000) * .5; if (g.sp.fly !== 'dart') { fly(g, dt, [0, -1]); g.x = g.ax; g.y = g.ay; g.vx = g.vy = 0; g.bank = 0; } }
      for (const g of G) drawGuest(Lt, g, t, labOn ? 1 : vis * (g.leave ? 1 - clamp((now() - g.leave) / (X.reduced ? .6 : 3.5)) : 1));
      drawMotes(Lt);
    },
    lights() {
      const c = X.N.cell;
      return G.map(g => ({ x: g.x / c, y: g.y / c, r: 54 / c, k: (.24 + .3 * g.flare) * (g.lit ?? 0), tint: hexOf(g.sp.tint), warm: 0 }));
    },
    state: () => G.map(g => `${g.name}:${g.state}${g.perch === 'hand' ? '@hand' : ''}`),
    // dev: where each one is and how its wings sit, for measuring the flight
    guests: () => G.map(g => ({ name: g.name, x: g.x, y: g.y, state: g.state, open: g.open ?? 1, flare: g.flare, beating: g.beating, push: g.push })),
    // the lab: every species large on black, in place
    lab(on) {
      labOn = on; G = [];
      if (!on) return;
      const t = now(), cols = X.mobile ? 2 : 3;
      ORDER.forEach((name, i) => {
        const cx = (i % cols + .5) / cols * X.W, cy = (Math.floor(i / cols) + .5) / Math.ceil(ORDER.length / cols) * X.H;
        const g = guest(name, cx, cy, t - 2);
        G.push(Object.assign(g, { state: 'lab', ax: cx, ay: cy, seed: i * 2.3 + 1 }));
      });
    },
  };
}
