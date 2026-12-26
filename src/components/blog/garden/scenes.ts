// the live scenes. each one starts when it's nearly on screen
import { Cloth, inView, still } from './cloth';
import { grow, head, forms, mulberry, type Cell } from '../plant';
import { note } from '../synth';
import { stand, line, sprout, mix, backlit, SEVEN, MORE, type Spot } from './row';

const $ = <T extends Element>(s: string, el: ParentNode = document) => el.querySelector<T>(s)!;
const phone = () => innerWidth < 760;
const SCALE = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88];
const once = (el: Element, fn: () => void, margin = '300px') => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn(); } }, { rootMargin: margin }); io.observe(el); };

// the first garden: watercolour, still running. every place has a sheet of its own, drawn small and enlarged, and a tap washes that one
// out and paints another, so the paint never piles up. SEEDS are the blooms that come out whole: one pale flower, its heart in the middle
const SEEDS = [31579, 45655, 43219, 4986, 33541, 23813, 11523, 42250, 7875, 12319], HUE = [.1, .6, .9];
function ink(el: HTMLElement) {
  const stage = $<HTMLElement>('.gs-stage', el); type Sheet = { c: HTMLCanvasElement; g: { plant: (x: number, y: number, o: object) => void; destroy: () => void } };
  once(el, async () => {
    const { createGarden } = await import('../../../../js/garden/watercolour.js'), n = phone() ? 3 : 5, at: Sheet[] = []; let spare: Sheet | null = null, k = 0;
    // it measures itself on screen, so it's only enlarged once it has
    const big = (c: HTMLCanvasElement) => { c.style.transform = 'none'; requestAnimationFrame(() => requestAnimationFrame(() => { c.style.transform = ''; })); };
    const sheet = (): Sheet => { const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); stage.append(c); big(c); return { c, g: createGarden(c, { initial: 0 }) }; };
    const paint = (i: number) => {
      const s = spare ?? sheet(), was = at[i], turn = k++; spare = null; at[i] = s; s.c.style.setProperty('--i', String(i)); s.c.classList.add('in');
      // its colour is the first number it draws, and the shape comes from the rest
      const own = Math.random, rnd = mulberry(SEEDS[turn % SEEDS.length]); let first = true; Math.random = () => (first ? ((first = false), HUE[turn % 3]) : rnd()); try { s.g.plant(s.c.clientWidth / 2, s.c.clientHeight / 2, { size: 9 }); } finally { Math.random = own; }
      if (was) { was.c.classList.add('out'); setTimeout(() => { was.g.destroy(); (was.c.getContext('webgl2') ?? was.c.getContext('webgl'))?.getExtension('WEBGL_lose_context')?.loseContext(); was.c.remove(); }, 800); }
      if (turn >= n - 1) setTimeout(() => { spare ??= sheet(); }, 60);
    };
    addEventListener('resize', () => { at.forEach((s) => big(s.c)); if (spare) big(spare.c); });
    let i = 0; const go = () => { if (i >= n) return; paint(i++); setTimeout(go, still ? 0 : 300); }; once(stage, go, '-20%');
    stage.addEventListener('click', (e) => { const r = stage.getBoundingClientRect(), x = Math.min(n - 1, Math.floor((e.clientX - r.left) / r.width * n)); if (at[x]) { paint(x); note(SCALE[x * 2], { vol: .14 }); } });
  });
}

