// PROTOTYPE (about lab) take 6 · stage: per-group read more, the stage that follows the reader (scenes picked by a
// reading line at 40% of the viewport), its index, the problem statement linked both ways, one whyclub order that
// ticks in and opens step by step, and a quick look window that cycles fonts only while it can be seen
import { mountPeeks } from '../../../components/about/peek';
import { mountTags } from '../../../components/about/tags';
import { mountLive } from './live';

const still = matchMedia('(prefers-reduced-motion: reduce)');
const wide = matchMedia('(min-width: 1100px)');
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const TOP = 96;
const UNFOLD = 450;
const STAGGER = 60;
const TICK = 90;
const CYCLE = 2400;
const ORDER = ['brief', 'order', 'font', 'focus'];
// which group the index marks for each scene
const GROUP_OF: Record<string, string> = { brief: 'start', order: 'whyclub', font: 'fontpreview', focus: 'interests' };

export function mountStage6() {
  const root = document.querySelector<HTMLElement>('.t6');
  if (!root) return;
  const text = root.querySelector<HTMLElement>('.t6-text')!;
  const stage = root.querySelector<HTMLElement>('.t6-stage')!;
  const scenes = new Map(ORDER.map((k) => [k, root.querySelector<HTMLElement>(`[data-scene="${k}"]`)!]));
  const groups = [...root.querySelectorAll<HTMLElement>('.t6-grp')];
  const idx = [...root.querySelectorAll<HTMLAnchorElement>('[data-idx]')];

  mountPeeks(root);
  mountLive(root);
  mountTags(root, text, { offset: TOP });

  const go = (top: number) => scrollTo({ top, behavior: still.matches ? 'instant' : 'smooth' });

  // ---- read more: each group's quick paragraphs open into their full sections in place
  const timers = new WeakMap<HTMLElement, number[]>();
  const clear = (p: HTMLElement) => { (timers.get(p) || []).forEach(clearTimeout); timers.set(p, []); };
  function setPart(p: HTMLElement, open: boolean, delay = 0) {
    clear(p);
    const run = () => {
      p.querySelector<HTMLElement>('.t6-unf')!.inert = !open;
      p.querySelector<HTMLElement>('.t6-lw')!.inert = open;
      p.removeAttribute('data-done');
      p.toggleAttribute('data-open', open);
      if (open) timers.get(p)!.push(window.setTimeout(() => { p.dataset.done = ''; }, still.matches ? 0 : UNFOLD));
    };
    if (delay && !still.matches) timers.get(p)!.push(window.setTimeout(run, delay)); else run();
  }
  for (const g of groups) {
    const more = g.querySelector<HTMLButtonElement>('.t6-more')!;
    const label = more.querySelector<HTMLElement>('.t6-more-t')!;
    const parts = [...g.querySelectorAll<HTMLElement>('.t6-part')];
    more.addEventListener('click', () => {
      const open = more.getAttribute('aria-expanded') !== 'true';
      if (!open) {
        const top = g.getBoundingClientRect().top;
        if (top < 0) scrollTo({ top: scrollY + top - TOP, behavior: 'instant' });
      }
      parts.forEach((p, i) => setPart(p, open, open ? i * STAGGER : 0));
      more.setAttribute('aria-expanded', String(open));
      label.textContent = open ? 'Show less' : 'Read more';
    });
  }

  // ---- where the scenes live: the stage on desktop, inline cards below 1100. the inline
  // script in V6.astro already did the narrow move before first paint; this keeps it right across a resize
  function home() {
    if (wide.matches) {
      for (const k of ORDER) stage.appendChild(scenes.get(k)!);
      current = '';
      pick();
    } else {
      for (const s of root!.querySelectorAll<HTMLElement>('[data-slot]')) {
        const sc = scenes.get(s.dataset.slot!)!;
        s.appendChild(sc);
        sc.inert = false;
        sc.removeAttribute('aria-hidden');
        sc.removeAttribute('data-on');
      }
    }
    syncFont();
  }

  // ---- the stage follows a reading line at 40% of the viewport
  let current = '';
  function show(k: string) {
    if (k === current || !wide.matches) return;
    current = k;
    for (const [key, sc] of scenes) {
      const on = key === k;
      sc.toggleAttribute('data-on', on);
      sc.inert = !on;
      if (on) sc.removeAttribute('aria-hidden'); else sc.setAttribute('aria-hidden', 'true');
    }
    const g = GROUP_OF[k];
    for (const a of idx) {
      if (a.dataset.idx === g) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
    if (k === 'order') tick();
    syncFont();
  }
  // a press on the phrase holds the brief until the reader crosses the next line
  // markers in reading order: each group, plus the vayu part (its quick paragraph or, open, its full section)
  const vayu = root.querySelector<HTMLElement>('.t6-part[data-sec="vayu"]')!;
  const markers: [HTMLElement, string][] = [
    [groups[0], 'brief'], [vayu, 'brief'], [groups[1], 'order'], [groups[2], 'font'], [groups[3], 'focus'],
  ];
  let held = '';
  function pick() {
    if (!wide.matches) return;
    const line = innerHeight * .4;
    let k = 'brief';
    for (const [el, key] of markers) if (el.getBoundingClientRect().top <= line) k = key;
    show(held || k);
  }
  let holdUntil = 0;
  const hold = (k: string) => { held = k; holdUntil = performance.now() + 1400; show(k); setTimeout(() => { if (performance.now() >= holdUntil) { held = ''; pick(); } }, 1420); };
  const io = new IntersectionObserver(() => { if (performance.now() > holdUntil) held = ''; pick(); }, { rootMargin: '-40% 0px -60% 0px' });
  markers.forEach(([el]) => io.observe(el));
  addEventListener('resize', pick);
  // a jump (keys, the index, find in page) can skip past every marker without crossing the line: check on scroll too
  let raf = 0;
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (performance.now() > holdUntil) held = ''; pick(); }); }, { passive: true });

  for (const a of idx) {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const g = groups.find((x) => x.dataset.group === a.dataset.idx)!;
      go(scrollY + g.getBoundingClientRect().top - TOP);
      g.focus({ preventScroll: true });
    });
  }

  // ---- the problem statement: the phrase in the text and the quote light each other
  const ph = root.querySelector<HTMLButtonElement>('.ph');
  const brief = root.querySelector<HTMLElement>('.t6-brief')!;
  let pinned = false;
  const lit = (on: boolean) => {
    const v = on || pinned;
    ph?.toggleAttribute('data-lit', v);
    brief.toggleAttribute('data-lit', v);
  };
  for (const el of [ph, brief]) {
    if (!el) continue;
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') lit(true); });
    el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') lit(false); });
  }
  if (ph) {
    ph.addEventListener('focus', () => lit(true));
    ph.addEventListener('blur', () => lit(false));
    ph.addEventListener('click', () => {
      pinned = !pinned;
      lit(false);
      if (!pinned) return;
      if (wide.matches) { hold('brief'); return; }
      const r = brief.closest<HTMLElement>('.t6-scene')!.getBoundingClientRect();
      if (r.top < 60 || r.bottom > innerHeight - 110) go(scrollY + r.top - innerHeight * .25);
    });
  }

  // ---- whyclub: dots fill in order once, then each step opens its line
  const order = scenes.get('order')!;
  const steps = [...order.querySelectorAll<HTMLButtonElement>('.t6-step')];
  let ticked = false;
  function tick() {
    if (ticked) return;
    ticked = true;
    order.querySelectorAll<HTMLElement>('.t6-trk > li').forEach((li, i) => {
      if (still.matches) li.dataset.on = '';
      else setTimeout(() => { li.dataset.on = ''; }, 200 + i * TICK);
    });
  }
  new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting || wide.matches) return;
    o.disconnect();
    tick();
  }, { threshold: .35 }).observe(order);
  const openStep = (b: HTMLButtonElement | null) => steps.forEach((s) => {
    s.setAttribute('aria-expanded', String(s === b));
    const w = s.nextElementSibling as HTMLElement | null;
    if (w?.classList.contains('t6-st-w')) w.inert = s !== b;
  });
  steps.forEach((b, i) => {
    b.addEventListener('click', () => openStep(b.getAttribute('aria-expanded') === 'true' ? null : b));
    b.addEventListener('pointerenter', (e) => { if (fine.matches && e.pointerType === 'mouse') openStep(b); });
    b.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const n = steps[(i + d + steps.length) % steps.length];
      n.focus();
      openStep(n);
    });
  });

  // ---- quick look: cycles fonts only while it can be seen and the tab is up; space, arrows or a press switch
  const ql = root.querySelector<HTMLButtonElement>('.t6-ql')!;
  const faces = [...ql.querySelectorAll<HTMLElement>('.t6-ql-face')];
  const names = ['Allo', 'Allo Display', 'Pixelify Sans'];
  const qlName = ql.querySelector<HTMLElement>('.t6-ql-name')!;
  const sr = root.querySelector<HTMLElement>('.t6-sr')!;
  let face = 0;
  let seen = false;
  let timer = 0;
  function setFace(i: number, say = false) {
    face = (i + faces.length) % faces.length;
    faces.forEach((f, j) => f.toggleAttribute('data-on', j === face));
    qlName.textContent = `${names[face]}.woff2`;
    if (say) { ql.setAttribute('aria-label', `Font preview, showing ${names[face]}. Press to switch fonts.`); sr.textContent = names[face]; }
  }
  function syncFont() {
    clearInterval(timer);
    timer = 0;
    const on = seen && !document.hidden && !still.matches && (wide.matches ? current === 'font' : true);
    if (on) timer = window.setInterval(() => setFace(face + 1), CYCLE);
  }
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; syncFont(); }, { threshold: .6 }).observe(ql);
  document.addEventListener('visibilitychange', syncFont);
  still.addEventListener('change', syncFont);
  ql.addEventListener('click', () => { setFace(face + 1, true); syncFont(); });
  ql.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    setFace(face + d, true);
    syncFont();
  });

  // a focus press inside the focus scene may scroll the story to its first phrase: keep the toggles on stage while it does
  root.querySelectorAll('.t6-fx-b').forEach((b) => b.addEventListener('click', () => { if (wide.matches) hold('focus'); }));

  wide.addEventListener('change', home);
  if (wide.matches) pick();
  else syncFont();
}
