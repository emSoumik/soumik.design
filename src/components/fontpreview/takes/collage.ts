// take 3: type collage. mount() runs once on load for every take and stays idle unless this one is on; the dev bar flips takes
// live (fp:take), so it starts and stops itself. motion is transform and opacity only, and none of it runs under reduced motion
const LETTERS = ['G', 'I', 'F', 'J', 'अ'];

export function mount(root: HTMLElement) {
  let stop: (() => void) | null = null;

  const start = () => {
    const stage = root.querySelector<HTMLElement>('.fp-stage');
    const live = root.querySelector<HTMLElement>('[data-c-live]');
    const lamp = root.querySelector<HTMLElement>('[data-c-lamp]');
    const decos = [...root.querySelectorAll<HTMLElement>('.fp-deco[data-take="3"][data-at="hero"], .fp-deco[data-take="3"][data-at="stage"]')];
    const cleanups: Array<() => void> = [];

    // the demo drives the poster: the bulb lights while a preview is open, the big Aa follows the font you arrowed to
    const sync = () => {
      if (!stage) return;
      root.toggleAttribute('data-c-open', stage.hasAttribute('data-open'));
      const f = stage.dataset.font ?? '0';
      root.dataset.cFont = f;
      if (live) live.textContent = LETTERS[Number(f)] ?? 'A';
    };
    if (stage) {
      const mo = new MutationObserver(sync);
      mo.observe(stage, { attributes: true, attributeFilter: ['data-open', 'data-font'] });
      cleanups.push(() => mo.disconnect());
      sync();
    }

    // tap the lamp to switch it on or off
    if (lamp) {
      const tap = () => root.toggleAttribute('data-c-lamp');
      lamp.addEventListener('click', tap);
      cleanups.push(() => lamp.removeEventListener('click', tap));
    }

    // a gentle parallax on the Aa, the bulb and the photo: one pointer read, applied once per frame
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!calm && matchMedia('(hover: hover) and (pointer: fine)').matches) {
      let x = 0, y = 0, raf = 0;
      const frame = () => {
        raf = 0;
        decos.forEach((d) => { d.style.setProperty('--px', x.toFixed(3)); d.style.setProperty('--py', y.toFixed(3)); });
      };
      const move = (e: PointerEvent) => {
        x = (e.clientX / innerWidth - .5) * 2;
        y = (e.clientY / innerHeight - .5) * 2;
        if (!raf) raf = requestAnimationFrame(frame);
      };
      addEventListener('pointermove', move, { passive: true });
      cleanups.push(() => {
        removeEventListener('pointermove', move);
        if (raf) cancelAnimationFrame(raf);
        decos.forEach((d) => { d.style.removeProperty('--px'); d.style.removeProperty('--py'); });
      });
    }

    return () => {
      cleanups.forEach((c) => c());
      root.removeAttribute('data-c-open');
      root.removeAttribute('data-c-lamp');
      delete root.dataset.cFont;
    };
  };

  const update = () => {
    const on = root.dataset.take === '3';
    if (on && !stop) stop = start();
    else if (!on && stop) { stop(); stop = null; }
  };
  root.addEventListener('fp:take', update);
  update();
}
