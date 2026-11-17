// night · the sound. Nature first, but only ever in short, sparse events (birds while it's day, thinning
// into a slower evening song; from dusk a few crickets with their own voices answering each other; frogs by the lake;
// now and then a far owl, a gust through the grass, a lap of water, the train over the bridge; a rustle where you brush
// the grass); nothing drones. The music comes in at blue hour and is the only thing that plays continuously: a
// synthesized pad (pad.js) on the live site; dev can swap in the licensed track (?music=track). Everything but the track is synthesized, and all of it sits in one generated room, bigger and darker than the day's.
// Planting light follows the seed's life: a heartbeat in the soil, a shoot, the bloom swelling open, a glint as it
// settles; going away is the bloom in reverse, darker.
//
// KEY (measured offline: chromagram of the whole track against Krumhansl profiles): F major / D minor (r .56 / .53,
// the two are relatives, so one answer), and the track is tuned ~50 cents sharp of A440 (its partials sit at 179.6,
// 226.7, 269.8, 359, 453, 539 Hz = F, A, C, F, A, C each +50 c; A = ~453). The site's D major pentatonic has F#, which
// bites against that F, so the chimes use D minor pentatonic (D F G A C) tuned to the track. Fairly confident: the
// F/A/C triad is unmistakable; major vs minor is the one soft call, and the pentatonic fits both.
//
// MIX: chimes go straight to out; nature goes through its own pair of buses (dry and wet) that every chime ducks a
// little, never the reverse. out feeds a limiter-style compressor whose makeup gain (~+4.5 dB) is why out sits at .35.
import { feel, impulse } from '../feel.js';
import { clamp } from './core.js';
import { cricket, bird } from './kit.js';
import { createMusic, TRACKS } from './music.js';
import { createPad } from './pad.js';

// the licensed track (dev preview only, see music.js), well under the night now: at .28 it buried the crickets and the train.
// production never plays it, so it gets a silent stand-in and music.js stays out of the bundle
if (import.meta.env.DEV) TRACKS.ambient5 = { ...TRACKS.ambient, gain: .13 };
const NO_MUSIC = { track: null, unlock() {}, async play() {}, stop() {}, playing: () => false, pos: () => 0, duck() {}, level() {} };
// the mix (measured: pad ~-39 dB, cricket peaks ~-41, a crossing train ~-32 on the buses): nature ~6 dB up from the
// prototype, the train ~8 dB up and ducking the music ~6 dB as it passes, so nothing is buried. MIX holds the
// dev mixer's trims on top (1 = as set here)
const NAT = 2, TRAIN = .3;
export const MIX = { music: 1, nature: 1, train: 1 };

const PENTA = [0, 3, 5, 7, 10], DETUNE = 2 ** (50 / 1200);
// degree 0 is D5, as in core's note(), but on the track's pitch
const hz = d => 440 * DETUNE * 2 ** ((74 + PENTA[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5) - 69) / 12);
const rnd = (a, b) => a + Math.random() * (b - a);
const cents = c => 2 ** (c / 1200);

