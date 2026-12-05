// night · the distant rural crossing bell across the valley lake: stationary on the right bank as the train
// glides onto the viaduct, rising and fading softly on the night breeze ("kan, kon") in +50c D minor / F major.
//
// createTrain({ ac, dry, wet, noise, hz, level }) -> { tick(tr, W) -> e, level(v), off(s), reset(s), active, held }

export const TAKES = { crossing: { label: 'crossing' } };
export const TAKE = 'crossing';

// steady mechanical crossing bell cadence (0.58 s ≈ 103 BPM) swelling gently in and out on the breeze
const CADENCE = .58;
const WEIGHTS = [.16, .4, .72, .95, 1, .94, .76, .52, .3, .14];
// cast-steel dome bell modes: [ratio, amp, decay_s, oval doublet Hz, onset stagger s]
const MODES = [
  [.5, .28, .85, 0, 0],
  [1, 1, .72, 1.8, 0],
  [1.19, .62, .62, 2.3, .0005],
  [1.5, .42, .44, 0, .001],
  [2, .36, .32, 0, .0014],
  [2.76, .22, .16, 0, .0018],
];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const rnd = (a, b) => a + Math.random() * (b - a);

function hold(p, t) {
  if (p.cancelAndHoldAtTime) { p.cancelAndHoldAtTime(t); return; }
  const v = p.value; p.cancelScheduledValues(t); p.setValueAtTime(v, t);
}

function eventEnvelope(events, now) {
  let e = 0;
  for (const [a, b, w] of events) {
    if (now < a - .25 || now > b + .55) continue;
    const up = clamp((now - (a - .25)) / .25), dn = clamp((b + .55 - now) / .55);
    e = Math.max(e, w * Math.min(up, dn) ** .75);
  }
  return e;
}

