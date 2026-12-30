// PROTOTYPE · last train: the cars, as pixel art. the whole last-train scene (cars, signal, bridge) sits on one grid,
// AP css px to an art pixel, every sprite a small canvas painted once at build (image-rendering: pixelated) and moved
// only by transform. a two-tone commuter set: deep green below (the garden's stems), cream above, a thin amber stripe
// between, a dark roof with its boxes, a diamond pantograph on the lead car, a flat cab at each end (a dark windscreen
// and the lamp on the face: white ahead, red behind), doors with their own panes, rows of square warm windows, pleated
// gangways, a bogie of two wheels under each end. its run, signal and timing live in train.js, the bridge in
// train-bridge.js. cars(par, o) builds the cars into par (nose at the left, the train runs right to left) and returns
// { el, len, h, wire, pitch, creep, perchX, anims, wave, slack }: el the cars' box, len its width, h its height (the
// bottom is the rail), wire how high the contact wire runs over the rail (the raised pantograph's head touches it),
// pitch one car's step, creep how far train.js creeps the train up to the signal at the end (half a car, 28 px at most
// on a phone), perchX where a visitor stands on a flat stretch of the second car's roof (from the nose), anims the
// animations of its own life (walkers, dimming panes, the windows warming) to cancel when it leaves. the train's body
// physics are two whole-pixel animations, both held
// frames and both handed back as the animations to cancel: wave(ts, total) the bodies' 1-pixel knocks, each car a beat
// behind the one in front, and slack(steps, total) the couplings closing or stretching by a pixel. sprite() and AP are
// the scene's shared pixel kit
import { mk, play } from './kit.js';

export const AP = 2;
const tx = n => `translateX(${n}px)`, rnd = (a, b) => a + Math.random() * (b - a);

// a canvas of w x h art pixels, AP css px each: r fills a rect, p one pixel, hole clears a rect
export function sprite(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h; c.style.width = w * AP + 'px'; c.style.height = h * AP + 'px';
  const x = c.getContext('2d');
  const r = (px, py, pw, ph, col) => { x.fillStyle = col; x.fillRect(px, py, pw, ph); };
  return { c, r, p: (px, py, col) => r(px, py, 1, 1, col), hole: (px, py, pw, ph) => x.clearRect(px, py, pw, ph) };
}

// the train's palette: the lit windows' warm light is the one bright thing
const K = {
  roofHi: '#aab3ab', roof: '#4f5a53', roofLo: '#353d38',
  creamHi: '#fffaea', cream: '#f2e8c8', creamLo: '#d9c99c', leaf: '#e6dab4', edge: '#8c7d55',
  stripe: '#e3a52b',
  gHi: '#4f9f6a', g: '#2e7b49', gLo: '#215f39', dark: '#16301f', door: '#276c46',
  glass: '#26313a', glassHi: '#6f8c9a', mull: '#3c4852',
  rubber: '#2a2825', rubberHi: '#47443f', under: '#2a2825', wheel: '#1f1d1b', hub: '#9d958a',
  boxHi: '#a0a9a2', box: '#667069', pan: '#2a2825',
  lamp: '#fff3c2', lampLo: '#ffd45c', tail: '#e8412f', tailLo: '#b92c1c',
  warmHi: '#ffe487', warm: '#ffc93c', warmLo: '#eea52c', ambHi: '#ffc98e', amb: '#ffb050', ambLo: '#e6903a',
  dim: '#dba02b', person: '#b4741b', personA: '#b0651a',
};
// a car's rows from the roof: roof, the cream (the panes in its middle four), sill, stripe, green
const ROWS = [K.roofHi, K.roof, K.roofLo, K.creamHi, K.cream, K.cream, K.cream, K.cream, K.creamLo, K.stripe, K.gHi, K.g, K.g, K.g, K.gLo];
const CH = 17, PAD = 7;   // a car's height (roof to rail) and the room over its roof (the pantograph's) in art pixels

