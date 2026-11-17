// night mode: the evening and the night garden over the hero (scene.js tells the story). main.js fetches this chunk on
// idle; mountNight() builds the night (two webgl2 canvases, its sound) only when it's wanted: the moon pressed, or a
// visitor who has planted enough for the day to start drifting into evening. throws where webgl2 isn't there.
import { createNight } from './core.js';
import { createScene } from './scene.js';
import { createSound } from './sound.js';
import { nightSeam } from './seam.js';

export function mountNight(button) {
  const N = createNight(button);
  const sound = createSound();
  const scene = createScene(N, { sound, seed: 5, guests: 'glass' });
  nightSeam();
  // a lost gpu context (a phone reclaiming memory, a driver reset) can't be drawn back: give the page its day back and
  // put the moon away rather than leave a black hero
  const lost = () => {
    try { scene.halt(); } catch {}
    const root = document.documentElement;
    root.classList.remove('nt-on', 'nt-lock', 'nt-dark', 'nt5-on', 'nt5-drift', 'nt5-shut', 'nt5-moon');
    delete root.dataset.theme;
    document.querySelectorAll('canvas.nt-layer').forEach(c => { c.style.display = 'none'; });
    const g = document.getElementById('garden'); if (g) g.style.visibility = '';
    sound.stop?.();
    button.hidden = true;
  };
  document.querySelectorAll('canvas.nt5-gl, canvas.nt5-world').forEach(c => c.addEventListener('webglcontextlost', lost, { once: true }));
  if (import.meta.env.DEV) dev(N, scene, sound);
  return scene;
}

// dev only: "n" plays the toggle, "m" the music; __night for the console (see PLAN.md in js/night-prototype if present)
function dev(N, scene, sound) {
  window.__night = { N, scene, sound };
  addEventListener('keydown', e => {
    if (e.target.closest?.('input, textarea, [contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'n') scene.toggle();
    if (e.key === 'm') sound.musicOn(!sound.musicOn());
  });
  import('./mixer.js').then(m => m.mixer(sound)).catch(() => {});
}
