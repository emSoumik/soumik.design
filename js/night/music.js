// night · the licensed track (sound.js plays it once its credit is filled in, js/content.js MUSIC_CREDIT; until then
// the live site keeps the synthesized pad, pad.js). Streamed through two <audio> elements that hand over on an
// equal-power crossfade so the loop never dips or seams (where the browser won't let an element play outside a tap,
// the track is fetched and decoded whole instead), routed through sound.js's music bus so it shares the night's room
// and meters.
import { feel } from '../feel.js';

export const TRACKS = {
  // 96 kbps aac, licensed. 54.2 s harmonic cycle (Dm9 → Am7 → Bbmaj7 → Fadd9, +50c): [3.9, 58.1] lands on the same bar
  ambient: { url: '/assets/night/music/ambient.m4a', label: 'ambient', gain: .14, loop: [3.9, 58.1], xf: 4.2, bpm: 88.6, phase: .36 },
};

// 64-point equal-power curves, so uncorrelated pad tails keep constant power across the 4.2 s handover
const XF_N = 64, XF_IN = new Float32Array(XF_N), XF_OUT = new Float32Array(XF_N);
for (let i = 0; i < XF_N; i++) {
  const a = (i / (XF_N - 1)) * Math.PI * .5;
  XF_IN[i] = Math.sin(a);
  XF_OUT[i] = Math.cos(a);
}
function hold(p, t) {
  if (p.cancelAndHoldAtTime) { p.cancelAndHoldAtTime(t); return; }
  const v = p.value; p.cancelScheduledValues(t); p.setValueAtTime(v, t);
}
// smooth S-curve fade-in, so blue hour blooms naturally instead of rising linearly
function sFadeIn(p, now, peak, dur) {
  p.setValueAtTime(0, now);
  for (let i = 1; i <= 8; i++) {
    const u = i / 8, s = u * u * (3 - 2 * u);
    p.linearRampToValueAtTime(peak * s, now + dur * u);
  }
}

