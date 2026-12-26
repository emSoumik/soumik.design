// the garden post, put together: the page's light, the cover each take has, the border and the plates, and the scenes
import { Cloth, inView, still } from './cloth';
import { head } from '../plant';
import { Row, line, PARTS, SEVEN, MORE } from './row';
import { scenes } from './scenes';
import { spell } from './alphabet';

const root = document.documentElement, take = root.dataset.take as 'a' | 'b' | 'c';
const $ = <T extends Element>(s: string, el: ParentNode = document) => el.querySelector<T>(s)!;
const phone = () => innerWidth < 760;
//X => { const y1 = Math.max(...c.map((k) => k.y)); return c.map((k) => ({ ...k, y: k.y - y1 - 1 })); };   // foot on 0

// ---- the light. the sunset scene is the only thing that moves it
{
  const dusk = $<HTMLElement>('.gs-dusk .gs-stage'), sheets = [...document.querySelectorAll<HTMLElement>('.sky i')];
  let day = false, ask = false; const last = $<HTMLElement>('.gs-last'), after = document.querySelector<HTMLElement>('.gs-dusk + h2');
  const at = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
  const read = () => {
    ask = false; const r = dusk.getBoundingClientRect(), real = at(-r.top, -innerHeight * .75, r.height - innerHeight), p = day ? 0 : real, over = real > .9985;
    // the sunset's own line is the next chapter's: once it has drawn in, the heading takes it over
    if (after && after.classList.contains('is-in') !== over) { after.classList.toggle('is-in', over); if (over) after.dispatchEvent(new Event('row')); } dusk.classList.toggle('is-over', over);
    const o = take === 'b' ? [0, 0, 0] : [at(p, .0, .26), at(p, .28, .54), at(p, .58, .9)];
    sheets.forEach((s, i) => { s.style.opacity = String(o[i + 1] === 1 ? 0 : o[i]); });
    const dark = take === 'b' || p > .5; root.dataset.sky = dark ? 'night' : 'day'; if (dark) root.dataset.theme = 'dark'; else delete root.dataset.theme; (root as HTMLElement).style.setProperty('--dusk', p.toFixed(4));
    // the ember comes up as the sun touches the ground, and is the last thing to go
    const lit = take === 'b' ? 1 - at(p, .5, .93) : at(p, .5, .66) * (1 - at(p, .76, .96)); last.style.opacity = String(lit); last.style.setProperty('--gone', String(at(p, .6, .98)));
    dispatchEvent(new CustomEvent('dusk', { detail: p }));
  };
  const go = () => { if (!ask) { ask = true; requestAnimationFrame(read); } };
  addEventListener('scroll', go, { passive: true }); addEventListener('resize', go); read();
  addEventListener('garden:day', (e) => { day = (e as CustomEvent).detail; read(); });
}