export function cars(par, { W, mob, reduced, nose: x0 }) {
  const R = Math.round, NC = mob ? 2 : 3, gap = 2, edge = mob ? 12 : 40;
  // the length: a share of the width, never more than the creep leaves room for (at the end of its braking the tail
  // stands a creep to the right of where it rests, and must still be on screen). the creep is half a car, but on a phone
  // no more than 28 px, so the train can be as long as the screen allows
  const share = mob ? .8 : Math.max(.34, Math.min(.5, .34 + (1100 - W) * .0004)), room = W - x0 - edge, cMax = mob ? 28 : 1e4;
  const fit = room * 2 * NC / (2 * NC + 1), cap = fit / (2 * NC) > cMax ? room - cMax : fit;
  const total = Math.min(420, R(W * share), Math.floor(cap));
  const pitch = Math.floor((Math.floor(total / AP) + gap) / NC), cw = pitch - gap, len = NC * pitch - gap;
  const creep = Math.min(Math.floor(pitch * AP / 2), cMax);

  // ---- the layout: a group of n panes is 6n - 2 wide (a pane 4, a pillar 2 between), a door 7 (two leaves, a seam), the
  // cab window 4, the cab's front 3. a cab car runs from its cab, a coach has a door near each end; the groups take
  // whatever room is left (most panes first) and the spare goes into the pillars
  const GW = n => 6 * n - 2, DW = 7, CWD = 4, FW = 3;
  const layout = cab => {
    const seq = cab ? 'FCDgDg' : 'gDgDg', wd = { F: FW, C: CWD, D: DW, g: 0 };
    const sep = (c, i) => i === seq.length - 1 ? 0 : c === 'F' ? 1 : 2;
    const gs = [...seq].filter(c => c === 'g').length, n2 = [...seq].filter((c, i) => sep(c, i) === 2).length;
    const mgL = cab ? 0 : 2, mgR = 2;
    const budget = cw - [...seq].reduce((s, c, i) => s + wd[c] + sep(c, i), 0) - mgL - mgR;
    const S = Math.max(gs, Math.floor((budget + 2 * gs) / 6)), cnt = Array(gs).fill(Math.floor(S / gs));
    const order = gs === 3 ? [1, 0, 2] : [1, 0];
    for (let e = S - cnt.reduce((a, b) => a + b, 0), k = 0; e > 0; e--, k++) cnt[order[k % gs]]++;
    const spare = Math.max(0, budget - cnt.reduce((s, n) => s + GW(n), 0)), add = Math.floor(spare / n2);
    let x = mgL + (cab ? 0 : Math.floor((spare - add * n2) / 2)), gi = 0;
    const o = { g: [], d: [], c: null };
    [...seq].forEach((c, i) => {
      if (c === 'g') { const n = cnt[gi++]; o.g.push(Array.from({ length: n }, (_, j) => x + 6 * j)); x += GW(n); }
      else if (c === 'D') { o.d.push(x); x += DW; }
      else if (c === 'C') { o.c = x; x += CWD; }
      else x += FW;
      x += sep(c, i) === 2 ? 2 + add : sep(c, i);
    });
    return o;
  };
  // the tail's cab is the lead's turned round
  const flip = o => ({ g: o.g.map(g => g.map(x => cw - x - 4).reverse()).reverse(), d: o.d.map(x => cw - x - DW).reverse(), c: cw - o.c - CWD });
  const plan = Array.from({ length: NC }, (_, i) => i === 0 ? layout(true) : i === NC - 1 ? flip(layout(true)) : layout(false));

  const el = par.appendChild(mk('div', 'nw-tr-cars', `left:0;top:0;width:${len * AP}px;height:${CH * AP}px`));
  const anims = [], bodies = [], cs = [], links = [];
  // the gangways: pleated rubber between the cars, on a layer under them and a pixel wider than the gap, reaching from
  // the car in front's end, so a coupling that closes or stretches by a pixel (slack below) never shows a slit
  for (let i = 1; i < NC; i++) {
    const L = sprite(3, 13);
    L.r(0, 0, 3, 13, K.rubber);
    for (let y = 1; y < 12; y += 2) L.p(0, y, K.rubberHi);
    Object.assign(L.c.style, { left: (i * pitch - gap) * AP + 'px', top: 2 * AP + 'px' });
    el.append(L.c); links.push(L.c);
  }
  // the evening deepens: the lit windows warm to the night's own amber, once, a few seconds in
  const warm = e => play(e, [{ opacity: 0 }, { opacity: 1 }], { duration: 2500, delay: 4500, easing: 'ease-in-out', fill: 'both' });
  // a walker steps pane to pane in held frames (one whole pane a step), then waits. the waits differ so something steps
  // in every couple of seconds
  const walker = (host, xs, a, dir, sits) => {
    const at = q => tx((xs[a + dir * q] + 1) * AP);
    const s = sprite(2, 3); s.p(1, 0, K.person); s.r(0, 1, 2, 2, K.person);
    Object.assign(s.c.style, { left: '0px', top: 5 * AP + 'px', transform: at(0) }); host.append(s.c);
    const D = sits.reduce((u, v) => u + v, 0), E = 1e-4, kf = [{ offset: 0, transform: at(0) }];
    let t = 0;
    sits.forEach((v, q) => { t += v; kf.push({ offset: t / D - E, transform: at(q) }, { offset: t / D, transform: at(q + 1) }); });
    kf[kf.length - 1].offset = 1;
    anims.push(play(s.c, kf, { duration: D, iterations: Infinity, direction: 'alternate' }));
  };
  const WALK = [[NC > 2 ? 1 : 0, [1900, 1500, 2100]], [NC - 1, [2700, 2000, 1600]]];
  // a pane goes dark as someone settles in, then lights again: each on its own long period, so the train never
  // blinks in step
  const PER = mob ? [6900, 9300, 12100] : [6900, 9300, 12100, 8100], seen = new Set(), dark = {};
  PER.forEach(P => {
    for (let t = 0; t < 20; t++) {
      const i = Math.floor(rnd(0, NC)), xs = plan[i].g.flat();
      if (!xs.length) continue;
      const x = xs[Math.floor(rnd(0, xs.length))], k = i * 999 + x;
      if ([-6, 0, 6].some(o => seen.has(k + o))) continue;
      seen.add(k); (dark[i] ||= []).push([x, P]); break;
    }
  });
  let perchX = 0;

  for (let i = 0; i < NC; i++) {
    const cabL = i === 0, cabR = i === NC - 1, L = plan[i], xs = L.g.flat();
    const car = el.appendChild(mk('div', 'nw-tr-car', `left:${i * pitch * AP}px;top:0;width:${cw * AP}px;height:${CH * AP}px`));
    // a car's sprites share one frame: the gap's columns to its left (the gangway) and PAD rows above the roof
    const fw = gap + cw, fh = PAD + CH, ox = gap, oy = PAD, home = c => Object.assign(c.style, { left: -gap * AP + 'px', top: -PAD * AP + 'px' });
    const G = sprite(fw, fh), P = cabL ? sprite(fw, fh) : null, WS = sprite(fw, fh), AS = sprite(fw, fh), B = sprite(fw, fh);
    const lit = [...xs.map(x => [x, 4]), ...L.d.flatMap(x => [[x + 1, 2], [x + 4, 2]])];

    // ---- the interiors: the lit panes in warm, and in amber (the amber fades in over the warm), a few people sat in them
    const sit = xs.slice().sort(() => Math.random() - .5).slice(0, cabL ? 1 : 2).map(x => [x, Math.floor(rnd(0, 2))]);
    for (const [S, hi, mid, lo, pc] of [[WS, K.warmHi, K.warm, K.warmLo, K.person], [AS, K.ambHi, K.amb, K.ambLo, K.personA]]) {
      for (const [x, w] of lit) { S.r(ox + x, oy + 4, w, 1, hi); S.r(ox + x, oy + 5, w, 2, mid); S.r(ox + x, oy + 7, w, 1, lo); }
      for (const [x, o] of sit) { S.p(ox + x + 1 + o, oy + 5, pc); S.r(ox + x + o, oy + 6, 3, 2, pc); }
    }

    // ---- the body: a column at a time (corners cut a pixel or two at the ends, the cab's more), then what is set in it
    const cut = (d, cab) => cab ? (d === 0 ? 2 : d === 1 ? 1 : 0) : (d === 0 ? 1 : 0);
    for (let x = 0; x < cw; x++) {
      const dl = x, dr = cw - 1 - x, top = Math.max(cut(dl, cabL), cut(dr, cabR));
      const bot = (cabL && dl === 0) || (cabR && dr === 0) ? 13 : 14;
      for (let y = top; y <= bot; y++) B.p(ox + x, oy + y, ROWS[y]);
      // the cab's very end: a frame round the cream, dark green under the stripe
      if ((cabL && dl === 0) || (cabR && dr === 0)) { B.r(ox + x, oy + 3, 1, 6, K.edge); B.r(ox + x, oy + 10, 1, bot - 9, K.dark); }
    }
    // the cab's face: a dark windscreen, the lamp low on it (white ahead, red behind), a bumper line
    const face = (c0, ahead) => {
      const o = ahead ? 0 : 1, m = ahead ? c0 + 2 : c0 - 1;
      B.r(ox + c0, oy + 3, 2, 5, K.glass); B.p(ox + c0 + o, oy + 3, K.glassHi); B.p(ox + c0 + o, oy + 4, K.glassHi);
      B.r(ox + m, oy + 3, 1, 5, K.mull);
      B.r(ox + c0, oy + 10, 2, 5, K.gLo);
      B.r(ox + c0, oy + 12, 2, 1, ahead ? K.lamp : K.tail); B.r(ox + c0, oy + 13, 2, 1, ahead ? K.lampLo : K.tailLo);
      if (ahead) B.r(ox + c0, oy + 2, 3, 1, K.warm);   // the lit destination blind over the windscreen
    };
    if (cabL) face(1, true);
    if (cabR) face(cw - 3, false);
    // the cab's side window, a dark pane in its own frame
    if (L.c != null) { B.r(ox + L.c, oy + 3, CWD, 5, K.glass); B.p(ox + L.c + (cabL ? 0 : CWD - 1), oy + 3, K.glassHi); B.p(ox + L.c + (cabL ? 1 : CWD - 2), oy + 3, K.glassHi); B.p(ox + L.c + (cabL ? 0 : CWD - 1), oy + 4, K.glassHi); }
    // the passenger panes: cut out, the lit layers show through
    xs.forEach(x => B.hole(ox + x, oy + 4, 4, 4));
    // doors: a frame, two leaves with a pane each, a seam, the lower leaves a shade of green of their own
    for (const x of L.d) {
      B.r(ox + x, oy + 3, DW, 1, K.creamLo); B.r(ox + x, oy + 4, DW, 5, K.leaf);
      B.r(ox + x, oy + 3, 1, 6, K.edge); B.r(ox + x + DW - 1, oy + 3, 1, 6, K.edge); B.r(ox + x + 3, oy + 4, 1, 5, K.edge);
      B.r(ox + x, oy + 10, DW, 5, K.door); B.r(ox + x, oy + 10, 1, 5, K.dark); B.r(ox + x + DW - 1, oy + 10, 1, 5, K.dark); B.r(ox + x + 3, oy + 10, 1, 5, K.dark);
      B.hole(ox + x + 1, oy + 4, 2, 4); B.hole(ox + x + 4, oy + 4, 2, 4);
    }
    // roof gear: boxes (a flat top, a wider foot) and, on the lead, the diamond pantograph
    const box = (x, w) => { B.r(ox + x, oy - 2, w, 1, K.boxHi); B.r(ox + x - 1, oy - 1, w + 2, 1, K.box); };
    if (cabL) {
      box(R(cw * .64), 9);
      const c = R(cw * .42);
      // the pantograph is a layer of its own, under the roof: it keeps its head on the wire as the body lifts
      // a wide collector bar with its horns, a flat diamond (two-pixel steps, so it reads as arms, not a checker), the
      // frame it folds onto and two insulators on the roof
      P.r(ox + c - 5, oy - 7, 11, 1, K.pan); P.p(ox + c - 6, oy - 6, K.pan); P.p(ox + c + 6, oy - 6, K.pan);
      P.r(ox + c - 1, oy - 6, 3, 1, K.pan);
      for (const s of [-1, 1]) { P.r(ox + c + (s < 0 ? -3 : 2), oy - 5, 2, 1, K.pan); P.p(ox + c + 4 * s, oy - 4, K.pan); P.r(ox + c + (s < 0 ? -3 : 2), oy - 3, 2, 1, K.pan); }
      P.r(ox + c - 5, oy - 2, 11, 1, K.pan); P.p(ox + c - 4, oy - 1, K.pan); P.p(ox + c + 4, oy - 1, K.pan);
    } else {
      // the other cars: two boxes, a flat stretch of roof between them. a visitor perches on the second car's, well back from the pantograph and the signal
      const a = R(cw * .14), b = R(cw * .66);
      box(a, 9); box(b, 8);
      if (i === 1) perchX = R((pitch + (a + b + 8) / 2) * AP);
    }
    // running gear: a bogie of two wheels near each end (a dark frame, the wheels' round under it, a hub), a dark underframe between
    const bg = [11, cw - 12];
    G.r(ox + 2, oy + 14, cw - 4, 1, K.dark);   // the sill over the body's last row: a lifted body never shows a gap
    G.r(ox + bg[0], oy + 15, bg[1] - bg[0], 1, K.under);
    for (const b of bg) {
      for (const wx of [b - 3, b + 3]) { G.r(ox + wx - 1, oy + 15, 3, 1, K.wheel); G.p(ox + wx, oy + 14, K.wheel); G.p(ox + wx, oy + 16, K.wheel); G.p(ox + wx, oy + 15, K.hub); }
    }

    // ---- layers: the running gear, the pantograph, then the body that lifts (interiors, the dimming panes, the walker,
    // the body over all)
    [G, WS, AS, B].forEach(s => home(s.c));
    if (P) home(P.c);
    const bd = mk('div', 'bd', `left:0;top:0;width:${cw * AP}px;height:${CH * AP}px`);
    if (P) car.append(P.c, bd, G.c);
    else car.append(bd, G.c);
    bd.append(WS.c, AS.c);
    bodies.push(bd); cs.push(car);
    if (!reduced) {
      AS.c.style.opacity = '0'; anims.push(warm(AS.c));
      for (const [x, Pd] of dark[i] || []) {
        // a dimmed pane stays warm, never glass grey
        const ov = bd.appendChild(mk('i', 'dk', `left:${x * AP}px;top:${4 * AP}px;width:${4 * AP}px;height:${4 * AP}px;background:${K.dim};opacity:0;will-change:opacity`));
        const d0 = rnd(.15, .3), d1 = d0 + .0003 + 150 / Pd, d2 = d1 + rnd(1700, 2300) / Pd;
        anims.push(play(ov, [{ opacity: 0, offset: 0 }, { opacity: 0, offset: d0 }, { opacity: .85, offset: d1 }, { opacity: .85, offset: d2 }, { opacity: 0, offset: d2 + 150 / Pd }, { opacity: 0, offset: 1 }], { duration: Pd, iterations: Infinity, delay: -rnd(0, Pd) }));
      }
      const w = WALK.find(u => u[0] === i);
      const gi = L.g.reduce((m, g, k) => g.length > L.g[m].length ? k : m, 0), g = L.g[gi] || [];
      // a walker needs a pane to step past each wait
      if (w && g.length >= 3) { const n = Math.min(w[1].length, g.length - 1), dir = Math.random() < .5 ? 1 : -1, a = Math.floor(rnd(0, g.length - n)); walker(bd, g, dir > 0 ? a : a + n, dir, w[1].slice(0, n)); }
    }
    bd.append(B.c);
  }

  // the body physics, both in whole pixels and held frames, never a glide (the compositor would blend a pixel into its
  // neighbour). wave: the lead's body lifts a pixel at each time in ts (ms into an animation of total ms), a joint's
  // knock, and every car after it does the same a beat later, so the knock runs back down the train
  const wave = (ts, total, beat = 110) => bodies.map((bd, i) => {
    const kf = [{ offset: 0, transform: 'translateY(0px)' }];
    let last = -1e9;
    for (const t of ts) {
      const a = (t + i * beat) / total, b = a + 110 / total;
      if (t - last < 160 || b >= 1) continue;
      last = t;
      kf.push({ offset: a, transform: 'translateY(0px)' }, { offset: a, transform: `translateY(${-AP}px)` }, { offset: b, transform: `translateY(${-AP}px)` }, { offset: b, transform: 'translateY(0px)' });
    }
    kf.push({ offset: 1, transform: 'translateY(0px)' });
    return play(bd, kf, { duration: total });
  });
  // slack: steps [[t, k]...], from t on every coupling is k pixels longer than at rest (shorter when k is negative), so a
  // car n couplings back from the lead sits n k pixels off its place. each takes its step one beat after the one in
  // front; the first step is where it begins. a gangway rides the car in front of it
  const slack = (steps, total, beat = 70) => {
    const move = (e, n) => {
      const at = k => `translateX(${k * n * AP}px)`;
      const kf = [{ offset: 0, transform: at(steps[0][1]) }];
      let prev = steps[0][1];
      for (const [t, k] of steps.slice(1)) {
        const a = (t + (n - 1) * beat) / total;
        if (a >= 1) break;
        kf.push({ offset: a, transform: at(prev) }, { offset: a, transform: at(k) });
        prev = k;
      }
      kf.push({ offset: 1, transform: at(prev) });
      return play(e, kf, { duration: total });
    };
    return [...cs.slice(1).map((car, j) => move(car, j + 1)), ...links.slice(1).map((l, j) => move(l, j + 1))];
  };
  return { el, len: len * AP, h: CH * AP, wire: (CH + PAD + 1) * AP, pitch: pitch * AP, creep, perchX, anims, wave, slack };
}
