// PROTOTYPE (about lab) take 5 · telescope: folds that open in place, the skim | read it all switch (view transitions
// that keep the reader's place), the footnote, the rail's scroll spy and the order tracking
import { mountPeeks } from '../../../components/about/peek';
import { mountTags } from '../../../components/about/tags';
import { mountLive } from './live';

const still = matchMedia('(prefers-reduced-motion: reduce)');
const TOP = 112;
type Doc = Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };

export function mountT5() {
  const root = document.querySelector<HTMLElement>('.t5');
  if (!root) return;
  const letter = root.querySelector<HTMLElement>('.t5-letter')!;
  const blocks = [...letter.querySelectorAll<HTMLElement>('[data-b]')];
  const folds = [...letter.querySelectorAll<HTMLButtonElement>('.t5-f')];
  const seg = [...root.querySelectorAll<HTMLButtonElement>('[data-set]')];
  const under = root.querySelector<HTMLElement>('.t5-seg-u')!;

  mountPeeks(root);
  mountLive(root);
  mountTags(root, letter, { offset: TOP });

  const run = (b: HTMLButtonElement) => document.getElementById(b.getAttribute('aria-controls')!)!;
  const isOpen = (b: HTMLButtonElement) => b.getAttribute('aria-expanded') === 'true';

  // ---- one change, morphed when the browser can: the blocks near the screen get names so they morph height and
  // crossfade; the reader's paragraph stays where it was on screen
  let busy = 0;
  let named: HTMLElement[] = [];
  function change(update: () => HTMLElement[]) {
    named.forEach((el) => { el.style.viewTransitionName = ''; });
    named = [];
    const vh = innerHeight;
    const anchor = blocks.find((b) => b.getBoundingClientRect().bottom > TOP * .6) || blocks[0];
    const before = anchor.getBoundingClientRect().top;
    const apply = () => {
      const shown = update();
      const r = anchor.getBoundingClientRect();
      let dy = r.top - before;
      // the reader's paragraph folded away above the screen: bring its start back in view
      if (r.bottom - dy < TOP * .6) dy = r.top - TOP;
      if (Math.abs(dy) > .5) scrollTo({ top: scrollY + dy, behavior: 'instant' });
      return shown;
    };
    const doc = document as Doc;
    if (still.matches || !doc.startViewTransition) {
      const shown = apply();
      for (const s of shown) {
        s.classList.remove('t5-in');
        void s.offsetWidth;
        s.classList.add('t5-in');
      }
      return;
    }
    blocks.forEach((b, i) => {
      const r = b.getBoundingClientRect();
      if (r.bottom < -vh * .5 || r.top > vh * 1.5) return;
      b.style.viewTransitionName = `t5-p-${i}`;
      named.push(b);
    });
    const id = ++busy;
    document.documentElement.dataset.t5Vt = '';
    const t = doc.startViewTransition(() => { apply(); });
    // a newer change owns the names now; only the latest one clears them
    t.finished.finally(() => {
      if (id !== busy) return;
      named.forEach((el) => { el.style.viewTransitionName = ''; });
      named = [];
      delete document.documentElement.dataset.t5Vt;
    });
  }

  function setFold(b: HTMLButtonElement, open: boolean) {
    const r = run(b);
    b.setAttribute('aria-expanded', String(open));
    r.hidden = !open;
    if (open && r.classList.contains('t5-proof')) watchProof(r);
    if (!open && r.querySelector('[data-fn]')) setBrief(false);
    return r;
  }

  // ---- a single fold: just those words open, focus moves into them so the keyboard keeps its place
  letter.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('.t5-f');
    if (!b || isOpen(b)) return;
    const r = run(b);
    r.tabIndex = -1;
    change(() => { const shown = setFold(b, true); r.focus({ preventScroll: true }); return [shown]; });
  });

  // ---- skim | read it all
  let mode: 'skim' | 'all' = 'skim';
  function setMode(next: 'skim' | 'all') {
    if (next === mode) return;
    mode = next;
    change(() => {
      root!.dataset.mode = next;
      const shown: HTMLElement[] = [];
      for (const b of folds) if (isOpen(b) !== (next === 'all')) {
        const r = setFold(b, next === 'all');
        if (next === 'all') shown.push(r);
      }
      return shown;
    });
    syncSeg();
  }
  function syncSeg() {
    for (const s of seg) s.setAttribute('aria-pressed', String(s.dataset.set === mode));
    slide();
  }
  function slide() {
    const on = seg.find((s) => s.dataset.set === mode)!;
    under.style.transform = `translateX(${on.offsetLeft}px) scaleX(${on.offsetWidth})`;
  }
  for (const s of seg) s.addEventListener('click', () => setMode(s.dataset.set as 'skim' | 'all'));

  // ---- the footnote: the red 1 unfolds the note under its paragraph; phrase, number and the printed note light together
  const ph = letter.querySelector<HTMLElement>('[data-ph]');
  const fn = letter.querySelector<HTMLButtonElement>('[data-fn]');
  const brief = letter.querySelector<HTMLElement>('#t5-brief');
  const note = letter.querySelector<HTMLElement>('[data-fnote]');
  function setBrief(open: boolean) {
    if (!fn || !brief) return;
    fn.setAttribute('aria-expanded', String(open));
    brief.toggleAttribute('data-open', open);
    brief.inert = !open;
  }
  const lit = (on: boolean) => [ph, fn, note].forEach((el) => el?.toggleAttribute('data-lit', on));
  for (const el of [ph, fn, note]) {
    el?.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') lit(true); });
    el?.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') lit(false); });
  }
  fn?.addEventListener('focus', () => lit(true));
  fn?.addEventListener('blur', () => lit(false));
  fn?.addEventListener('click', () => setBrief(fn.getAttribute('aria-expanded') !== 'true'));
  brief?.addEventListener('click', () => { setBrief(false); fn?.focus({ preventScroll: true }); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && brief?.hasAttribute('data-open')) { setBrief(false); fn?.focus({ preventScroll: true }); }
  });

  // ---- whyclub order tracking: dots fill in order the first time it's seen
  let ticked = false;
  function watchProof(proof: HTMLElement) {
    if (ticked) return;
    ticked = true;
    const steps = [...proof.querySelectorAll<HTMLElement>('.t5-trk > li')];
    const fill = () => steps.forEach((li, i) => {
      if (still.matches) li.dataset.on = '';
      else setTimeout(() => { li.dataset.on = ''; }, i * 90);
    });
    if (still.matches) return fill();
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      fill();
    }, { threshold: .35 });
    // after the morph, so the ticks aren't spent under the transition
    requestAnimationFrame(() => io.observe(proof));
  }

  // ---- rail: scroll spy over the four leads, a press scrolls its lead to the reading line
  const rail = [...root.querySelectorAll<HTMLAnchorElement>('[data-rail]')];
  const heads = rail.map((a) => document.getElementById(`t5-s-${a.dataset.rail}`)!);
  function spyNow() {
    const line = innerHeight * .3;
    const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    let on = 0;
    heads.forEach((h, i) => { if (h.getBoundingClientRect().top <= line) on = i; });
    if (end) on = heads.length - 1;
    rail.forEach((a, i) => { if (i === on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  let frame = 0;
  const spy = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; spyNow(); }); };
  addEventListener('scroll', spy, { passive: true });
  addEventListener('resize', () => { spy(); slide(); });
  rail.forEach((a, i) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const h = heads[i];
    scrollTo({ top: scrollY + h.getBoundingClientRect().top - TOP, behavior: still.matches ? 'instant' : 'smooth' });
    h.focus({ preventScroll: true });
  }));

  if (new URLSearchParams(location.search).get('read') === 'all') {
    mode = 'all';
    root.dataset.mode = 'all';
    folds.forEach((b) => setFold(b, true));
  }
  syncSeg();
  spyNow();
  document.fonts?.ready.then(slide);
  // no slide on first paint, only once it's placed
  requestAnimationFrame(() => root.setAttribute('data-ready', ''));
}
