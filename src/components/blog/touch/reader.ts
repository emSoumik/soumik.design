// the reader: one red dot. it sits in the title as the full stop (pull it), drops onto the thread as you read (drag it to move
// through the essay) and lands as the last full stop
import { spring, give, still, onScreen } from './spring';
import { feel } from '../../../../js/feel.js';

const html = document.documentElement;
const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const dot = $('.dot'), ball = $('.dot > i'), say = $('.dot-say'), th = $('.th'), el = $<SVGSVGElement>('.el');
const bits = Array.from({ length: 18 }, () => el.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path')));
const links = [...document.querySelectorAll<HTMLAnchorElement>('.th a')];
const heads = links.map((a) => document.getElementById(a.hash.slice(1))!);
const [first, last] = ['start', 'end'].map((k) => $(`[data-stop=${k}]`));

// it's always in one of three places: in the title, on the thread, or in the last line. each place moves with the scroll by itself,
// off the main thread; going from one to the next is a quick hop on a clock, so it can never come to rest on top of a word
type Place = 'start' | 'thread' | 'end';
interface Stop { s: number; x: number; y: number }
let path: Stop[] = [], marks: number[] = [], leave = 0, land = 0, place: Place = 'start', a0 = { x: 0, y: 0, d: 0 }, z0 = a0;
let anims: Animation[] = [];

// a full stop's middle and width, in page coordinates. the character is there but see-through, so the line never moves
function spot(el: HTMLElement) {
  const r = el.getBoundingClientRect(), f = parseFloat(getComputedStyle(el).fontSize);
  const c = document.createElement('span'); c.style.cssText = 'display:inline-block;width:0;height:0'; el.append(c);
  const base = c.getBoundingClientRect().bottom; c.remove();
  const d = f * .215;
  return { x: r.left + r.width / 2, y: base + scrollY - d / 2, d };
}

function measure() {
  const vh = innerHeight, max = html.scrollHeight - vh;
  a0 = spot(first); z0 = spot(last);
  leave = Math.max(40, a0.y - Math.max(110, vh * .16)); land = Math.min(z0.y - vh * .78, max - 4);
  marks = heads.map((h, i) => i ? h.getBoundingClientRect().top + scrollY - vh * .3 : leave);
  for (let i = heads.length - 1, cap = land - 8; i >= 0; i--) cap = (marks[i] = Math.min(marks[i], cap)) - 1;
  html.classList.add('js-dot');
  lay(where()); tick();
}
const where = (): Place => { const s = scrollY, slack = 28; return s > land - (place === 'end' ? slack : 0) ? 'end' : s > leave - (place === 'start' ? 0 : slack) ? 'thread' : 'start'; };

// the path of the place it's in, as a scroll animation. its range is in px from the top, so a phone's address bar doesn't shift it
function lay(p: Place) {
  place = p; html.dataset.dot = p;
  const end = html.scrollHeight + 800, t = th.getBoundingClientRect(), n = heads.length;
  const lx = matchMedia('(min-width: 1180px)').matches ? t.left + 11.75 : t.left + .75, y = (i: number) => t.top + t.height * i / (n - 1);
  const o = p === 'end' ? z0 : a0;
  path = p === 'thread' ? [{ s: 0, x: lx, y: y(0) }, ...marks.map((s, i) => ({ s, x: lx, y: y(i) })), { s: end, x: lx, y: y(n - 1) }] : [{ s: 0, x: o.x, y: o.y }, { s: end, x: o.x, y: o.y - end }];
  ball.style.transform = `scale(${p === 'thread' ? .5 : o.d / 24})`;
  anims.forEach((x) => x.cancel()); anims = [];
  // where it is without the timeline, which only starts with the page's second frame
  const now0 = at(scrollY); dot.style.transform = `translate3d(${now0.x}px, ${now0.y}px, 0)`;
  if ('ScrollTimeline' in window) try {
    const timeline = new (window as any).ScrollTimeline({ source: html });
    anims.push(dot.animate(path.map((q) => ({ offset: q.s / end, transform: `translate3d(${q.x}px, ${q.y}px, 0)` })), { fill: 'both', timeline, rangeStart: '0px', rangeEnd: `${end}px` } as any));
  } catch { anims = []; }
}

function at(s: number) {
  let i = 1; while (i < path.length - 1 && path[i].s < s) i++;
  const a = path[i - 1], b = path[i], f = Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s || 1)));
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

