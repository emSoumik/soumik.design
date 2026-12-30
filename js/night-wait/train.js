// PROTOTYPE · last train: the night's own train seen early, in daylight, drawn in pixel art like the garden and the
// sundown's sun. it plays in an order: the bridge goes up on its own first and stands whole by TB (2.4 s, 2 s on a phone),
// then the signal rises with its lamp red (the cue that a train is coming) and the train enters from the right edge at TB
// already at cruise speed, crosses a stretch at it, brakes towards the signal on the name's left edge with a jerk-limited
// service brake (its speed easing down a smoothstep) and creeps the last stretch (at most half a car) on a long tail that
// slows without ever stopping dead. how far the night has loaded is never a bar: the run is on a fixed clock
// (cruise, then brake: G). its bodies knock on the rail's joints
// in a wave and the couplings close as it brakes. when the night is ready the lamp goes green and it pulls away from
// where it is, the slack running out car by car, out to the left, leaving the bare line where the night's deck
// develops: the line stays into the night's first moments and thins once the deck has printed under it (see
// js/night-wait.js for the contract). the train is train-cars.js, the bridge under it train-bridge.js; this file is the
// signal and the run
import { css } from '../content.js';
import { mk, deckTop, fin, play, rnd } from './kit.js';
import { AP, sprite, cars as carsOf } from './train-cars.js';
import { bridge } from './train-bridge.js';

css(`
  .nw .nw-tr { position: absolute; inset: 0; }
  .nw .nw-tr * { box-sizing: border-box; }
  .nw .nw-tr canvas { position: absolute; display: block; image-rendering: pixelated; }
  .nw .nw-tr i, .nw .nw-tr b { position: absolute; display: block; }
  .nw .nw-tr-sig, .nw .nw-tr-cars, .nw .nw-tr-car { position: absolute; }
  .nw .nw-tr-sig { overflow: hidden; }
  .nw .nw-tr-sig .rise, .nw .nw-tr-run, .nw .nw-tr-go, .nw .nw-tr .bd { position: absolute; will-change: transform; }
  .nw .nw-tr-sig canvas.lit { will-change: opacity; }
  .nw .nw-br, .nw .nw-br .bp, .nw .nw-br .wp { position: absolute; }
  .nw .nw-br .bp { will-change: transform; }
  .nw .nw-br .wp { overflow: hidden; will-change: transform; }
`);

const OUT = 'cubic-bezier(.23,1,.32,1)';
const INK = '#1f1d1b', RED = '#e8412f', GREEN = '#1f8a3a';
const tx = n => `translateX(${n}px)`;
// a cubic-bezier as a function of time (how far the red lamp had come on when it goes out)
const bez = (x1, y1, x2, y2) => {
  const B = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return x => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; B(x1, x2, m) < x ? lo = m : hi = m; } return B(y1, y2, (lo + hi) / 2); };
};
const easeOut = bez(.23, 1, .32, 1);
// when the lead's body knocks: a joint in the rail every jl px (never evenly), so as often as the speed brings them and
// not at all below vMin (px/ms). pos(t) is the nose's x, t in ms up to T
const knocksOf = (pos, T, vMin, jl) => {
  const out = [];
  let next = jl * rnd(.35, .9), last = -1e9;
  for (let t = 10; t <= T; t += 10) {
    const d = pos(0) - pos(t), v = (pos(t - 10) - pos(t)) / 10;
    if (d < next) continue;
    next = d + jl * rnd(.75, 1.5);
    if (v >= vMin && t - last >= 300) { out.push(t); last = t; }
  }
  return out;
};

