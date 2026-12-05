// PROTOTYPE · tide d, "rise": a typographic match cut. the hero is held (pinned, no extra scroll) while the projects
// page slides up over it as one sheet; the garden settles and dims in place. the hero's own lines leave the way titles
// leave, each up out of its mask, top to bottom (row one, the wordmark, row three). after a breath, "projects" and the
// headline rise out of masks on the same rows: the label on row one's baseline, the two-line headline in the wordmark's
// rectangle (set to its width), on the hero's own axis. the poster is pinned in the page until the screen position where
// the real opener arrives; then the words travel to the real h2 on its own columns and the page carries it up to rest.
// the poster lives inside #projects (page-native from the pin's end, like the real opener), so the hand-off is exact.
// one scrubbed timeline, so scrolling back plays it back; the dock's press scrolls through it with gsap.
// reduced motion: nothing, the page is as it is. night: the valley's layers scroll on the page, so the hero is not held
// there and the type alone holds (it is built again when the sky changes)
import { gsap, ScrollTrigger, SplitText, parts, poster, landing, whyclub, laterProjects, life, isNight, style, wordBoxes, CSS } from './kit.js';

// the hero is held by the pin, so the root class that switches off index.astro's scroll-driven hero fade is ours to add
const CSS_D = `
.tk-card.wk-root { z-index: 8; }
`;

