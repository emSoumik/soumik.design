// the garden a post is written on (Stage.astro): the home page's pixel garden (js/garden/pixels.js) on one canvas
// stuck behind the words, so every beat of the story changes the same garden. on a wide screen the words are a column
// of paper with the open soil beside it; on a phone the paper covers the soil and each window looks through.
// nothing here draws or runs a timer while nothing is moving
import { createGarden } from '../../../../js/garden/pixels.js';
import { feel } from '../../../../js/feel.js';
import { note } from '../synth';

type Flower = { id: number; kind: string; x: number; y: number };
type Box = { x0: number; x1: number; y0: number; y1: number };

export function mount(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('[data-stage]');
  if (!stage) return;
  const canvas = document.createElement('canvas');
  stage.append(canvas);
  const ctx = canvas.getContext('2d')!;
  const wide = matchMedia('(min-width: 900px)');
  const all = <T extends Element = HTMLElement>(sel: string) => [...root.querySelectorAll<T>(sel)];
  const text = (sel: string, s: string) => all(sel).forEach((el) => { if (el.textContent !== s) el.textContent = s; });

  // ---- frames: the garden lays its grain with one fill() on every frame that paints a stitch, so count those
  let frames = 0, seen = false, stillT = 0;
  const fill = ctx.fill.bind(ctx) as () => void;
  ctx.fill = (() => {
    fill();
    if (seen) return;
    seen = true;
    queueMicrotask(() => {
      seen = false; frames++;
      text('[data-frames]', frames.toLocaleString('en-GB'));
      text('[data-unit]', frames === 1 ? 'frame' : 'frames');
      text('[data-state]', 'Drawing');
      root.classList.add('drawing');
      clearTimeout(stillT);
      stillT = window.setTimeout(() => { root.classList.remove('drawing'); text('[data-state]', 'Still'); }, 260);
    });
  }) as typeof ctx.fill;

  // ---- the garden. what the page plants on its own makes no sound
  let hush = false;
  const hushed = new Set<number>();
  const garden = createGarden(canvas, {
    initial: 0,
    onStitch: (f: Flower, part: string, p: number) => { if (!hushed.has(f.id)) feel.stitch({ id: f.id, kind: f.kind, part, p, x: f.x }); },
    onBloom: (f: Flower) => { if (hush) hushed.add(f.id); else feel.plant(1, f.x, { id: f.id, kind: f.kind }); },
    onMorph: (f: Flower, how: string) => { hushed.delete(f.id); feel.morph(how, f.x, { kind: f.kind }); },
    onSparkle: (ms: number, x: number) => { if (!hush) setTimeout(() => feel.sparkle(x), ms); },
    onChange: () => tend(),
  });

  function plant(x: number, y: number, { quiet = false, slop = 0 } = {}) {
    hush = quiet;
    garden.plant(x, y, slop);
    hush = false;
    if (!quiet) root.classList.add('planted');
  }

  // ---- where a flower can go when nobody pointed: the open side on a wide screen, the window on a phone
  function box(win?: Element | null): Box {
    const c = canvas.getBoundingClientRect();
    if (wide.matches) {
      const paper = root.querySelector('.bed-head')!.getBoundingClientRect();
      return { x0: paper.right - c.left + 64, x1: c.width - 64, y0: c.height * .16, y1: Math.min(c.height, innerHeight) - 150 };
    }
    const r = win?.getBoundingClientRect();
    const top = r ? Math.max(r.top, 0) : 0, bottom = r ? Math.min(r.bottom, innerHeight) : innerHeight;
    // a window scrolled out of sight: anywhere, the next window will look at it
    if (bottom - top < 120) return { x0: 32, x1: c.width - 32, y0: 80, y1: innerHeight - 160 };
    return { x0: 40, x1: c.width - 40, y0: top - c.top + 48, y1: bottom - c.top - 84 };
  }
  function spot({ x0, x1, y0, y1 }: Box): [number, number] {
    // the roomiest of a few tries: a stem hangs well below its head, so height counts for less than width
    const there = garden.patches() as Flower[];
    let at: [number, number] = [x0, y0], room = -1;
    for (let i = 0; i < 14; i++) {
      const x = x0 + Math.random() * Math.max(0, x1 - x0), y = y0 + Math.random() * Math.max(0, y1 - y0);
      const r = Math.min(...there.map((f) => Math.hypot(f.x - x, (f.y - y) * .7)), 1e4);
      if (r > room) { room = r; at = [x, y]; }
    }
    return at;
  }
  const winOf = (el: Element) => el.closest('.soil')?.querySelector('[data-soil]');
  // the first one goes where its outline is waiting
  const waiting = (): [number, number] | null => {
    const g = garden.count() ? null : all<SVGElement>('[data-ghost]').find((s) => s.getClientRects().length), r = g?.getBoundingClientRect(), c = canvas.getBoundingClientRect();
    return r && r.top > 0 && r.bottom < innerHeight ? [r.left + r.width / 2 - c.left, r.top + r.height * +g!.dataset.head! - c.top] : null;
  };
  const plantIn = (win: Element | null | undefined, quiet = false) => plant(...(waiting() ?? spot(box(win))), { quiet });

  // ---- hands on the open soil. a mouse plants as the button goes down, a finger as it lifts, so a swipe still scrolls
  const OPEN = '[data-bed], .bed-page, .bed-story, .soil, [data-soil]';
  const open = (t: EventTarget | null) => t instanceof Element && t.matches(OPEN);
  const local = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  let down: { id: number; x: number; y: number; sx: number; sy: number } | null = null;
  root.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || !open(e.target)) return;
    const [x, y] = local(e), mouse = e.pointerType === 'mouse';
    garden.press(x, y, mouse ? 4 : 14);
    if (!mouse) { down = { id: e.pointerId, x, y, sx: e.clientX, sy: e.clientY }; return; }
    e.preventDefault();
    plant(x, y, { slop: 4 });
  });
  addEventListener('pointerup', (e) => {
    garden.release();
    if (!down || e.pointerId !== down.id) return;
    const d = down; down = null;
    if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 12) plant(d.x, d.y, { slop: 14 });
  });
  addEventListener('pointercancel', (e) => { if (down?.id === e.pointerId) { down = null; garden.release(); } });
  root.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    if (open(e.target)) { const [x, y] = local(e); garden.hover(x, y); } else garden.hover(-1, -1);
  });
  root.addEventListener('pointerleave', () => garden.hover(-1, -1));

  all<HTMLButtonElement>('button').forEach((b) => (b.disabled = false));
  all('[data-plant]').forEach((b) => b.addEventListener('click', () => plantIn(winOf(b))));

  // ---- the five keys: each rings its own note of the scale and plants. the wrong one is a pair the garden can't make
  all('[data-midi]').forEach((k, i) => {
    const hit = () => { note(+k.dataset.midi!, { pan: (i - 2) * .25 }); plantIn(winOf(k), true); root.classList.add('planted'); };
    k.addEventListener('pointerdown', (e) => { if (e.button === 0) hit(); });
    // the keyboard, which clicks with no pointer
    k.addEventListener('click', (e) => { if (e.detail === 0) hit(); });
  });
  all('[data-wrong]').forEach((b) => b.addEventListener('click', () => {
    note(74, { dur: 2 }); setTimeout(() => note(75, { dur: 2 }), 90);
    text('[data-keys]', feel.muted ? 'Sound is off. D and D♯ would rub.' : 'D and D♯, one semitone apart. The garden can’t make that pair.');
  }));

  // ---- making room. mirrors pixels.js: a full garden rests 12 s (never under 7) before the oldest goes
  let fullAt = 0, dueAt = 0, countT = 0, made = false;
  function tend() {
    const n = garden.count(), cap = garden.cap(), now = performance.now();
    if (n < cap) fullAt = 0; else if (!fullAt) fullAt = now;
    if (n > cap && !dueAt) { dueAt = now + Math.max(7000, fullAt + 12000 - now); made = false; }
    if (n <= cap && dueAt) { dueAt = 0; made = true; }
    root.classList.toggle('planted', n > 0); // the hint never sits behind a flower
    if (!n) made = false;
    say();
  }
  function say() {
    clearTimeout(countT);
    const n = garden.count(), cap = garden.cap();
    if (dueAt) {
      const s = Math.max(1, Math.ceil((dueAt - performance.now()) / 1000));
      text('[data-count]', `Full. The oldest goes in ${s} s.`);
      countT = window.setTimeout(say, 1000);
    } else text('[data-count]', made ? `${n} of ${cap}. It made room.` : `${n} of ${cap} flowers`);
  }
  let filling = 0;
  all<HTMLButtonElement>('[data-fill]').forEach((b) => b.addEventListener('click', () => {
    if (filling) return;
    // one past full, which is what starts the tidying. a tap that lands on a flower only turns it, so go by the count
    let tries = garden.cap() + 12, i = 0;
    b.disabled = true; made = false;
    const next = () => {
      // across the whole bed, so every window has some to look at
      const c = canvas.getBoundingClientRect();
      const bed = wide.matches ? box() : { x0: 28, x1: c.width - 28, y0: 48, y1: Math.min(c.height, innerHeight) - 120 };
      plant(...spot(bed), { quiet: i++ % 4 !== 0 });
      if (garden.count() <= garden.cap() && --tries > 0) filling = window.setTimeout(next, 70);
      else { filling = 0; b.disabled = false; }
    };
    next();
  }));
  all('[data-clear]').forEach((b) => b.addEventListener('click', () => {
    clearTimeout(filling); filling = 0;
    all<HTMLButtonElement>('[data-fill]').forEach((f) => (f.disabled = false));
    feel.clear(); garden.clear();
  }));

  // ---- the site's one mute
  const paint = () => all('[data-sound]').forEach((b) => { b.textContent = feel.muted ? 'Sound off' : 'Sound on'; b.setAttribute('aria-pressed', String(!feel.muted)); });
  paint(); feel.onMute(paint);
  all('[data-sound]').forEach((b) => b.addEventListener('click', () => { feel.muted = !feel.muted; if (!feel.muted) feel.hello(); }));

  // ---- it grows as you read: each later beat plants a little as it arrives. the first one waits for your tap
  const GROW: Record<string, number> = { turn: 3, keys: 2, frames: 2, fill: 2, yours: 6 };
  const io = new IntersectionObserver((es) => {
    for (const e of es) {
      if (!e.isIntersecting) continue;
      const soil = e.target.closest<HTMLElement>('.soil')!, kind = soil.dataset.kind!;
      io.unobserve(e.target);
      const win = soil.querySelector('[data-soil]');
      for (let i = 0; i < GROW[kind] && garden.count() < garden.cap() - 6; i++) setTimeout(() => {
        // the last window has no paper beside it: the garden spreads into where the words were
        if (kind === 'yours' && wide.matches) {
          const c = canvas.getBoundingClientRect(), paper = root.querySelector('.bed-head')!.getBoundingClientRect();
          const r = win!.getBoundingClientRect();
          plant(...spot({ x0: 64, x1: paper.right - c.left, y0: Math.max(r.top, 0) - c.top + 60, y1: Math.min(r.bottom, innerHeight) - c.top - 130 }), { quiet: true });
        } else plantIn(win, true);
      }, 250 + i * 420);
    }
  }, { threshold: .7 });
  all('.soil').forEach((s) => {
    if (!GROW[s.dataset.kind!]) return;
    // the window where there is one, else the control under the beat
    const win = s.querySelector<HTMLElement>('[data-soil]')!;
    io.observe(win.offsetParent ? win : s.querySelector('.soil-bar')!);
  });

  tend();
}