export default function train(st, k) {
  const { W, H, mob } = st, { reduced } = k;
  // the night train's unit (world-art.js BU): the bridge's geometry takes its sizes from it, everything else is drawn on
  // the art-pixel grid (AP css px) and sized by train-cars.js
  const B = H * (mob ? .0105 : .0125), R = Math.round, grid = v => AP * R(v / AP);
  const root = st.box.insertBefore(mk('div', 'nw-tr'), st.box.firstChild);
  root.setAttribute('aria-hidden', 'true');
  const lead = mob ? 16 : 24;
  // the signal stands on the wordmark's left edge; the train waits to its right on the night's deck line
  const m = k.mark(), sigX = R(m.x), nose = sigX + lead;

  // ---- the train: line, then cars (nose at the left, it runs right to left). the line rides with it, so only its
  // left end visibly moves, laying the track. the cars come first: their height and the contact wire over them decide
  // how tall the signal stands
  const run = root.appendChild(mk('div', 'nw-tr-run', `left:0;transform:${tx(nose)}`));
  const go = run.appendChild(mk('div', 'nw-tr-go', 'left:0;top:0'));
  const C = carsOf(go, { W, mob, reduced, nose }), cars = C.el, pax = C.anims, { h, len } = C;
  Object.assign(go.style, { width: len + 'px', height: h + 'px' });

  // the signal's head (two round lamps stacked, red above green) stands wholly over the contact wire: the post crosses
  // the wire, the head clears it by a gap
  const HR = 9, headH = HR * AP, clear = (mob ? 2 : 3) * AP;
  let lineY = grid(deckTop(mob) * H - .3 * B);
  // on a short screen the head would crowd the wordmark's labels: only then does the line come down
  const lampTop = () => lineY - C.wire - clear - headH;
  if (m.y + m.h + 36 > lampTop()) lineY += grid(m.y + m.h + 36 - lampTop());
  const carTop = lineY - h, top = lampTop(), sigH = lineY - top;
  Object.assign(run.style, { top: carTop + 'px', width: len + 'px', height: h + 'px' });

  // ---- the signal: a slim post out of the line's left end, a small dark head on it, its lamps the one rare accent.
  // the head is five by nine pixels: an unlit lamp is a dim round dot, a lit one its colour over it (opacity only)
  const sc = R(sigX / AP) - 2, rows = sigH / AP;
  const sig = mk('div', 'nw-tr-sig', `left:${sc * AP}px;top:${top}px;width:${5 * AP}px;height:${sigH}px`);
  root.insertBefore(sig, run);
  const rise = sig.appendChild(mk('div', 'rise', `left:0;top:0;width:${5 * AP}px;height:${sigH}px;transform:translateY(${sigH}px)`));
  const hd = sprite(5, rows), dot = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], edge = [[0, 0], [2, 0], [0, 2], [2, 2]];
  hd.r(2, HR, 1, rows - HR, 'rgba(31,29,27,.82)');
  hd.r(0, 1, 5, HR - 2, INK); hd.r(1, 0, 3, HR, INK);
  for (const y of [1, 5]) { dot.forEach(([x, yy]) => hd.p(1 + x, y + yy, '#3f3d3a')); edge.forEach(([x, yy]) => hd.p(1 + x, y + yy, '#2c2a28')); }
  rise.append(hd.c);
  // a lit lamp: the round dot in its colour, a brighter heart, the four corners a shade darker
  const lampOn = (col, lo, hi, y) => {
    const l = sprite(5, HR);
    dot.forEach(([x, yy]) => l.p(1 + x, y + yy, col)); edge.forEach(([x, yy]) => l.p(1 + x, y + yy, lo)); l.p(2, y + 1, hi);
    l.c.className = 'lit'; l.c.style.opacity = '0'; rise.append(l.c); return l.c;
  };
  const red = lampOn(RED, '#8f2a20', '#ff6a50', 1), green = lampOn(GREEN, '#175e29', '#4fc46a', 5);

  // ---- the run in. TB: the bridge stands whole, the signal rises and the train enters from the right edge. it is at
  // cruise speed in its first visible frame (its run-up is off screen), crosses a stretch at that speed, then a
  // jerk-limited service brake: its speed eases down to the creep's opening speed along a smoothstep (the brake bites
  // gently, slows it steadily, lets go gently), and from there a creep takes it the last half car (or less on a phone)
  // up to the signal on a long tail that slows without ever stopping dead. its speed is continuous at both joins, so
  // nothing kinks. cruise plus brake is G
  const TB = mob ? 2000 : 2400, half = C.creep, xA = W + 8, xB = nose + half;
  const TAIL = 16000, TAU = 7000;
  const vK = half / (TAU * (1 - Math.exp(-TAIL / TAU)));              // the creep's opening speed, px/ms
  // cruise: about a third of the screen in the first second (a touch more on a phone, where the train is long for it);
  // the cruise gives way to the brake sooner if the road left is short
  const vC = W / 3000 * (mob ? 1.25 : 1);
  const T1 = Math.max(250, Math.min(1000, (xA - xB - 1500 * (vC + vK) / 2) / vC)), x1 = xA - vC * T1;
  const T2 = 2 * (x1 - xB) / (vC + vK), G = T1 + T2, END = G + TAIL;
  const s2 = u => u * u * (3 - 2 * u), s2i = u => u ** 3 - u ** 4 / 2;   // a smoothstep and its integral
  const cOf = d => (1 - Math.exp(-d / TAU)) / (1 - Math.exp(-TAIL / TAU));
  // the nose's x at t ms after TB: cruise, then the brake's smoothstep speed integrated, then the creep's tail
  const xAt = t => t <= T1 ? xA - vC * t : t < G ? x1 - vC * (t - T1) - (vK - vC) * T2 * s2i((t - T1) / T2) : xB - half * cOf(Math.min(TAIL, t - G));
  // the couplings close while the brake is firm and let go as it lets go
  const bunched = t => t >= T1 + T2 * .2 && t < T1 + T2 * .88;
  let travel = null, exiting = false;
  const sync = [], fx = [];
  const T0 = performance.now();
  let rod = null, rodRed = null;
  const live = [];
  if (reduced) {
    run.style.transform = tx(nose);
    root.style.opacity = '0';
    play(root, [{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: OUT, fill: 'both' });
    rise.style.transform = 'none'; red.style.opacity = '1';
  } else {
    run.style.transform = tx(xA);
    const S = [{ offset: 0, transform: tx(xA) }, { offset: T1 / END, transform: tx(x1) }];
    for (let i = 1; i <= 48; i++) { const t = T1 + T2 * i / 48; S.push({ offset: t / END, transform: tx(xAt(t)) }); }
    for (let j = 1; j <= 24; j++) { const t = G + TAIL * j / 24; S.push({ offset: j === 24 ? 1 : t / END, transform: tx(xAt(t)) }); }
    // held off screen until TB (play() holds the first frame for a delay)
    travel = play(run, S, { duration: END, delay: TB, fill: 'both' });
    // the bodies knock a pixel up on the rail's joints, a wave running back down the train, only while it is fast; the
    // couplings close by a pixel as it brakes. they ride the train's clock
    const tot = TB + G + 500, ts = knocksOf(xAt, G, mob ? .04 : .09, mob ? 110 : 230).map(t => TB + t);
    fx.push(...C.wave(ts, tot), ...C.slack([[0, 0], [TB + T1 + T2 * .2, -1], [TB + T1 + T2 * .88, 0]], tot, 90));
    // the signal comes up just before the train, its lamp red as it does: the cue that one is coming
    rod = play(rise, [{ transform: `translateY(${sigH}px)` }, { transform: 'translateY(0)' }], { duration: 300, delay: TB - 300, easing: OUT, fill: 'both' });
    rodRed = play(red, [{ opacity: 0 }, { opacity: 1 }], { duration: 140, delay: TB - 150, easing: OUT, fill: 'both' });
    sync.push(travel, ...fx, rod, rodRed);
  }

  // ---- the bridge (train-bridge.js), put up on its own before the train
  const sh = lineY - (deckTop(mob) * H - .3 * B); // a short screen brought the line down: the bridge comes with it
  const brg = bridge(root, { W, H, B, mob, reduced, sh, lineY, wire: C.wire, skip: sigX, keep: [sigX - 24, nose + len + half + 24], TB, sync });

  // the red lamp goes out: from wherever it is, and not at all if it never showed
  const redOut = delay => {
    let o = 1;
    if (rodRed) {
      const u = ((rodRed.currentTime ?? 0) - rodRed.nwDelay) / 140;
      o = u <= 0 ? 0 : easeOut(Math.min(1, u));
      rodRed.cancel();
    }
    if (o > 0) play(red, [{ opacity: o }, { opacity: 0 }], { duration: 140, delay, fill: 'forwards' });
  };

  return {
    // turned back before the night came: nothing of it keeps running once its box is gone
    stop() { exiting = true; pax.forEach(a => a.cancel()); sync.forEach(a => a.cancel()); live.forEach(a => a.cancel()); },
    // the night's sunset wash stays up through the exit, as it does for the sundown (js/night-wait.js adds it for a take with handoff)
    handoff() { return null; },
    // where a visitor can stand: on the lead car's roof, wherever the train shows (hero px)
    perch() { const M = new DOMMatrix(getComputedStyle(run).transform); return { x: M.e + C.perchX, y: carTop + 1 }; },
    // the run is on a fixed clock, not on the night's progress: a train that speeds up and slows down with a download reads
    // as a train changing its mind. the night being ready is what moves it, through exit() (a quick night rolls it through)
    pull() {},
    async exit() {
      exiting = true;
      redOut(0);
      play(green, [{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: OUT, fill: 'forwards' });
      if (reduced) {
        // the cars and the signal fade; the line stays for the night, as in the moving take
        play(sig, [{ opacity: 1 }, { opacity: 0 }], { duration: 240, delay: 260, easing: 'linear', fill: 'forwards' });
        brg.hush(260, 240);
        await fin(play(cars, [{ opacity: 1 }, { opacity: 0 }], { duration: 240, delay: 260, easing: 'linear', fill: 'forwards' }));
        return { linger: fin(play(root, [{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: 1200, easing: 'linear', fill: 'forwards' })).then(() => root.remove()) };
      }
      // the signal may not be up yet (a very quick night): its base style is hidden, so a cancel shows nothing
      if (rod.currentTime < rod.nwDelay) rod.cancel();
      // it pulls away from exactly where it shows and at the speed it has (off screen and at cruise if the night was
      // ready before it came in, so it rolls through). the pull builds up over its first 250 ms, as a train's does,
      // then holds: it has gone a distance vs t + a F(t) leftwards, F growing as t^3 for 250 ms and then as a plain
      // push, and the push a is what clears the tail off the left edge in D (never more than 1.8 s, 1 s from a creep)
      const t = travel.currentTime - TB, held = t < 0, r = travel.playbackRate || 1;
      const x0 = held ? xA : new DOMMatrix(getComputedStyle(run).transform).e;
      const vs = held ? vC : Math.max(0, (xAt(t) - xAt(t + 20)) / 20 * r);
      run.style.transform = tx(x0);
      fx.forEach(a => a.cancel());
      const dist = x0 + len + 4, JT = 250, F = u => u < JT ? u ** 3 / (6 * JT) : (u - JT / 2) ** 2 / 2 + JT * JT / 24;
      let D = Math.min(1800, Math.max(750, 420 + .6 * dist)), a = (dist - vs * D) / F(D);
      if (a < 0) { D = dist / vs; a = 0; }
      const xe = u => x0 - vs * u - a * F(u);
      const kf = [];
      for (let i = 0; i <= 40; i++) { const q = i / 40; kf.push({ offset: q, transform: tx(xe(q * D)) }); }
      // the same animation takes the new path (a new one would show its start for a frame, the train standing still
      // for that frame): its clock is set to 0 on the frame it is set, so its next frame shows one frame in
      travel.effect.setKeyframes(kf);
      travel.effect.updateTiming({ delay: 0, duration: D, fill: 'forwards' });
      travel.playbackRate = 1; travel.currentTime = 0;
      // the slack runs out: each car takes up its coupling a beat after the one in front, the gangways stretch by a
      // pixel and settle as it gets going; the bodies knock for the run out
      const tot = D + 500;
      live.push(...C.slack([[0, !held && bunched(t) ? -1 : 0], [40, 1], [330, 0]], tot, 70), ...C.wave(knocksOf(xe, D, 0, mob ? 110 : 230), tot));
      // the rest of the bridge closes in behind the run out, from where its front passes each part (anything not yet
      // begun starts again from its first frame; what is already rising finishes as it was)
      const dep = x => { for (let u = 0; u <= D; u += 10) if (xe(u) - lead <= x) return u; return D; };
      brg.close(dep, D);
      // the post and lamp go with the departure, not with the line
      play(sig, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: Math.min(D * .5, 360), easing: 'linear', fill: 'forwards' });
      // the bare line is held for a beat: the last frame is a pure line, then the night begins around it
      await fin(play(root, [{ opacity: 1 }, { opacity: 1 }], { duration: D + 280 }));
      pax.forEach(a => a.cancel());
      // the line stays into the night until the deck has printed under it, then thins away
      return { linger: fin(play(root, [{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: 1200, easing: 'linear', fill: 'forwards' })).then(() => root.remove()) };
    },
  };
}
