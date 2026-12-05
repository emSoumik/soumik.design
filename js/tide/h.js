// tide h, "page": the projects come up as the next white page with their title set big on it, and the title settles
// into the real heading as the page carries it up. nothing is held and nothing runs on its own clock: every part is a
// css scroll-driven animation on the page's own scroll (kit.js stage), so it keeps pace with a finger, a fling or a
// wheel exactly, off the main thread. js measures once a build (life() builds again on a new width) and writes keyframes.
// - the big title is a poster (kit.js): a clone set at the big size and scaled down to land, never up, so it stays crisp.
//   it grows up from the real heading's foot into the room under the seam, rises out of masks as it comes up, rides
//   the page big for a beat, then lands in two strokes (the first line shrinks into place while the second slides across
//   on its own row, then both settle onto the one row) and hands over to the real heading at 0px.
// - desktop and phone are tuned apart (TUNE): desktop sets it bigger and lands it as the section's top meets the
//   screen's top; phone lands it with the heading 30% down the screen.
// - each project's lines rise out of masks at their own rows, its buttons follow; whyclub's four side phones spread
//   from behind home on its spring, mapped to the scroll; the later stages open from their centre line.
// an element's own css is its rest, so anything whose timeline isn't running just stands in place. without scroll-driven
// animations (firefox, safari before 26) or with reduced motion there's no tide: work.js shows the section itself, and
// the lineup stands at rest
import { parts, poster, landLines, wordBoxes, life, style, CSS, SDA, SplitText, EASE, track, sample, px, stage } from './kit.js';

const DESK = '(min-width: 900px) and (min-height: 560px)';
// in px of the screen's height (H) unless said otherwise
const TUNE = {
  desk: { sMin: 1.3, sMax: 2.1, gap: 14, clear: 40, spill: 56, label: [.03, .22], rise: [.06, .24, .06], land: .44, end: .22,
    ship: .14, row: .3, line: .24, acts: .2, lineup: .46, fig: .5 },
  phone: { sMin: 1.15, sMax: 1.55, gap: 10, clear: 24, spill: 0, label: [.02, .2], rise: [.05, .22, .06], land: .4, end: .3,
    ship: .12, row: .28, line: .22, acts: .18, lineup: .4, fig: .38 },
};
const CSS_H = `
#projects .tk-rail { position: absolute; left: 0; width: 1px; visibility: hidden; pointer-events: none; }
.wk-open.tk-rel { position: relative; }
/* rest: the poster only shows while its timeline runs */
.tk-card.tk-sda { opacity: 0; }
/* the lineup's phones stand at rest; the scroll spreads them, not a timer */
.tk-calm .wk-lineup li, .tk-calm .wk-lineup .wk-cap { transition: none !important; }
`;
const CLIP = 'inset(-100vh -100vw 0px -100vw)', FREE = 'inset(-100vh -100vw -100vh -100vw)';

