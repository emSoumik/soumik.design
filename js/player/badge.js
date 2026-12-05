// the centre play/pause badge both film players share: the home film (js/work/vayu-film.js) and the case study's
// (src/components/project/Player.astro). BADGE is its inside, pulse() plays it. styles in badge.css
import './badge.css';

// the play triangle's centroid sits on the centre (x 7.38 + 13.86 / 3 = 12), which is what reads as centred; its box
// sits right of it. round joins keep that, and it matches the pause bars' height so the two weigh the same
export const BADGE = '<svg class="p" viewBox="0 0 24 24"><path d="M7.38 4 21.24 12 7.38 20Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
  + '<svg class="s" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="3" width="4.6" height="18" rx="1.6"/><rect x="14.4" y="3" width="4.6" height="18" rx="1.6"/></svg>';

const runs = new WeakMap();

// grows in, holds a beat, lets go. a press while it's up picks it up where it is and turns the icon over in place,
// so quick taps never blink it out and back. reduced motion: the same fade, no scale
export function pulse(el, kind) {
  const prev = runs.get(el);
  const live = prev?.playState === 'running';
  let o = 0, k = .9;
  if (live) {
    const cs = getComputedStyle(el);
    o = +cs.opacity;
    k = new DOMMatrixReadOnly(cs.transform === 'none' ? undefined : cs.transform).a || 1;
  } else el.classList.add('snap');
  prev?.cancel();
  el.dataset.kind = kind;
  if (!live) { void el.offsetWidth; el.classList.remove('snap'); }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const s = (n) => `scale(${still ? 1 : n})`;
  runs.set(el, el.animate([
    { opacity: o, transform: s(k), easing: 'cubic-bezier(.23, 1, .32, 1)' },
    { opacity: 1, transform: s(1), offset: .24 },
    { opacity: 1, transform: s(1), offset: .6, easing: 'cubic-bezier(.4, 0, .8, .6)' },
    { opacity: 0, transform: s(.94) },
  ], { duration: still ? 600 : 760 }));
}
