// PROTOTYPE · tide e, "card": the seam opens. the garden's stitched border is the edit. it stitches in as it comes up
// (the real one is hidden and a pair of halves rides the section's top edge in its place), the section pins with that
// edge a little under mid-screen, and the stitches unpick from the centre outward, a flower at a time, while the hero
// lifts away from the row on the page's own scroll. on the clean page left behind, the label and the headline rise out
// of masks on the section's column, standing above the place where the thread was. hold; the pin lets go, the page
// catches up, and the headline settles into the real opener as whyclub's lines rise and its stage opens.
// everything that lands lives inside the section, which is on the page's own scroll again when the real text takes over.
// one scrubbed timeline, so scrolling back plays it back; the dock's press scrolls through it with gsap.
// reduced motion: nothing, the section shows plainly
import { gsap, ScrollTrigger, parts, poster, landing, whyclub, laterProjects, life, isNight, style, CSS } from './kit.js';

const CSS_E = `
.seam.tk-seam { position: absolute; z-index: 4; margin: 0; animation: none; clip-path: inset(0 100% 0 0); }
/* by night the real seam draws its flowers on a canvas; the halves keep the day's tile (read from the page's own rule) */
:root[data-theme="dark"] .seam.tk-seam { background: var(--tk-tile); }
:root[data-theme="dark"] .seam.tk-seam::before { content: none; }
`;

// the day's stitched tile, as the page's own css has it
const tile = () => {
  for (const sh of document.styleSheets) {
    try { for (const r of sh.cssRules) if (r.selectorText === '.seam' && r.style.background) return r.style.background; } catch {}
  }
  return 'none';
};

export default function mount(ctx) {
  const { work, root, reduced, seam } = ctx;
  if (reduced) return { destroy() {} };
  let gx = null, pin = null, card = null, halves = [];
  const st = style(CSS + CSS_E);

  function build() {
    const P = parts(work);
    if (!P) return null;
    const W = innerWidth, H = innerHeight, phone = W < 700;
    root.classList.add('tide-own');
    const wr = work.getBoundingClientRect(), open = work.querySelector('.wk-open').getBoundingClientRect();
    const s = phone ? 1.5 : 2.25;
    const TOP = Math.round(H * .56);   // where the seam is held, from the screen's top

    // the row: two halves riding the section's top edge, each a copy of the real one (it stays in the flow, unseen)
    const sb = seam ? seam.getBoundingClientRect() : { left: 0, width: W, height: 21 };
    const half = sb.width / 2, cell = (parseFloat(getComputedStyle(seam).getPropertyValue('--c')) || 7);
    const steps = Math.max(8, Math.round(half / (cell * 3)));
    halves = [0, 1].map(i => {
      const el = seam.cloneNode(false);
      el.classList.add('tk-seam'); el.removeAttribute('id');
      el.style.cssText = `left:${sb.left + i * half}px;top:${-sb.height}px;width:${half}px;background-position:${-i * half}px 0`;
      el.style.setProperty('--tk-tile', tile());
      work.prepend(el); return el;
    });
    // the real one stays in the flow, unseen: all of it by day; by night only its light (the dusk under the meadow stays)
    const lit = seam.querySelector('.ns-cv');
    if (isNight(ctx) && lit) lit.style.visibility = 'hidden'; else seam.style.visibility = 'hidden';

    gx = gsap.context(() => {
      const gap = Math.round(14 * (1 + (s - 1) * .6));
      const po = poster(work, P, { s, left: open.left - wr.left, top: 0, width: open.width, gap });
      card = po.card;
      // above the row: the last line stands a little over where the thread was
      const y = -(sb.height + Math.round(H * .04) + po.card.offsetHeight);
      po.card.style.top = y + 'px';
      const to = landing(po, P, wr);
      const why = whyclub(P);

      // the move in pixels of scroll from the pin's start (u = 0, the section's top at TOP); the pin holds PIN, then the
      // page rises the rest of TOP to the screen's top
      const A = H - TOP, PIN = H * 1.05, END = PIN + TOP, at0 = u => (u + A) / 1000, len = u => u / 1000;
      pin = ScrollTrigger.create({ trigger: work, start: 'top ' + TOP + 'px', end: '+=' + PIN, pin: true, anticipatePin: 1 });
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: work, start: 'top bottom', end: () => pin.end + TOP, scrub: .8 } });

      const NONE = 'inset(0% 100% 0% 0%)', ALL = 'inset(0% 0% 0% 0%)', STEP = `steps(${steps})`;
      gsap.set([P.label, P.h2], { autoAlpha: 0 });
      gsap.set([...po.labelLines, ...po.lines], { yPercent: 115 });
      gsap.set(halves, { clipPath: NONE });

      // the stitch comes in (left to right, a flower at a time), then unpicks from the centre outward
      tl.to(halves[0], { clipPath: ALL, ease: STEP, duration: len(H * .2) }, at0(-H * .4))
        .to(halves[1], { clipPath: ALL, ease: STEP, duration: len(H * .2) }, at0(-H * .2))
        .to(halves[0], { clipPath: NONE, ease: STEP, duration: len(H * .3) }, at0(H * .02))
        .to(halves[1], { clipPath: 'inset(0% 0% 0% 100%)', ease: STEP, duration: len(H * .3) }, at0(H * .02))
        // the page is clear: the label, then each line of the headline out of its mask
        .to(po.labelLines, { yPercent: 0, ease: 'power3.out', duration: len(H * .2) }, at0(H * .38))
        .to(po.lines, { yPercent: 0, ease: 'power3.out', duration: len(H * .24), stagger: len(H * .07) }, at0(H * .43))
        // pin lets go: the masks open and each word travels to the real h2 as the page catches up
        .set(po.masks, { overflow: 'visible' }, at0(PIN - H * .04))
        .to(po.labelLines, { x: to.label.x, y: to.label.y, ease: 'power3.inOut', duration: len(H * .44) }, at0(PIN + H * .02))
        .to(po.words, { x: i => to.words[i].x, y: i => to.words[i].y, scale: 1 / po.s, ease: 'power3.inOut', duration: len(H * .4), delay: i => len(H * .06) * po.lineOf[i] }, at0(PIN + H * .05))
        // the real opener takes over where the card lands (both on the page's own scroll by now)
        .set([P.label, P.h2], { autoAlpha: 1 }, at0(PIN + H * .52))
        .set(po.card, { autoAlpha: 0 }, at0(PIN + H * .52));
      why.open(tl, at0(PIN + H * .2), { rise: len(H * .16), st: len(H * .03), acts: len(H * .12), fig: len(H * .26), figAt: len(H * .08) });
      tl.to({}, { duration: 0 }, at0(END));

      // the section is pinned, so the later projects' triggers must count the pin's travel
      laterProjects(work, 1, { pinned: work });
      if (import.meta.env.DEV) window.__tide = { tl, pin, po, to, halves };
    });
    return P;
  }
  function teardown() {
    gx?.revert(); gx = null; pin = null;
    card?.remove(); card = null;
    halves.forEach(el => el.remove()); halves = [];
    if (seam) { seam.style.visibility = ''; const lit = seam.querySelector('.ns-cv'); if (lit) lit.style.visibility = ''; }
  }

  const L = life(ctx, { build, teardown, endY: () => (pin ? pin.end + Math.round(innerHeight * .56) : 0), night: true });
  return { to: L.to, destroy() { L.destroy(); st.remove(); root.classList.remove('tide-own'); } };
}
