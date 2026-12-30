// plays the walkthrough: one scene at a time, its cues on a pausable clock (the contract is in steps.ts)
import { STEPS, CURSOR_MS, type Cue } from './steps';

const W = 640, H = 400;
const REST = { x: 560, y: 340 }; // where the pointer waits, near the bottom right

export function mount(root: HTMLElement) {
  const one = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const all = (s: string) => [...root.querySelectorAll<HTMLElement>(s)];
  const stage = one('[data-stage]'), view = one('[data-view]'), world = one('[data-world]');
  const cursor = one<SVGSVGElement>('[data-cursor]'), ripple = one('[data-ripple]'), play = one('[data-play]');
  const scenes = all('.go-scene'), caps = all('[data-cap]'), chaps = all('[data-chap]'), fills = all('[data-fill]');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let step = 0, t = 0, next = 0; // step on show, ms into it, first cue not yet run
  let wants = !still, ended = false, seen = false;
  let raf = 0, last = 0, press = 0;
  let at = REST;
  let under: HTMLElement | null = null; // the target the pointer was last sent to
  let cam = { x: W / 2, y: H / 2, k: 1 };

  const scene = () => scenes.find((s) => s.dataset.scene === STEPS[step].id);
  const target = (name: string) => scene()?.querySelector<HTMLElement>(`[data-t="${name}"]`) ?? null;

  // offsets, not rects: the camera and any running transform don't skew them
  function centre(el: HTMLElement) {
    const top = scene();
    let x = el.offsetWidth / 2, y = el.offsetHeight / 2;
    for (let n: HTMLElement | null = el; n && n !== top; n = n.offsetParent as HTMLElement | null) {
      x += n.offsetLeft; y += n.offsetTop;
      // the scrolled pane moves by translate, which offsets don't see (scenes.css)
      if (n.classList.contains('go-scroll') && top?.dataset.state?.includes('scrolled')) y -= 106;
    }
    return { x, y };
  }

  function frame(glide: boolean) {
    const fit = view.clientWidth / W;
    if (!fit) return;
    const k = cam.k > 1 && view.clientWidth < 500 ? cam.k * 1.06 : cam.k;
    // never past an edge of the world
    const clamp = (v: number, size: number) => Math.min(0, Math.max(size - size * k, v));
    const x = clamp(W / 2 - cam.x * k, W), y = clamp(H / 2 - cam.y * k, H);
    world.classList.toggle('is-moving', glide);
    world.style.transform = `translate(${x * fit}px, ${y * fit}px) scale(${fit * k})`;
  }

  function point(p: { x: number; y: number }, glide: boolean) {
    at = p;
    cursor.classList.toggle('is-moving', glide);
    cursor.style.transform = `translate(${p.x}px, ${p.y}px)`;
  }

  function click() {
    ripple.style.translate = `${at.x}px ${at.y}px`;
    ripple.classList.remove('is-on');
    void ripple.offsetWidth;
    ripple.classList.add('is-on');
    const el = under;
    if (!el) return;
    el.setAttribute('data-down', '');
    press = window.setTimeout(() => el.removeAttribute('data-down'), 160);
  }

  // state first, so the camera and pointer measure what it leaves behind
  function run(c: Cue, live: boolean) {
    const s = scene();
    if (!s) return;
    if (c.set) s.dataset.state = [s.dataset.state, c.set].filter(Boolean).join(' ');
    if (c.zoom !== undefined) {
      const el = c.zoom ? target(c.zoom) : null;
      if (el) cam = { ...centre(el), k: c.k ?? cam.k };
      else if (!c.zoom) cam = { x: W / 2, y: H / 2, k: 1 };
      frame(live);
    }
    if (c.cursor) {
      const el = target(c.cursor);
      if (el) { under = el; point(centre(el), live); }
    }
    if (c.click && live) click();
  }

  function bars() {
    const done = still ? 1 : Math.min(1, t / STEPS[step].ms);
    fills.forEach((f, i) => { f.style.transform = `scaleX(${i < step ? 1 : i > step ? 0 : done})`; });
  }

  function button() {
    const icon = ended ? 'replay' : wants ? 'pause' : 'play';
    play.dataset.icon = icon;
    play.setAttribute('aria-label', icon[0].toUpperCase() + icon.slice(1));
  }

  // start step i from a clean scene
  function load(i: number) {
    step = i; t = 0; next = 0; ended = false; under = null;
    clearTimeout(press);
    ripple.classList.remove('is-on');
    // hidden while wiped, so nothing transitions backwards on a replay
    scenes.forEach((s) => {
      s.hidden = true;
      delete s.dataset.state;
      s.querySelectorAll('[data-down]').forEach((el) => el.removeAttribute('data-down'));
    });
    void world.offsetWidth;
    const s = scene();
    if (s) s.hidden = false;
    cam = { x: W / 2, y: H / 2, k: 1 };
    frame(false);
    point(REST, false);
    void world.offsetWidth; // settle there before any glide
    caps.forEach((c, n) => c.toggleAttribute('data-on', n === i));
    chaps.forEach((c, n) => (n === i ? c.setAttribute('aria-current', 'step') : c.removeAttribute('aria-current')));
    if (still) STEPS[i].cues.forEach((c) => run(c, false));
    bars();
    button();
  }

  function tick(now: number) {
    raf = 0;
    t += Math.min(100, now - last);
    last = now;
    const { cues, ms } = STEPS[step];
    while (next < cues.length && cues[next].at <= t) run(cues[next++], true);
    bars();
    if (t >= ms) {
      if (step < STEPS.length - 1) load(step + 1);
      else { ended = true; wants = false; button(); }
    }
    sync();
  }

  // the clock runs only while wanted, on screen and in front
  function sync() {
    const go = wants && seen && !document.hidden && !ended;
    if (go && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    } else if (!go && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  function toggle() {
    if (still) return;
    if (ended) { load(0); wants = true; }
    else wants = !wants;
    button();
    sync();
  }

  function from(i: number) {
    wants = !still;
    load(i);
    sync();
  }

  root.classList.toggle('go-still', still);
  root.style.setProperty('--go-glide', `${CURSOR_MS}ms`);
  play.addEventListener('click', toggle);
  stage.addEventListener('click', toggle);
  chaps.forEach((c, i) => c.addEventListener('click', () => from(i)));
  root.addEventListener('fx:guide', () => from(0));
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver((es) => {
    seen = es[es.length - 1].intersectionRatio >= .5;
    sync();
  }, { threshold: [0, .5] }).observe(view);
  new ResizeObserver(() => frame(false)).observe(view);
  load(0);
}
