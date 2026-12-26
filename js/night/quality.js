// night · the quality governor. it watches how long frames take (the mean over 2 s windows) and,
// when the night can't keep up, steps down one rung at a time: the world canvas's resolution first, then the light
// canvas's, then the number of blades, then the bloom's widest pass. a step that doesn't help (a display capped at
// 30 Hz, say) is taken back and it stops stepping down. it climbs back after a smooth stretch (two rungs when frames
// are well inside budget), and waits longer each time a climb fails. where it starts: a computer at the top (the
// governor catches a slow one in seconds); a phone one rung down; a phone with a weak gpu (read from the renderer
// string: older mali, adreno 6xx below 620, powervr) or 2 GB on the light's own rungs, so it isn't janky through the
// turn. the network says nothing about the gpu and isn't asked; nor are safari's clamped core count or chrome's
// rounded memory (a 6 GB android reports 4). a frame that stalls skips two rungs.
// ?tier=n pins a rung (0 is full quality)
const TIERS = [
  { world: 2, light: 2, blades: 1, bloom: 0 },
  { world: 1.5, light: 2, blades: 1, bloom: 0 },
  { world: 1.25, light: 2, blades: 1, bloom: 0 },
  { world: 1, light: 2, blades: 1, bloom: 0 },
  { world: 1, light: 1.5, blades: 1, bloom: 0 },
  { world: 1, light: 1.25, blades: 1, bloom: 0 },
  { world: 1, light: 1.25, blades: .7, bloom: 0 },
  { world: 1, light: 1, blades: .5, bloom: 1 },
];
// ms per frame: two windows slower than SLOW (or one slower than STALL) step down; FAST for `wait` ms tries a step up
const SLOW = 21, STALL = 40, FAST = 18, WIN = 2000, SETTLE = 2500, UP_OK = 4000, UP_MAX = 120000;

function createQuality() {
  const q = new URLSearchParams(location.search), pin = q.has('tier') ? Math.max(0, Math.min(TIERS.length - 1, +q.get('tier') | 0)) : -1;
  const mobile = innerWidth <= 640 || matchMedia('(pointer: coarse)').matches;
  // only a real budget phone: chrome rounds memory down to a power of two, so 2 means under 3 GB
  const tiny = (navigator.deviceMemory || 8) <= 2;
  let gpu = '', weak = false, low = mobile && tiny;
  const LOW = 5;
  // what each canvas would use at full quality (the canvases fill it in), so a rung that changes nothing is skipped
  const base = { world: 2, light: 2 };
  const subs = new Set();
  let tier = 0, age = 0, acc = 0, n = 0, last = 0, slowRun = 0, smooth = 0, wait = UP_OK, trial = null, floor = -1;

  const eff = i => { const T = TIERS[i]; return [Math.min(base.world, T.world), Math.min(base.light, T.light), T.blades, T.bloom].join(); };
  // the next rung down (dir 1) or up (-1) that actually changes something
  const next = (from, dir) => {
    const e = eff(from); let i = from;
    do i += dir; while (i >= 0 && i < TIERS.length && eff(i) === e);
    return i >= 0 && i < TIERS.length ? i : from;
  };
  const go = (i, why) => {
    if (i === tier) return;
    const was = tier; tier = i; age = acc = n = slowRun = smooth = 0;
    console.info(`[q] tier ${was} → ${i} (${why}, ${last.toFixed(1)} ms)`);
    subs.forEach(f => f(TIERS[tier], tier));
  };

  const Q = {
    get tier() { return tier; },
    get T() { return TIERS[tier]; },
    base,
    on(f) { subs.add(f); return () => subs.delete(f); },
    // the world's gl, once: what gpu this is (chrome masks gl.RENDERER behind the debug extension)
    probe(gl) {
      if (gpu || !gl) return;
      const r = String(gl.getParameter(gl.RENDERER) || ''), ext = /^webkit webgl$/i.test(r) && gl.getExtension('WEBGL_debug_renderer_info');
      gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || r) : r;
      weak = /PowerVR|Mali-T|Mali-G(3\d|5[0-7])\b|Adreno\D{0,8}([1-5]\d\d|6[01]\d)\b/i.test(gpu);
      low = mobile && (tiny || weak);
    },
    // a fresh night: start where this device should, and forget what the last one learned
    reset() {
      age = acc = n = last = slowRun = smooth = 0; wait = UP_OK; trial = null; floor = -1;
      go(pin >= 0 ? pin : low ? LOW : mobile ? next(0, 1) : 0, pin >= 0 ? 'pinned' : 'start');
    },
    // once a frame, with the time since the last one (ms)
    tick(dt) {
      // a stall (tab away, a scroll back, a texture upload or a shader compiling) says nothing about the steady cost
      if (pin >= 0 || !(dt > 0) || dt > 120) return;
      age += dt;
      if (age < SETTLE) return;
      acc += dt; n++;
      if (acc < WIN) return;
      const m = last = acc / n; acc = n = 0;
      if (trial) {
        const t = trial; trial = null;
        if (t.down && m > t.m * .9) { floor = t.from; go(t.from, 'no gain'); return; }
        if (!t.down && m > SLOW) { wait = Math.min(UP_MAX, wait * 2); go(t.from, 'climb failed'); return; }
      }
      slowRun = m > SLOW ? slowRun + 1 : 0;
      if ((slowRun >= 2 || m > STALL) && (floor < 0 || tier < floor)) {
        // well under 25 fps: two rungs at once, so a weak phone finds its level in seconds, not half a minute
        const one = next(tier, 1), i = m > STALL && (floor < 0 || one < floor) ? next(one, 1) : one;
        if (i !== tier) { trial = { down: true, from: tier, m }; go(i, m > STALL ? 'stall' : 'slow'); }
        return;
      }
      smooth = m < FAST ? smooth + WIN : 0;
      if (smooth >= wait && tier > 0) {
        // well inside the budget: two rungs at once, so a start a rung or two low sharpens in seconds
        const one = next(tier, -1), i = m < FAST * .7 ? next(one, -1) : one;
        if (i !== tier) { trial = { down: false, from: tier, m }; go(i, 'smooth'); }
      }
    },
    state: () => ({ tier, last: +last.toFixed(1), ...TIERS[tier], base: { ...base }, mobile, tiny, gpu, weak, low, pin, floor }),
    // debug: force a rung
    set(i) { go(Math.max(0, Math.min(TIERS.length - 1, i | 0)), 'set'); },
  };
  return Q;
}

export const quality = createQuality();