// ---- the covers: a row under the words. a tap fills the nearest sprout, and once every place is taken it swaps the one you touched
const cover = $<HTMLCanvasElement>('.gc-cloth'), key = $<HTMLButtonElement>('.gc-key');
const sing = (u: number) => import('../synth').then(({ note }) => note([62, 64, 66, 69, 71, 74, 76, 78, 81][Math.round(u * 8)], { pan: u * 1.6 - .8 }));
function standing(places: () => number, wide: number, share: number, most: () => number, dip: number, tone = 0) {
  let r: Row, next = 0; const c = new Cloth(cover, (c) => {
    const n = places(), w = Math.min(wide, c.w - 2 * (phone() ? 14 : 40)), slot = w / n, px = c.snap(slot / 14), foot = c.h - Math.round(px * 1.5), tall = Math.min(most(), Math.floor((foot - px) / px)), mid = (n - 1) / 2, k = Math.ceil(n / share), skip = Math.floor((PARTS.length - k) / 2);
    r.lay({ tone, places: n, px, slot, left: (c.w - w) / 2, foot, tall: (i) => Math.round(tall - (Math.abs(i - mid) / mid) ** 1.3 * tall * dip), spots: Array.from({ length: n }, (_, i) => (i % share ? null : PARTS[(i / share + skip) % PARTS.length])) });
  });
  r = new Row(c);
  const plant = (i: number) => {
    if (!r.look) return; if (!r.full()) { let best = -1; r.now.forEach((s, j) => { if (!s && (best < 0 || Math.abs(j - i) < Math.abs(best - i))) best = j; }); i = best; }
    root.dataset.planted = ''; let s = MORE[next++ % MORE.length]; if (r.now[i]?.[0] === s[0]) s = MORE[next++ % MORE.length]; r.set(i, s); sing(i / (r.look.places - 1));
  };
  cover.addEventListener('click', (e) => plant(r.near(e.clientX - cover.getBoundingClientRect().left))); key.addEventListener('click', () => plant(next * 5 % (r.look?.places ?? 1)));
}
// c: a band sampler. the title sewn between two rows of heads
function sampler() {
  let heads: { x: number; y: number; k: number }[] = [], at: Cloth['pieces'] = [], px = 5, next = 0; const all = [...SEVEN, ...MORE];
  const c = new Cloth(cover, (c) => {
    c.pieces = []; const m = phone(), lines = (m ? ['Why my', 'portfolio', 'is a garden'] : ['Why my portfolio', 'is a garden']).map((t) => spell(t, '#2746c7')), n = m ? 5 : c.w < 1000 ? 9 : 13, w = Math.min(1320, c.w - (m ? 24 : 96)), slot = w / n; px = c.snap(slot / 15);
    const band = px * 19, room = c.h - 2 * band, wide = Math.max(...lines.map((l) => l.w)), t = Math.floor(Math.min((c.w - (m ? 36 : 120)) / wide, room * (m ? .8 : .74) / (lines.length * 14.5)) * c.dpr) / c.dpr, H = lines.length * 14.5 * t - 2 * t, top = band + (room - H) / 2;
    lines.forEach((l, i) => c.add(l.cells, (c.w - l.w * t) / 2, top + i * 14.5 * t, t, { rate: l.cells.length / 1.2, wait: .2 + i * .3 }));
    heads = []; at = []; const N = Math.ceil(c.w / px) + 1;
    for (const b of [0, 1]) { const y0 = b ? c.h - band : 0; for (const y of [px, band - 2 * px]) c.add(line(N), 0, y0 + y, px, { rate: N / .9 }); for (let i = 0; i < n; i++) { const k = heads.length, x = (c.w - w) / 2 + (i + .5) * slot - px / 2, y = y0 + band / 2 - px / 2; heads.push({ x, y, k }); const s = all[(i + b * 4) % all.length], cells = head(s[0], s[1], s[2]); at.push(c.add(cells, x, y, px, { rate: 150, wait: .2 + Math.abs(i - (n - 1) / 2) * .06, lone: true })); } }
  });
  const swap = (k: number) => { const old = at[k], s = all[(next++ * 5 + 3) % all.length], h = heads[k]; old.to = 0; old.rate = 500; old.done = () => { c.pieces = c.pieces.filter((q) => q !== old); }; if (still) c.remove(old); const cells = head(s[0], s[1], s[2]); at[k] = c.add(cells, h.x, h.y, px, { rate: 160, wait: still ? 0 : .3, lone: true }); sing(k % 13 / 12); };
  cover.addEventListener('click', (e) => { const r = cover.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; swap(heads.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a)).k); }); key.addEventListener('click', () => swap(next * 3 % heads.length));
}
if (take === 'c') sampler(); else if (take === 'b') standing(() => (phone() ? 5 : 9), 1480, 2, () => (phone() ? 44 : 30), .3, 1); else standing(() => (phone() ? 5 : 9), 1480, 2, () => (phone() ? 46 : 34), .26);

// ---- over each heading. a: the row again, one more grown each time, so the row is full by the last part. b: that part's own
// flower, alone. c: a band of its heads
document.querySelectorAll<HTMLElement>('.gp-story > h2').forEach((h, part) => {
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); h.prepend(cv); let begun = false; const spot = PARTS[part % PARTS.length];
  const c = new Cloth(cv, () => { if (begun) lay(true); });
  const lay = (instant = still) => {
    if (take === 'c') { const n = phone() ? 5 : 9, slot = c.w / n, px = c.snap(Math.min(slot / 15, c.h / 18)); c.pieces = []; const N = Math.floor(c.w / px); for (const y of [0, c.h - px * 1.4]) c.add(line(N), 0, y, px, { rate: N / .7 }); for (let i = 0; i < n; i++) c.add(head(spot[0], spot[1], spot[2]), (i + .5) * slot - px / 2, c.h / 2 - px * .7, px, { rate: 170, wait: Math.abs(i - (n - 1) / 2) * .08 }); if (instant) c.pieces.forEach((p) => { p.n = p.to; p.wait = 0; }); c.redraw(); return; }
    const r = new Row(c), n = take === 'b' ? 1 : PARTS.length, slot = c.w / n, px = c.snap(take === 'b' ? c.h / 27 : slot / 14.5), foot = c.h - Math.round(px * 1.5), tall = take === 'b' ? 25 : Math.min(22, Math.floor((foot - 2) / px));
    r.lay({ places: n, px, slot, left: 0, foot, tall: () => tall, spots: take === 'b' ? [spot] : PARTS.map((s, i) => (i <= part ? s : null)), wait: 0 }, true);
    if (!instant) { const heir = h.matches('.gs-dusk + h2'); r.at.forEach((p, i) => { if (take === 'b' || i === part || (heir && i < part)) { p.n = 0; p.wait = .15 + (heir ? i * .16 : 0); p.rate = p.cells.length / 1.3; } }); c.redraw(); c.wake(); }
  };
  // the one after the sunset starts from what the sunset leaves: its line, and sprouts
  if (h.matches('.gs-dusk + h2')) { h.addEventListener('row', () => { if (begun) return; begun = true; import('../stitch').then(({ thread }) => thread()).then(() => lay()); }); if (h.classList.contains('is-in')) h.dispatchEvent(new Event('row')); return; }
  inView(h, (on) => { if (!on || begun) return; const go = () => { if (!c.w) return void requestAnimationFrame(go); begun = true; import('../stitch').then(({ thread }) => thread()).then(() => lay()); }; go(); }, '0px 0px -12% 0px');
});

scenes();
