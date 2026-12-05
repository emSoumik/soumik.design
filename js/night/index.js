// night mode: the evening and the night garden over the hero (scene.js tells the story, takes.js how the day turns).
// main.js fetches this chunk on idle and builds the night ahead (mountNight: two webgl2 canvases whose programs compile
// in the background, nothing sized, nothing drawn), so a press only has to start it. throws where webgl2 isn't there.
import { createNight } from './core.js';
import { createScene } from './scene.js';
import { createSound } from './sound.js';
import { nightSeam } from './seam.js';
import { blooms } from './bloom.js';

// rearm: called when a night built ahead (never shown) loses its gpu context, so main.js builds a fresh one on the next
// press. prefetch: fetch the night's pictures now. drift: whether planting may drift the day into evening
export function mountNight(button, { rearm, prefetch = false, drift = true, still = f => (window.requestIdleCallback || (g => g()))(f, { timeout: 4000 }) } = {}) {
  // what the night adds to the page, so a night that never showed can be taken out whole
  const nodes = () => [...document.head.children, ...document.body.children, ...(document.querySelector('.seam')?.children || [])];
  const before = new Set(nodes());
  const N = createNight(button);
  const sound = createSound();
  const scene = createScene(N, { sound, seed: 5, guests: 'glass', drift });
  nightSeam();
  const mine = nodes().filter(n => !before.has(n));
  const { world, light } = scene.X;
  // a lost gpu context (a phone reclaiming memory, a driver reset) can't be drawn back: give the page its day back and
  // put the moon away rather than leave a black hero. a night built ahead that never showed is just built again
  let gone = false;
  const lost = e => {
    if (gone) return; gone = true;
    if (e instanceof Error) console.warn('night unavailable', e);
    const fresh = !scene.started();
    try { scene.halt(); } catch {}
    const root = document.documentElement;
    root.classList.remove('nt-on', 'nt-lock', 'nt-dark', 'nt5-on', 'nt5-drift', 'nt5-shut', 'nt5-moon');
    delete root.dataset.theme;
    document.querySelectorAll('canvas.nt-layer').forEach(c => { c.style.display = 'none'; });
    const g = document.getElementById('garden'); if (g) g.style.visibility = '';
    sound.stop?.();
    if (fresh && rearm && !(e instanceof Error && !/context lost/.test(e.message))) { mine.forEach(n => n.remove()); rearm(); return; }
    button.hidden = true;
  };
  [world.canvas, light.canvas].forEach(c => c.addEventListener('webglcontextlost', lost, { once: true }));
  // the clock runs once every program is built and drawn once; a broken one means no night
  // then the seam's sprites (a gl context, a compile, nine readbacks) are baked by day on a still page, after the world's compile so
  // the two never share a frame, and turning dark never waits on them
  Promise.all([world.settle(), light.settle()]).then(() => { scene.ready(); setTimeout(() => still(() => blooms()), 1000); }, lost);
  if (prefetch) light.load();
  if ((import.meta.env.DEV || import.meta.env.PUBLIC_PREVIEW)) dev(N, scene, sound);
  return scene;
}

// dev only: "n" plays the toggle, "m" the music, "t" sends a train; __night for the console (see PLAN.md in js/night-prototype if present)
function dev(N, scene, sound) {
  window.__night = { N, scene, sound };
  addEventListener('keydown', e => {
    if (e.target.closest?.('input, textarea, [contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'n') scene.toggle();
    if (e.key === 'm') sound.musicOn(!sound.musicOn());
    if (e.key === 't') { sound.trainTake(null, true); scene.X?.world?.sendTrain?.(.02); }
  });
}
