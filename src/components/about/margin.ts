// about page (margin take): telescopic paragraphs, desktop left-rail scroll spy, linked right-margin brief on desktop
// with floating popover on mobile/tablet (closes on scroll, outside tap, or escape), and whyclub order tracking
import { mountPeeks } from './peek';
import { mountTags } from './tags';

const still = matchMedia('(prefers-reduced-motion: reduce)');
const wide = matchMedia('(min-width: 1100px)');
const RAIL_TOP = 108;
const UNFOLD = 450;
const STAGGER = 60;
const POP_EDGE = 16;
const POP_GAP = 10;
const POP_DOCK = 92;
const SCROLL_CLOSE = 12;
const OPEN = 'Read this part in full';
const FOLD = 'Fold back to the quick read';

export function mountAboutMargin() {
  const root = document.querySelector<HTMLElement>('.t1');
  if (!root) return;
  const col = root.querySelector<HTMLElement>('.t1-col')!;
  const all = root.querySelector<HTMLButtonElement>('.t1-all')!;
  const allText = all.querySelector<HTMLElement>('.t1-all-t')!;
  const parts = [...root.querySelectorAll<HTMLElement>('.t1-part')];
  const groups = [...root.querySelectorAll<HTMLElement>('[data-group]')];
  const rail = [...root.querySelectorAll<HTMLAnchorElement>('[data-rail]')];
  const closedText = allText.textContent!;
  const openText = allText.dataset.openT!;

  mountPeeks(root);
  const tags = mountTags(root, col, { offset: RAIL_TOP });

  const go = (top: number, smooth = false) =>
    scrollTo({ top, behavior: smooth && !still.matches ? 'smooth' : 'instant' });

  const timers = new WeakMap<HTMLElement, number[]>();
  const clear = (p: HTMLElement) => { (timers.get(p) || []).forEach(clearTimeout); timers.set(p, []); };
  const later = (p: HTMLElement, fn: () => void, ms: number) => { timers.get(p)!.push(window.setTimeout(fn, ms)); };
  const isOpen = (p: HTMLElement) => p.hasAttribute('data-open');

  let closePopover: (() => void) | null = null;

  function setPart(p: HTMLElement, open: boolean, delay = 0) {
    clear(p);
    const run = () => {
      if (!open && p.querySelector('.t1-fold-brief')) closePopover?.();
      const unf = p.querySelector<HTMLElement>('.t1-unf')!;
      p.querySelectorAll('.t1-disc[aria-controls]').forEach((d) => {
        d.setAttribute('aria-expanded', String(open));
        d.setAttribute('aria-label', open ? FOLD : OPEN);
      });
      unf.inert = !open;
      p.querySelector<HTMLElement>('.t1-lw')!.inert = open;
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
  }

  function settled(p: HTMLElement) {
    place();
    const proof = p.querySelector<HTMLElement>('.t1-proof');
    if (proof) watchProof(proof);
  }

  root.addEventListener('click', (e) => {
    const t = e.target as Element;
    const d = t.closest<HTMLButtonElement>('.t1-part .t1-disc');
    const lead = !d && !t.closest('a, button') ? t.closest('.t1-lead') : null;
    if (!d && !lead) return;
    if (lead && String(getSelection()).length) return;
    const p = (d || lead)!.closest<HTMLElement>('.t1-part')!;
    const open = !isOpen(p);
    if (!open) {
      const top = p.getBoundingClientRect().top;
      if (top < 0) go(scrollY + top - RAIL_TOP);
    }
    setPart(p, open);
    if (d && d.classList.contains('t1-disc-i')) {
      if (open) p.querySelector<HTMLElement>('.t1-sec')!.focus({ preventScroll: true });
      else p.querySelector<HTMLElement>('.t1-lead .t1-disc')!.focus({ preventScroll: true });
    }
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

  for (const a of rail) {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const g = groups.find((x) => x.dataset.group === a.dataset.rail)!;
      g.querySelectorAll<HTMLElement>('.t1-part').forEach((p, i) => { if (!isOpen(p)) setPart(p, true, i * STAGGER); });
      go(scrollY + g.getBoundingClientRect().top - RAIL_TOP, true);
      g.focus({ preventScroll: true });
    });
  }

  function spyNow() {
    if (!wide.matches) return;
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
  const spy = () => { if (!wide.matches || frame) return; frame = requestAnimationFrame(() => { frame = 0; spyNow(); }); };
  addEventListener('scroll', spy, { passive: true });
  addEventListener('resize', spy);

  function place() {
    const allNotes = [...col.querySelectorAll<HTMLElement>('[data-note]')];
    if (!wide.matches) {
      for (const n of allNotes) n.style.removeProperty('top');
      return;
    }
    const c = col.getBoundingClientRect().top;
    const items = allNotes.map((n) => {
      const open = n.closest('.t1-part')?.hasAttribute('data-done');
      if (!open || getComputedStyle(n).position !== 'absolute') return { n, active: false, refTop: 0, base: 0, h: 0, lift: 0 };
      const ref = n.dataset.note === 'brief'
        ? n.previousElementSibling as HTMLElement
        : n.closest('section')!.querySelector<HTMLElement>(':scope > p')!;
      return {
        n,
        active: true,
        refTop: ref.getBoundingClientRect().top - c,
        base: (n.offsetParent as HTMLElement).getBoundingClientRect().top - c,
        h: n.offsetHeight,
        lift: n.dataset.note === 'proof' ? 15 : -3,
      };
    });
    let floor = -Infinity;
    for (const item of items) {
      if (!item.active) { item.n.style.removeProperty('top'); continue; }
      const top = Math.max(Math.round(item.refTop - item.lift), floor);
      item.n.style.top = `${top - item.base}px`;
      floor = top + item.h + 24;
    }
  }

  // ---- problem statement: desktop right-margin linked hover; mobile floating popover (closes on scroll / tap outside)
  const ph = col.querySelector<HTMLButtonElement>('.ph');
  const fold = col.querySelector<HTMLElement>('.t1-fold-brief');
  const note = fold?.querySelector<HTMLElement>('.t1-brief');
  if (ph && fold && note) {
    let open = false;
    let pinned = false;
    let hovered = false;
    let openScrollY = 0;

    const lit = (on: boolean) => {
      hovered = on;
      const active = on || pinned;
      ph.toggleAttribute('data-lit', active);
      note.toggleAttribute('data-lit', active);
    };

    function positionPopover(clickY?: number) {
      const rs = [...ph!.getClientRects()];
      const r = (clickY != null ? rs.find((b) => clickY >= b.top - 4 && clickY <= b.bottom + 4) : null) || rs[0] || ph!.getBoundingClientRect();
      const w = fold!.offsetWidth;
      const h = fold!.offsetHeight;
      const cx = r.left + r.width / 2;
      const x = Math.round(Math.min(Math.max(cx - w / 2, POP_EDGE), innerWidth - w - POP_EDGE));
      const below = r.top - h - POP_GAP < POP_EDGE;
      const rawY = below ? r.bottom + POP_GAP : r.top - h - POP_GAP;
      const maxY = Math.max(POP_EDGE, innerHeight - h - POP_DOCK);
      const y = Math.round(Math.min(Math.max(rawY, POP_EDGE), maxY));
      fold!.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      fold!.style.setProperty('--pop-ox', `${Math.round(cx - x)}px`);
      fold!.style.setProperty('--pop-oy', below ? '0px' : `${h}px`);
    }

    function setPopover(next: boolean, clickY?: number) {
      if (wide.matches) return;
      open = next;
      if (open) {
        const part = ph!.closest<HTMLElement>('.t1-part');
        if (part && !part.hasAttribute('data-done')) part.dataset.done = '';
        positionPopover(clickY);
        openScrollY = scrollY;
        void fold!.offsetWidth;
      }
      ph!.setAttribute('aria-expanded', String(open));
      fold!.toggleAttribute('data-open', open);
      fold!.inert = !open;
    }

    closePopover = () => { if (open) setPopover(false); };

    function syncBriefMode() {
      if (wide.matches) {
        open = false;
        fold!.removeAttribute('data-open');
        fold!.style.removeProperty('transform');
        fold!.style.removeProperty('--pop-ox');
        fold!.style.removeProperty('--pop-oy');
        fold!.inert = false;
        ph!.removeAttribute('aria-expanded');
        lit(hovered);
      } else {
        pinned = false;
        lit(false);
        ph!.setAttribute('aria-expanded', String(open));
        fold!.toggleAttribute('data-open', open);
        fold!.inert = !open;
      }
    }

    for (const el of [ph, note]) {
      el.addEventListener('pointerenter', (e) => { if (wide.matches && e.pointerType === 'mouse') lit(true); });
      el.addEventListener('pointerleave', (e) => { if (wide.matches && e.pointerType === 'mouse') lit(false); });
    }
    ph.addEventListener('focus', () => { if (wide.matches) lit(true); });
    ph.addEventListener('blur', () => { if (wide.matches) lit(false); });
    ph.addEventListener('click', (e) => {
      if (wide.matches) { pinned = !pinned; lit(hovered); return; }
      setPopover(!open, e.clientY || undefined);
    });
    document.addEventListener('pointerdown', (e) => {
      if (!open || wide.matches) return;
      const t = e.target as Node;
      if (!fold.contains(t) && !ph.contains(t)) setPopover(false);
    });
    document.addEventListener('keydown', (e) => {
      if (open && e.key === 'Escape') { setPopover(false); ph.focus({ preventScroll: true }); }
    });
    addEventListener('scroll', () => {
      if (open && !wide.matches && Math.abs(scrollY - openScrollY) >= SCROLL_CLOSE) setPopover(false);
    }, { passive: true });

    wide.addEventListener('change', () => { syncBriefMode(); place(); });
    syncBriefMode();
  }

  let ticked = false;
  let io: IntersectionObserver | null = null;
  function watchProof(proof: HTMLElement) {
    if (ticked || io) return;
    const steps = [...proof.querySelectorAll<HTMLElement>('.t1-trk > li')];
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