export default function mount(ctx) {
  const { work, root, reduced } = ctx;
  if (reduced) return { destroy() {} };
  if (!SDA) {
    // no scroll-driven css: work.js reveals the section; the lineup just stands there
    ctx.whenWork().then(() => { root.classList.add('tk-calm'); work.querySelector('.wk-lineup')?.classList.add('is-out'); });
    return { destroy() { root.classList.remove('tk-calm'); } };
  }
  let sg = null, card = null, open = null, splits = [], endY = 0;
  const st = style(CSS + CSS_H);
  const absTop = el => Math.round(el.getBoundingClientRect().top + scrollY);
  const firstLine = (P, o) => { const w = wordBoxes(P.h2, o); const i = Math.min(2, w.length - 1); return w[i].x + w[i].w - w[0].x; };

  let landIO = null;
  function build() {
    // the opener's morph (work/ship.js) goes back to its plain copy before anything is measured or cloned
    work.dispatchEvent(new Event('tide:rest'));
    const P = parts(work);
    if (!P) return null;
    root.classList.add('tide-own', 'tk-calm');
    // rest first, so everything is measured where it ends up
    work.querySelector('.wk-lineup')?.classList.add('is-out');
    const T = matchMedia(DESK).matches ? TUNE.desk : TUNE.phone, desk = T === TUNE.desk;
    const H = innerHeight, sec = work.getBoundingClientRect(), at = el => el.getBoundingClientRect().top - sec.top;
    sg = stage(work);
    open = P.label.parentElement;
    open.classList.add('tk-rel');

    // ---- the opener ----
    const or = open.getBoundingClientRect(), openY = at(open);
    const seam = ctx.seam ? ctx.seam.getBoundingClientRect().bottom - sec.top : 0;
    const foot = at(P.h2) + P.h2.offsetHeight, lh = parseFloat(getComputedStyle(P.h2).lineHeight) || P.h2.offsetHeight;
    const top0 = seam + T.clear, room = foot - top0 + Math.min(T.spill, (parseFloat(getComputedStyle(open).marginBottom) || 0) * .5);
    // as big as the first line fits the column and the two lines fit the room under the seam
    const sW = (or.width - 4) / firstLine(P, or), sR = (room - P.label.offsetHeight - T.gap * .4) / (2 * lh + T.gap * .6);
    const s = Math.max(1, Math.min(T.sMax, sW, Math.max(T.sMin, sR)));
    const po = poster(open, P, { s, left: 0, top: 0, width: Math.round(or.width), gap: Math.round(T.gap * (1 + (s - 1) * .6)), br: true });
    card = po.card;
    card.classList.add('tk-sda');
    po.masks.forEach(m => { m.style.overflow = 'visible'; });
    // grown up from the heading's foot, never past the room under the seam
    const cardY = Math.max(0, top0, foot - card.offsetHeight);
    card.style.top = Math.round(cardY - openY) + 'px';
    const L = landLines(po, P, open.getBoundingClientRect());

    // from the poster's top meeting the screen's bottom to the landing's end (heading T.end down the screen)
    const D = (openY - cardY) + (1 - T.end) * H;
    const rail = sg.rail(cardY, D), u = v => v * H / D;
    const r0 = u(T.rise[0]), rd = u(T.rise[1]), rs = u(T.rise[2]), l0 = u(T.land), done = .99, d = done - l0;
    const one = d * .56, two = d * .5, risen = r0 + rd + rs * (po.lines.length - 1);
    const lineT = (el, i) => {
      const t = r0 + rs * i, to = L.lines[i] || L.lines[0];
      const x = track(0, [[l0, l0 + one, to.x, EASE.io2]]), k = track(1, [[l0, l0 + one, 1 / s, EASE.io2]]);
      const y = track(0, [[done - two, done, to.y, EASE.io2]]), yp = track(115, [[t, t + rd, 0, EASE.out3]]);
      sg.play(el, rail, sample(v => ({ transform: `translate(${px(x(v))}, ${px(y(v))}) translateY(${yp(v).toFixed(2)}%) scale(${k(v).toFixed(5)})` }), 120));
    };
    po.lines.forEach(lineT);
    const lab = po.labelLines[0];
    if (lab) {
      const x = track(0, [[done - two, done, L.label.x, EASE.io2]]), y = track(0, [[done - two, done, L.label.y, EASE.io2]]);
      const yp = track(115, [[u(T.label[0]), u(T.label[0] + T.label[1]), 0, EASE.out3]]);
      sg.play(lab, rail, sample(v => ({ transform: `translate(${px(x(v))}, ${px(y(v))}) translateY(${yp(v).toFixed(2)}%)` }), 120));
    }
    // the masks clip the rise, then open so the lines can travel; the poster hands over to the real heading at the end
    const step = (f, at1) => sample(v => f(v < at1), 2, [at1 - 1e-4, at1]);
    po.masks.forEach(m => sg.play(m, rail, step(c => ({ 'clip-path': c ? CLIP : FREE }), risen + .01)));
    sg.play(card, rail, step(c => ({ opacity: c ? 1 : 0 }), 1));
    for (const el of [P.label, P.h2]) sg.play(el, rail, step(c => ({ opacity: c ? 0 : 1 }), 1));

    // ---- each project: its lines out of masks at their own rows, then its buttons; whyclub's side phones spread ----
    work.querySelectorAll('.wk-p').forEach(p => {
      for (const row of p.querySelectorAll('.wk-idx, .wk-title, .wk-line')) {
        const sp = SplitText.create(row, { type: 'lines', mask: 'lines', linesClass: 'tk-r' });
        splits.push(sp);
        const y0 = at(row), Dr = Math.min(H, row.offsetHeight + T.row * H), rr = sg.rail(y0, Dr);
        sp.lines.forEach(ln => {
          const t = (at(ln) - y0 + .02 * H) / Dr, yp = track(105, [[t, t + T.line * H / Dr, 0, EASE.out3]]);
          sg.play(ln, rr, sample(v => ({ transform: `translateY(${yp(v).toFixed(2)}%)` }), 48));
        });
      }
      const acts = p.querySelector('.wk-acts');
      if (acts) {
        const Da = T.row * H, ra = sg.rail(at(acts), Da), e = track(0, [[.02 * H / Da, (.02 + T.acts) * H / Da, 1, EASE.out3]]);
        sg.play(acts, ra, sample(v => ({ opacity: e(v).toFixed(3), transform: `translateY(${px(14 * (1 - e(v)))})` }), 48));
      }
      const fig = p.querySelector('.wk-fig'), row = fig?.querySelector('.wk-lineup');
      if (row) {
        // home stays; the others start stacked behind it and spring out to their slots, the inner pair first
        const Dl = T.lineup * H, rl = sg.rail(at(row), Dl), home = row.querySelector('.is-main')?.getBoundingClientRect();
        if (home) {
          const cx = home.left + home.width / 2, side = [...row.children].filter(li => !li.classList.contains('is-main'));
          const far = Math.max(...side.map(li => Math.abs(li.getBoundingClientRect().left + li.offsetWidth / 2 - cx)));
          side.forEach(li => {
            const b = li.getBoundingClientRect(), dx = cx - (b.left + b.width / 2), outer = Math.abs(dx) > far * .75;
            const t0 = (outer ? .14 : .06) * H / Dl, t1 = t0 + .3 * H / Dl;
            const e = track(0, [[t0, t1, 1, EASE.spring]]), o = track(0, [[t0, t0 + (t1 - t0) * .26, 1]]);
            sg.play(li, rl, sample(v => ({ translate: `${px(dx * (1 - e(v)))} 0px`, scale: (.8 + .2 * e(v)).toFixed(4), opacity: o(v).toFixed(3) }), 96));
            const cap = li.querySelector('.wk-cap');
            if (cap) { const c = track(0, [[t0 + (t1 - t0) * .4, t0 + (t1 - t0) * .75, 1]]); sg.play(cap, rl, sample(v => ({ opacity: c(v).toFixed(3) }), 24)); }
          });
        }
      } else if (fig) {
        // a stage opens from its centre line as it comes up (hidden too: a playing video can paint through a clip)
        const Df = T.fig * H, rf = sg.rail(at(fig), Df);
        const a = track(50, [[0, 1, -25, EASE.out2]]);
        sg.play(fig, rf, sample(v => ({ 'clip-path': `inset(${a(v).toFixed(2)}% -50vw ${a(v).toFixed(2)}% -50vw)`, visibility: v > 0 ? 'visible' : 'hidden' }), 48, [1e-4]));
      }
    });
    sg.commit();
    // two marks for work/ship.js, both running to bottom:0 so fast jumps can't skip them:
    // - land (cardY + D): heading has handed off to the real h2 (starts the readability dwell timer)
    // - ship (cardY + D + T.ship * H): further desktop/mobile scroll point (scroll wins if reached before the timer)
    const landY = Math.round(cardY + D);
    const shipY = Math.round(cardY + D + T.ship * H);
    const mk = (top, kind) => {
      const el = document.createElement('i');
      el.className = 'tk-rail';
      el.dataset.tk = kind;
      el.style.cssText = `top:${top}px;bottom:0`;
      work.append(el);
      return el;
    };
    const marks = [mk(landY, 'land'), mk(shipY, 'ship')];
    const state = { land: false, ship: false };
    let init = true;
    landIO = new IntersectionObserver(es => {
      const initial = init;
      init = false;
      for (const e of es) {
        const k = e.target.dataset.tk;
        const on = e.boundingClientRect.top < (e.rootBounds?.bottom ?? innerHeight) - .5;
        if (on === state[k]) continue;
        state[k] = on;
        if (k === 'land') work.dispatchEvent(new Event(on ? 'tide:landed' : 'tide:left'));
        else if (k === 'ship' && on) work.dispatchEvent(new CustomEvent('tide:ship', { detail: { initial } }));
      }
    });
    marks.forEach(m => landIO.observe(m));
    landIO.marks = marks;

    endY = absTop(work);
    if (import.meta.env.DEV) {
      const off = document.getAnimations().filter(a => work.contains(a.effect?.target) && a.timeline?.source && a.timeline.source !== document.scrollingElement);
      if (off.length) console.warn('tide: animations bound to a scroller other than the page', off);
      window.__tide = { mode: desk ? 'desktop' : 'phone', s, D, cardY, po, L, rail, endY };
    }
    return P;
  }
  function teardown() {
    landIO?.disconnect(); landIO?.marks.forEach(m => m.remove()); landIO = null;
    work.dispatchEvent(new Event('tide:rest'));
    sg?.destroy(); sg = null;
    splits.forEach(sp => sp.revert()); splits = [];
    card?.remove(); card = null;
    open?.classList.remove('tk-rel'); open = null;
    endY = 0;
  }

  const L = life(ctx, { build, teardown, endY: () => endY });
  return { to: L.to, destroy() { L.destroy(); st.remove(); root.classList.remove('tide-own', 'tk-calm'); } };
}
