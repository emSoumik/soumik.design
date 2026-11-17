// night · the licensed track, for comparing in dev (the shipped night plays pad.js). Two tracks, streamed through two <audio> elements that hand over on a
// crossfade so the loop never seams (where the browser won't let an element play outside a tap, the track is fetched
// and decoded whole instead), played through one gain that follows the site's sound button, with an analyser at the
// end so the night can listen to what you hear (mute it and the light stops pulsing too). Watson's beat grid was measured offline (135 bpm, first beat at .27 s,
// its bass comes in on beat 16 at 7.38 s); the scene times the flowers' lift to that.
import { feel } from '../feel.js';

export const TRACKS = {
  // 96 kbps aac. a licensed track, not shipped: it stays in the untracked js/night-prototype/music folder and only dev
  // can play it (?music=track), to compare against the synthesized pad
  ambient: { file: import.meta.env.DEV ? 'ambient-edgerunners-96.m4a' : '', label: 'ambient', gain: .5, loop: [2, 64], xf: 4, bpm: 92.1, phase: .289 },
};
// dev only: a lazy glob, so a production build never sees the file (and finds nothing where the folder isn't there)
const FILES = import.meta.env.DEV ? import.meta.glob('../night-prototype/music/*.m4a', { query: '?url', import: 'default' }) : {};
const urls = {};