export default function mount(ctx) {
  const { work, root, reduced, hero } = ctx;
  if (reduced || !hero) return { destroy() {} };
  let gx = null, pins = [], card = null, endY = 0;
  const st = style(CSS + CSS_D);
  // the night's valley and its light scroll on the page and are not ours to hold, so at night the hero scrolls
  // (the type is what holds); the night's own css also owns the garden's transform

  // a baseline's page y: a zero-size inline-block sits on it
  const baseline = el => {
    const i = document.createElement('i'); i.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    el.prepend(i); const y = i.getBoundingClientRect().bottom + scrollY; i.remove(); return y;
  };

  function build() {
    const P = parts(work);
    if (!P) return null;
    const W = innerWidth, H = innerHeight;
    root.classList.add('tide-own', 'tide-hero');
    const night = isNight(ctx);

    const wr = work.getBoundingClientRect(), wtop = wr.top + scrollY, open = work.querySelector('.wk-open').getBoundingClientRect();
    const mark = hero.querySelector('.mark'), svg = hero.querySelector('.wm'), h1 = svg?.closest('h1');
    const tl_ = hero.querySelector('.cw.tl'), tr_ = hero.querySelector('.cw.tr'), bl_ = hero.querySelector('.cw.bl'), br_ = hero.querySelector('.cw.br');
    if (!mark || !svg || !h1 || !tl_ || !tr_ || !bl_ || !br_) return null;
    const gutS = Math.max(16, Math.min(36, W * .026));

    // the hero's band: row one's baseline, the wordmark's box and letters (the flower stands in the i), width of the box
    const wmR = svg.getBoundingClientRect(), wmL = [...svg.querySelectorAll('.wm-l path')].map(p => p.getBoundingClientRect());
    const wm = { x: wmR.left, w: wmR.width, mid: ((Math.min(...wmL.map(r => r.top)) + Math.max(...wmL.map(r => r.bottom))) / 2) + scrollY };
    const b1 = baseline(tl_);

    // the headline's size: its first line ("Things I designed,") as wide as the wordmark, a step or two above the real h2
    const words0 = wordBoxes(P.h2, wr), fs0 = parseFloat(getComputedStyle(P.h2).fontSize);
    const sameLine = words0.length > 2 && Math.abs(words0[2].y - words0[0].y) < 3;
    const w1 = sameLine ? words0[2].x + words0[2].w - words0[0].x : (words0[0].w + words0[1].w + words0[2].w + fs0 * .5);
    const s = Math.max(1.25, Math.min(1.8, wm.w / w1, (W - gutS * 2) / w1));
    const bw = Math.ceil(w1 * s * 1.03);

    gx = gsap.context(() => {
      const left = Math.round(W / 2 - bw / 2);
      const po = poster(work, P, { s, left, top: 0, width: bw, gap: 20 });
      card = po.card;
      // the block: the label on row one's baseline, the headline's two lines centred on the wordmark's letters
      const c0 = po.card.getBoundingClientRect(), labelBase = baseline(po.label) - (c0.top + scrollY);
      const hH = po.h2.offsetHeight, hTop0 = po.h2.getBoundingClientRect().top + scrollY - (c0.top + scrollY);
      const labelBox = po.label.getBoundingClientRect(), labelBottom = labelBase + (labelBox.bottom - baseline(po.label) + scrollY);
      const gap = Math.max(10, Math.round((wm.mid - hH / 2) - (b1 + (labelBottom - labelBase))));
      po.label.style.marginBottom = gap + 'px';
      const top = b1 - labelBase;                       // page y of the card's top
      po.card.style.top = Math.round(top - wtop) + 'px';
      // the poster's travel: held on screen until the real label arrives where the poster's label stands
      const D = Math.round(landing(po, P, wr, 0).label.y);   // whole pixels: the pin's own travel is
      const to = landing(po, P, wr, D);
      // the move ends where the section's top reaches the screen's top (a beat past the landing at least)
      const E = Math.round(Math.max(wtop, D + H * .06));
      endY = E;
      const why = whyclub(P);

      // the hero's own lines, each in a mask: the two small rows (split to their line) and the wordmark (its h1 is the mask)
      const rowA = [...SplitText.create([tl_, tr_], { type: 'lines', mask: 'lines', linesClass: 'tk-hl' }).lines];
      const rowC = [...SplitText.create([bl_, br_], { type: 'lines', mask: 'lines', linesClass: 'tk-hl' }).lines];
      gsap.set(h1, { overflow: 'clip' });
      const chrome = [...hero.querySelectorAll('.ui > :not(.mark)')];
      const garden = hero.querySelector('#garden');

      pins = [ScrollTrigger.create({ trigger: po.card, start: 0, end: D, pin: po.card, pinSpacing: false, anticipatePin: 1 })];
      if (!night) pins.unshift(ScrollTrigger.create({ trigger: hero, start: 0, end: D, pin: hero, pinSpacing: false, anticipatePin: 1 }));
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: hero, start: 0, end: E, scrub: .8 } });
      const at = y => y / 1000, len = y => y / 1000;

      gsap.set([P.label, P.h2], { autoAlpha: 0 });
      gsap.set([...po.labelLines, ...po.lines], { yPercent: 115 });

      // the hero leaves: chrome fades, the garden settles and dims, then row one, the wordmark and row three rise out of their masks
      tl.to(chrome, { autoAlpha: 0, ease: 'power1.out', duration: len(H * .12) }, 0)
        .to(garden, night ? { opacity: .5, ease: 'power2.out', duration: len(H * .3) } : { y: H * .035, opacity: .38, ease: 'power2.out', duration: len(H * .3) }, 0)
        .to(rowA, { yPercent: -120, ease: 'power2.inOut', duration: len(H * .11) }, at(H * .01))
        .to(svg, { yPercent: -120, ease: 'power2.inOut', duration: len(H * .13) }, at(H * .05))
        .to(rowC, { yPercent: -120, ease: 'power2.inOut', duration: len(H * .11) }, at(H * .09))
        // a breath, then the same three rows come back as the poster: the label, then each line of the headline
        .to(po.labelLines, { yPercent: 0, ease: 'power3.out', duration: len(H * .13) }, at(H * .25))
        .to(po.lines, { yPercent: 0, ease: 'power3.out', duration: len(H * .16), stagger: len(H * .05) }, at(H * .27))
        // held while the page comes up under it; then the masks open and each word travels to the real h2, shrinking
        .set(po.masks, { overflow: 'visible' }, at(D - H * .27))
        .to(po.labelLines, { x: to.label.x, y: to.label.y, ease: 'power3.inOut', duration: len(H * .27) }, at(D - H * .27))
        .to(po.words, { x: i => to.words[i].x, y: i => to.words[i].y, scale: 1 / po.s, ease: 'power3.inOut', duration: len(H * .25), delay: i => len(H * .035) * po.lineOf[i] }, at(D - H * .27))
        // the real opener takes over once the poster has landed and both ride the page
        .set([P.label, P.h2], { autoAlpha: 1 }, at(D + H * .03))
        .set(po.card, { autoAlpha: 0 }, at(D + H * .03));
      // whyclub's head rises as the page brings it up, and is done when the opener lands
      why.open(tl, at(D - H * .34), { rise: len(H * .14), st: len(H * .025), acts: len(H * .1), fig: len(H * .24), figAt: len(H * .06) });
      tl.to({}, { duration: 0 }, at(E));

      laterProjects(work);
      if (import.meta.env.DEV) window.__tide = { tl, pins, po, to, D, E };
    });
    return P;
  }
  function teardown() {
    gx?.revert(); gx = null; pins = []; endY = 0;
    card?.remove(); card = null;
  }

  const L = life(ctx, { build, teardown, endY: () => endY, night: true });
  return { to: L.to, destroy() { L.destroy(); st.remove(); root.classList.remove('tide-own', 'tide-hero'); } };
}