export function createTrain({ ac, dry, wet, noise, hz, level = () => 1 }) {
  let P = null, lastU = 0;

  function route(src, panVal, dGain, wGain, { dryOut, wetOut, nodes }) {
    const p = ac.createStereoPanner(), d = ac.createGain(), w = ac.createGain();
    p.pan.value = clamp(panVal, -.65, .65);
    d.gain.value = dGain; w.gain.value = wGain;
    src.connect(p);
    p.connect(d); d.connect(dryOut);
    p.connect(w); w.connect(wetOut);
    nodes.push(p, d, w);
  }

  function addStrike(ctx, s, weight, alt) {
    const { now, go, nodes, events } = ctx;
    if (s < now + .015) return;
    events.push([s, s + .45, Math.min(1, weight * .75)]);
    // A5 (hz(3) ≈ 906 Hz) + 1.19x tierce (C6 ≈ 1077 Hz) lock into +50c Dm/F; subtle -9c back-stroke
    const f = hz(3) * (alt ? 2 ** (-9 / 1200) : 1);
    const vel = weight * (alt ? .93 : 1) * rnd(.95, 1.05);

    const hp = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), bg = ac.createGain();
    hp.type = 'highpass'; hp.frequency.value = 360; hp.Q.value = .6;
    lp.type = 'lowpass'; lp.frequency.value = 2850; lp.Q.value = .45;
    bg.gain.value = .092 * vel;
    bg.connect(hp); hp.connect(lp);
    route(lp, .44, .56, .64, ctx);

    // faint opposite-shore lake reflection across the valley
    const dl = ac.createDelay(1), elp = ac.createBiquadFilter();
    dl.delayTime.value = .39; elp.type = 'lowpass'; elp.frequency.value = 1250; elp.Q.value = .5;
    lp.connect(dl); dl.connect(elp);
    route(elp, -.23, .14, .12, ctx);
    nodes.push(hp, lp, bg, dl, elp);

    for (const [m, a, d, det, stag] of MODES) {
      const st = s + stag;
      const freqs = det ? [f * m - det, f * m + det] : [f * m];
      const scale = det ? a * .5 : a;
      for (const fm of freqs) {
        const o = ac.createOscillator(), og = ac.createGain();
        o.type = 'sine'; o.frequency.value = fm;
        og.gain.setValueAtTime(.0001, st);
        og.gain.linearRampToValueAtTime(scale, st + .003);
        og.gain.exponentialRampToValueAtTime(.0001, st + d);
        o.connect(og); og.connect(bg);
        go(o, st, st + d + .03);
        nodes.push(og);
      }
    }

    // delicate 18 ms steel clapper tap
    const n = ac.createBufferSource(), bp = ac.createBiquadFilter(), ng = ac.createGain();
    n.buffer = noise; bp.type = 'bandpass'; bp.frequency.value = f * 2.6; bp.Q.value = 3;
    ng.gain.setValueAtTime(.0001, s);
    ng.gain.linearRampToValueAtTime(.36, s + .002);
    ng.gain.exponentialRampToValueAtTime(.0001, s + .02);
    n.connect(bp); bp.connect(ng); ng.connect(bg);
    go(n, s, s + .035);
    nodes.push(bp, ng);
  }

  function start(tr) {
    const now = ac.currentTime, lvl = level();
    const at = now - clamp(tr.u) * tr.cross, srcs = [], events = [];
    const dryOut = ac.createGain(), wetOut = ac.createGain(), nodes = [dryOut, wetOut];
    dryOut.gain.value = wetOut.gain.value = lvl;
    dryOut.connect(dry); wetOut.connect(wet);
    const go = (s, a, b) => {
      const ts = Math.max(now, a), te = Math.max(ts + .02, b) + .05;
      srcs.push(s);
      if (s.buffer) s.start(ts, Math.random() * 1.2); else s.start(ts);
      s.stop(te);
      return s;
    };
    const tVis = at + tr.cross * .035;
    const ctx = { now, dryOut, wetOut, srcs, nodes, events, go };
    WEIGHTS.forEach((w, i) => addStrike(ctx, tVis + i * CADENCE, w, i % 2 === 1));
    const end = Math.max(now + 1.5, tVis + WEIGHTS.length * CADENCE + 2.8);
    const p = { at, cross: tr.cross, end, dryOut, wetOut, srcs, nodes, events, dead: false, done: false };
    P = p;
    p.timer = setTimeout(() => free(p), (end - now + 1) * 1000);
  }

  function free(p) {
    clearTimeout(p.timer);
    for (const s of p.srcs) { try { s.stop(); } catch {} try { s.disconnect(); } catch {} }
    for (const n of p.nodes) { try { n.disconnect(); } catch {} }
  }

  return {
    tick(tr) {
      if (P && !P.done && tr.u < lastU - .005) this.reset(.16);
      lastU = tr.u;
      if (!P && tr.on && tr.u < .86) start(tr);
      if (!P || P.dead || P.done) return 0;
      const now = ac.currentTime;
      if (Math.abs((now - P.at) / P.cross - tr.u) * P.cross > .65) { this.reset(.16); return 0; }
      if (now > P.end) { P.done = true; return 0; }
      return eventEnvelope(P.events, now);
    },
    level(v) {
      if (!P || P.dead) return;
      const t = ac.currentTime;
      for (const b of [P.dryOut, P.wetOut]) b.gain.setTargetAtTime(v, t, .1);
    },
    off(s = .35) {
      if (!P) return;
      const p = P, t = ac.currentTime;
      if (!p.dead) {
        p.dead = true;
        for (const b of [p.dryOut, p.wetOut]) { hold(b.gain, t); b.gain.linearRampToValueAtTime(0, t + s); }
        clearTimeout(p.timer); p.timer = setTimeout(() => free(p), (s + .2) * 1000);
      }
    },
    reset(s = .2) { if (P && !P.dead) this.off(s); P = null; },
    get active() { return !!P && !P.dead && !P.done; },
    get held() { return !!P; },
  };
}