let now = -1, busy = false, was = scrollY;
function tick() {
  busy = false;
  const s = scrollY;
  const to = where();
  if (to !== place && mode !== 'thread') {
    // the new place takes over at once and the difference is sprung away, so it flies there from wherever it was
    const o = at(s), far = Math.abs(s - was) > innerHeight; lay(to); const p = at(s);
    if (!still() && !far) { HX.set(hx + o.x - p.x); HY.set(hy + o.y - p.y); HX.to(0); HY.to(0); }
  }
  was = s;
  if (!anims.length) { const p = at(s); dot.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`; }
  let i = 0; while (i < marks.length - 1 && marks[i + 1] <= s + 2) i++;
  if (i !== now) {
    now = i; links.forEach((l, n) => n === i ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'));
    say.textContent = links[i].textContent;
    if (scrub) feel.scrub(i / (links.length - 1), 0);
  }
}
addEventListener('scroll', () => { if (!busy) { busy = true; requestAnimationFrame(tick); } }, { passive: true });

// ---- pulling the full stop: it hangs on to its place by a fine elastic, which thins as it stretches and rings when it's let go
let px = 0, py = 0, mx = 0, my = 0, hx = 0, hy = 0;
const seat = () => { dot.style.translate = `${px + hx}px ${py + hy}px`; };
function stretch() {
  seat();
  const d = Math.hypot(px, py);
  el.style.display = d < 1.5 && Math.hypot(mx, my) < 1.5 ? 'none' : '';
  // drawn as short round-ended pieces, so it can fold back on itself without tearing. wide where it holds on, fine at the button,
  // and all of it thinner the further it goes. its middle lags behind
  const p = at(scrollY), cx = 2 * mx - px / 2, cy = 2 * my - py / 2, w = Math.max(3.2, 9 - d / 28), v = Math.max(1.2, 3 - d / 130);
  const Q = (t: number) => [p.x + 2 * t * (1 - t) * cx + t * t * px, p.y + 2 * t * (1 - t) * cy + t * t * py];
  bits.forEach((b, i) => { const [x1, y1] = Q(i / bits.length), [x2, y2] = Q((i + 1) / bits.length); b.setAttribute('d', `M${x1} ${y1}L${x2} ${y2}`); b.setAttribute('stroke-width', String(v + (w - v) * (1 - i / (bits.length - 1)) ** 2.4)); });
}
const HX = spring((v) => { hx = v; seat(); }, 170, 25), HY = spring((v) => { hy = v; seat(); }, 170, 25);
const X = spring((v) => { px = v; stretch(); }, 420, 17), Y = spring((v) => { py = v; stretch(); }, 420, 17);
const MX = spring((v) => { mx = v; stretch(); }, 1500, 16), MY = spring((v) => { my = v; stretch(); }, 1500, 16);
// the button goes to dx, dy from its place, with the elastic pulling back harder the further it is. the wooden mouse uses these too
export const pull = (dx: number, dy: number) => { if (Math.hypot(dx, dy) > 6) html.classList.add('was-pulled'); const d = Math.hypot(dx, dy) || 1, g = give(d, 260); X.set(dx / d * g); Y.set(dy / d * g); MX.to(px / 2); MY.to(py / 2); };
export const letGo = () => { if (Math.hypot(px, py) > 12) feel.pop(); X.to(0); Y.to(0); MX.to(0); MY.to(0); };
// the pointer comes near the wooden mouse and the full stop stirs: they're the same button
export const stir = () => { const ok = place === 'start' && !mode && !still() && Math.hypot(px, py) < 1; if (ok) { X.to(0, 150); Y.to(0, -110); } return ok; };
export const resting = () => place === 'start';

let mode: '' | 'pull' | 'thread' = '', scrub = false, sx = 0, sy = 0, off = 0;
const onThread = () => place === 'thread';
dot.addEventListener('pointerdown', (e) => {
  if (e.button) return;
  e.preventDefault(); dot.setPointerCapture(e.pointerId); dot.classList.add('is-held'); sx = e.clientX; sy = e.clientY;
  if (onThread()) { mode = 'thread'; scrub = true; off = e.clientY - at(scrollY).y; dot.classList.add('is-scrub'); feel.tap(); }
  else { mode = 'pull'; X.set(px); Y.set(py); feel.tap(); }
});
dot.addEventListener('pointermove', (e) => {
  if (mode === 'pull') pull(e.clientX - sx, e.clientY - sy);
  else if (mode === 'thread') {
    // from the finger back to the scroll: which two stations is it between?
    const st = path.slice(1, 1 + marks.length), y = e.clientY - off;
    let i = 1; while (i < st.length - 1 && st[i].y < y) i++;
    const a = st[i - 1], b = st[i], f = Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y)));
    scrollTo({ top: a.s + (b.s - a.s) * f, behavior: 'instant' as ScrollBehavior });
  }
});
const drop = () => {
  if (!mode) return;
  if (mode === 'pull') letGo();
  mode = ''; scrub = false; dot.classList.remove('is-held', 'is-scrub');
};
dot.addEventListener('pointerup', drop); dot.addEventListener('pointercancel', drop);
dot.addEventListener('keydown', (e) => {
  const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
  if (d) { e.preventDefault(); links[Math.max(0, Math.min(links.length - 1, now + d))].click(); }
  else if ((e.key === ' ' || e.key === 'Enter') && !onThread() && !still()) { e.preventDefault(); X.to(0, 900); Y.to(0, 700); }
});

// ---- the margin notes: on wide screens they sit in the margin, level with the underlined words; on narrow ones the words open them
const wide = matchMedia('(min-width: 1180px)');
const notes = [...document.querySelectorAll<HTMLElement>('[data-note]')].map((pn) => ({ pn, w: pn.querySelector<HTMLElement>('.w')!, side: pn.querySelector<HTMLElement>('aside')! }));
function level() {
  if (!wide.matches) { for (const { side } of notes) side.style.top = ''; return; }
  const sy = scrollY;
  const geom = notes.map(({ pn, w, side }) => ({
    b: pn.getBoundingClientRect().top,
    r: w.getClientRects()[0].bottom,
    h: side.offsetHeight,
    side,
  }));
  let floor = 0;
  for (const { b, r, h, side } of geom) {
    // first line on the same baseline as the words, and never on top of the note before it
    const top = Math.max(r - b - 21, floor - b - sy);
    side.style.top = `${top}px`;
    floor = b + sy + top + h + 20;
  }
}
for (const { pn, w, side } of notes) {
  const sync = () => { if (wide.matches) { w.removeAttribute('role'); w.removeAttribute('aria-expanded'); } else { w.setAttribute('role', 'button'); w.setAttribute('aria-expanded', String(pn.classList.contains('is-open'))); } };
  sync(); wide.addEventListener('change', sync);
  w.addEventListener('click', (e) => { e.preventDefault(); if (wide.matches) return; pn.classList.toggle('is-open'); sync(); feel.tap(); });
  new IntersectionObserver((es) => { if (es[0].isIntersecting) pn.classList.add('is-read'); }, { rootMargin: '-20% 0px -32% 0px' }).observe(w);
}

document.querySelectorAll('[data-pen]:not(.st-pen)').forEach((p) => onScreen(p, (on) => { if (on) p.classList.add('is-drawn'); }, .8));

// ---- size and paper, remembered
const aa = $('.aa'), aaB = $('.aa-b'), aaP = $('.aa-p');
const keep = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} };
const show = (on: boolean) => { aaP.hidden = !on; aaB.setAttribute('aria-expanded', String(on)); };
function marked() {
  const z = html.dataset.size || 'm', p = html.dataset.theme === 'dark' ? 'dark' : 'light';
  aaP.querySelectorAll<HTMLElement>('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.size === z || b.dataset.paper === p)));
  $<HTMLMetaElement>('meta[name=theme-color]').content = p === 'dark' ? '#000000' : '#ffffff';
}
aaB.addEventListener('click', () => { show(aaP.hidden); feel.tap(); });
aaP.addEventListener('click', (e) => {
  const b = (e.target as Element).closest('button'); if (!b) return;
  if (b.dataset.size) {
    // the paragraph you're on stays where it is while the text around it changes size
    const hold = [...document.querySelectorAll('.tc > *')].find((x) => x.getBoundingClientRect().bottom > 90), y = hold?.getBoundingClientRect().top ?? 0;
    html.dataset.size = b.dataset.size; keep('read:size', b.dataset.size);
    if (hold && scrollY > 40) scrollBy({ top: hold.getBoundingClientRect().top - y, behavior: 'instant' as ScrollBehavior });
  } else { if (b.dataset.paper === 'dark') html.dataset.theme = 'dark'; else delete html.dataset.theme; keep('read:paper', b.dataset.paper!); }
  marked(); feel.tap();
});
addEventListener('pointerdown', (e) => { if (!aaP.hidden && !aa.contains(e.target as Node)) show(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !aaP.hidden) { show(false); aaB.focus(); } });
marked();

// ---- measured again whenever the layout changes: width, text size, a late font, an opened note
let q = 0;
const again = () => { cancelAnimationFrame(q); q = requestAnimationFrame(() => { level(); measure(); }); };
// and once right now: a page readied in the background gets no frames, and the button has to be in place on its first one
level(); measure();
new ResizeObserver(again).observe($('.tc'));
addEventListener('resize', again);
document.fonts?.ready.then(again);