export function createMusic() {
  let ctx = null, master = null, trim = null, duckK = 1, lvl = 1, an = null, wave = null, spec = null, player = null, timer = 0;
  const bufs = {};
  const M = { level: 0, low: 0, kick: 0, beat: -1, frac: 0, track: null };

  const ensure = () => {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = feel.muted ? 0 : 1;
    // trim: the mix's level for the track times the duck while the train passes
    trim = ctx.createGain();
    an = ctx.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = .5;
    master.connect(trim); trim.connect(an); an.connect(ctx.destination);
    wave = new Float32Array(an.fftSize); spec = new Uint8Array(an.frequencyBinCount);
    feel.onMute(m => master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, .12));
    // away from the page: the context and any streaming element stop together, so they stay in step, and go on
    // together when the page is back
    feel.onAway(v => {
      const els = Object.values(decks).flat(2);
      if (v) { ctx.suspend().catch(() => {}); els.forEach(d => { if (!d.a.paused) { d.a.pause(); d.held = true; } }); }
      else { ctx.resume().catch(() => {}); els.forEach(d => { if (d.held) { d.held = false; d.a.play().catch(() => {}); } }); }
    });
    if (feel.away) ctx.suspend().catch(() => {});
    return ctx;
  };
  const url = name => urls[name];
  // resolves the file's dev url, or null where there is none (production, or the folder isn't there)
  const find = async name => {
    if (name in urls) return urls[name];
    const load = Object.entries(FILES).find(([k]) => k.endsWith('/' + TRACKS[name].file))?.[1];
    return (urls[name] = load ? await load() : null);
  };
  M.duck = k => { duckK = k; if (trim) trim.gain.setTargetAtTime(duckK * lvl, ctx.currentTime, .5); };
  M.level = v => { lvl = v; if (trim) trim.gain.setTargetAtTime(duckK * lvl, ctx.currentTime, .3); };
  M.load = name => bufs[name] ||= (async () => {
    const a = ensure(); if (!a) return null;
    try {
      if (!(await find(name))) return null;
      const r = await fetch(url(name));
      return await a.decodeAudioData(await r.arrayBuffer());
    } catch (e) { console.warn('[night] could not decode', name, e); return null; }
  })();
  // inside the toggle's own gesture, so the browser lets the sound start later
  M.unlock = () => { const a = ensure(); if (a && a.state === 'suspended' && !feel.away) a.resume(); };

  // a player: sources chained on a crossfade so the loop never seams. pos() is where in the track you are
  function start(name, buf, offset, fade) {
    const tr = TRACKS[name], [L0, L1] = tr.loop, xf = tr.xf, g = ctx.createGain(), now = ctx.currentTime;
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(tr.gain, now + fade);
    g.connect(master);
    const P = { name, tr, g, srcs: [], next: 0, alive: true };
    // one source from off, playing until the next takes over at L1
    const voice = (when, off) => {
      const s = ctx.createBufferSource(), v = ctx.createGain();
      s.buffer = buf; s.connect(v); v.connect(g);
      const end = when + (L1 - off), first = !P.srcs.length;
      v.gain.setValueAtTime(first ? 1 : 0, when);
      if (!first) v.gain.linearRampToValueAtTime(1, when + xf);
      v.gain.setValueAtTime(1, end - xf / 2); v.gain.linearRampToValueAtTime(0, end + xf / 2);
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
      g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + ms / 1000);
      P.srcs.forEach(v => { try { v.s.stop(t + ms / 1000 + .05); } catch {} });
    };
    return P;
  }

  // ---- streamed: two elements per track. it plays as soon as its first seconds are in, rather than after the whole
  // file has come down and been decoded. the idle one is cued a few seconds before it takes over
  // (a pair still fading out when the same track starts again is left to finish, and a second pair plays it)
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
  // resolves once it's actually playing; rejects where an element may not start without a tap
  const roll = (a, off) => new Promise((res, rej) => {
    const go = () => { a.currentTime = off; a.play().then(res, rej); };
    a.addEventListener('error', () => rej(a.error), { once: true });
    if (a.readyState >= 1) go(); else { a.addEventListener('loadedmetadata', go, { once: true }); a.preload = 'auto'; a.load(); }
  });
  async function stream(name, offset, fade) {
    const tr = TRACKS[name], [L0, L1] = tr.loop, xf = tr.xf, D = deck(name), g = ctx.createGain();
    g.gain.value = 0; g.connect(master);
    for (const d of D) { d.v.disconnect(); d.v.gain.cancelScheduledValues(0); d.v.gain.value = 0; d.v.connect(g); }
    const P = { name, tr, g, alive: true, cur: 0, next: 0, from: offset, at: 0 };
    const voice = async (i, off, first) => {
      const d = D[i];
      await roll(d.a, off);
      const now = ctx.currentTime, end = now + (L1 - off), vg = d.v.gain;
      vg.cancelScheduledValues(now); vg.setValueAtTime(first ? 1 : 0, now);
      if (!first) vg.linearRampToValueAtTime(1, now + xf);
      vg.setValueAtTime(1, end - xf / 2); vg.linearRampToValueAtTime(0, end + xf / 2);
      d.stopAt = end + xf / 2 + .05; d.cued = false;
      P.cur = i; P.next = end - xf / 2; P.from = off; P.at = now;
    };
    offset = Math.min(offset, L1 - xf - .1);
    try { await voice(0, offset, true); } catch (e) { g.disconnect(); D.busy = false; throw e; }
    const now = ctx.currentTime;
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(tr.gain, now + fade);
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
      g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + ms / 1000);
      setTimeout(() => { for (const d of D) { d.a.pause(); d.stopAt = 0; d.cued = false; } g.disconnect(); D.busy = false; }, ms + 80);
    };
    return P;
  }

  // play name from offset seconds; whatever was playing fades under it
  M.play = async (name, { offset = 0, fade = 1.2 } = {}) => {
    M.track = name;
    if (!name) { M.stop(900); return; }
    if (!ensure()) return;
    if (!(await find(name))) return;
    if (ctx.state === 'suspended' && !feel.away) ctx.resume();
    let P = null;
    if (streams) {
      try { P = await stream(name, offset, fade); }
      catch (e) { if (e?.name === 'NotAllowedError') streams = false; else console.warn('[night] could not stream', name, e); }
    }
    if (!P && !streams) {
      const buf = await M.load(name);
      if (buf && M.track === name) P = start(name, buf, offset, fade);
    }
    if (!P) return;
    if (M.track !== name) { P.stop(400); return; }
    player?.stop(900);
    player = P;
    clearInterval(timer); timer = setInterval(() => player?.tick(), 100);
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