export function createMusic() {
  let ctx = null, dest = null, hp = null, eq = null, master = null, trim = null, duckK = 1, lvl = 1;
  let an = null, wave = null, spec = null, player = null, timer = 0, hooked = false;
  const bufs = {};
  const M = { level: 0, low: 0, kick: 0, beat: -1, frac: 0, track: null };

  const wire = () => {
    if (!an) return;
    try { an.disconnect(); } catch {}
    an.connect(dest || ctx.destination);
  };
  const ensure = (extCtx) => {
    if (ctx) { if (extCtx && extCtx === ctx) wire(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = extCtx || feel.context || new AC();
    // 28 Hz highpass strips the file's small DC offset; a gentle dip at 230 Hz clears room for frogs, owl and train
    hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 28; hp.Q.value = .7;
    eq = ctx.createBiquadFilter(); eq.type = 'peaking'; eq.frequency.value = 230; eq.Q.value = .9; eq.gain.value = -1.8;
    master = ctx.createGain(); master.gain.value = feel.muted ? 0 : 1;
    trim = ctx.createGain(); trim.gain.value = duckK * lvl;
    an = ctx.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = .5;
    hp.connect(eq); eq.connect(master); master.connect(trim); trim.connect(an);
    wire();
    wave = new Float32Array(an.fftSize); spec = new Uint8Array(an.frequencyBinCount);
    if (!hooked) {
      hooked = true;
      feel.onMute(m => { if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, .12); });
      // away from the page: the context and any streaming element stop together, so they stay in step
      feel.onAway(v => {
        if (!ctx) return;
        const els = Object.values(decks).flat(2);
        if (v) { ctx.suspend().catch(() => {}); els.forEach(d => { if (!d.a.paused) { d.a.pause(); d.held = true; } }); }
        else { ctx.resume().catch(() => {}); els.forEach(d => { if (d.held) { d.held = false; d.a.play().catch(() => {}); } }); }
      });
    }
    if (feel.away) ctx.suspend().catch(() => {});
    return ctx;
  };
  const url = name => TRACKS[name]?.url;
  // sound.js attaches its shared context and music bus so the track shares the valley's air and mixer meters
  M.attach = (extCtx, node) => { dest = node || null; ensure(extCtx); wire(); };
  M.duck = k => { duckK = k; if (trim) trim.gain.setTargetAtTime(duckK * lvl, ctx.currentTime, .5); };
  M.level = v => { lvl = v; if (trim) trim.gain.setTargetAtTime(duckK * lvl, ctx.currentTime, .3); };
  M.load = name => bufs[name] ||= (async () => {
    const a = ensure(); if (!a) return null;
    try {
      const r = await fetch(url(name));
      if (!r.ok) throw new Error(r.status);
      return await a.decodeAudioData(await r.arrayBuffer());
    } catch (e) { console.warn('[night] could not decode', name, e); return null; }
  })();
  // inside the toggle's own gesture, so the browser lets the sound start later
  M.unlock = (extCtx) => { const a = ensure(extCtx); if (a && a.state === 'suspended' && !feel.away) a.resume(); };

  // a player: sources chained on an equal-power crossfade so the loop never seams. pos() is where in the track you are
  function start(name, buf, offset, fade) {
    const tr = TRACKS[name], [L0, L1] = tr.loop, xf = tr.xf, g = ctx.createGain(), now = ctx.currentTime;
    sFadeIn(g.gain, now, tr.gain, fade);
    g.connect(hp);
    const P = { name, tr, g, srcs: [], next: 0, alive: true };
    const voice = (when, off) => {
      const s = ctx.createBufferSource(), v = ctx.createGain();
      s.buffer = buf; s.connect(v); v.connect(g);
      const end = when + (L1 - off), first = !P.srcs.length;
      if (first) v.gain.setValueAtTime(1, when);
      else v.gain.setValueCurveAtTime(XF_IN, when, xf);
      v.gain.setValueCurveAtTime(XF_OUT, end - xf / 2, xf);
      s.start(when, off); s.stop(end + xf / 2 + .05);
      P.srcs.push({ s, when, off, end });
      if (P.srcs.length > 3) P.srcs.shift();
      P.next = end - xf / 2;
    };
    offset = Math.min(offset, L1 - xf - .1);
    voice(now, offset);
    P.tick = () => { if (P.alive && P.next - ctx.currentTime < 1.2) voice(P.next, Math.max(0, L0 - xf / 2)); };
    P.pos = () => {
      const t = ctx.currentTime;
      for (let i = P.srcs.length - 1; i >= 0; i--) { const v = P.srcs[i]; if (t >= v.when + (i ? xf / 2 : 0)) return v.off + (t - v.when); }
      return offset;
    };
    P.stop = ms => {
      P.alive = false; const t = ctx.currentTime;
      hold(g.gain, t); g.gain.linearRampToValueAtTime(0, t + ms / 1000);
      P.srcs.forEach(v => { try { v.s.stop(t + ms / 1000 + .05); } catch {} });
      setTimeout(() => { try { g.disconnect(); } catch {} }, ms + 120);
    };
    return P;
  }

  // ---- streamed: two elements per track. it plays as soon as its first seconds are in, rather than after the whole
  // file has come down and been decoded. the idle one is cued a few seconds before it takes over
  const decks = {};
  let streams = true;
  const deck = name => {
    const all = decks[name] ||= [];
    let D = all.find(d => !d.busy);
    if (!D) all.push(D = [0, 1].map(() => {
      const a = new Audio(); a.preload = 'none'; a.src = url(name);
      const v = ctx.createGain(); v.gain.value = 0; ctx.createMediaElementSource(a).connect(v);
      return { a, v, stopAt: 0, cued: false };
    }));
    D.busy = true;
    return D;
  };
  const roll = (a, off) => new Promise((res, rej) => {
    const go = () => { a.currentTime = off; a.play().then(res, rej); };
    a.addEventListener('error', () => rej(a.error), { once: true });
    if (a.readyState >= 1) go(); else { a.addEventListener('loadedmetadata', go, { once: true }); a.preload = 'auto'; a.load(); }
  });
  async function stream(name, offset, fade) {
    const tr = TRACKS[name], [L0, L1] = tr.loop, xf = tr.xf, D = deck(name), g = ctx.createGain();
    g.gain.value = 0; g.connect(hp);
    for (const d of D) { d.v.disconnect(); d.v.gain.cancelScheduledValues(0); d.v.gain.value = 0; d.v.connect(g); }
    const P = { name, tr, g, alive: true, cur: 0, next: 0, from: offset, at: 0 };
    const voice = async (i, off, first) => {
      const d = D[i];
      await roll(d.a, off);
      const now = ctx.currentTime, end = now + (L1 - off), vg = d.v.gain;
      vg.cancelScheduledValues(now);
      if (first) vg.setValueAtTime(1, now);
      else vg.setValueCurveAtTime(XF_IN, now, xf);
      vg.setValueCurveAtTime(XF_OUT, end - xf / 2, xf);
      d.stopAt = end + xf / 2 + .05; d.cued = false;
      P.cur = i; P.next = end - xf / 2; P.from = off; P.at = now;
    };
    offset = Math.min(offset, L1 - xf - .1);
    try { await voice(0, offset, true); } catch (e) { g.disconnect(); D.busy = false; throw e; }
    sFadeIn(g.gain, ctx.currentTime, tr.gain, fade);
    let handing = false;
    P.tick = () => {
      if (!P.alive) return;
      const now = ctx.currentTime, idle = D[1 - P.cur];
      if (idle.stopAt && now >= idle.stopAt) { idle.a.pause(); idle.stopAt = 0; }
      if (!idle.cued && !idle.stopAt && P.next - now < 6) { idle.cued = true; idle.a.preload = 'auto'; if (idle.a.readyState < 1) idle.a.load(); }
      if (!handing && now >= P.next - .05) { handing = true; voice(1 - P.cur, Math.max(0, L0 - xf / 2), false).catch(() => {}).finally(() => { handing = false; }); }
    };
    P.pos = () => P.from + (ctx.currentTime - P.at);
    P.stop = ms => {
      P.alive = false; const t = ctx.currentTime;
      hold(g.gain, t); g.gain.linearRampToValueAtTime(0, t + ms / 1000);
      setTimeout(() => { for (const d of D) { d.a.pause(); d.stopAt = 0; d.cued = false; } try { g.disconnect(); } catch {} D.busy = false; }, ms + 80);
    };
    return P;
  }

  // play name from offset seconds; whatever was playing fades under it. resolves false when the track can't be had
  // (missing, can't decode), so the night can fall back to its pad
  M.play = async (name, { offset = 0, fade = 1.2 } = {}) => {
    M.track = name;
    if (!name) { M.stop(900); return true; }
    if (!ensure() || !url(name)) return false;
    if (ctx.state === 'suspended' && !feel.away) ctx.resume();
    let P = null;
    if (streams) {
      try { P = await stream(name, offset, fade); }
      catch (e) {
        // a tap-gated element: decode it whole from now on. anything else (a 404, a media error): try decoding once
        if (e?.name === 'NotAllowedError') streams = false;
        else console.warn('[night] could not stream', name, e?.message || e);
      }
    }
    if (!P) {
      const buf = await M.load(name);
      if (!buf) return false;
      if (M.track === name) P = start(name, buf, offset, fade);
    }
    if (!P) return true;
    if (M.track !== name) { P.stop(400); return true; }
    player?.stop(900);
    player = P;
    clearInterval(timer); timer = setInterval(() => player?.tick(), 100);
    return true;
  };
  M.stop = (ms = 2500) => { player?.stop(ms); player = null; clearInterval(timer); };
  M.playing = () => !!player;
  M.pos = () => player ? player.pos() : 0;

  // once a frame: how loud, how much bass, and the beat. kick is a short decay after each beat, only while the bass is
  // actually there, so the intro stays still and the light starts to move when the drums do
  M.update = () => {
    if (!player || !an) { M.level *= .9; M.low *= .9; M.kick *= .8; return M; }
    an.getFloatTimeDomainData(wave);
    let s = 0; for (let i = 0; i < wave.length; i += 2) s += wave[i] * wave[i];
    const rms = Math.sqrt(s / (wave.length / 2));
    an.getByteFrequencyData(spec);
    const hz = ctx.sampleRate / an.fftSize; let b = 0, n = 0;
    for (let i = Math.round(35 / hz); i <= Math.round(150 / hz); i++) { b += spec[i]; n++; }
    M.level += (Math.min(1, rms * 4) - M.level) * .08;
    M.low += (b / n / 255 - M.low) * .25;
    const tr = player.tr, per = 60 / tr.bpm, ph = (player.pos() - tr.phase) / per, f = ph - Math.floor(ph);
    M.beat = Math.floor(ph); M.frac = f;
    const gate = Math.min(1, Math.max(0, (M.low - .35) / .3));
    M.kick = Math.exp(-f * per / .17) * gate;
    return M;
  };
  return M;
}
