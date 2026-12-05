// fullscreen for a piece, the same on every device. the live demo (canvas, film or dock) moves into a layer that grows
// from where it sat to fill the window, then goes back the same way. it never asks for the browser's own fullscreen:
// that plays the system's switch (a whole new space on a mac) and resizes the window mid-growth, so the motion is lost
// and it snaps. the button you pressed travels with the demo to the same corner of it and turns into the exit, then
// goes back the same way, so it's always one button in one place. a tap on the demo, a swipe down or esc closes it. the motion is transform and a clip-path for the corners only (both composited), never border-radius,
// which would repaint the live demo every frame
import { SLOW } from './slow';
const IOS = 'cubic-bezier(.32, .72, 0, 1)';
type Opts = { ar: number; tone: 'ink' | 'paper'; label: string; onClose?: () => void; from?: HTMLElement | null };
type Box = { left: number; top: number; width: number; height: number };

const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
// the corners as a clip in the box's own space, so they look `r` px on screen while it's scaled by `sx`
const corners = (r: number, sx: number) => `inset(0px round ${(r / Math.max(sx, 0.01)).toFixed(2)}px)`;
const radiusOf = (n: Node) => (n instanceof Element ? parseFloat(getComputedStyle(n).borderRadius) : 0) || 20;
// the button's flight between its place on the small demo and the corner of the big one, swapping glyphs on the way
const fly = (x: HTMLElement, from: HTMLElement | null | undefined, out: boolean, ms: number) => {
  const f = from && from.isConnected ? box(from) : null;
  const ins = x.querySelector('.th-in')!, outs = x.querySelector('.th-out')!;
  if (!f || f.width === 0) {
    return [x.animate([{ opacity: out ? 1 : 0 }, { opacity: out ? 0 : 1 }], { duration: out ? 120 : 240, delay: out ? 0 : 260, easing: 'ease-out', fill: out ? 'forwards' : 'backwards' })];
  }
  const t = box(x);
  const there = `translate(${f.left + f.width / 2 - t.left - t.width / 2}px, ${f.top + f.height / 2 - t.top - t.height / 2}px)`;
  const k = { duration: ms, easing: IOS, fill: 'both' as FillMode };
  const g = { duration: ms * 0.45, easing: 'ease-out', fill: 'both' as FillMode };
  return [
    x.animate(out ? [{ transform: 'none' }, { transform: there }] : [{ transform: there }, { transform: 'none' }], k),
    ins.animate(out ? [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }] : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.6)' }], g),
    outs.animate(out ? [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.6)' }] : [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], g),
  ];
};
const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
const box = (el: Element): Box => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; };
// the transform that puts `to` where `from` is, scaling from its top-left
const flip = (from: Box, to: Box) => `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;

let layer: HTMLElement | null = null;
let state: { el: HTMLElement; parent: Node; next: Node | null; o: Opts; closing: boolean } | null = null;

function build() {
  const l = document.createElement('div');
  l.className = 'vlt-th';
  l.setAttribute('role', 'dialog');
  l.setAttribute('aria-modal', 'true');
  l.tabIndex = -1;
  l.innerHTML = '<div class="vlt-th-bg"></div><div class="vlt-th-box"></div>'
    + '<button type="button" class="vlt-th-x" aria-label="Exit fullscreen"><svg class="th-in" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2.5 6V2.5H6m4 0h3.5V6m0 4v3.5H10M6 13.5H2.5V10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg><svg class="th-out" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M6 2.5V6H2.5m11 0H10V2.5m0 11V10h3.5m-11 0H6v3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
  // swipe down to close: the demo follows the finger and the backdrop thins; past 100px or a flick it goes
  let y0 = 0, dy = 0, t0 = 0, on = false, dragged = 0;
  const bx = () => l.querySelector<HTMLElement>('.vlt-th-box')!;
  const bg = () => l.querySelector<HTMLElement>('.vlt-th-bg')!;
  l.addEventListener('touchstart', (e) => { if (e.touches.length !== 1 || (e.target as Element).closest('button')) return; y0 = e.touches[0].clientY; dy = 0; t0 = performance.now(); on = true; }, { passive: true });
  l.addEventListener('touchmove', (e) => {
    if (!on || !state || state.closing) return;
    dy = e.touches[0].clientY - y0;
    const d = dy > 0 ? dy : dy * 0.15;
    bx().style.transform = `translateY(${d}px) scale(${1 - Math.min(0.12, Math.max(0, d) / 2400)})`;
    bg().style.opacity = String(1 - Math.min(0.6, Math.max(0, d) / 400));
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  const end = () => {
    if (!on) return;
    on = false;
    if (Math.abs(dy) < 6) return; // a tap: the click below handles it
    dragged = performance.now();
    const v = dy / Math.max(1, performance.now() - t0);
    if (dy > 100 || (dy > 24 && v > 0.5)) { exitTheatre(); return; }
    bx().animate([{ transform: bx().style.transform }, { transform: 'none' }], { duration: 280, easing: IOS });
    bg().animate([{ opacity: bg().style.opacity }, { opacity: 1 }], { duration: 280, easing: IOS });
    bx().style.transform = ''; bg().style.opacity = '';
  };
  // a tap anywhere but the demo's own controls minimises it again, the way the tap opened it
  l.addEventListener('click', (e) => {
    if (!state || state.closing || performance.now() - dragged < 300) return;
    if ((e.target as Element).closest('a, input, select, [role="button"], .vlt-step, .vlt-seg, button:not(.vlt-th-x)')) return;
    void exitTheatre();
  });
  l.addEventListener('touchend', end);
  l.addEventListener('touchcancel', end);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && state) { e.stopImmediatePropagation(); exitTheatre(); } }, true);
  document.body.append(l);
  return l;
}

export const theatreOpen = () => !!state;

export async function enterTheatre(el: HTMLElement, o: Opts) {
  if (state) return;
  layer ??= build();
  const l = layer;
  const bx = l.querySelector<HTMLElement>('.vlt-th-box')!;
  const bg = l.querySelector<HTMLElement>('.vlt-th-bg')!;
  const from = box(el);
  const rad = radiusOf(el.parentNode!);
  state = { el, parent: el.parentNode!, next: el.nextSibling, o, closing: false };
  l.dataset.tone = o.tone;
  l.style.setProperty('--ar', String(o.ar));
  l.setAttribute('aria-label', `${o.label}, fullscreen`);
  l.hidden = false;
  html.dataset.vltTheatre = '';
  bx.append(el);
  l.focus({ preventScroll: true });
  // the button you pressed becomes the exit: hide it here while its stand-in is on the big demo
  if (o.from) o.from.style.visibility = 'hidden';
  if (reduced.matches) return;
  const to = box(bx);
  const start = flip(from, to), sx = from.width / to.width;
  // hold it where the card was for one frame while the demo redraws at its new size, so that heavy frame lands
  // before the motion starts instead of as a skip inside it
  bx.style.willChange = 'transform';
  bx.style.transform = start;
  bx.style.clipPath = corners(rad, sx);
  bg.style.opacity = '0';
  const x = l.querySelector<HTMLElement>('.vlt-th-x')!;
  x.style.opacity = '0';
  // the film's sound button rides inside the demo, so it's held at its real size while the demo scales
  const snd = el.querySelector<HTMLElement>('.vlt-sound');
  if (snd && isFinite(sx) && sx > 0) snd.style.transform = `scale(${1 / sx})`;
  await frame(); await frame();
  bx.style.transform = ''; bx.style.clipPath = ''; bg.style.opacity = ''; x.style.opacity = '';
  if (snd) { snd.style.transform = ''; if (isFinite(sx) && sx > 0) snd.animate([{ transform: `scale(${1 / sx})` }, { transform: 'none' }], { duration: 520, easing: IOS }); }
  if (state?.closing) return;
  const a = bx.animate([{ transform: start, clipPath: corners(rad, sx) }, { transform: 'none', clipPath: corners(0, 1) }], { duration: 520, easing: IOS });
  bg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
  const xs = fly(x, o.from, false, 520);
  a.finished.then(() => { bx.style.willChange = ''; xs.forEach((z) => z.cancel()); }, () => {});
}

export async function exitTheatre() {
  const s = state;
  if (!s || s.closing || !layer) return;
  s.closing = true;
  const l = layer;
  const bx = l.querySelector<HTMLElement>('.vlt-th-box')!;
  const bg = l.querySelector<HTMLElement>('.vlt-th-bg')!;
  // a stand-in holds the demo's old place so its rect can be measured before it moves back
  const ghost = document.createElement('div');
  ghost.style.cssText = 'position:absolute;inset:0;pointer-events:none';
  s.parent.insertBefore(ghost, s.next);
  const to = box(ghost);
  ghost.remove();
  if (!reduced.matches && to.width > 0) {
    // leaving mid-entrance (or mid-drag) starts from where the demo is on screen, not from full size
    const live = getComputedStyle(bx);
    const t0 = live.transform, c0 = live.clipPath === 'none' ? corners(0, 1) : live.clipPath;
    const snd = s.el.querySelector<HTMLElement>('.vlt-sound');
    const s0 = snd ? getComputedStyle(snd).transform : 'none';
    bx.getAnimations().forEach((z) => z.cancel());
    snd?.getAnimations().forEach((z) => z.cancel());
    const cur = box(bx);
    const rad = radiusOf(s.parent);
    const k = to.width / cur.width;
    if (snd && isFinite(k) && k > 0) snd.animate([{ transform: s0 }, { transform: `scale(${1 / k})` }], { duration: 440, easing: IOS, fill: 'forwards' });
    bx.style.willChange = 'transform';
    const a = bx.animate([{ transform: t0, clipPath: c0 }, { transform: flip(to, cur), clipPath: corners(rad, to.width / cur.width) }], { duration: 440, easing: IOS, fill: 'forwards' });
    bg.animate([{ opacity: getComputedStyle(bg).opacity }, { opacity: 0 }], { duration: 360, easing: 'ease-out', fill: 'forwards' });
    const x = l.querySelector<HTMLElement>('.vlt-th-x')!;
    x.getAnimations({ subtree: true }).forEach((z) => z.cancel());
    fly(x, s.o.from, true, 440);
    await Promise.race([a.finished.catch(() => {}), new Promise((r) => setTimeout(r, 600 * SLOW))]);
  }
  s.el.querySelector('.vlt-sound')?.getAnimations().forEach((z) => z.cancel());
  s.parent.insertBefore(s.el, s.next);
  bx.style.transform = ''; bx.style.willChange = ''; bg.style.opacity = '';
  l.getAnimations({ subtree: true }).forEach((x) => x.cancel());
  l.hidden = true;
  if (s.o.from) s.o.from.style.visibility = '';
  delete html.dataset.vltTheatre;
  state = null;
  s.o.onClose?.();
}
