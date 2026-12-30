// night · the sound. Nature first, in short, intentional events across depth planes: evening birds far in the trees;
// from dusk a few field crickets in the grass answering one another; frogs across the lake; now and then a far tawny
// owl, a silky gust through the blades, calm water lapping the shore, the distant train over the viaduct (train.js),
// and a soft grass whisper where a hand brushes the meadow. Nothing drones except the music from blue hour: the
// licensed ambient track (music.js) by default, with the nocturnal synth score (pad.js) as error fallback / dev toggle,
// both routed through one music bus so they share the valley's air, loudness and meters.
//
// KEY: F major / D minor tuned +50 cents sharp of A440 (A4 = 452.9 Hz), matching the licensed track's harmonics.
// Chimes walk D minor pentatonic (D F G A C) on that tuning, scaled by 1/sqrt(n) under polyphonic load so clearing or
// scattering never piles up.
import { feel, impulse } from '../feel.js';
import { clamp } from './core.js';
import { cricket, bird } from './kit.js';
import { createMusic } from './music.js';
import { createPad } from './pad.js';
import { createTrain, TAKE, TAKES } from './train.js';

const NAT = 1.35, CHIME = .62;
// the least gap between two chimes of a kind (ms), so quick tapping never stacks into noise
const GAP = { tap: 70, seeds: 170, land: 130, break: 500, full: 1600, glow: 400 };
export const MIX = { music: 1, nature: 1, train: 1 };

const PENTA = [0, 3, 5, 7, 10], DETUNE = 2 ** (50 / 1200);
const hz = d => 440 * DETUNE * 2 ** ((74 + PENTA[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5) - 69) / 12);
const rnd = (a, b) => a + Math.random() * (b - a);
const cents = c => 2 ** (c / 1200);

function hold(p, t) {
  if (p.cancelAndHoldAtTime) { p.cancelAndHoldAtTime(t); return; }
  const v = p.value; p.cancelScheduledValues(t); p.setValueAtTime(v, t);
}

