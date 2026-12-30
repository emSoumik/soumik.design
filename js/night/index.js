// night mode: the evening and the night garden over the hero (scene.js tells the story, takes.js how the day turns).
// main.js fetches this chunk on idle and builds the night ahead (mountNight: two webgl2 canvases whose programs compile
// in the background, nothing sized, nothing drawn), so a press only has to start it. throws where webgl2 isn't there.
import { createNight } from './core.js';
import { createScene } from './scene.js';

// a frame for the page between the pieces of the build, so a press (or a scroll) paints while the night is put together
const breathe = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

// the sound (with its music, pad and train) comes in behind the night, so the valley's own code lands sooner. what's
// asked of it meanwhile is kept and replayed; the rest (chimes, haptics) has nothing to answer yet
function laterSound() {
  let S = null, at = null, level = null, pressed = null;
  const nil = () => {};
  const idle = {
    start(X) { at = X; }, stop() { at = null; pressed = null; }, scroll(v) { level = v; }, toggle(on) { pressed = { on, t: performance.now() }; },
    turn: nil, unlock: nil, update: nil, chime: nil, guest: nil, haptic: nil, rustle: nil, musicOn: nil, trainTake: nil,
  };
  import('./sound.js').then(m => {
    S = m.createSound();
    if (level != null) S.scroll(level);
    if (at) S.start(at);
    // the press's own note, unless the moment has passed
    if (pressed && performance.now() - pressed.t < 1500) S.toggle(pressed.on);
  }, e => console.warn('[night] no sound', e));
  return new Proxy(idle, { get: (_, k) => (S || idle)[k] });
}

// rearm: called when a night built ahead (never shown) loses its gpu context, so main.js builds a fresh one on the next
// press. prefetch: fetch the night's pictures now. drift: whether planting may drift the day into evening.
// lazy: built ahead on a phone; its programs only compile now if the driver can do it off the main thread
// (KHR_parallel_shader_compile), otherwise on the press (scene.warm). onProgress(0 … 1): how ready it is, for the cue
export async function mountNight(button, { rearm, prefetch = false, drift = true, clear = null, onLoading = null, onProgress = null, lazy = false, fallen = null, hold = null, waiting = null, sunFrom = null, sunTaken = null } = {}) {
  // what the night adds to the page, so a night that never showed can be taken out whole. the build yields between
  // its pieces, so only what each piece added counts (the page may add its own nodes meanwhile)
  const nodes = () => [...document.head.children, ...document.body.children, ...(document.querySelector('.seam')?.children || [])];
  const mine = [];
  const piece = f => { const before = new Set(nodes()); const v = f(); mine.push(...nodes().filter(n => !before.has(n))); return v; };
  const N = piece(() => createNight(button));
  onProgress?.(.3);
  await breathe();
  const sound = laterSound();
  const scene = piece(() => createScene(N, { sound, seed: 5, guests: 'glass', drift, clear, onLoading, fallen, hold, waiting, sunFrom, sunTaken }));
  onProgress?.(.42);
  await breathe();
  const { world, light } = scene.X;
  // a lost gpu context (a phone reclaiming memory, a driver reset) can't be drawn back: give the page its day back and
  // put the moon away rather than leave a black hero. a night built ahead that never showed is just built again
  let gone = false;
  const lost = e => {
    if (gone) return; gone = true;
    if (e instanceof Error) console.warn('night unavailable', e);
    const fresh = !scene.started();
    try { scene.halt(); } catch {}
    onLoading?.(false, false);
    clear?.release?.();
    const root = document.documentElement;
    root.classList.remove('nt-on', 'nt-lock', 'nt-dark', 'nt5-on', 'nt5-drift', 'nt5-shut', 'nt5-moon', 'nt-loading', 'nt-loaded');
    delete root.dataset.theme;
    document.querySelectorAll('canvas.nt-layer').forEach(c => { c.style.display = 'none'; });
    const g = document.getElementById('garden'); if (g) g.style.visibility = '';
    sound.stop?.();
    if (fresh && rearm && !(e instanceof Error && !/context lost/.test(e.message))) { mine.forEach(n => n.remove()); rearm(); return; }
    button.hidden = true;
  };
  // the seam's blooms only show once it's dark, so their code can follow the night in
  import('./seam.js').then(m => { if (!gone) piece(() => m.nightSeam()); }, e => console.warn('[night] no seam', e));
  [world.canvas, light.canvas].forEach(c => c.addEventListener('webglcontextlost', lost, { once: true }));
  // start the sunset as soon as world's core shaders settle; light settles in parallel while the 4.6 s evening plays
  // seam blooms bake lazily inside seam.js only once dark and near the viewport
  // the cue follows the driver where it can tell (the share of programs built), and creeps where it can't
  let warmed = null;
  const warm = () => warmed ||= (() => {
    const t0 = performance.now();
    const tick = () => {
      if (scene.isReady() || gone) return;
      const f = world.progress() ?? 1 - Math.exp(-(performance.now() - t0) / 1600);
      onProgress?.(.42 + .53 * Math.min(1, f));
      setTimeout(tick, 100);
    };
    tick();
    // dev: ?nthold=ms keeps the night 'not ready' that long, to watch the wait with the page free
    const hold = import.meta.env.DEV ? +new URLSearchParams(location.search).get('nthold') || 0 : 0;
    return world.settle().then(() => hold && new Promise(r => setTimeout(r, hold))).then(() => {
      onProgress?.(1);
      scene.ready();
      light.settle().then(() => scene.lightReady(), lost);
    }, lost);
  })();
  scene.warm = warm;
  if (!lazy || world.parallel) warm();
  if (prefetch) light.load();
  if ((import.meta.env.DEV || import.meta.env.PUBLIC_PREVIEW)) dev(N, scene, sound);
  return scene;
}

// dev only: "n" plays the toggle, "m" the music, "t" sends a train; __night for the console
function dev(N, scene, sound) {
  window.__night = { N, scene, sound };
  addEventListener('keydown', e => {
    if (e.target.closest?.('input, textarea, [contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'n') scene.toggle();
    if (e.key === 'm') sound.musicOn(!sound.musicOn());
    if (e.key === 't') { sound.trainTake(null, true); scene.X?.world?.sendTrain?.(.02); }
  });
}