// one flower, sewn by hand. a stroke that starts on bare cloth stitches, one that starts on thread unpicks
function stitch(el: HTMLElement) {
  const cv = $<HTMLCanvasElement>('canvas', el), range = $<HTMLInputElement>('.gs-range', el), stage = $<HTMLElement>('.gs-stage', el);
  const plant = grow('sunflower', { seed: 4, len: 7 }), all = plant.cells, [x0, y0, x1, y1] = plant.box, on = new Set<number>();
  let px = 20, ox = 0, oy = 0, c: Cloth; const key = (x: number, y: number) => x * 1000 + y, where = new Map(all.map((k, i) => [key(k.x, k.y), i]));
  const chart = () => { const g = c.g, d = c.dpr; g.globalCompositeOperation = 'destination-over';
    all.forEach((k, i) => { if (on.has(i)) return; const x = (ox + k.x * px) * d, y = (oy + k.y * px) * d, s = px * d; g.fillStyle = k.col; g.globalAlpha = .24; g.fillRect(x + 1, y + 1, s - 2, s - 2); g.globalAlpha = .8; g.fillRect(x + s / 2 - d, y + s / 2 - d, 2 * d, 2 * d); });
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  const paint = () => { const N = Math.ceil(c.w / px) + 1; c.pieces = [{ cells: line(N), x: ox % px - px, y: oy + (y1 + 1) * px, px, n: N, to: N, rate: 1, wait: 0 }, { cells: all.filter((_, i) => on.has(i)), x: ox, y: oy, px, n: on.size, to: on.size, rate: 1, wait: 0 }]; c.redraw(); chart(); range.value = String(Math.round(on.size / all.length * 100)); };
  c = new Cloth(cv, (k) => { px = k.snap(Math.min(k.w / (x1 - x0 + 2), k.h / (y1 - y0 + 3), 34)); ox = Math.round((k.w - (x1 - x0 + 1) * px) / 2 - x0 * px); oy = Math.round(k.h - (y1 + 2.6) * px); requestAnimationFrame(paint); });
  // it starts itself, then waits for a hand
  let touched = false, auto = 0;
  const upto = (n: number) => { on.clear(); for (let i = 0; i < n; i++) on.add(i); paint(); };
  once(stage, () => { const end = Math.round(all.length * .72); if (still) return upto(end); let n = 0; const go = () => { if (touched) return; n++; on.add(n - 1); paint(); if (n < end) auto = window.setTimeout(() => requestAnimationFrame(go), 26); }; go(); }, '-25%');
  let mode = 0; const hit = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return where.get(key(Math.floor((e.clientX - r.left - ox) / px), Math.floor((e.clientY - r.top - oy) / px))); };
  const put = (i: number) => { if (mode > 0 === on.has(i)) return; mode > 0 ? on.add(i) : on.delete(i); note(SCALE[Math.min(11, Math.max(0, Math.round((y1 - all[i].y) / (y1 - y0) * 11)))], { vol: mode > 0 ? .13 : .06, dur: .7 }); paint(); };
  stage.addEventListener('pointerdown', (e) => { if (e.target === range) return; touched = true; clearTimeout(auto); const i = hit(e); mode = i !== undefined && on.has(i) ? -1 : 1; if (i !== undefined) put(i); if (e.pointerType === 'mouse') stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', (e) => { if (!mode) return; for (const q of e.getCoalescedEvents?.() ?? [e]) { const i = hit(q); if (i !== undefined) put(i); } });
  for (const t of ['pointerup', 'pointercancel'] as const) stage.addEventListener(t, () => { mode = 0; });
  range.addEventListener('input', () => { touched = true; clearTimeout(auto); upto(Math.round(Number(range.value) / 100 * all.length)); });
}

// every family on one sheet; a tap unpicks this one and sews its relative
function picks(el: HTMLElement) {
  el.querySelectorAll<HTMLButtonElement>('button').forEach((b, order) => {
    const k = b.dataset.kind!, list = forms(k).flatMap((f, i) => (i ? [[i, 0]] : f.pals.map((_, p) => [0, p]))), dots = b.querySelectorAll('b'), name = $('span', b).textContent; let i = 0, c: Cloth;
    const size = Math.max(...forms(k).flatMap((f) => [f.head.length, f.head[0].length])), grown = k === 'forget' ? 1.35 : Math.min(1.4, (13 / size) ** .6);
    const lay = (wait = 0) => { const px = c.snap(c.w / 15.5 * grown * (k === 'forget' && list[i][0] === 0 ? 1.3 : 1)); return c.add(head(k, list[i][0], list[i][1]), c.w / 2 - px / 2, c.h / 2 - px / 2, px, { rate: 190, wait }); };
    c = new Cloth($('canvas', b)); once(b, () => { const go = () => (c.w ? void lay(still ? 0 : order % 5 * .09) : requestAnimationFrame(go)); go(); }, '-8%');
    b.addEventListener('click', () => {
      i = (i + 1) % list.length; dots.forEach((d, j) => d.classList.toggle('on', j === i)); b.setAttribute('aria-label', `${name}, ${i + 1} of ${list.length}. Show the next one`);
      note(SCALE[(order * 2 + i) % 10], { vol: .16 }); c.pieces.forEach((p) => { p.to = 0; p.rate = 700; p.done = () => { c.remove(p); }; }); if (still) c.clear(); lay(still ? 0 : .12);
    });
  });
}

// twelve flowers, twelve notes, five names. each is sewn once to a sheet of its own and only moved after that
function tune(el: HTMLElement) {
  const cv = $<HTMLCanvasElement>('canvas', el), keys = [...el.querySelectorAll<HTMLButtonElement>('.gs-keys button')], stage = $<HTMLElement>('.gs-stage', el), kinds = ['tulip', 'daisy', 'poppy', 'iris', 'rose', 'sunflower', 'tulip', 'bluebell', 'cosmos', 'lily', 'poppy', 'daisy'];
  const N = () => (phone() ? 7 : 12), swing = new Float32Array(12), speed = new Float32Array(12); let art: HTMLCanvasElement[] = [], ground: HTMLCanvasElement, raf = 0, last = -1, c: Cloth;
  const draw = () => { if (!ground) return; const g = c.g, d = c.dpr, pad = phone() ? 5 : 30, w = (c.w - pad * 2) / N() * d; g.clearRect(0, 0, cv.width, cv.height); for (let i = 0; i < N(); i++) { const a = art[i]; if (!a) continue; const x = pad * d + (i + .5) * w; g.setTransform(1, 0, -swing[i], 1, x + swing[i] * cv.height, 0); g.drawImage(a, -a.width / 2, cv.height - a.height - ground.height * .55); } g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(ground, 0, cv.height - ground.height); };
  const step = () => { raf = 0; let live = false; for (let i = 0; i < 12; i++) { speed[i] += -swing[i] * .085; speed[i] *= .93; swing[i] += speed[i]; if (Math.abs(swing[i]) + Math.abs(speed[i]) > .0006) live = true; else swing[i] = speed[i] = 0; } draw(); if (live) raf = requestAnimationFrame(step); };
  const ring = (i: number, dir = 1) => { if (i < 0 || i >= N()) return; note(SCALE[phone() ? i + 1 : i], { pan: i / N() * 1.4 - .7, vol: .2 }); if (still) return; speed[i] += .022 * dir; if (!raf) raf = requestAnimationFrame(step); };
  c = new Cloth(cv, (k) => {
    const n = N(), w = k.w / n; keys.forEach((b, i) => { b.style.display = i < n ? '' : 'none'; }); keys[0].parentElement!.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
    const px = k.snap(Math.min(11, w / 15)), wide = Math.ceil(w * 1.5); art = [];
    { ground = document.createElement('canvas'); ground.width = cv.width; ground.height = Math.round(px * 1.7 * k.dpr); const t = new Cloth(ground); t.dpr = k.dpr; t.w = k.w; t.h = px * 1.7; const row: Cell[] = Array.from({ length: Math.ceil(k.w / px) + 1 }, (_, x) => ({ x, y: 0, o: 1 as const, col: ['#1f7a4d', '#2f8f3e', '#1f7a4d', '#45a84f'][x % 4] })); t.pieces = [{ cells: row, x: 0, y: px * .25, px, n: row.length, to: row.length, rate: 1, wait: 0 }]; t.redraw(); }
    for (let i = 0; i < n; i++) { const a = document.createElement('canvas'); a.width = wide * k.dpr; const tall = Math.round((.42 + .5 * i / (n - 1)) * k.h); a.height = (tall + 8) * k.dpr;
      const hh = grow(kinds[i], { len: 1 }).box, len = Math.ceil(tall / px) + hh[1] - 1, g = grow(kinds[i], { seed: 31 + i * 7, pal: i % 5, len: Math.max(3, len) }); const t = new Cloth(a); t.dpr = k.dpr; t.w = wide; t.h = tall; t.pieces = [{ cells: g.cells, x: wide / 2 + (kinds[i] === 'bluebell' ? px * 1.5 : 0), y: -g.box[1] * px + 4, px, n: g.cells.length, to: g.cells.length, rate: 1, wait: 0 }]; t.redraw(); art.push(a); }
    requestAnimationFrame(draw);
  });
  const over = (e: PointerEvent) => { const r = stage.getBoundingClientRect(), i = Math.floor((e.clientX - r.left) / r.width * N()); if (i !== last) { ring(i, last < 0 || i > last ? 1 : -1); last = i; } };
  stage.addEventListener('pointerdown', (e) => { last = -1; over(e); }); stage.addEventListener('pointermove', over); stage.addEventListener('pointerleave', () => { last = -1; });
  keys.forEach((b, i) => b.addEventListener('click', (e) => { if (!e.detail) ring(i); }));
  once(stage, () => { if (!still) for (let i = 0; i < N(); i++) setTimeout(() => { speed[i] += .012; if (!raf) raf = requestAnimationFrame(step); }, i * 70); }, '-20%');
}

// a full bed: as many as the home page holds, 40 or 24 on a phone, in rows. the oldest comes undone and the next goes in its place
function room(el: HTMLElement) {
  const cv = $<HTMLCanvasElement>('canvas', el), rnd = mulberry(12); let at: Cloth['pieces'] = [], next = 0, c: Cloth, seen = false, busy = 0, cols = 8, px = 5, tall = 18;
  const kinds: Spot[] = [...SEVEN, ...MORE], pick = (i: number): Spot => kinds[(i * 7 + Math.floor(i / 8) * 3) % kinds.length];
  const put = (i: number, s: Spot, wait: number, all = false) => { const cells = stand(s, tall, i + 2), slot = c.w / cols, rh = c.h / Math.ceil(at.length / cols || 1), p = c.add(cells, Math.round((i % cols + .5) * slot - px / 2), Math.round((Math.floor(i / cols) + 1) * rh - px * 1.6), px, { rate: cells.length / .9, wait, lone: true }); if (all) { p.n = p.to; p.wait = 0; } at[i] = p; };
  const more = () => { if (!c.w) return; const i = next, old = at[i]; if (old.n !== old.to) return; next = (next + 1) % at.length; if (still) c.remove(old); else { old.to = 0; old.rate = old.cells.length / .7; old.done = () => { c.pieces = c.pieces.filter((q) => q !== old); }; } put(i, kinds[Math.floor(rnd() * kinds.length)], still ? 0 : .78); note(SCALE[i % cols], { vol: .15 }); };
  c = new Cloth(cv, (k) => { const m = phone(); cols = m ? 4 : 8; const rows = m ? 6 : 5, rh = k.h / rows; px = k.snap(Math.min(k.w / cols / 15, rh / 19)); tall = Math.floor((rh - px * 2.4) / px); tall = Math.min(tall, 20); k.pieces = []; at = new Array(cols * rows).fill(null); next = 0;
    for (let r = 0; r < rows; r++) { const l = line(Math.ceil(k.w / px)); k.pieces.push({ cells: l, x: 0, y: Math.round((r + 1) * rh - px * 1.6), px, n: l.length, to: l.length, rate: 1, wait: 0 }); }
    for (let i = 0; i < cols * rows; i++) put(i, pick(i), 0, true); });
  $('button', el).addEventListener('click', () => { busy = performance.now(); more(); });
  if (!still) { inView(el, (on) => { seen = on; }, '-20%'); setInterval(() => { if (seen && !document.hidden && performance.now() - busy > 5000) more(); }, 2400); }
}

// the row again, with the sun going down behind it. it all stands on one line: the sun sets through it, the light runs along it, the
// flowers go dark against that, and then they come undone from the ends in until there are only sprouts
function dusk(el: HTMLElement) {
  const cv = $<HTMLCanvasElement>('canvas', el), late = document.documentElement.dataset.take === 'b'; let p = 0, was = '', c: Cloth, row: { cells: Cell[]; x: number; order: number }[] = [], px = 8, foot = 0; const next = document.querySelector<HTMLElement>('.gs-dusk + h2'), heir = { w: 600, step: 120, side: 2 };
  const HOT = ['#ffeaa0', '#ffdc6b', '#ffcb48', '#ffb63c', '#ff9f3f', '#ff8743', '#f97048', '#ea5a48', '#dd4a40', '#cf3f3b', '#c23838', '#b53335'], at = (a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
  const draw = () => {
    if (!c?.w) return; const R = Math.round(Math.min(c.w * .29, c.h * .28) / px), F = Math.round(foot / px), cx = Math.round(c.w / 2 / px - .5), high = R * 1.1 + c.h * .12 / px, cy = Math.round(F - high + at(.1, .6) * (high + R + 2)), red = Math.round(at(.2, .56) * 4), by = late ? 1 : Math.round(at(.4, .66) * 6) / 6, un = late ? at(.34, .9) : at(.68, .9), end = at(.9, .98), id = `${cy}|${red}|${by}|${un.toFixed(3)}|${end.toFixed(3)}`; if (id === was) return; was = id;
    c.g.clearRect(0, 0, cv.width, cv.height); const lay = (cells: Cell[], x: number, y: number, shade = 0) => c.lay({ cells, x, y, px, n: cells.length, to: cells.length, rate: 1, wait: 0, shade });
    if (!late) { const sun: Cell[] = []; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (x * x + y * y <= R * R + R * .6 && cy + y < F) sun.push({ x: cx + x, y: cy + y, col: HOT[Math.floor((y + R) / (2 * R + 1) * 8) + red], o: 2 }); lay(sun, 0, foot - F * px); }
    // at the very end the line draws in to the width of the words, and its sprouts step to where the next chapter's row has them
    const soil = (k: Cell) => ({ ...k, col: mix(k.col, '#120c0c', .72 * by * (1 - end)) }), n = row.length, mid = (n - 1) / 2, ease = end * end * (3 - 2 * end), half = c.w / 2 + (heir.w / 2 - c.w / 2) * ease, N = Math.ceil(c.w / px) + 1, a = Math.round((c.w / 2 - half) / px), b = Math.round((c.w / 2 + half) / px);
    lay(line(N).filter((k) => k.x >= a && k.x < Math.max(b, a + 1)).map(soil), 0, foot);
    row.forEach((r, i) => { const t = Math.min(1, Math.max(0, un * (n / 2 + 1.5) - r.order) / 1.5), left = Math.round(r.cells.length * (1 - t)), off = i - mid, to = c.w / 2 + off * heir.step - px / 2, x = Math.round(r.x + (to - r.x) * ease); if (left > 0) lay(backlit(r.cells, by).slice(0, left), r.x, foot, by < .5 ? .5 : 0); if (t > .95 && Math.abs(x + px / 2 - c.w / 2) < half - px * 2 && (Math.abs(off) <= heir.side || ease < .5)) lay(sprout.map(soil), x, foot); });
  };
  c = new Cloth(cv, (k) => {
    const m = phone(), n = m ? 5 : k.w < 1000 ? 7 : 9, wide = Math.min(k.w - (m ? 24 : 96), 1300), slot = wide / n; px = k.snap(slot / 14.5); foot = Math.round(k.h * .74); const mid = (n - 1) / 2, tall = Math.min(m ? 30 : 26, Math.floor(k.h * .4 / px));
    row = Array.from({ length: n }, (_, i) => ({ cells: stand(SEVEN[(i + (m ? 1 : n === 7 ? 0 : 6)) % 7], tall - Math.round((1 - Math.abs(i - mid) / mid) * tall * .3), 9 + i), x: Math.round((k.w - wide) / 2 + (i + .5) * slot - px / 2), order: mid - Math.abs(i - mid) }));
    // the heading after it is hung so that its row lands on this very line
    const cv2 = next && $<HTMLCanvasElement>('canvas', next), take = document.documentElement.dataset.take;
    if (next && cv2) { const w = cv2.clientWidth, h = cv2.clientHeight, q = take === 'c' ? k.snap(Math.min(w / (m ? 5 : 9) / 15, h / 18)) * 1.4 : Math.round(k.snap(take === 'b' ? h / 27 : w / 5 / 14.5) * 1.5); heir.w = w; heir.step = w / 5; heir.side = take === 'a' ? 2 : take === 'b' ? 0 : -1; next.style.marginTop = `${foot - k.h - h + q}px`; }
    was = ''; requestAnimationFrame(draw); });
  c.redraw = () => { was = ''; draw(); };
  let near = false; inView(el, (on) => { near = on; if (on) draw(); }, '50%');
  addEventListener('dusk', (e) => { p = (e as CustomEvent).detail; if (near) draw(); });
}

// the real one: the home page's night, in a frame, already dark. without webgl2, on data saver or with less motion the picture stays
function night(el: HTMLElement) {
  const box = $<HTMLElement>('.gs-sky', el), net = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (!('WebGL2RenderingContext' in window) || net?.saveData || still) { $<HTMLElement>('figcaption', el).textContent = 'A still from the home page’s night.'; return; }
  once(el, () => {
    const f = document.createElement('iframe'); f.title = 'The night garden from the home page'; f.src = '/'; box.append(f);
    f.addEventListener('load', () => {
      const d = f.contentDocument; if (!d) return;
      const s = d.createElement('style'); s.textContent = 'html,body{overflow:hidden!important;height:100%!important}.mark,.soc,.soc-more,.tr-sep,#pt-dock,#hint,.wait,.nt-wait,.foot,.seam,.nt5-hint,#projects,.tr-l,[data-dev-dock],[id^=agentation],[data-agentation]{display:none!important}'; d.head.append(s);
      const btn = d.getElementById('night') as HTMLButtonElement | null; if (!btn) return; let tries = 0;
      // the scene fades out at the top, so its moon comes down to where it can be seen
      if (btn.parentElement) btn.parentElement.style.translate = '0 11svh';
      const press = () => { if (d.documentElement.dataset.theme === 'dark' || tries++ > 5) return; btn.click(); setTimeout(press, 9000); }; setTimeout(press, 900);
      let dark = false; new MutationObserver(() => { const now = d.documentElement.dataset.theme === 'dark'; if (now === dark) return; dark = now; if (now) setTimeout(() => el.classList.add('is-live'), el.classList.contains('is-live') ? 0 : 2200); dispatchEvent(new CustomEvent('garden:day', { detail: !now && el.classList.contains('is-live') })); }).observe(d.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    });
  }, '200%');
}

export function scenes() {
  const all: Record<string, (el: HTMLElement) => void> = { ink, stitch, picks, tune, room, dusk, night };
  document.querySelectorAll<HTMLElement>('[data-scene]').forEach((el) => all[el.dataset.scene!]?.(el));
}