export function createSound({ music: wantMusic = true } = {}) {
  const mus = createMusic();
  const P = (import.meta.env.DEV || import.meta.env.PUBLIC_PREVIEW) ? new URLSearchParams(location.search) : null, q = P?.get('music');
  // data saver: the synthesized pad, not an 800 kb track
  let src = q === 'synth' || navigator.connection?.saveData ? 'synth' : 'track';
  let take = TAKES[P?.get('train')] ? P.get('train') : TAKE;
  let ac = null, ownAc = false, built = false, alive = false, dir = false, pending = false;
  let master = null, out = null, scrollGain = null, musicBus = null, chimeBus = null, verb = null, graphNodes = [];
  let natDry = null, natWet = null, trDry = null, trWet = null, natMeter = null, nat = null, pad = null, noise = null, unmute = null, unaway = null;
  let musicWanted = wantMusic && q !== 'off', nextFade = 9.5, nextOffset = 0, lastRustle = 0, lastBuzz = 0;
  let scrollTarget = 1, scrollZeroT = 0;
  let nextBird = 0, nextFrog = 0, nextOwl = 0, nextWind = 0, nextLap = 0, nightAt = 0, fullNightAt = 0, preloaded = false, prevT = 0, dusked = false;
  let crickets = [], train = null, trainDog = 0, trainHeard = false, chimeLvl = 1;
  const lastChime = {}, notes = [], recent = [], lastGuest = { flutter: 0, dart: 0, land: 0 };
  const lv = { bird: 0, cricket: 0, frog: 0, rustle: 0, owl: 0, wind: 0, water: 0, train: 0 };

  function wake() {
    if (ac) return ac;
    if (feel.context) { ownAc = false; return (ac = feel.context); }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ownAc = true;
    return (ac = new AC());
  }

  function ensure() {
    if (built) return ac;
    if (!wake()) return null;
    built = true;
    // gentle top shelf for small speakers + true-peak safety ceiling (minimal static boost, no startup gain pump)
    const shelf = ac.createBiquadFilter(), lim = ac.createDynamicsCompressor();
    shelf.type = 'highshelf'; shelf.frequency.value = 7500; shelf.gain.value = -1.5;
    lim.threshold.value = -2.5; lim.knee.value = 1.5; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .15;
    master = ac.createGain(); master.gain.value = feel.muted ? 0 : 1;
    out = ac.createGain(); out.gain.value = 1;
    scrollGain = ac.createGain(); scrollGain.gain.value = scrollTarget;
    out.connect(scrollGain); scrollGain.connect(shelf); shelf.connect(lim); lim.connect(master); master.connect(ac.destination);

    // the valley room: outdoor hall + soft distant ridge echo (shorter IR on mobile keeps scroll audio glitch-free)
    const mobile = matchMedia('(pointer: coarse)').matches;
    const conv = ac.createConvolver(), ret = ac.createGain();
    conv.buffer = impulse(ac, { secs: mobile ? 1.4 : 2.9, pre: .03, decay: mobile ? 4.4 : 5, bright: .42, dark: .035, early: 10 });
    ret.gain.value = .85;
    verb = ac.createGain(); verb.gain.value = 1;
    verb.connect(conv); conv.connect(ret); ret.connect(out);

    const dl = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter(), er = ac.createGain();
    dl.delayTime.value = .43; fb.gain.value = .17; lp.type = 'lowpass'; lp.frequency.value = 1250; er.gain.value = .12;
    verb.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(er); er.connect(out);

    // unified music bus: both the licensed track and synth pad live here, sending a whisper into the valley air
    musicBus = ac.createGain(); musicBus.gain.value = 1; musicBus.connect(out);
    const mVerb = ac.createGain(); mVerb.gain.value = .12; musicBus.connect(mVerb); mVerb.connect(verb);

    chimeBus = ac.createGain(); chimeBus.gain.value = CHIME; chimeBus.connect(out);

    // nature & isolated train buses (train stays clear of starter-flower duck() envelopes) + shared meter tap
    natDry = ac.createGain(); natWet = ac.createGain();
    trDry = ac.createGain(); trWet = ac.createGain(); natMeter = ac.createGain();
    const natWetTap = ac.createGain(); natWetTap.gain.value = .38;
    natDry.gain.value = natWet.gain.value = trDry.gain.value = trWet.gain.value = NAT * MIX.nature;
    natDry.connect(out); natDry.connect(natMeter);
    trDry.connect(out); trDry.connect(natMeter);
    natWet.connect(verb); natWet.connect(natWetTap);
    trWet.connect(verb); trWet.connect(natWetTap);
    natWetTap.connect(natMeter);
    nat = { ac, dry: natDry, wet: natWet };
    graphNodes = [shelf, lim, master, out, scrollGain, conv, ret, verb, dl, fb, lp, er, musicBus, mVerb, chimeBus, natDry, natWet, trDry, trWet, natMeter, natWetTap];

    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    mus.attach(ac, musicBus); mus.level(MIX.music);
    pad = createPad(ac, musicBus, hz, verb, noise); pad.level(MIX.music);
    train = createTrain({ ac, dry: trDry, wet: trWet, noise, hz, level: () => MIX.train });

    unmute ||= feel.onMute(m => { if (master && ac) master.gain.setTargetAtTime(m ? 0 : 1, ac.currentTime, .12); });
    unaway ||= feel.onAway(v => { if (ac && ownAc) (v ? ac.suspend() : ac.resume()).catch(() => {}); });
    if (feel.away && ownAc) ac.suspend().catch(() => {});
    return ac;
  }

  const live = () => {
    if (feel.muted || feel.away || !ensure()) return null;
    if (ac.state === 'suspended') ac.resume();
    return ac;
  };

  // polyphonic density scaling (1/sqrt(n) over 320 ms) + 12/s cap, so waves of chimes stay smooth
  function allow(count = true) {
    const t = performance.now();
    while (notes.length && t - notes[0] > 1000) notes.shift();
    while (recent.length && t - recent[0] > 320) recent.shift();
    if (notes.length >= 12) return false;
    notes.push(t);
    if (count) recent.push(t);
    chimeLvl = 1 / Math.sqrt(Math.max(1, recent.length));
    return true;
  }

  const pan = x => { const p = ac.createStereoPanner(); p.pan.value = clamp((x - .5) * 1.45, -.82, .82); return p; };
  const later = (s, nodes) => setTimeout(() => nodes.forEach(n => { try { n?.disconnect(); } catch {} }), s * 1000);
  const ends = o => { o.onended = () => { try { o.disconnect(); } catch {} }; return o; };

  function place(head, x, wet, n, dryK = 1) {
    const p = pan(x), dry = n ? natDry : chimeBus, room = n ? natWet : verb;
    const w = ac.createGain(), wScale = n ? 1 : CHIME;
    head.connect(p);
    let d = null;
    if (dryK === 1) p.connect(dry);
    else { d = ac.createGain(); d.gain.value = dryK; p.connect(d); d.connect(dry); }
    w.gain.value = wet * wScale; p.connect(w); w.connect(room);
    return d ? [p, d, w] : [p, w];
  }

  // a foreground chime gently tucks nature for a moment (held cleanly so overlapping chimes never jump)
  function duck() {
    const t = ac.currentTime, n = NAT * MIX.nature;
    for (const b of [natDry, natWet]) {
      hold(b.gain, t);
      b.gain.setTargetAtTime(.68 * n, t, .045);
      b.gain.setTargetAtTime(n, t + .32, .48);
    }
  }

  function tone(d, { type = 'sine', dur = .6, gain = .05, when = 0, bend = 0, x = .5, wet = .6, part = 0, lp = 0, n = false } = {}) {
    const t = ac.currentTime + when, g = ac.createGain(), f = hz(d), pk = Math.max(.0002, gain * (n ? 1 : chimeLvl));
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(pk, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    let head = g;
    const own = [g];
    if (lp) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = lp; l.connect(g); head = l; own.push(l); }
    own.push(...place(g, x, wet, n));
    for (const [m, k, dd] of part ? [[1, 1, dur], [part, .2, dur * .42]] : [[1, 1, dur]]) {
      const o = ac.createOscillator(), og = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f * m, t);
      if (bend) o.frequency.exponentialRampToValueAtTime(f * m * 2 ** (bend / 12), t + dur);
      og.gain.setValueAtTime(k, t); og.gain.exponentialRampToValueAtTime(.0008, t + dd);
      o.connect(og); og.connect(head); o.start(t); o.stop(t + dur + .05);
      o.onended = () => { try { o.disconnect(); og.disconnect(); } catch {} };
    }
    later(when + dur + .35, own);
  }

  // stereo blooming swell: two detuned carriers spread gently around x, with a warm fifth and exponential tails
  function swell(d, { gain = .06, x = .5, when = 0, attack = .07, dur = 2.6, from = 540, to = 2850, sweep = .42, fifth = .28, trem = 0, wet = .9, bend = 0, rev = false, n = false, spread = .12 } = {}) {
    const t = ac.currentTime + when, f = hz(d), g = ac.createGain(), lp = ac.createBiquadFilter(), own = [g, lp];
    const pk = Math.max(.0002, gain * (n ? 1 : chimeLvl));
    lp.type = 'lowpass'; lp.Q.value = .48;
    lp.frequency.setValueAtTime(from, t); lp.frequency.exponentialRampToValueAtTime(to, t + (rev ? dur * .88 : sweep));
    if (rev) {
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(pk, t + dur * .72);
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    } else {
      g.gain.setValueAtTime(.0001, t);
      g.gain.linearRampToValueAtTime(pk, t + attack);
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    }
    let head = g;
    if (trem) {
      const tg = ac.createGain(), lg = ac.createGain(), lfo = ends(ac.createOscillator());
      tg.gain.value = 1 - trem; lg.gain.value = trem; lfo.frequency.value = rnd(3.4, 4.6);
      lfo.connect(lg); lg.connect(tg.gain); tg.connect(g); head = tg; own.push(tg, lg);
      lfo.start(t); lfo.stop(t + dur + .05);
    }
    lp.connect(head);
    own.push(...place(g, x, wet, n));
    for (const [m, c, k, dx] of [[1, -6, .48, -spread], [1, 6, .48, spread], [1.5, 0, fifth, 0]]) {
      if (!k) continue;
      const o = ends(ac.createOscillator()), og = ac.createGain(), vp = ac.createStereoPanner(), fm = f * m * cents(c);
      o.type = 'sine'; o.frequency.setValueAtTime(fm, t);
      if (bend) o.frequency.exponentialRampToValueAtTime(fm * 2 ** (bend / 12), t + dur);
      og.gain.value = k; vp.pan.value = clamp(dx, -.6, .6);
      o.connect(og); og.connect(vp); vp.connect(lp); own.push(og, vp);
      o.start(t); o.stop(t + dur + .05);
    }
    later(when + dur + .45, own);
  }

  function pulse(d, { gain = .042, when = 0, x = .5, wet = .35 } = {}) {
    const t = ac.currentTime + when, f = hz(d), g = ac.createGain(), lp = ac.createBiquadFilter(), tg = ac.createGain();
    const pk = Math.max(.0002, gain * chimeLvl);
    lp.type = 'lowpass'; lp.frequency.value = 680; lp.connect(g);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(pk, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + .24);
    const own = [g, lp, tg, ...place(g, x, wet)];
    const o = ends(ac.createOscillator()), o2 = ends(ac.createOscillator());
    o.type = 'sine'; o.frequency.setValueAtTime(f * 1.24, t); o.frequency.exponentialRampToValueAtTime(f, t + .055);
    o2.type = 'triangle'; o2.frequency.setValueAtTime(f, t); tg.gain.value = .26;
    o.connect(lp); o2.connect(tg); tg.connect(lp);
    for (const v of [o, o2]) { v.start(t); v.stop(t + .27); }
    later(when + .5, own);
  }

  // filtered noise with smooth rise and exponential decay (never linear-to-zero)
  function airy(ms, { gain = .018, from = 1400, to = 1400, q = .8, x = .5, x1 = null, type = 'bandpass', rise = .32, when = 0, wet = .9, n = false, dryK = 1 } = {}) {
    const t = ac.currentTime + when, d = ms / 1000, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    const pk = Math.max(.00015, gain * (n ? 1 : chimeLvl));
    s.buffer = noise; s.loop = true;
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(.0001, t);
    g.gain.linearRampToValueAtTime(pk, t + d * rise);
    g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(f); f.connect(g);
    const placed = place(g, x, wet, n, dryK), p = placed[0];
    if (x1 != null) { p.pan.setValueAtTime(p.pan.value, t); p.pan.linearRampToValueAtTime(clamp((x1 - .5) * 1.45, -.82, .82), t + d); }
    s.start(t, Math.random() * 1.5); s.stop(t + d + .05);
    s.onended = () => { try { s.disconnect(); f.disconnect(); g.disconnect(); placed.forEach(nd => nd.disconnect()); } catch {} };
    return f;
  }

  // a great falling star (far.js calls this as it starts to brighten): silent while it hangs, a long soft breath
  // falling in pitch as it runs, panned the way it travels, and one small high bell as it goes out
  function star(x, hang = .9, dur = 3.4) {
    const x1 = clamp(x - .3);
    airy(dur * 1000, { gain: .0036, from: 3400, to: 800, q: .9, x, x1, rise: .34, wet: 1, when: hang });
    tone(10, { gain: .0046, dur: 1.8, x: x1, wet: 1.1, when: hang + dur - .5, lp: 5200 });
  }

  // sunset on the left ridge: a wide Dm(add11) afterglow chord handing off into blue hour
  function duskSwell() {
    swell(-10, { gain: .02, attack: 1.5, dur: 4.8, from: 260, to: 850, sweep: 2, fifth: .5, wet: 1, x: .34, spread: .18 });
    swell(-5, { gain: .024, attack: 1.6, dur: 4.8, from: 380, to: 1350, sweep: 2, fifth: .4, trem: .04, wet: 1, when: .2, x: .48, spread: .2 });
    swell(-3, { gain: .013, attack: 1.8, dur: 4.5, from: 420, to: 1450, sweep: 2.1, fifth: 0, wet: 1.1, when: .45, x: .64, spread: .16 });
  }

  // distant frogs across the lake: throat-sac pulse train (~25 Hz) through dual vocal-sac formants, wet-led on the water
  function croak(when, f, x, gain, len) {
    const t = ac.currentTime + when, o = ends(ac.createOscillator()), lfo = ends(ac.createOscillator());
    const lg = ac.createGain(), am = ac.createGain(), bp1 = ac.createBiquadFilter(), bp2 = ac.createBiquadFilter();
    const lp = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .96, t); o.frequency.exponentialRampToValueAtTime(f * 1.07, t + len * .7);
    lfo.type = 'sine'; lfo.frequency.value = rnd(23, 29); lg.gain.value = .48; am.gain.value = .52;
    lfo.connect(lg); lg.connect(am.gain);
    bp1.type = 'bandpass'; bp1.frequency.value = f * 2.6; bp1.Q.value = 2.2;
    bp2.type = 'bandpass'; bp2.frequency.value = 980; bp2.Q.value = 1.8;
    lp.type = 'lowpass'; lp.frequency.value = 1380;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(gain, t + .018); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(am); am.connect(bp1); am.connect(bp2); bp1.connect(lp); bp2.connect(lp); lp.connect(g);
    for (const v of [o, lfo]) { v.start(t); v.stop(t + len + .05); }
    later(when + len + .45, [lg, am, bp1, bp2, lp, g, ...place(g, x, .95, true, .38)]);
  }
  function frogs(mobile) {
    const a = { f: rnd(190, 255), x: mobile ? rnd(.45, .8) : rnd(.58, .86) };
    const b = { f: rnd(250, 315), x: mobile ? rnd(.3, .65) : rnd(.46, .74) };
    const n = 2 + (Math.random() < .5 ? 1 : 0);
    for (let i = 0; i < n; i++) croak(i * rnd(.21, .27), a.f, a.x, .011, rnd(.13, .18));
    if (Math.random() < .72) {
      const at = n * .24 + rnd(.45, .85), m = 1 + (Math.random() < .5 ? 1 : 0);
      for (let i = 0; i < m; i++) croak(at + i * rnd(.19, .25), b.f, b.x, .0085, rnd(.11, .16));
    }
  }

  // far tawny owl: "hoo … hu-hoooo" falling a minor third (F4 -> D4), breathy and mostly valley reflection
  function owl() {
    const x = Math.random() < .5 ? rnd(.1, .3) : rnd(.7, .9);
    [[-4, 0, .4, 1], [-4, .58, .22, .72], [-5, .96, .78, .92]].forEach(([d, w, len, vel]) => {
      const t = ac.currentTime + w, f = hz(d), o = ends(ac.createOscillator()), h = ends(ac.createOscillator());
      const hg = ac.createGain(), g = ac.createGain(), pk = .0085 * vel;
      o.frequency.setValueAtTime(f * .95, t); o.frequency.exponentialRampToValueAtTime(f, t + .065); o.frequency.exponentialRampToValueAtTime(f * .975, t + len);
      h.frequency.setValueAtTime(f * 1.9, t); h.frequency.exponentialRampToValueAtTime(f * 2, t + .065); h.frequency.exponentialRampToValueAtTime(f * 1.95, t + len);
      hg.gain.value = .09; h.connect(hg); hg.connect(g); o.connect(g);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(pk, t + .065);
      g.gain.setValueAtTime(pk * .85, t + len * .55); g.gain.exponentialRampToValueAtTime(.0001, t + len);
      for (const v of [o, h]) { v.start(t); v.stop(t + len + .05); }
      // subtle woodwind breath around the hoot
      airy(len * 900, { gain: .0022 * vel, from: f * 1.05, to: f * .96, q: 3.8, x, rise: .25, when: w, wet: 1.2, n: true, dryK: .2 });
      later(w + len + .45, [hg, g, ...place(g, x, 1.35, true, .24)]);
    });
  }

  // silky wind across the meadow: soft low air movement + quiet grass-blade shimmer
  function gust() {
    const d = rnd(2400, 4200), x = rnd(.15, .85), x1 = clamp(x + (Math.random() < .5 ? -.35 : .35), .08, .92);
    airy(d, { gain: .018, from: 190, to: 340, q: .55, x, x1, rise: .42, wet: .45, n: true, dryK: .75 });
    airy(d * .88, { gain: .0052, from: 1650, to: 2550, q: .85, x, x1, rise: .48, wet: .38, n: true, when: .16, dryK: .7 });
  }

  // calm lake shore: two or three soft washes against the bank, with an occasional tiny droplet
  function lap(mobile) {
    const x = mobile ? rnd(.35, .72) : rnd(.56, .84), n = 2 + (Math.random() < .4 ? 1 : 0);
    let w = 0;
    for (let i = 0; i < n; i++) {
      const k = 1 - i * .22;
      airy(rnd(260, 380), { gain: .019 * k, from: 350, to: 175, q: .55, type: 'lowpass', x, rise: .24, wet: .72, n: true, when: w, dryK: .55 });
      airy(rnd(180, 260), { gain: .0045 * k, from: 920, to: 520, q: .9, x, rise: .2, wet: .68, n: true, when: w + .03, dryK: .45 });
      if (Math.random() < .45) {
        const t = ac.currentTime + w + .065, o = ends(ac.createOscillator()), g = ac.createGain();
        o.frequency.setValueAtTime(rnd(580, 740), t); o.frequency.exponentialRampToValueAtTime(rnd(860, 1080), t + .038);
        g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.0014 * k, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + .055);
        o.connect(g); o.start(t); o.stop(t + .07);
        later(w + .45, [g, ...place(g, x, .75, true, .45)]);
      }
      w += rnd(.42, .68);
    }
  }

  // train pass: gentle ~0.8 dB micro-pocket gated strictly to active horn/toto events
  function trainTick(tr, X) {
    const e = train.tick(tr, X.W || innerWidth, take);
    if (e > 0 && !trainHeard) { trainHeard = true; lv.train = performance.now(); }
    const d = 1 - .09 * e;
    pad?.duck(d); mus.duck?.(d);
    clearTimeout(trainDog); trainDog = setTimeout(() => trainOff(), 900);
  }
  function trainOff() {
    clearTimeout(trainDog);
    if (!train) return;
    train.reset();
    trainHeard = false;
    pad?.duck(1); mus.duck?.(1);
  }

  // crickets pitched near warm upper harmonics of the night's scale (~A7, C8, D8 pockets) so they blend with the music
  function hatch(mobile) {
    const n = mobile ? 2 : 2 + (Math.random() < .6 ? 1 : 0), at = [-.58, .54, -.08], f = [3623, 4110, 4530];
    crickets = Array.from({ length: n }, (_, i) => ({
      f: f[i] + rnd(-65, 65), pulses: 3 + (i % 2), gap: rnd(.042, .056), rate: rnd(.38, .62), pan: at[i] + rnd(-.09, .09), next: 0,
    }));
  }

  const S = {
    unlock() { const a = wake(); mus.unlock?.(a); if (a && a.state === 'suspended' && !feel.away) a.resume(); },
    // subtle dusk/dawn breath on the sun/moon button (replaces the wide slide-whistle)
    toggle(on) {
      // the first press: the room (its graph and reverb) is built two frames after the press, so it shares a task with
      // neither the press's paint nor the night's own setup
      if (!built) { requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => built || ensure() ? S.toggle(on) : 0, 0))); return; }
      if (!live()) return;
      const d0 = on ? -3 : -5, d1 = on ? -5 : -3;
      swell(d0, { gain: .022, attack: .04, dur: .75, from: 480, to: 1450, sweep: .25, fifth: .2, wet: .75, x: .82, spread: .1 });
      tone(d1, { gain: .012, dur: .65, when: .09, x: .76, wet: .8, lp: 2200 });
    },
    start(X) {
      alive = true; dir = true;
      nextFade = 9.5; nextOffset = 0;
      const t = X.t || 0;
      nextBird = t + 2200; nextFrog = t + rnd(8500, 14500); nextOwl = t + rnd(38000, 85000);
      nextWind = t + rnd(24000, 56000); nextLap = t + rnd(15000, 38000);
      nightAt = 0; fullNightAt = 0; preloaded = false; prevT = X.T || 0; dusked = false;
      hatch(X.mobile);
      // the context was woken inside the press (unlock); its room is built two frames on, out of the night's setup
      const go = () => { if (alive && ensure() && ac.state === 'suspended' && !feel.away) ac.resume(); };
      if (built) go(); else requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(go, 0)));
    },
    turn(on) {
      dir = on;
      if (!on) this.fadeMusic(2400);
    },
    fadeMusic(ms = 2400) { mus.track = null; mus.stop(ms); pad?.stop(ms); pending = false; },
    // fades the night soundscape smoothly as the hero scrolls out of view (projects below stays silent)
    scroll(v) {
      const next = clamp(v);
      if (Math.abs(next - scrollTarget) < .002 && (next > 0 || scrollTarget === 0)) return;
      const prev = scrollTarget;
      scrollTarget = next;
      clearTimeout(scrollZeroT); scrollZeroT = 0;
      if (!scrollGain || !ac) return;
      const t = ac.currentTime;
      hold(scrollGain.gain, t);
      scrollGain.gain.setTargetAtTime(next, t, next < prev ? .15 : .24);
      if (next === 0) {
        scrollZeroT = setTimeout(() => {
          scrollZeroT = 0;
          if (scrollTarget === 0 && scrollGain && ac) {
            const now = ac.currentTime;
            hold(scrollGain.gain, now);
            scrollGain.gain.setValueAtTime(0, now);
          }
        }, 1200);
      }
    },
    update(X) {
      const T = X.T;
      feel.mood?.(clamp((T - .18) / .5));
      if (X.drift || feel.away) return;
      // decode quietly once dusk has nearly settled (never during the opening sunset animation)
      if (src === 'track' && musicWanted && !feel.muted && !preloaded && X.on && dir && T > .88) {
        preloaded = true;
        mus.load('ambient');
      }
      // let night and nature breathe first (~3 s after full night arrives), then ease the track in gently
      if (X.on && dir && T >= .98) { if (!fullNightAt) fullNightAt = X.t; }
      else fullNightAt = 0;
      const musicReady = fullNightAt > 0 && X.t - fullNightAt >= 3000;
      const want = musicWanted && X.on && dir && musicReady;
      const playing = src === 'synth' ? pad?.playing() : mus.playing() || pending;
      if (want && !playing && !feel.muted) {
        const fade = nextFade, offset = nextOffset;
        nextFade = 9.5; nextOffset = 0;
        if (src === 'synth') { if (live()) pad.play(fade); }
        else if (live()) {
          pending = true;
          mus.play('ambient', { offset, fade })
            .then(ok => { if (ok === false && src === 'track') { mus.track = null; src = 'synth'; nextFade = .35; } }, () => { src = 'synth'; nextFade = .35; })
            .finally(() => { pending = false; });
        }
      } else if (!want && playing) S.fadeMusic(2400);
      schedule(X, T, X.t);
    },
    stop() {
      alive = false; dir = false; S.fadeMusic();
      feel.mood?.(0);
      trainOff();
      pad?.destroy?.();
      clearTimeout(scrollZeroT); scrollZeroT = 0; scrollTarget = 1;
      const a = ac, m = master, own = ownAc, gn = graphNodes;
      built = false; pad = null; ac = null; master = null; out = null; scrollGain = null; musicBus = null; chimeBus = null; graphNodes = [];
      verb = null; natDry = null; natWet = null; trDry = null; trWet = null; natMeter = null; nat = null; noise = null; train = null; crickets = [];
      if (!a) return;
      if (m) { const t = a.currentTime; hold(m.gain, t); m.gain.linearRampToValueAtTime(0, t + .22); }
      setTimeout(() => {
        mus.attach(a, null);
        gn.forEach(n => { try { n?.disconnect(); } catch {} });
        if (own) a.close().catch(() => {});
      }, 450);
    },
    chime(kind, { x = .5, size = .5, hang, dur, i = 1, n: of = 0 } = {}) {
      // too soon after its own kind: dropped before it can use up the others' room
      const at = performance.now(); if (at - (lastChime[kind] ?? -1e9) < (GAP[kind] || 0)) return;
      if (!live() || !allow()) return;
      lastChime[kind] = at;
      const hi = 9 - Math.round(clamp(size) * 4);
      if (kind !== 'fall' && kind !== 'sink' && kind !== 'star') duck();
      if (kind === 'grow') {
        swell(hi - 5, { gain: .068, attack: .07, dur: 2.8, from: 520, to: 2900, sweep: .42, fifth: .28, trem: .06, wet: 1, x, spread: .16 });
        tone(hi + 2, { gain: .011, dur: 1.05, x, part: 2.76, wet: 1, when: .82, lp: 4800 });
      } else if (kind === 'seeds') {
        // a flower lets go: a soft round give, a breath of air that goes on as long as the petals do, and a few glassy grains
        tone(-1, { gain: .06, dur: .2, x, wet: .45, bend: -7, lp: 1500 });
        airy(1500, { gain: .026, from: 620, to: 2300, q: .7, x, rise: .16, wet: .8 });
        [7, 10, 8, 11, 9].forEach((d, i) => tone(d, { gain: .0155 - i * .0021, dur: .6 + i * .08, x: clamp(x + (i % 2 ? .05 : -.05) * i), wet: 1, part: 2.76, when: .12 + i * .13 + i * i * .02, lp: 5600 }));
      } else if (kind === 'break') {
        // one butterfly into many: quick notes climbing and spreading apart on a lift of air
        airy(640, { gain: .013, from: 600, to: 3400, q: 1, x, rise: .62, wet: .8 });
        [2, 3, 5, 6, 8, 10].forEach((d, i) => tone(d, { gain: .018 - i * .0016, dur: .55, x: clamp(x + (i % 2 ? .045 : -.045) * i), wet: .9, bend: .35, when: i * .072, lp: 5000 }));
      } else if (kind === 'home') {
        // one of the little ones back: a note each, a step up every time; the last one settles on d
        airy(190, { gain: .006, from: 1700, to: 2600, q: 1.2, x, wet: .6 });
        tone(4 + i, { gain: .015, dur: .8, x: clamp(x + (i % 2 ? .06 : -.06)), wet: .95, part: 2.76, when: .3, lp: 4800 });
        if (i === of) swell(5, { gain: .03, attack: .09, dur: 2.2, from: 640, to: 2100, fifth: .32, spread: .08, x, when: .62 });
      } else if (kind === 'full') {
        // no more room: two low, muffled notes stepping down
        tone(-3, { type: 'triangle', gain: .024, dur: .45, x, wet: .5, lp: 900 });
        tone(-5, { type: 'triangle', gain: .024, dur: .85, x, wet: .6, when: .2, lp: 800 });
      } else if (kind === 'glow') {
        // a butterfly of light, touched: one warm breath
        swell(3, { gain: .03, attack: .12, dur: 1.5, from: 480, to: 1900, fifth: .3, wet: .9, x });
      } else if (kind === 'land') {
        // a seed touching down: one small knock of soil, and a quiet note over it
        pulse(-5, { gain: .034, x });
        tone(hi - 2, { gain: .011, dur: .5, x, wet: .85, part: 2.76, when: .07, lp: 3800 });
      } else if (kind === 'turn') {
        swell(hi - 7, { gain: .038, dur: 1.6, x, fifth: .2 }); swell(hi - 4, { gain: .032, dur: 1.8, x, when: .1, fifth: 0 });
      } else if (kind === 'sink') {
        swell(hi - 7, { rev: true, gain: .036, dur: .92, from: 1650, to: 280, fifth: .22, bend: -1, wet: .82, x });
      } else if (kind === 'fall') {
        swell(3 - Math.round(clamp(size) * 6) + (Math.random() * 2 | 0), { rev: true, gain: .018, dur: .52, from: 1350, to: 300, fifth: .15, wet: .55, x });
      } else if (kind === 'star') {
        star(x, hang, dur);
      } else if (kind === 'tap') {
        // crisp tactile spark as a seed of light leaves the hand; soil weight waits for 'land'
        airy(22, { gain: .014, from: 2600, to: 1800, q: 1.8, x, rise: .12, wet: .2 });
        tone(hi + 2, { gain: .015, dur: .42, x, wet: .55, lp: 3400 });
      }
    },
    firefly(x01 = .5) {
      if (!live() || !allow()) return;
      tone(7 + (Math.random() * 5 | 0), { gain: .014, dur: .62, x: x01, wet: .9, lp: 4400 });
    },
    guest(kind, x01 = .5) {
      if (!live()) return;
      const t = performance.now(); if (!(kind in lastGuest) || t - lastGuest[kind] < 450) return;
      lastGuest[kind] = t;
      if (kind === 'land') {
        allow(false);
        tone(9, { gain: .017, dur: .52, x: x01, wet: .65, lp: 4400 });
        tone(12, { gain: .012, dur: .72, x: x01, wet: .75, when: .085, lp: 4600 });
      } else if (kind === 'flutter') airy(145, { gain: .0038, from: 1900, to: 2700, q: 1.3, x: x01, wet: .45, n: true });
      else airy(195, { gain: .005, from: 950, to: 2150, q: 1.1, x: x01, wet: .45, n: true });
    },
    // switching music or train take in the dev mixer is snappy (~0.3 s crossfade) so you feel the A/B at once
    source(v) {
      if (v && v !== src) {
        S.fadeMusic(220);
        src = v;
        nextFade = .32;
        nextOffset = v === 'track' ? 4 : 0;
      }
      return src;
    },
    trainTake(v, cue = false) {
      if (v && TAKES[v]) {
        const changed = v !== take;
        take = v;
        if ((changed || cue) && train?.held) { train.reset(.15); trainHeard = false; }
      } else if (cue && train?.held) {
        train.reset(.15); trainHeard = false;
      }
      return take;
    },
    mix(k, v) {
      if (v == null) return MIX[k];
      MIX[k] = v;
      if (!built) return v;
      if (k === 'music') { pad?.level(v); mus.level?.(v); }
      if (k === 'nature') for (const b of [natDry, natWet, trDry, trWet]) b.gain.setTargetAtTime(NAT * v, ac.currentTime, .12);
      if (k === 'train') train?.level?.(v);
      return v;
    },
    get nodes() { return ac && built ? { ac, music: musicBus, pad: musicBus, nature: natMeter, out, master } : null; },
    musicOn(v) {
      if (v != null) {
        musicWanted = !!v;
        if (!musicWanted) S.fadeMusic(260);
        else {
          nextFade = .35;
          nextOffset = src === 'track' ? 4 : 0;
        }
      }
      return musicWanted;
    },
    // soft velvet brush through the meadow blades, routed on the nature bus (no dry 5 kHz static clicks)
    rustle(speed = 0, x = .5) {
      const n = performance.now();
      if (speed < .24 || n - lastRustle < 95 || !live()) return;
      lastRustle = n; lv.rustle = n;
      const t = ac.currentTime, d = rnd(.12, .2), s = ac.createBufferSource();
      const bp = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), g = ac.createGain();
      bp.type = 'bandpass'; bp.frequency.value = rnd(1150, 2200); bp.Q.value = .75;
      lp.type = 'lowpass'; lp.frequency.value = 2650;
      const pk = Math.min(.0065, .002 + speed * .0016);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(pk, t + .032); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      s.buffer = noise; s.connect(bp); bp.connect(lp); lp.connect(g);
      const placed = place(g, x, .24, true);
      s.start(t, Math.random() * .9); s.stop(t + d + .03);
      s.onended = () => { try { s.disconnect(); bp.disconnect(); lp.disconnect(); g.disconnect(); placed.forEach(nd => nd.disconnect()); } catch {} };
    },
    // direct: it answers a touch, so it isn't held back by one the garden made on its own a moment before
    haptic(pattern, direct = false) {
      if (feel.muted || typeof navigator.vibrate !== 'function' || navigator.userActivation?.hasBeenActive === false) return;
      const n = performance.now(); if (n - lastBuzz < (direct ? 30 : 120)) return;
      lastBuzz = n;
      try { navigator.vibrate(pattern); } catch {}
    },
    debug() {
      const n = performance.now(), ago = v => v ? Math.round(n - v) : null;
      const musicPlaying = src === 'synth' ? !!pad?.playing() : mus.playing();
      return {
        source: src, musicPlaying, pending, trackPos: +mus.pos().toFixed(2), musicWanted, scrollGain: +scrollTarget.toFixed(3), ctx: ac?.state || null,
        crickets: crickets.length, train: !!train?.active, take,
        continuous: musicPlaying ? ['music'] : [],
        lastEventMsAgo: Object.fromEntries(Object.entries(lv).map(([k, v]) => [k, ago(v)])),
      };
    },
  };

  function schedule(X, T, t) {
    if (T >= .5 && prevT < .5 && dir && !dusked) { dusked = true; if (live()) duskSwell(); }
    prevT = T;
    if (T < .48 && t > nextBird) {
      const slow = clamp((T - .18) / .3);
      nextBird = t + rnd(2600, 7600) * (1 + slow * 2.4);
      if (live()) { bird({ to: nat, gain: .0075 * (1 - slow * .55), slow }); lv.bird = performance.now(); }
    }
    if (T > .6) {
      if (!nightAt) nightAt = t;
      const dens = 1 - .52 * clamp((t - nightAt) / 240000), g = .0046 * clamp((T - .6) * 2.5);
      for (const c of crickets) {
        if (t <= c.next || !live()) continue;
        const k = 2 + (Math.random() * 3 | 0);
        for (let j = 0; j < k; j++) cricket({ to: nat, gain: g, f: c.f, pulses: c.pulses, gap: c.gap, pan: c.pan, when: j * c.rate });
        const done = t + k * c.rate * 1000;
        c.next = done + rnd(2200, 6200) / dens;
        if (crickets.length > 1 && Math.random() < .35) {
          const o = crickets[(crickets.indexOf(c) + 1 + (Math.random() * (crickets.length - 1) | 0)) % crickets.length];
          o.next = Math.min(o.next, done + rnd(260, 720));
        }
        lv.cricket = performance.now();
      }
    }
    if (T > .85 && t > nextFrog) { nextFrog = t + rnd(15000, 32000); if (live()) { frogs(X.mobile); lv.frog = performance.now(); } }
    if (X.night > .9 && t > nextOwl) { nextOwl = t + rnd(70000, 155000); if (live()) { owl(); lv.owl = performance.now(); } }
    if (T > .6 && t > nextWind) { nextWind = t + rnd(42000, 95000); if (live()) { gust(); lv.wind = performance.now(); } }
    if (T > .7 && t > nextLap) { nextLap = t + rnd(20000, 48000); if (live()) { lap(X.mobile); lv.water = performance.now(); } }
    const tr = X.world?.train?.();
    if (tr?.on && live()) trainTick(tr, X);
    else if (train?.held && (!tr?.on || train.active)) trainOff();
  }
  return S;
}
