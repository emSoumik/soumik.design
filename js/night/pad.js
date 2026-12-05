// night · the music, synthesized: a wide-stereo nocturnal score in the track's own tuning (+50c, D minor / F major /
// Bb Lydian), so every planted chime lands inside it and switching between the licensed track and the pad keeps the
// same warmth, width and loudness. Six extended voicings (Dm9, Bbmaj9, Fmaj9, Am11, Gm9, Csus9) drift on long S-curve
// crossfades: a centered sub foundation, stereo voices through dual out-of-phase breathing lowpass filters with subtle
// tape-wow pitch drift, and sparse felt-piano droplets echoing softly in the valley room.
//
// createPad(ac, dest, hz, verb, noise) -> { play(fade), stop(ms), playing(), duck(k), level(v), node }

// semitone offsets from D5 (hz(0)), giving full Dm9 / Bbmaj9 / Fmaj9 extensions at the night's +50c tuning
const CHORDS = [
  { sub: -36, voices: [-24, -17, -10, -9, -2], notes: [-5, -2, 0, 2, 3, 7] },    // Dm9:    D2 · D3 A3 E4 F4 C5
  { sub: -28, voices: [-21, -14, -12, -5, -2], notes: [-5, -2, 0, 3, 5, 7] },    // Bbmaj9: Bb2 · F3 C4 D4 A4 C5
  { sub: -33, voices: [-21, -19, -17, -14, -10], notes: [-5, -2, 2, 3, 5, 7] },  // Fmaj9:  F2 · F3 G3 A3 C4 E4
  { sub: -29, voices: [-22, -19, -14, -12, -5], notes: [-5, -2, 0, 2, 3, 7] },   // Am11:   A2 · E3 G3 C4 D4 A4
  { sub: -31, voices: [-24, -21, -16, -12, -5], notes: [-5, -2, 0, 3, 5, 7] },   // Gm9:    G2 · D3 F3 Bb3 D4 A4
  { sub: -36, voices: [-26, -19, -12, -9, -5], notes: [-5, -2, 0, 3, 5, 7] },    // C13sus: D2/C3 · C3 G3 D4 F4 A4
];
// gentle Markov transitions so the harmony wanders naturally instead of looping 1-2-3-4
const NEXT = [[1, 2, 3], [2, 0, 4], [0, 3, 4], [1, 4, 2], [5, 0, 2], [0, 2, 1]];

const rnd = (a, b) => a + Math.random() * (b - a);

function hold(p, t) {
  if (p.cancelAndHoldAtTime) { p.cancelAndHoldAtTime(t); return; }
  const v = p.value; p.cancelScheduledValues(t); p.setValueAtTime(v, t);
}
function sRamp(p, t0, v0, v1, dur) {
  p.setValueAtTime(v0, t0);
  for (let i = 1; i <= 6; i++) {
    const u = i / 6, s = u * u * (3 - 2 * u);
    p.linearRampToValueAtTime(v0 + (v1 - v0) * s, t0 + dur * u);
  }
}

