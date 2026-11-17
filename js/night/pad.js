// night · the music, synthesized: a slow pad under the night, nothing to download. four soft chords from the chimes'
// own scale (D minor pentatonic on the track's tuning, so every chime lands in it), each held 11–15 s and crossfaded
// into the next; every voice is two slightly detuned oscillators through a dark lowpass that breathes on a slow lfo.
// now and then one high note of the chord, like a far bell. it lives in sound.js's graph, so the train can dip it.
// createPad(ac, dest, hz) -> { play(fade), stop(ms), playing(), duck(k) }
const CHORDS = [
  [-10, -7, -4, -2],   // D3 A3 F4 A4: d minor, open
  [-9, -6, -5, -2],    // F3 C4 D4 A4: f with a sixth
  [-11, -8, -5, -3],   // C3 G3 D4 G4: c, suspended
  [-8, -6, -5, -4],    // G3 C4 D4 F4: g, suspended
];
const rnd = (a, b) => a + Math.random() * (b - a);

export function createPad(ac, dest, hz) {
  // out: the pad's level (duck() moves it); lp: one dark filter for every voice, breathing slowly
  const out = ac.createGain(), lp = ac.createBiquadFilter(), lfo = ac.createOscillator(), depth = ac.createGain();
  out.gain.value = 0; out.connect(dest);
  lp.type = 'lowpass'; lp.frequency.value = 620; lp.Q.value = .5; lp.connect(out);
  lfo.frequency.value = .045; depth.gain.value = 170; lfo.connect(depth); depth.connect(lp.frequency); lfo.start();
  let on = false, timer = 0, chord = 0, voices = [], bellT = 0, duck = 1, lvl = 1;

  // one chord: a pair of oscillators per note, each note fading in on its own beat so the change is a drift, not a cut
  function chordOn(i, fade) {
    const t = ac.currentTime, vs = [];
    CHORDS[i].forEach((d, k) => {
      const f = hz(d), g = ac.createGain(), at = t + k * rnd(.3, .9);
      // the low notes carry, the top ones sit back
      const peak = .013 * (k ? .72 ** k : 1);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + fade);
      g.connect(lp);
      const os = [['sine', -6], ['triangle', 7]].map(([type, c]) => {
        const o = ac.createOscillator(); o.type = type; o.frequency.value = f * 2 ** (c / 1200);
        const og = ac.createGain(); og.gain.value = type === 'sine' ? 1 : .35;
        o.connect(og); og.connect(g); o.start(at);
        return [o, og];
      });
      vs.push({ g, os });
    });
    return vs;
  }
  function chordOff(vs, ms) {
    const t = ac.currentTime, s = ms / 1000;
    for (const v of vs) {
      v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + s);
      v.os.forEach(([o]) => { try { o.stop(t + s + .05); } catch {} });
    }
    setTimeout(() => vs.forEach(v => { v.g.disconnect(); v.os.forEach(([o, og]) => { o.disconnect(); og.disconnect(); }); }), ms + 200);
  }
  // a far bell: one high note of the chord, soft, into the room with the chimes
  function bell() {
    if (!on) return;
    // away (the context suspended): wait it out instead of queueing notes that would all ring at once on return
    if (ac.state !== 'running') { bellT = setTimeout(bell, 4000); return; }
    const d = CHORDS[chord][Math.random() * 4 | 0] + 10, t = ac.currentTime, g = ac.createGain(), o = ac.createOscillator();
    o.frequency.value = hz(d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.006, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + 2.6);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 2.7);
    o.onended = () => { o.disconnect(); g.disconnect(); };
    bellT = setTimeout(bell, rnd(7000, 16000));
  }
  function next() {
    if (!on) return;
    if (ac.state !== 'running') { timer = setTimeout(next, 4000); return; }
    const old = voices;
    chord = (chord + 1 + (Math.random() < .3 ? 1 : 0)) % CHORDS.length;
    voices = chordOn(chord, 5);
    chordOff(old, 7000);
    timer = setTimeout(next, rnd(11000, 15000));
  }
  const level = () => duck * lvl;
  return {
    play(fade = 8) {
      if (on) return;
      on = true; chord = 0;
      const t = ac.currentTime;
      out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(level(), t + fade);
      voices = chordOn(chord, fade * .8);
      timer = setTimeout(next, rnd(11000, 15000));
      bellT = setTimeout(bell, rnd(5000, 9000));
    },
    stop(ms = 2400) {
      if (!on) return;
      on = false; clearTimeout(timer); clearTimeout(bellT);
      const t = ac.currentTime;
      out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + ms / 1000);
      chordOff(voices, ms); voices = [];
    },
    playing: () => on,
    // k: 0..1 of its level, eased (the train passing); v: the mix's own level for it
    duck(k) { duck = k; if (on) out.gain.setTargetAtTime(level(), ac.currentTime, .5); },
    level(v) { lvl = v; if (on) out.gain.setTargetAtTime(level(), ac.currentTime, .3); },
    node: out,
  };
}
