import { getDeviceProfile } from '../device.js';

const TIERS = [
  { world: 2,    light: 2,    blades: 1,   bloom: 0, skyScale: 1,    qual: 2 },
  { world: 1.5,  light: 1.75, blades: 1,   bloom: 0, skyScale: 1,    qual: 2 },
  { world: 1.25, light: 1.5,  blades: 1,   bloom: 1, skyScale: 0.92, qual: 1 },
  { world: 1,    light: 1.5,  blades: .85, bloom: 1, skyScale: 0.88, qual: 1 },
  { world: 1,    light: 1.25, blades: .75, bloom: 1, skyScale: 0.84, qual: 1 },
  { world: 1,    light: 1.1,  blades: .65, bloom: 2, skyScale: 0.8,  qual: 0 },
  { world: 1,    light: 1,    blades: .55, bloom: 2, skyScale: 0.78, qual: 0 },
  { world: 0.85, light: 0.85, blades: .45, bloom: 2, skyScale: 0.7,  qual: 0 },
];
const WEAK_GPU = /PowerVR|IMG\s*B|Mali-T|Mali-G(3\d|5[0-7]|68|71|72)\b|Adreno\D{0,8}([1-5]\d\d|6[0-3]\d|64[02]|702)\b|SwiftShader|llvmpipe/i;
const SLOW = 21, STALL = 40, FAST = 18, WIN = 2000, SETTLE = 2500, UP_OK = 4000, UP_MAX = 120000;

function createQuality() {
  const q = new URLSearchParams(location.search);
  const pin = q.has('tier') ? Math.max(0, Math.min(TIERS.length - 1, +q.get('tier') | 0)) : -1;
  const profile = getDeviceProfile();
  const mobile = profile.mobile, tiny = profile.tinyMem;
  // the tier is the device's alone (memory, cores, gpu, frame times). a slow network changes what's fetched, never this
  let gpu = '', weak = false, low = profile.lowEnd;
  // an iphone starts a step from the top, as it always has; android phones vary more, so they start lower and climb
  const MOBILE_START = profile.android ? 2 : 1, LOW_START = 6;
  const base = { world: 2, light: 2 };
  const subs = new Set();
  let tier = 0, age = 0, acc = 0, n = 0, last = 0, slowRun = 0, smooth = 0, wait = UP_OK, trial = null, floor = -1;

  const eff = i => {
    const T = TIERS[i];
    return [Math.min(base.world, T.world), Math.min(base.light, T.light), T.blades, T.bloom, T.skyScale, T.qual].join();
  };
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

  return {
    get tier() { return tier; },
    get T() { return TIERS[tier]; },
    get low() { return low; },
    base,
    on(f) { subs.add(f); return () => subs.delete(f); },
    probe(gl) {
      if (gpu || !gl) return;
      const r = String(gl.getParameter(gl.RENDERER) || ''), ext = /^webkit webgl$/i.test(r) && gl.getExtension('WEBGL_debug_renderer_info');
      gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || r) : r;
      weak = WEAK_GPU.test(gpu);
      low = profile.lowEnd || (mobile && weak);
    },
    reset() {
      age = acc = n = last = slowRun = smooth = 0; wait = UP_OK; trial = null; floor = -1;
      const start = pin >= 0 ? pin : low ? LOW_START : mobile ? MOBILE_START : 0;
      go(start, pin >= 0 ? 'pinned' : 'start');
    },
    // climb: false holds a step up (a weak device doesn't resize in the middle of the turn)
    tick(dt, climb = true) {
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
        const one = next(tier, 1), i = m > STALL && (floor < 0 || one < floor) ? next(one, 1) : one;
        if (i !== tier) { trial = { down: true, from: tier, m }; go(i, m > STALL ? 'stall' : 'slow'); }
        return;
      }
      smooth = m < FAST ? smooth + WIN : 0;
      if (climb && smooth >= wait && tier > 0) {
        const one = next(tier, -1), i = m < FAST * .7 ? next(one, -1) : one;
        if (i !== tier) { trial = { down: false, from: tier, m }; go(i, 'smooth'); }
      }
    },
    state: () => ({ tier, last: +last.toFixed(1), ...TIERS[tier], base: { ...base }, mobile, tiny, gpu, weak, low, pin, floor, profile }),
    set(i) { go(Math.max(0, Math.min(TIERS.length - 1, i | 0)), 'set'); },
  };
}

export const quality = createQuality();
