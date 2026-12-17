// take 4: doodle and print. mount() runs once on load for every take; it stays idle unless this take is on, and starts or stops
// when the dev bar flips the look ('fp:take'). the doodles draw themselves once when their section comes into view, wiggle when
// touched, the cat reacts to the demo, and the landscape's clouds drift only while it's on screen. motion is transform and opacity.
export function mount(root: HTMLElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let stop: (() => void) | null = null;

  const start = () => {
    const decos = [...root.querySelectorAll<HTMLElement>('.fp-deco[data-take="4"]')];
    const cleanups: (() => void)[] = [];

    // draw once when first seen (reduced motion: the CSS never hides them, so there is nothing to do)
    const draw = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) { (e.target as HTMLElement).dataset.draw = '1'; draw.unobserve(e.target); }
    }, { threshold: 0.12 });
    decos.forEach((d) => (reduced ? (d.dataset.draw = '1') : draw.observe(d)));
    cleanups.push(() => draw.disconnect());

    // the landscape's clouds only run while the sheet is on screen
    const land = root.querySelector<HTMLElement>('.fp-deco[data-take="4"][data-at="install"]');
    if (land && !reduced) {
      const run = new IntersectionObserver(([e]) => { land.dataset.run = e.isIntersecting ? '1' : '0'; });
      run.observe(land);
      cleanups.push(() => run.disconnect());
    }

    // a wiggle on touch: hover on a mouse, tap on a finger
    const wig = (e: Event) => {
      const g = (e.target as Element).closest<SVGElement>('.dg');
      if (!g || reduced) return;
      const el = g.classList.contains('dg-cat') || g.classList.contains('dg-me') ? g : g.querySelector<SVGElement>('.dw');
      if (!el || el.classList.contains('is-wig')) return;
      el.classList.add('is-wig');
      el.addEventListener('animationend', () => el.classList.remove('is-wig'), { once: true });
    };
    decos.forEach((d) => { d.addEventListener('pointerover', wig); d.addEventListener('pointerdown', wig); });
    cleanups.push(() => decos.forEach((d) => { d.removeEventListener('pointerover', wig); d.removeEventListener('pointerdown', wig); }));

    // the cat: space (real or on screen) and the preview opening make it stir, a tap too
    const cat = root.querySelector<SVGElement>('.dg-cat');
    const stage = root.querySelector<HTMLElement>('.fp-stage');
    let t = 0;
    const stir = () => {
      if (!cat) return;
      cat.classList.remove('is-twitch');
      void cat.getBoundingClientRect();
      cat.classList.add('is-twitch');
      clearTimeout(t);
      t = window.setTimeout(() => cat.classList.remove('is-twitch'), 2600);
    };
    const key = (e: KeyboardEvent) => { if (e.code === 'Space' && stage && stage.getBoundingClientRect().bottom > 0 && stage.getBoundingClientRect().top < innerHeight) stir(); };
    const click = (e: Event) => { if ((e.target as Element).closest('[data-key="space"]')) stir(); };
    document.addEventListener('keydown', key);
    stage?.addEventListener('click', click);
    cat?.addEventListener('pointerdown', stir);
    let was = stage?.hasAttribute('data-open') ?? false;
    const mo = stage ? new MutationObserver(() => {
      const now = stage.hasAttribute('data-open');
      if (now && !was) stir();
      was = now;
    }) : null;
    mo?.observe(stage!, { attributes: true, attributeFilter: ['data-open'] });
    cleanups.push(() => { document.removeEventListener('keydown', key); stage?.removeEventListener('click', click); cat?.removeEventListener('pointerdown', stir); mo?.disconnect(); clearTimeout(t); });

    return () => cleanups.forEach((c) => c());
  };

  const sync = () => {
    const on = root.dataset.take === '4';
    if (on && !stop) stop = start();
    else if (!on && stop) { stop(); stop = null; }
  };
  root.addEventListener('fp:take', sync);
  sync();
}