export function createPad(ac, dest, hz, verb = null, noise = null) {
  const fOf = st => hz(0) * 2 ** (st / 12);
  const out = ac.createGain(), subLp = ac.createBiquadFilter(), topLp = ac.createBiquadFilter();
  const lpL = ac.createBiquadFilter(), lpR = ac.createBiquadFilter();
  const panL = ac.createStereoPanner(), panR = ac.createStereoPanner();
  out.gain.value = 0; out.connect(dest);
  if (verb) { const send = ac.createGain(); send.gain.value = .52; out.connect(send); send.connect(verb); }

  // centered warm sub path (< 180 Hz) + dual out-of-phase stereo lowpass filters that drift like mist
  subLp.type = 'lowpass'; subLp.frequency.value = 180; subLp.Q.value = .5; subLp.connect(out);
  topLp.type = 'lowpass'; topLp.frequency.value = 2600; topLp.Q.value = .4; topLp.connect(out);
  lpL.type = 'lowpass'; lpL.frequency.value = 1180; lpL.Q.value = .58; panL.pan.value = -.62;
  lpR.type = 'lowpass'; lpR.frequency.value = 1240; lpR.Q.value = .58; panR.pan.value = .62;
  lpL.connect(panL); panL.connect(topLp);
  lpR.connect(panR); panR.connect(topLp);

  // slow stereo filter breathing + subtle analog tape-wow pitch drift (±3.4 cents)
  const lfoL = ac.createGain(), lfoR = ac.createGain(), wowA = ac.createGain(), wowB = ac.createGain(), mods = [];
  lfoL.connect(lpL.frequency); lfoR.connect(lpR.frequency);
  for (const [freq, gain, g] of [[.039, 280, lfoL], [.053, 260, lfoR], [.16, 3.6, wowA], [.23, 3.0, wowB]]) {
    const o = ac.createOscillator();
    o.type = 'sine'; o.frequency.value = freq; g.gain.value = gain;
    o.connect(g); o.start();
    mods.push(o, g);
  }

  let on = false, timer = 0, bellT = 0, chord = 0, group = null, duck = 1, lvl = 1, lastNote = -99;

  function chordOn(idx, fade) {
    const C = CHORDS[idx], t = ac.currentTime, vs = [];
    // centered sub-bass anchor: pure sine + gentle octave warmth, calibrated sopad matches ambient.m4a (-31.3 LUFS)
    {
      const f = fOf(C.sub), g = ac.createGain(), s1 = ac.createOscillator(), s2 = ac.createOscillator(), g2 = ac.createGain();
      sRamp(g.gain, t, 0, .0135, fade * .85);
      s1.type = 'sine'; s1.frequency.value = f;
      s2.type = 'triangle'; s2.frequency.value = f * 2; g2.gain.value = .16;
      s1.connect(g); s2.connect(g2); g2.connect(g); g.connect(subLp);
      s1.start(t); s2.start(t);
      vs.push({ g, os: [s1, s2], aux: [g2] });
    }
    // stereo ensemble voices: staggered on slow organic transitions, near-instant on quick mixer A/B switches
    const stag = fade <= 1.2 ? .035 : .55;
    C.voices.forEach((st, k) => {
      const f = fOf(st), at = t + k * (fade <= 1.2 ? stag : rnd(.35, .8)), gL = ac.createGain(), gR = ac.createGain();
      const peak = .0235 * (.9 ** k), lean = (k % 2 ? 1 : -1) * (.2 + k * .04);
      sRamp(gL.gain, at, 0, peak * (1 - lean * .4), fade);
      sRamp(gR.gain, at, 0, peak * (1 + lean * .4), fade);
      gL.connect(lpL); gR.connect(lpR);

      const o1 = ac.createOscillator(), o2 = ac.createOscillator(), o3 = ac.createOscillator();
      const sL = ac.createOscillator(), sR = ac.createOscillator();
      const g1 = ac.createGain(), g2 = ac.createGain(), gSL = ac.createGain(), gSR = ac.createGain(), og3 = ac.createGain();
      o1.type = 'triangle'; o1.frequency.value = f; o1.detune.value = -9; g1.gain.value = .65; wowA.connect(o1.detune);
      sL.type = 'sawtooth'; sL.frequency.value = f; sL.detune.value = -9; gSL.gain.value = .42; wowA.connect(sL.detune);
      o2.type = 'triangle'; o2.frequency.value = f; o2.detune.value = 9; g2.gain.value = .55; wowB.connect(o2.detune);
      sR.type = 'sawtooth'; sR.frequency.value = f; sR.detune.value = 9; gSR.gain.value = .48; wowB.connect(sR.detune);
      o3.type = 'sine'; o3.frequency.value = f; og3.gain.value = .34;

      o1.connect(g1); g1.connect(gL); sL.connect(gSL); gSL.connect(gL);
      o2.connect(g2); g2.connect(gR); sR.connect(gSR); gSR.connect(gR);
      o3.connect(og3); og3.connect(gL); og3.connect(gR);
      for (const o of [o1, o2, o3, sL, sR]) o.start(at);
      vs.push({ gL, gR, os: [o1, o2, o3, sL, sR], aux: [g1, g2, gSL, gSR, og3] });
    });
    return vs;
  }

  function chordOff(vs, ms) {
    if (!vs?.length) return;
    const t = ac.currentTime, s = ms / 1000;
    for (const v of vs) {
      for (const g of [v.g, v.gL, v.gR]) if (g) { hold(g.gain, t); sRamp(g.gain, t, g.gain.value, 0, s); }
      v.os.forEach(o => { try { o.stop(t + s + .08); } catch {} });
    }
    setTimeout(() => {
      for (const v of vs) {
        for (const n of [v.g, v.gL, v.gR, ...(v.aux || []), ...v.os]) { try { n?.disconnect(); } catch {} }
      }
    }, ms + 260);
  }

  // a soft felt-piano droplet in the valley room: wool-felt breath + warm unison strings + quick 2nd partial
  function feltNote(st, when = 0, vel = 1) {
    const t = ac.currentTime + when, f = fOf(st), dur = 3.4;
    const g = ac.createGain(), lp = ac.createBiquadFilter(), pan = ac.createStereoPanner();
    lp.type = 'lowpass'; lp.Q.value = .45;
    lp.frequency.setValueAtTime(1650, t); lp.frequency.exponentialRampToValueAtTime(520, t + dur * .75);
    g.gain.setValueAtTime(.0001, t);
    g.gain.linearRampToValueAtTime(.018 * vel, t + .016);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    pan.pan.value = rnd(-.34, .34);
    lp.connect(g); g.connect(pan); pan.connect(out);
    let wSend = null;
    if (verb) { wSend = ac.createGain(); wSend.gain.value = 1.25 * duck * lvl; pan.connect(wSend); wSend.connect(verb); }

    const own = [g, lp, pan, wSend];
    for (const [m, det, k, dd] of [[1, -2.2, .52, dur], [1, 2.2, .52, dur], [2, 0, .18, .55], [3, 0, .05, .2]]) {
      const o = ac.createOscillator(), og = ac.createGain();
      o.type = 'sine'; o.frequency.value = f * m * 2 ** (det / 1200);
      og.gain.setValueAtTime(k, t); og.gain.exponentialRampToValueAtTime(.0005, t + dd);
      o.connect(og); og.connect(lp); own.push(og);
      o.start(t); o.stop(t + dd + .06);
      o.onended = () => { try { o.disconnect(); } catch {} };
    }
    if (noise) {
      const n = ac.createBufferSource(), bp = ac.createBiquadFilter(), ng = ac.createGain();
      n.buffer = noise; bp.type = 'bandpass'; bp.frequency.value = 780; bp.Q.value = 1.4;
      ng.gain.setValueAtTime(.0001, t); ng.gain.linearRampToValueAtTime(.035, t + .004); ng.gain.exponentialRampToValueAtTime(.0001, t + .024);
      n.connect(bp); bp.connect(ng); ng.connect(lp); own.push(bp, ng);
      n.start(t, Math.random() * .8); n.stop(t + .035);
      n.onended = () => { try { n.disconnect(); } catch {} };
    }
    setTimeout(() => own.forEach(n => { try { n?.disconnect(); } catch {} }), (when + dur + .4) * 1000);
  }

  function nocturne() {
    if (!on) return;
    if (ac.state !== 'running') { bellT = setTimeout(nocturne, 4000); return; }
    const pool = CHORDS[chord].notes.filter(n => n !== lastNote);
    const a = pool[Math.random() * pool.length | 0];
    lastNote = a;
    feltNote(a, 0, rnd(.85, 1.08));
    // now and then a quiet answering note a beat and a half later
    if (Math.random() < .36) {
      const rest = pool.filter(n => n !== a && Math.abs(n - a) <= 7);
      if (rest.length) feltNote(rest[Math.random() * rest.length | 0], rnd(1.05, 1.65), rnd(.6, .78));
    }
    bellT = setTimeout(nocturne, rnd(8500, 15500));
  }

  function next() {
    if (!on) return;
    if (ac.state !== 'running') { timer = setTimeout(next, 4000); return; }
    const old = group, choices = NEXT[chord];
    chord = choices[Math.random() * choices.length | 0];
    group = chordOn(chord, 7.5);
    chordOff(old, 8500);
    timer = setTimeout(next, rnd(12500, 17000));
  }

  const gain = () => duck * lvl;
  return {
    play(fade = 8) {
      if (on) return;
      on = true; chord = 0;
      const t = ac.currentTime;
      hold(out.gain, t); sRamp(out.gain, t, out.gain.value, gain(), fade);
      group = chordOn(chord, fade * .85);
      timer = setTimeout(next, rnd(12500, 16500));
      bellT = setTimeout(nocturne, rnd(4800, 8200));
    },
    stop(ms = 2400) {
      if (!on) return;
      on = false; clearTimeout(timer); clearTimeout(bellT);
      const t = ac.currentTime;
      hold(out.gain, t); out.gain.linearRampToValueAtTime(0, t + ms / 1000);
      chordOff(group, ms); group = null;
    },
    playing: () => on,
    duck(k) { duck = k; if (on) out.gain.setTargetAtTime(gain(), ac.currentTime, .5); },
    level(v) { lvl = v; if (on) out.gain.setTargetAtTime(gain(), ac.currentTime, .3); },
    // clean up persistent LFOs when sound.stop() tears down the night graph
    destroy() {
      this.stop(200);
      setTimeout(() => { for (const n of [...mods, lpL, lpR, panL, panR, subLp, topLp, out]) { try { n.stop?.(); } catch {} try { n.disconnect(); } catch {} } }, 300);
    },
    node: out,
  };
}
