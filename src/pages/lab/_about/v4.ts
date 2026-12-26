// PROTOTYPE (about lab) take 4 · margin, refined: take 1's telescopic parts, rail scroll spy and order tracking, plus
// the live photo, focus words, a per-group "Read more" on phones, and the brief as a margin note (desktop) or an
// inline unfold (phones), lit both ways with its phrase
import { mountPeeks } from '../../../components/about/peek';
import { mountTags } from '../../../components/about/tags';
import { mountLive } from './live';

const still = matchMedia('(prefers-reduced-motion: reduce)');
const wide = matchMedia('(min-width: 1100px)');
const RAIL_TOP = 108;
const UNFOLD = 450;
const STAGGER = 60;
const OPEN = 'Read this part in full';
const FOLD = 'Fold back to the quick read';

export function mountMargin4() {
  const root = document.querySelector<HTMLElement>('.t4');
  if (!root) return;
  const col = root.querySelector<HTMLElement>('.t4-col')!;
  const all = root.querySelector<HTMLButtonElement>('.t4-all')!;
  const allText = all.querySelector<HTMLElement>('.t4-all-t')!;
  const parts = [...root.querySelectorAll<HTMLElement>('.t4-part')];
  const groups = [...root.querySelectorAll<HTMLElement>('[data-group]')];
  const rail = [...root.querySelectorAll<HTMLAnchorElement>('[data-rail]')];
  const closedText = allText.textContent!;
  const openText = allText.dataset.openT!;

  mountPeeks(root);
  mountLive(root);
  const tags = mountTags(root, col, { offset: RAIL_TOP });

  const go = (top: number, smooth = false) =>
    scrollTo({ top, behavior: smooth && !still.matches ? 'smooth' : 'instant' });

  const timers = new WeakMap<HTMLElement, number[]>();
  const clear = (p: HTMLElement) => { (timers.get(p) || []).forEach(clearTimeout); timers.set(p, []); };
  const later = (p: HTMLElement, fn: () => void, ms: number) => { timers.get(p)!.push(window.setTimeout(fn, ms)); };
  const isOpen = (p: HTMLElement) => p.hasAttribute('data-open');

  let setBrief: (next: boolean) => void = () => {};

  function setPart(p: HTMLElement, open: boolean, delay = 0) {
    clear(p);
    const run = () => {
      if (!open && p.querySelector('.t4-fold')) setBrief(false);
      const unf = p.querySelector<HTMLElement>('.t4-unf')!;
      p.querySelectorAll('.t4-disc[aria-controls]').forEach((d) => {
        d.setAttribute('aria-expanded', String(open));
        d.setAttribute('aria-label', open ? FOLD : OPEN);
      });
      unf.inert = !open;
      p.querySelector<HTMLElement>('.t4-lw')!.inert = open;
      p.removeAttribute('data-done');
      p.toggleAttribute('data-open', open);
      if (open) later(p, () => { p.dataset.done = ''; settled(p); }, still.matches ? 0 : UNFOLD);
      sync();
    };
    if (delay && !still.matches) later(p, run, delay); else run();
  }

  function sync() {
    const every = parts.every(isOpen);
    all.setAttribute('aria-expanded', String(every));
    allText.textContent = every ? openText : closedText;
    for (const g of groups) {
      const more = g.querySelector<HTMLButtonElement>('.t4-more');
      if (!more) continue;
      const gp = [...g.querySelectorAll<HTMLElement>('.t4-part')];
      const on = gp.every(isOpen);
      more.setAttribute('aria-expanded', String(on));
      more.querySelector('.t4-more-t')!.textContent = on ? 'Show less' : 'Read more';
    }
  }

  function settled(p: HTMLElement) {
    tags.rewrap();
    place();
    const proof = p.querySelector<HTMLElement>('.t4-proof');
    if (proof) watchProof(proof);
  }

  root.addEventListener('click', (e) => {
    const t = e.target as Element;
    const d = t.closest<HTMLButtonElement>('.t4-part .t4-disc');
    const lead = !d && wide.matches && !t.closest('a, button') ? t.closest('.t4-lead') : null;
    if (!d && !lead) return;
    if (lead && String(getSelection()).length) return;
    const p = (d || lead)!.closest<HTMLElement>('.t4-part')!;
    const open = !isOpen(p);
    if (!open) {
      const top = p.getBoundingClientRect().top;
      if (top < 0) go(scrollY + top - RAIL_TOP);
    }
    setPart(p, open);
  });

  all.addEventListener('click', () => {
    const open = !parts.every(isOpen);
    if (!open) {
      const top = all.getBoundingClientRect().top;
      if (top < 0) go(scrollY + top - RAIL_TOP);
    }
    let i = 0;
    for (const p of parts) {
      if (isOpen(p) === open) { clear(p); continue; }
      setPart(p, open, i++ * STAGGER);
    }
  });

  for (const more of root.querySelectorAll<HTMLButtonElement>('.t4-more')) {
    more.addEventListener('click', () => {
      const g = more.closest<HTMLElement>('[data-group]')!;
      const gp = [...g.querySelectorAll<HTMLElement>('.t4-part')];
      const open = !gp.every(isOpen);
      if (!open) {
        const top = g.getBoundingClientRect().top;
        if (top < 0) go(scrollY + top - 24);
      }
      let i = 0;
      for (const p of gp) {
        if (isOpen(p) === open) { clear(p); continue; }
        setPart(p, open, i++ * STAGGER);
      }
    });
  }

  for (const a of rail) {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const g = groups.find((x) => x.dataset.group === a.dataset.rail)!;
      g.querySelectorAll<HTMLElement>('.t4-part').forEach((p, i) => { if (!isOpen(p)) setPart(p, true, i * STAGGER); });
      go(scrollY + g.getBoundingClientRect().top - RAIL_TOP, true);
      g.focus({ preventScroll: true });
    });
  }

  function spyNow() {
    const line = innerHeight * .3;
    const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    let on = groups[0];
    for (const g of groups) if (g.getBoundingClientRect().top <= line) on = g;
    if (end) on = groups[groups.length - 1];
    for (const a of rail) {
      if (a.dataset.rail === on.dataset.group) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
  }
  let frame = 0;
  const spy = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; spyNow(); }); };
  addEventListener('scroll', spy, { passive: true });
  addEventListener('resize', spy);

  // desktop margin notes sit beside their paragraph, never overlapping each other
  function place() {
    let floor = -Infinity;
    const c = col.getBoundingClientRect().top;
    for (const n of col.querySelectorAll<HTMLElement>('[data-note]')) {
      const open = n.closest('.t4-part')?.hasAttribute('data-done');
      if (!open || getComputedStyle(n).position !== 'absolute') { n.style.removeProperty('top'); continue; }
      const ref = n.dataset.note === 'brief'
        ? n.previousElementSibling as HTMLElement
        : n.closest('section')!.querySelector<HTMLElement>(':scope > p')!;
      const lift = n.dataset.note === 'proof' ? 15 : -3;
      const top = Math.max(Math.round(ref.getBoundingClientRect().top - c - lift), floor);
      const base = (n.offsetParent as HTMLElement).getBoundingClientRect().top - c;
      n.style.top = `${top - base}px`;
      floor = top + n.offsetHeight + 24;
    }
  }

  // ---- the brief: desktop margin note lit with its phrase; phones unfold it inline, tap the phrase or note to close
  const ph = col.querySelector<HTMLButtonElement>('.ph');
  const fold = col.querySelector<HTMLElement>('.t4-fold');
  const note = fold?.querySelector<HTMLElement>('.t4-brief');
  if (ph && fold && note) {
    let open = false;
    let pinned = false;
    let hovered = false;
    const lit = (on: boolean) => {
      hovered = on;
      const active = on || pinned || open;
      ph.toggleAttribute('data-lit', active);
      note.toggleAttribute('data-lit', active);
    };
    setBrief = (next) => {
      if (wide.matches) return;
      open = next;
      fold.toggleAttribute('data-open', open);
      fold.inert = !open;
      ph.setAttribute('aria-expanded', String(open));
      lit(hovered);
    };
    const mode = () => {
      if (wide.matches) {
        open = false;
        fold.removeAttribute('data-open');
        fold.inert = false;
        ph.removeAttribute('aria-expanded');
      } else {
        pinned = false;
        fold.inert = !open;
        ph.setAttribute('aria-expanded', String(open));
      }
      lit(hovered);
    };
    for (const el of [ph, note]) {
      el.addEventListener('pointerenter', (e) => { if (wide.matches && e.pointerType === 'mouse') lit(true); });
      el.addEventListener('pointerleave', (e) => { if (wide.matches && e.pointerType === 'mouse') lit(false); });
    }
    ph.addEventListener('focus', () => { if (wide.matches) lit(true); });
    ph.addEventListener('blur', () => { if (wide.matches) lit(false); });
    ph.addEventListener('click', () => {
      if (wide.matches) { pinned = !pinned; ph.setAttribute('aria-pressed', String(pinned)); lit(hovered); return; }
      setBrief(!open);
    });
    note.addEventListener('click', () => { if (!wide.matches && open) setBrief(false); });
    document.addEventListener('keydown', (e) => {
      if (open && e.key === 'Escape') { setBrief(false); ph.focus({ preventScroll: true }); }
    });
    wide.addEventListener('change', () => { mode(); place(); });
    mode();
  }

  // ---- order tracking: dots fill in order when first seen
  let ticked = false;
  let io: IntersectionObserver | null = null;
  function watchProof(proof: HTMLElement) {
    if (ticked || io) return;
    const steps = [...proof.querySelectorAll<HTMLElement>('.t4-trk > li')];
    const tick = () => {
      ticked = true;
      steps.forEach((li, i) => {
        if (still.matches) li.dataset.on = '';
        else setTimeout(() => { li.dataset.on = ''; }, i * 90);
      });
    };
    if (still.matches) return tick();
    io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io!.disconnect();
      tick();
    }, { threshold: .35 });
    io.observe(proof);
  }

  if (new URLSearchParams(location.search).get('open') === 'all') parts.forEach((p) => setPart(p, true));
  sync();
  place();
  spyNow();
  new ResizeObserver(() => { place(); spy(); }).observe(col);
  document.fonts?.ready.then(place);
  matchMedia('(min-width: 1280px)').addEventListener('change', place);
}