export function createSound({ music: wantMusic = true } = {}) {
  const mus = import.meta.env.DEV ? createMusic() : NO_MUSIC;
  // what plays under the night: the synthesized pad (pad.js), or in dev the licensed track to compare (?music=track)
  const q = import.meta.env.DEV ? new URLSearchParams(location.search).get('music') : null;
  let src = q === 'track' ? 'track' : 'synth', pad = null;
  let ac = null, master = null, out = null, verb = null, natDry = null, natWet = null, nat = null, noise = null, alive = false, muteHooked = false;
  // on a metered or very slow connection the track waits for the ♪ button, so it never streams uninvited
  const lean = navigator.connection && (navigator.connection.saveData || /(^|-)2g$/.test(navigator.connection.effectiveType || ''));
  let musicWanted = wantMusic && q !== 'off' && !(lean && src === 'track'), pending = false, dir = false, lastRustle = 0, lastBuzz = 0;
  // the night's events, on its own clock (X.t, ms)
  let nextBird = 0, nextFrog = 0, nextOwl = 0, nextWind = 0, nextLap = 0, nightAt = 0, prevT = 0, dusked = false;
  let crickets = [], train = null;
  const notes = [], lastGuest = { flutter: 0, dart: 0, land: 0 };
  const lv = { bird: 0, cricket: 0, frog: 0, rustle: 0, owl: 0, wind: 0, water: 0, train: 0 };  // when each last played (ms, performance clock)

  // one context for the chimes and the nature events. built inside the toggle's gesture when it can be
  function ensure() {
    if (ac) return ac;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    const lim = ac.createDynamicsCompressor();
    lim.threshold.value = -8; lim.knee.value = 3; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .2;
    lim.connect(ac.destination);
    master = ac.createGain(); master.gain.value = feel.muted ? 0 : 1; master.connect(lim);
    out = ac.createGain(); out.gain.value = .35; out.connect(master);
    // the room: a generated hall, ~2.8 s, dark (its highs gone within the first second), wider than the day's
    const conv = ac.createConvolver(), ret = ac.createGain();
    conv.buffer = impulse(ac, { secs: 2.8, pre: .03, decay: 5.2, bright: .45, dark: .04, early: 8 });
    ret.gain.value = .75;
    verb = ac.createGain(); verb.gain.value = 1;
    verb.connect(conv); conv.connect(ret); ret.connect(out);
    // and a quiet dark echo under it
    const dl = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter(), er = ac.createGain();
    dl.delayTime.value = .41; fb.gain.value = .18; lp.type = 'lowpass'; lp.frequency.value = 1400; er.gain.value = .16;
    verb.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(er); er.connect(out);
    // nature's buses: ducked together under the chimes
    natDry = ac.createGain(); natDry.connect(out);
    natWet = ac.createGain(); natWet.connect(verb);
    natDry.gain.value = natWet.gain.value = NAT * MIX.nature;
    pad = createPad(ac, out, hz); pad.level(MIX.music);
    nat = { ac, dry: natDry, wet: natWet };
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (!muteHooked) {
      muteHooked = true;
      feel.onMute(m => { if (master) master.gain.setTargetAtTime(m ? 0 : 1, ac.currentTime, .12); });
      // away from the page (another tab or window): silent until it's back
      feel.onAway(v => { if (ac) (v ? ac.suspend() : ac.resume()).catch(() => {}); });
    }
    if (feel.away) ac.suspend().catch(() => {});
    return ac;
  }
  const live = () => { if (feel.muted || feel.away || !ensure()) return null; if (ac.state === 'suspended') ac.resume(); return ac; };
  // at most 6 notes a second across every chime and firefly
  const allow = () => {
    const t = performance.now();
    while (notes.length && t - notes[0] > 1000) notes.shift();
    if (notes.length >= 6) return false;
    notes.push(t); return true;
  };
  const pan = x => { const p = ac.createStereoPanner(); p.pan.value = clamp((x - .5) * 1.6, -.9, .9); return p; };
  // let a sound's nodes go once it has rung out
  const later = (s, nodes) => setTimeout(() => nodes.forEach(n => { try { n.disconnect(); } catch {} }), s * 1000);
  const ends = o => { o.onended = () => { try { o.disconnect(); } catch {} }; return o; };
  // where a sound goes: chimes to out and the room, nature to its ducked pair
  const dests = n => n ? [natDry, natWet] : [out, verb];
  function place(head, x, wet, n) {
    const p = pan(x), [dry, room] = dests(n), w = ac.createGain();
    head.connect(p); p.connect(dry); w.gain.value = wet; p.connect(w); w.connect(room);
    return [p, w];
  }
  // a chime dips nature a little for a moment
  function duck() {
    const t = ac.currentTime;
    const n = NAT * MIX.nature;
    for (const b of [natDry, natWet]) { b.gain.setTargetAtTime(.6 * n, t, .04); b.gain.setTargetAtTime(n, t + .35, .5); }
  }

  // a note of the track's scale; type, bend (semitones), pan, wet send
  function tone(d, { type = 'sine', dur = .6, gain = .05, when = 0, bend = 0, x = .5, wet = .6, part = 0, lp = 0, n = false } = {}) {
    const t = ac.currentTime + when, g = ac.createGain(), f = hz(d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    let head = g;
    const own = [g];
    if (lp) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = lp; l.connect(g); head = l; own.push(l); }
    own.push(...place(g, x, wet, n));
    for (const [m, k, dd] of part ? [[1, 1, dur], [part, .22, dur * .45]] : [[1, 1, dur]]) {
      const o = ac.createOscillator(), og = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f * m, t);
      if (bend) o.frequency.exponentialRampToValueAtTime(f * m * 2 ** (bend / 12), t + dur);
      og.gain.setValueAtTime(k, t); og.gain.exponentialRampToValueAtTime(.001, t + dd);
      o.connect(og); og.connect(head); o.start(t); o.stop(t + dur + .05);
      o.onended = () => { try { o.disconnect(); og.disconnect(); } catch {} };
    }
    later(when + dur + .3, own);
  }
  // light swelling open: two sines a few cents apart and a quiet fifth, under a lowpass that opens from `from` to `to`
  // over `sweep` s, with a slow tremolo, into a long tail. rev: the same shape backwards, a slow rise into a quick
  // close while the lowpass shuts (going away)
  function swell(d, { gain = .06, x = .5, when = 0, attack = .06, dur = 2.6, from = 600, to = 3000, sweep = .4, fifth = .3, trem = 0, wet = .9, bend = 0, rev = false, n = false } = {}) {
    const t = ac.currentTime + when, f = hz(d), g = ac.createGain(), lp = ac.createBiquadFilter(), own = [g, lp];
    lp.type = 'lowpass'; lp.Q.value = .5;
    lp.frequency.setValueAtTime(from, t); lp.frequency.exponentialRampToValueAtTime(to, t + (rev ? dur : sweep));
    if (rev) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + dur - .12); g.gain.linearRampToValueAtTime(0, t + dur); }
    else { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur); }
    let head = g;
    if (trem) {
      const tg = ac.createGain(), lg = ac.createGain(), lfo = ends(ac.createOscillator());
      tg.gain.value = 1 - trem; lg.gain.value = trem; lfo.frequency.value = rnd(3.8, 5.2);
      lfo.connect(lg); lg.connect(tg.gain); tg.connect(g); head = tg; own.push(tg, lg);
      lfo.start(t); lfo.stop(t + dur + .05);
    }
    lp.connect(head);
    own.push(...place(g, x, wet, n));
    for (const [m, c, k] of [[1, -7, .5], [1, 7, .5], [1.5, 0, fifth]]) {
      if (!k) continue;
      const o = ends(ac.createOscillator()), og = ac.createGain(), fm = f * m * cents(c);
      o.type = 'sine'; o.frequency.setValueAtTime(fm, t);
      if (bend) o.frequency.exponentialRampToValueAtTime(fm * 2 ** (bend / 12), t + dur);
      og.gain.value = k; o.connect(og); og.connect(lp); own.push(og);
      o.start(t); o.stop(t + dur + .05);
    }
    later(when + dur + .4, own);
  }
  // a soft low pulse: a heartbeat, a seed leaving the hand
  function pulse(d, { gain = .05, when = 0, x = .5, wet = .35 } = {}) {
    const t = ac.currentTime + when, f = hz(d), g = ac.createGain(), lp = ac.createBiquadFilter(), tg = ac.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 750; lp.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + .22);
    const own = [g, lp, tg, ...place(g, x, wet)];
    const o = ends(ac.createOscillator()), o2 = ends(ac.createOscillator());
    o.type = 'sine'; o.frequency.setValueAtTime(f * 1.3, t); o.frequency.exponentialRampToValueAtTime(f, t + .05);
    o2.type = 'triangle'; o2.frequency.setValueAtTime(f, t); tg.gain.value = .3;
    o.connect(lp); o2.connect(tg); tg.connect(lp);
    for (const v of [o, o2]) { v.start(t); v.stop(t + .25); }
    later(when + .5, own);
  }
  // a tiny rising gliss: the shoot breaking the soil
  function gliss(d0, d1, { gain = .014, when = 0, dur = .3, x = .5, wet = .6 } = {}) {
    const t = ac.currentTime + when, g = ac.createGain(), o = ends(ac.createOscillator());
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.frequency.setValueAtTime(hz(d0), t); o.frequency.exponentialRampToValueAtTime(hz(d1), t + dur * .8);
    o.connect(g); o.start(t); o.stop(t + dur + .05);
    later(when + dur + .3, [g, ...place(g, x, wet)]);
  }
  // filtered noise with a swell: a breath, a gust, a lap, a tick. pan can drift from x to x1 on the way
  function airy(ms, { gain = .02, from = 1500, to = 1500, q = .8, x = .5, x1 = null, type = 'bandpass', rise = .3, when = 0, wet = 1, n = false } = {}) {
    const t = ac.currentTime + when, d = ms / 1000, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; s.loop = true;
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + d * rise); g.gain.linearRampToValueAtTime(0, t + d);
    s.connect(f); f.connect(g);
    const [p, w] = place(g, x, wet, n);
    if (x1 != null) p.pan.setValueAtTime(p.pan.value, t), p.pan.linearRampToValueAtTime(clamp((x1 - .5) * 1.6, -.9, .9), t + d);
    s.start(t, Math.random() * 1.5); s.stop(t + d + .05);
    s.onended = () => { try { s.disconnect(); f.disconnect(); g.disconnect(); p.disconnect(); w.disconnect(); } catch {} };
    return f;
  }

  // a shooting star: a few soft high notes falling away, one after another as it crosses, and a faint fall of air
  function star(x, hi) {
    const dir = x < .5 ? 1 : -1;
    [hi, hi + 2, hi + 4].forEach((d, i) => tone(d, { gain: .007 - i * .0015, dur: 1.5, x: clamp(x + dir * i * .08), wet: 1, bend: -3, when: i * .07, lp: 5000 }));
    airy(800, { gain: .006, from: 6500, to: 2200, q: .9, x, x1: clamp(x + dir * .25), rise: .15 });
  }
  // the sun on the ridge: one warm slow swell, D and F with the fifth over them
  function duskSwell() {
    swell(-5, { gain: .028, attack: 1.4, dur: 4.4, from: 400, to: 1400, sweep: 1.8, fifth: .45, trem: .05, wet: 1 });
    swell(-4, { gain: .016, attack: 1.5, dur: 4.2, from: 400, to: 1300, sweep: 1.8, fifth: 0, wet: 1, when: .25, x: .55 });
  }

  // frogs toward the lake: a short buzzy croak (a reedy tone through a fast flutter, its upper harmonics only), one calling and another answering
  function croak(when, f, x, gain, len) {
    const t = ac.currentTime + when, o = ends(ac.createOscillator()), lfo = ends(ac.createOscillator()), lg = ac.createGain(), am = ac.createGain(), bp = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.08, t + len);
    lfo.frequency.value = rnd(30, 42); lg.gain.value = .5; am.gain.value = .5; lfo.connect(lg); lg.connect(am.gain);
    bp.type = 'bandpass'; bp.frequency.value = f * 2.5; bp.Q.value = 1.2;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(am); am.connect(bp); bp.connect(g);
    for (const v of [o, lfo]) { v.start(t); v.stop(t + len + .05); }
    later(when + len + .4, [lg, am, bp, g, ...place(g, x, .7, true)]);
  }
  function frogs(mobile) {
    const a = { f: rnd(320, 480), x: mobile ? rnd(.4, .8) : rnd(.6, .9) }, b = { f: rnd(480, 620), x: mobile ? rnd(.25, .65) : rnd(.45, .75) };
    const n = 2 + (Math.random() < .5 ? 1 : 0);
    for (let i = 0; i < n; i++) croak(i * rnd(.2, .26), a.f, a.x, .02, rnd(.13, .18));
    if (Math.random() < .75) {
      const at = n * .23 + rnd(.4, .8), m = 1 + (Math.random() < .5 ? 1 : 0);
      for (let i = 0; i < m; i++) croak(at + i * rnd(.18, .24), b.f, b.x, .016, rnd(.11, .15));
    }
  }
  // a far owl: two soft hoots falling a minor third, mostly room
  function owl() {
    const x = Math.random() < .5 ? rnd(.08, .3) : rnd(.7, .92);
    [[-4, 0, .45], [-5, .75, .7]].forEach(([d, w, len]) => {
      const t = ac.currentTime + w, f = hz(d), o = ends(ac.createOscillator()), h = ends(ac.createOscillator()), hg = ac.createGain(), g = ac.createGain();
      o.frequency.setValueAtTime(f * .94, t); o.frequency.exponentialRampToValueAtTime(f, t + .07); o.frequency.exponentialRampToValueAtTime(f * .97, t + len);
      h.frequency.setValueAtTime(f * 2 * .94, t); h.frequency.exponentialRampToValueAtTime(f * 2, t + .07); h.frequency.exponentialRampToValueAtTime(f * 2 * .97, t + len);
      hg.gain.value = .12; h.connect(hg); hg.connect(g); o.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.011, t + .06); g.gain.linearRampToValueAtTime(.009, t + len - .1); g.gain.linearRampToValueAtTime(0, t + len);
      for (const v of [o, h]) { v.start(t); v.stop(t + len + .05); }
      // very wet: the dry side at a third, the room at full
      const [p, wg] = place(g, x, 1.5, true), dry = ac.createGain();
      p.disconnect(natDry); p.connect(dry); dry.gain.value = .35; dry.connect(natDry);
      later(w + len + .4, [hg, g, p, wg, dry]);
    });
  }
  // a gust through the grass: a low band swelling and falling over a few seconds, a thinner high one for the blades
  function gust() {
    const d = rnd(2000, 4000), x = Math.random(), x1 = clamp(x + (Math.random() < .5 ? -.4 : .4));
    airy(d, { gain: .05, from: 350, to: 650, q: .7, x, x1, rise: .45, wet: .35, n: true });
    airy(d * .9, { gain: .014, from: 2200, to: 3200, q: 1, x, x1, rise: .5, wet: .25, n: true, when: .15 });
  }
  // the water: two or three soft laps against the bank, each with a tiny bubble
  function lap(mobile) {
    const x = mobile ? rnd(.3, .7) : rnd(.55, .85), n = 2 + (Math.random() < .4 ? 1 : 0);
    let w = 0;
    for (let i = 0; i < n; i++) {
      airy(rnd(220, 320), { gain: .06 * (1 - i * .2), from: 550, to: 220, q: .6, type: 'lowpass', x, rise: .2, wet: .5, n: true, when: w });
      const t = ac.currentTime + w + .04, o = ends(ac.createOscillator()), g = ac.createGain();
      o.frequency.setValueAtTime(rnd(500, 700), t); o.frequency.exponentialRampToValueAtTime(rnd(900, 1200), t + .035);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.0022, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + .05);
      o.connect(g); o.start(t); o.stop(t + .07);
      later(w + .5, [g, ...place(g, x, .4, true)]);
      w += rnd(.35, .6);
    }
  }

  // the train over the bridge: a far low rumble with some body in the low mids (so a phone speaker still has it), a
  // faint regular tick of the rails, panned along with it and loudest mid-crossing; very rarely a far two-tone horn
  function trainOn(X) {
    const s = ac.createBufferSource(), lo = ac.createBiquadFilter(), mid = ac.createBiquadFilter(), lg = ac.createGain(), mg = ac.createGain(), g = ac.createGain();
    s.buffer = noise; s.loop = true;
    // the rumble under the pad's lowest note, and its body above the pad's band (~760 Hz, where a phone speaker still
    // has it), so the music never masks it
    lo.type = 'lowpass'; lo.frequency.value = 150; lg.gain.value = .7;
    mid.type = 'bandpass'; mid.frequency.value = 760; mid.Q.value = 1.1; mg.gain.value = .42;
    s.connect(lo); lo.connect(lg); lg.connect(g); s.connect(mid); mid.connect(mg); mg.connect(g);
    g.gain.setValueAtTime(0, ac.currentTime);
    const [p, w] = place(g, .9, .45, true);
    s.start(ac.currentTime, Math.random() * 1.5);
    // stopped for sure, even if the night's clock stops while it crosses
    s.stop(ac.currentTime + 120);
    train = { s, g, p, nodes: [lo, mid, lg, mg, g, p, w], next: ac.currentTime + .3, gap: rnd(.55, .7), horn: Math.random() < .12, horned: false, dog: 0 };
    s.onended = () => { try { s.disconnect(); } catch {} train?.s === s && (train = null); later(.1, [lo, mid, lg, mg, g, p, w]); };
    lv.train = performance.now();
  }
  function trainOff() {
    if (!train) return;
    const tr = train, t = ac.currentTime;
    train = null;
    clearTimeout(tr.dog);
    pad?.duck(1); mus.duck?.(1);
    tr.g.gain.setTargetAtTime(0, t, .4);
    try { tr.s.stop(t + 2.5); } catch {}
  }
  function trainTick(tr, X) {
    if (!train) trainOn(X);
    const t = ac.currentTime, W = X.W || innerWidth, c = tr.nose + tr.len / 2;
    // q: how far across (1 at the right edge, 0 at the left); e: loudest mid-crossing
    const q = clamp((c + tr.len / 2) / (W + tr.len)), e = Math.sin(Math.PI * q) ** .8, x = clamp(c / W);
    train.g.gain.setTargetAtTime(TRAIN * MIX.train * e, t, .4);
    // the music steps aside as it passes, ~6 dB at its loudest
    pad?.duck(1 - .5 * e); mus.duck?.(1 - .5 * e);
    train.p.pan.setTargetAtTime(clamp((x - .5) * 1.6, -.9, .9), t, .3);
    while (train.next < t + .15) {
      for (const [w, k] of [[0, 1], [.095, .8]]) airy(15, { gain: .03 * e * k, from: 1800, to: 1600, q: 2.5, x, rise: .1, wet: .4, n: true, when: Math.max(0, train.next + w - t) });
      train.next += train.gap;
    }
    if (train.horn && !train.horned && q < .7) { train.horned = true; horn(x); }
    // if the night's clock stops mid-crossing, let it go
    clearTimeout(train.dog); train.dog = setTimeout(trainOff, 900);
  }
  function horn(x) {
    [[[-6, -4], 0, .7], [[-8, -5], .78, .9]].forEach(([ds, w, len]) => ds.forEach(d => {
      const t = ac.currentTime + w, g = ac.createGain(), lp = ac.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.0035, t + .08); g.gain.linearRampToValueAtTime(.003, t + len - .12); g.gain.linearRampToValueAtTime(0, t + len);
      const own = [g, lp];
      for (const [type, c, k] of [['sawtooth', -6, .5], ['triangle', 6, .7]]) {
        const o = ends(ac.createOscillator()), og = ac.createGain();
        o.type = type; o.frequency.value = hz(d) * cents(c); og.gain.value = k; o.connect(og); og.connect(lp); own.push(og);
        o.start(t); o.stop(t + len + .05);
      }
      later(w + len + .4, [...own, ...place(g, x, 1.3, true)]);
    }));
  }

  // a few crickets, each its own animal: its own pitch, pulse count and rate, and place
  function hatch(mobile) {
    const n = mobile ? 2 : 2 + (Math.random() < .6 ? 1 : 0), at = [-.65, .6, -.1], f = [4300, 4750, 5150];
    crickets = Array.from({ length: n }, (_, i) => ({ f: f[i] + rnd(-120, 120), pulses: 3 + (i % 2), gap: rnd(.04, .058), rate: rnd(.36, .6), pan: at[i] + rnd(-.1, .1), next: 0 }));
  }

  const S = {
    unlock() { mus.unlock?.(); const a = ensure(); if (a && a.state === 'suspended' && !feel.away) a.resume(); },
    start(X) {
      alive = true; dir = true;
      const t = X.t || 0;
      nextBird = t + 2400; nextFrog = t + rnd(8000, 14000); nextOwl = t + rnd(40000, 90000); nextWind = t + rnd(25000, 60000); nextLap = t + rnd(15000, 40000);
      nightAt = 0; prevT = X.T || 0; dusked = false;
      hatch(X.mobile);
      if (ensure() && ac.state === 'suspended' && !feel.away) ac.resume();
    },
    turn(on, X) {
      dir = on;
      if (!on) this.fadeMusic();
    },
    fadeMusic() { mus.track = null; mus.stop(2400); pad?.stop(2400); pending = false; },
    update(X) {
      const T = X.T;
      // the day's own sounds mellow as the light goes (and come back when it returns)
      feel.mood?.(clamp((T - .18) / .5));
      // the drift: the day page is still in front, so only its mood follows the light
      if (X.drift) return;
      // nothing is scheduled while the page is away, so nothing piles up to play all at once on return
      if (feel.away) return;
      // the track: only while the toggle points toward night and it's dark
      const want = musicWanted && X.on && dir && T > .72;
      const playing = src === 'synth' ? pad?.playing() : mus.playing() || pending;
      if (want && !playing && !feel.muted) {
        if (src === 'synth') { if (live()) pad.play(8); }
        else { pending = true; mus.play('ambient5', { offset: 0, fade: 8 }).finally(() => { pending = false; }); }
      } else if (!want && playing) S.fadeMusic();
      schedule(X, T, X.t);
    },
    stop() {
      alive = false; dir = false; S.fadeMusic();
      feel.mood?.(0);
      if (train) clearTimeout(train.dog);
      const a = ac, m = master; pad = null; ac = null; master = null; out = null; verb = null; natDry = null; natWet = null; nat = null; noise = null; train = null; crickets = [];
      if (!a) return;
      if (m) { m.gain.cancelScheduledValues(a.currentTime); m.gain.setTargetAtTime(0, a.currentTime, .08); }
      setTimeout(() => { a.close().catch(() => {}); }, 450);
    },
    chime(kind, { x = .5, size = .5 } = {}) {
      if (!live() || !allow()) return;
      const hi = 9 - Math.round(clamp(size) * 4);
      duck();
      if (kind === 'grow') {
        // the bloom: it swells open (a slow attack, the lowpass opening, a slow tremolo, a long tail), then one high
        // glint as it settles into its own colour
        swell(hi - 5, { gain: .07, attack: .06, dur: 2.8, from: 600, to: 3000, sweep: .4, fifth: .3, trem: .12, wet: 1, x });
        tone(hi + 2, { gain: .012, dur: 1, x, part: 2.76, wet: 1, when: .85 });
      } else if (kind === 'seeds') {
        airy(520, { gain: .018, from: 1600, to: 4200, q: 1.2, x });
        tone(hi + 1, { gain: .008, dur: .5, x, wet: .9, when: .14 }); tone(hi + 3, { gain: .006, dur: .5, x, wet: .9, when: .3 });
      } else if (kind === 'land') {
        // the seed in the soil: two heartbeats, then the shoot breaking through
        pulse(-5, { gain: .05, x }); pulse(-5, { gain: .034, x, when: .2 });
        gliss(hi - 3, hi, { gain: .014, when: .5, x });
      } else if (kind === 'turn') {
        swell(hi - 7, { gain: .04, dur: 1.6, x, fifth: .2 }); swell(hi - 4, { gain: .035, dur: 1.8, x, when: .1, fifth: 0 });
      } else if (kind === 'sink') swell(hi - 7, { rev: true, gain: .045, dur: .9, from: 1800, to: 280, fifth: .25, bend: -1, wet: .8, x });
      else if (kind === 'fall') swell(3 - Math.round(clamp(size) * 6) + (Math.random() * 2 | 0), { rev: true, gain: .022, dur: .5, from: 1400, to: 300, fifth: .15, wet: .5, x });
      else if (kind === 'star') star(x, hi);
      else if (kind === 'tap') pulse(-3, { gain: .03, x, wet: .2 });
    },
    firefly(x01 = .5) {
      if (!live() || !allow()) return;
      tone(7 + (Math.random() * 5 | 0), { gain: .016, dur: .6, x: x01, wet: .9 });
    },
    guest(kind, x01 = .5) {
      if (!live()) return;
      const t = performance.now(); if (!(kind in lastGuest) || t - lastGuest[kind] < 450) return;
      lastGuest[kind] = t;
      // landing on a hand: two soft high notes
      if (kind === 'land') { tone(9, { gain: .02, dur: .5, x: x01, wet: .6 }); tone(12, { gain: .014, dur: .7, x: x01, wet: .7, when: .08 }); }
      else if (kind === 'flutter') airy(130, { gain: .004, from: 3200, to: 3800, q: 1.5, x: x01 });
      else airy(190, { gain: .006, from: 1100, to: 2600, q: 1.2, x: x01 });
    },
    // dev mixer: which music, and the three trims (multipliers; 1 = as set above)
    source(v) { if (v && v !== src) { S.fadeMusic(); src = v; } return src; },
    mix(k, v) {
      if (v == null) return MIX[k];
      MIX[k] = v;
      if (!ac) return v;
      if (k === 'music') { pad?.level(v); mus.level?.(v); }
      if (k === 'nature') for (const b of [natDry, natWet]) b.gain.setTargetAtTime(NAT * v, ac.currentTime, .2);
      return v;
    },
    // dev: the graph's nodes, for the mixer's meters
    get nodes() { return ac ? { ac, pad: pad?.node, nature: natDry, out, master } : null; },
    musicOn(v) {
      if (v != null) {
        musicWanted = !!v;
        if (!musicWanted) S.fadeMusic();
        // switching it on mid-night: update() starts it if it's dark enough
      }
      return musicWanted;
    },
    // a grass rustle where the pointer moves: a very short bandpassed burst, never more than one per 70 ms
    rustle(speed = 0, x = .5) {
      const n = performance.now();
      if (speed < .15 || n - lastRustle < 70 || !live()) return;
      lastRustle = n; lv.rustle = n;
      const t = ac.currentTime, d = rnd(.06, .14), g = ac.createGain(), f = ac.createBiquadFilter(), s = ac.createBufferSource(), p = pan(x);
      f.type = 'bandpass'; f.frequency.value = rnd(2500, 5000); f.Q.value = .8;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(.012, .004 + speed * .0035), t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      s.buffer = noise; s.connect(f); f.connect(g); g.connect(p); p.connect(out);
      s.start(t, Math.random() * .8); s.stop(t + d + .02);
      s.onended = () => { try { s.disconnect(); p.disconnect(); g.disconnect(); f.disconnect(); } catch {} };
    },
    // a buzz where the browser has one (android); nothing elsewhere. silenced by the site's mute, one per 120 ms
    haptic(pattern) {
      if (feel.muted || typeof navigator.vibrate !== 'function' || navigator.userActivation?.hasBeenActive === false) return;
      const n = performance.now(); if (n - lastBuzz < 120) return;
      lastBuzz = n;
      try { navigator.vibrate(pattern); } catch {}
    },
    // what is playing right now: only the track is continuous, the rest are events and show how long ago they last played
    debug() {
      const n = performance.now(), ago = v => v ? Math.round(n - v) : null;
      return { musicPlaying: mus.playing(), pending, trackPos: +mus.pos().toFixed(2), musicWanted, ctx: ac?.state || null, crickets: crickets.length, train: !!train,
        continuous: mus.playing() ? ['music'] : [], lastEventMsAgo: Object.fromEntries(Object.entries(lv).map(([k, v]) => [k, ago(v)])) };
    },
  };

  // birds while it's day (slower, fewer and quieter as the light goes), crickets from dusk, then frogs, and rarely an
  // owl, a gust, the water; the train whenever it crosses. on the night's clock, so a frozen scene is quiet
  function schedule(X, T, t) {
    if (T >= .5 && prevT < .5 && dir && !dusked) { dusked = true; if (live()) duskSwell(); }
    prevT = T;
    if (T < .48 && t > nextBird) {
      const slow = clamp((T - .18) / .3);
      nextBird = t + rnd(2500, 7500) * (1 + slow * 2.5);
      if (live()) { bird({ to: nat, gain: .008 * (1 - slow * .6), slow }); lv.bird = performance.now(); }
    }
    if (T > .6) {
      if (!nightAt) nightAt = t;
      // late in the night they thin out
      const dens = 1 - .55 * clamp((t - nightAt) / 240000), g = .004 * clamp((T - .6) * 2.5);
      for (const c of crickets) {
        if (t <= c.next || !live()) continue;
        const k = 2 + (Math.random() * 3 | 0);
        for (let j = 0; j < k; j++) cricket({ to: nat, gain: g, f: c.f, pulses: c.pulses, gap: c.gap, pan: c.pan, when: j * c.rate });
        const done = t + k * c.rate * 1000;
        c.next = done + rnd(2000, 6000) / dens;
        // now and then another answers, just after this one stops
        if (crickets.length > 1 && Math.random() < .35) {
          const o = crickets[(crickets.indexOf(c) + 1 + (Math.random() * (crickets.length - 1) | 0)) % crickets.length];
          o.next = Math.min(o.next, done + rnd(250, 700));
        }
        lv.cricket = performance.now();
      }
    }
    if (T > .85 && t > nextFrog) { nextFrog = t + rnd(14000, 30000); if (live()) { frogs(X.mobile); lv.frog = performance.now(); } }
    if (X.night > .9 && t > nextOwl) { nextOwl = t + rnd(70000, 160000); if (live()) { owl(); lv.owl = performance.now(); } }
    if (T > .6 && t > nextWind) { nextWind = t + rnd(45000, 100000); if (live()) { gust(); lv.wind = performance.now(); } }
    if (T > .7 && t > nextLap) { nextLap = t + rnd(20000, 50000); if (live()) { lap(X.mobile); lv.water = performance.now(); } }
    const tr = X.world?.train?.();
    if (tr?.on && live()) trainTick(tr, X);
    else if (train) trainOff();
  }
  return S;
}
