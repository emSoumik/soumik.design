// the vault wall: the demos, the rows, the filter, the wall's entrance, and a piece opening as a card (quick.ts)
import { createReel, SCENES } from '../../../../js/work/reel.js';
import { liveDock } from '../../projects/_prototype-whyclub/dock';
import { PIECES, type Piece } from './pieces';
import { mountQuick } from './quick';
import { indicator } from '../../../components/project/indicator';

type Card = { li: HTMLElement; art: HTMLElement; hit: HTMLAnchorElement };
type Demo = { el: HTMLElement | null; home: HTMLElement; tilt: (x: number, y: number) => void; hush?: () => void; layers?: (v: number[]) => void };

const EASE = 'cubic-bezier(.23, 1, .32, 1)';
const IOS = 'cubic-bezier(.32, .72, 0, 1)';
const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const q = <T extends HTMLElement = HTMLElement>(sel: string, from: ParentNode) => from.querySelector<T>(sel)!;
const qa = <T extends HTMLElement = HTMLElement>(sel: string, from: ParentNode) => [...from.querySelectorAll<T>(sel)];

const root = document.querySelector<HTMLElement>('.vlt');
if (root) init(root);

function init(root: HTMLElement) {
  const under = q('.vlt-under', root);
  const wallview = q('.vlt-wallview', root);
  const wall = q('.vlt-wall', root);
  const intro = q('.vlt-intro', root);
  const empty = q('.vlt-empty', root);

  const byslug = new Map(PIECES.map((p) => [p.slug, p]));
  const cards = new Map<string, Card>();
  const demos = new Map<string, Demo>();
  qa('.vlt-card', wall).forEach((li) => cards.set(li.dataset.slug!, { li, art: q('.vlt-art', li), hit: q<HTMLAnchorElement>('.vlt-hit', li) }));
  // the entrance holds a card's shader or film until the card has arrived; wakes[slug] starts it once released
  const held = new Set<string>();
  const wakes = new Map<string, () => void>();

  // ---------- demos ----------
  // shaders compile only once the page's arrival has played (components/transitions), so it never drops frames
  let arrived = false;
  ((window as { __pt?: Promise<unknown> }).__pt ?? Promise.resolve()).then(() => { arrived = true; wakes.forEach((w) => w()); });
  function mountShader(p: Piece, art: HTMLElement): Demo {
    const el = q('.vlt-demo', art);
    const canvas = q<HTMLCanvasElement>('canvas', el);
    const title = el.querySelector<HTMLElement>('[data-title]');
    const count = el.querySelector<HTMLElement>('.vlt-count');
    const list = p.scenes;
    let reel: ReturnType<typeof createReel> | null = null;
    let at = 0, timer = 0, seen = false;
    let layers = [1, 1, 1, 1]; // the write-up's switches, kept across a lost context
    const pick = (k: number) => {
      at = k;
      reel?.show(list[k]);
      el.dataset.dark = String(SCENES[list[k]].dark);
      if (title) title.textContent = SCENES[list[k]].title;
      if (count) count.textContent = `${k + 1} / ${list.length}`;
    };
    // walks its scenes only while on screen, never under reduced motion
    const walk = () => {
      clearInterval(timer);
      if (seen && list.length > 1 && !reduced.matches) timer = window.setInterval(() => pick((at + 1) % list.length), 4200);
    };
    // the arrows step by hand and restart the walk, so the next stage never lands right after a tap
    qa<HTMLButtonElement>('[data-step]', el).forEach((b) => b.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      pick((at + Number(b.dataset.step) + list.length) % list.length);
      walk();
    }));
    // ready once the first frame is drawn, so the still under it never gives way to a blank canvas
    const start = () => {
      if (!seen || reel || held.has(p.slug) || !arrived) return;
      reel = createReel(canvas, { start: list[at], onReady: () => { el.dataset.ready = ''; }, onFail: drop });
      reel.setLayers(layers);
    };
    // no webgl, or the browser took the context back (a hidden tab, too many at once): the still shows again, and
    // the shader starts over by itself when the context comes back. never an error on the piece
    const drop = () => { delete el.dataset.ready; reel = null; }; // a failed reel has already stopped; destroying it would block the restore
    canvas.addEventListener('webglcontextrestored', () => { reel = null; start(); });
    wakes.set(p.slug, start);
    new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      start();
      walk();
    }, { rootMargin: '15% 0px' }).observe(el);
    return { el, home: art, tilt: (x, y) => reel?.setTilt(x, y), layers: (v) => { layers = v; reel?.setLayers(v); } };
  }
  // a film plays muted and looped while it's on screen. under reduced motion it stays the finished flower until someone
  // asks for sound, which plays it from the start. the sound button shows on the card and the opened card
  function mountFilm(slug: string, art: HTMLElement): Demo {
    const el = q('.vlt-demo', art);
    const video = q<HTMLVideoElement>('video', el);
    const sound = q<HTMLButtonElement>('.vlt-sound', el);
    let seen = false, asked = false;
    const sync = () => {
      // a hidden tab stops a silent film; one with its sound on keeps playing
      if (!seen || held.has(slug) || (document.hidden && video.muted) || (reduced.matches && !asked)) { video.pause(); return; }
      video.preload = 'auto';
      video.play().catch(() => {});
    };
    video.addEventListener('playing', () => { el.dataset.ready = ''; });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }, { rootMargin: '10% 0px' }).observe(el);
    document.addEventListener('visibilitychange', sync);
    wakes.set(slug, sync);
    const hush = () => { if (video.muted) return; video.muted = true; asked = false; sound.setAttribute('aria-pressed', 'false'); sync(); };
    // one film heard at a time: turning this one up turns every other one down
    const turnUp = (restart: boolean) => {
      demos.forEach((d, s) => { if (s !== slug) d.hush?.(); });
      asked = true; video.muted = false; if (restart) video.currentTime = 0;
      sound.setAttribute('aria-pressed', 'true');
      sync();
    };
    sound.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!video.muted) return hush();
      turnUp(true);
    });
    // fullscreen asks for sound too, and carries on from where the film is
    sound.addEventListener('vlt:listen', () => { if (video.muted) turnUp(false); });
    return { el, home: art, tilt: () => {}, hush };
  }
  PIECES.forEach((p) => {
    const art = cards.get(p.slug)!.art;
    if (p.video) demos.set(p.slug, mountFilm(p.slug, art));
    else if (p.slug === 'dock') {
      const dk = q('[data-dockcard]', art);
      liveDock(dk, { host: q('.win', dk), head: 14, fixed: true, dwell: 2600, seen: 0.9 }); // quick, so the card never sits long as a lone pill
      demos.set(p.slug, { el: null, home: art, tilt: () => {} });
    } else demos.set(p.slug, mountShader(p, art));
  });

  // pointer tilt: listened on the card (the link sits on top) and on the opened card's frame
  const tiltFrom = (d: Demo, e: PointerEvent) => {
    if (!d.el) return;
    const r = d.el.getBoundingClientRect();
    d.tilt((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
  };
  PIECES.forEach((p) => {
    const d = demos.get(p.slug)!;
    const wire = (target: HTMLElement) => {
      target.addEventListener('pointermove', (e) => { if (d.el && target.contains(d.el)) tiltFrom(d, e); });
      target.addEventListener('pointerleave', () => { if (d.el && target.contains(d.el)) d.tilt(0, 0); });
    };
    wire(cards.get(p.slug)!.li);
    wire(q('.vqv-media', root));
  });

  // ---------- a piece, opened ----------
  const qdock = root.querySelector<HTMLElement>('[data-qdock]');
  const qd = qdock ? liveDock(qdock, { host: q('.win', qdock), head: 14, fixed: true, dwell: 2600, seen: 0.9, onSpring: (sp) => pickSpring(sp.name), onSettle: (r) => qa('[data-dockgo]', root).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dockgo === r.shape))) }) : null;
  const quick = mountQuick(root, {
    pieces: PIECES,
    demoOf: (slug) => demos.get(slug)!.el,
    artOf: (slug) => cards.get(slug)!.art,
    hush: (slug) => demos.get(slug)!.hush?.(),
    under,
  });

  // ---------- the write-ups ----------
  // switches in a shader's write-up turn layers of the live demo off; the dock's buttons walk the live dock; the springs
  // table draws the picked spring, and the dock's own moves pick theirs as they run
  const qv = q('.vqv', root);
  const resetLayers = () => {
    qa('[data-layer]', qv).forEach((b) => b.setAttribute('aria-pressed', 'true'));
    demos.forEach((d) => d.layers?.([1, 1, 1, 1]));
  };
  qv.addEventListener('vqv:fill', resetLayers);
  new MutationObserver(() => { if (qv.hidden) resetLayers(); }).observe(qv, { attributes: true, attributeFilter: ['hidden'] });
  qv.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const sw = t.closest<HTMLElement>('[data-layer]');
    if (sw) {
      sw.setAttribute('aria-pressed', String(sw.getAttribute('aria-pressed') !== 'true'));
      const v = [1, 1, 1, 1];
      qa('[data-layer]', sw.parentElement!).forEach((b) => { v[Number(b.dataset.layer)] = b.getAttribute('aria-pressed') === 'true' ? 1 : 0; });
      const slug = sw.closest<HTMLElement>('[data-doc]')!.dataset.doc!;
      demos.get(slug)?.layers?.(v);
      return;
    }
    const go = t.closest<HTMLElement>('[data-dockgo]');
    if (go && qd) { qd.takeOver(); qd.go(go.dataset.dockgo as 'pill' | 'bar' | 'panel'); return; }
    const row = t.closest<HTMLElement>('[data-spring]');
    if (row && t.closest('button')) pickSpring(row.dataset.spring!);
  });
  let springRaf = 0;
  function pickSpring(name: string) {
    const fig = qv.querySelector<HTMLElement>('[data-springs]');
    const row = fig?.querySelector<HTMLElement>(`[data-spring="${name}"]`);
    if (!fig || !row) return;
    qa('[data-spring]', fig).forEach((r) => { const on = r === row; r.toggleAttribute('data-on', on); r.querySelector('button')!.setAttribute('aria-pressed', String(on)); });
    const r = Number(row.dataset.r), z = Number(row.dataset.z), ms = Number(row.dataset.ms);
    // the same closed form the dock samples into linear(): x is time over the settle, y the spring's progress
    const w0 = (2 * Math.PI) / r;
    const at = (s: number) => {
      if (z >= 1) return 1 - Math.exp(-w0 * s) * (1 + w0 * s);
      const wd = w0 * Math.sqrt(1 - z * z);
      return 1 - Math.exp(-z * w0 * s) * (Math.cos(wd * s) + ((z * w0) / wd) * Math.sin(wd * s));
    };
    const X = (f: number) => f * 320, Y = (v: number) => 120 - v * 96;
    let d = '';
    for (let i = 0; i <= 96; i++) { const f = i / 96; d += `${i ? 'L' : 'M'}${X(f).toFixed(1)} ${Y(at((f * ms) / 1000)).toFixed(1)}`; }
    fig.querySelector('.dsp-curve')!.setAttribute('d', d);
    const dot = fig.querySelector('.dsp-dot')!;
    const put = (f: number) => { dot.setAttribute('cx', X(f).toFixed(1)); dot.setAttribute('cy', Y(at((f * ms) / 1000)).toFixed(1)); };
    cancelAnimationFrame(springRaf);
    if (reduced.matches) return put(1);
    // the dot runs the curve in the spring's own time
    const t0 = performance.now();
    const run = (now: number) => { const f = Math.min(1, (now - t0) / ms); put(f); if (f < 1) springRaf = requestAnimationFrame(run); };
    springRaf = requestAnimationFrame(run);
  }
  pickSpring('open');

  // ---------- wiring ----------
  // focus rings only for someone moving with tab: esc, arrows or a back gesture would otherwise draw one round a card
  addEventListener('keydown', (e) => { if (e.key === 'Tab') html.dataset.tabbing = ''; }, true);
  addEventListener('pointerdown', () => delete html.dataset.tabbing, true);
  cards.forEach((c, slug) => c.hit.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (!quick.isOpen()) void quick.open(slug, c.hit);
  }));

  // ---------- the wall's rows ----------
  // every card keeps its demo's shape. on a laptop the visible cards are split into rows (the split whose row heights land
  // closest to a target, tried every way since there are only a few), each row sized so its cards share a height and fill
  // the width. a last row that would grow too tall stays at the target instead
  function layout() {
    const lis = [...cards.values()].map((c) => c.li).filter((li) => !li.hidden);
    const W = wall.clientWidth;
    if (!W) return;
    if (W < 600) { lis.forEach((li) => { li.style.width = ''; }); return; }
    const G = 12, T = W >= 980 ? 380 : 300;
    const rs = lis.map((li) => Number(li.dataset.r));
    const height = (a: number, b: number) => (W - G * (b - a - 1)) / rs.slice(a, b).reduce((x, y) => x + y, 0);
    const n = lis.length;
    // best[i]: cheapest way to lay out cards i..n
    const best: { cost: number; to: number }[] = Array(n + 1);
    best[n] = { cost: 0, to: n };
    for (let i = n - 1; i >= 0; i--) {
      best[i] = { cost: Infinity, to: n };
      for (let j = i + 1; j <= n; j++) {
        const h = height(i, j);
        const last = j === n;
        const over = h > T * 1.2;
        if (over && !last) continue;
        const c = (last && over ? 0 : (h - T) ** 2) + best[j].cost + (last && over ? (W - rs.slice(i, j).reduce((x, y) => x + y, 0) * T) ** 2 / 40 : 0);
        if (c < best[i].cost) best[i] = { cost: c, to: j };
      }
    }
    for (let i = 0; i < n; i = best[i].to) {
      const j = best[i].to;
      let h = height(i, j);
      const capped = j === n && h > T * 1.2;
      if (capped) h = T;
      for (let k = i; k < j; k++) lis[k].style.width = `${Math.floor(rs[k] * h * 100) / 100}px`;
    }
  }
  new ResizeObserver(() => layout()).observe(wall);
  layout();

  // filter
  let kind = 'all';
  const seg = qa<HTMLButtonElement>('[data-filter]', root);
  // the cards that stay slide to their new places (translate only, so live canvases never stretch); new ones fade in,
  // hidden ones go at once. a second click reads the cards where they are mid-flight and carries on from there
  let flips: Animation[] = [];
  const applyFilter = () => {
    const move = !reduced.matches;
    const first = new Map<HTMLElement, DOMRect>();
    if (move) cards.forEach((c) => { if (!c.li.hidden) first.set(c.li, c.li.getBoundingClientRect()); });
    flips.forEach((a) => a.cancel());
    flips = [];
    let n = 0;
    PIECES.forEach((p) => {
      const ok = (kind === 'all' || p.kind === kind);
      cards.get(p.slug)!.li.hidden = !ok;
      if (ok) n++;
    });
    empty.hidden = n > 0;
    layout();
    if (!move) return;
    const vh = innerHeight;
    cards.forEach((c) => {
      if (c.li.hidden) return;
      const last = c.li.getBoundingClientRect();
      if (last.bottom < -200 || last.top > vh + 200) return;
      const was = first.get(c.li);
      if (!was) { flips.push(c.li.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: 120, easing: EASE, fill: 'backwards' })); return; }
      const dx = was.left - last.left, dy = was.top - last.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      flips.push(c.li.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 380, easing: IOS }));
    });
  };
  // the chosen filter is one dark pill that slides (indicator.ts); on a phone the row scrolls the pick into view
  const segRow = q('.vlt-seg-row', root);
  const segScroll = segRow.parentElement!;
  const slide = indicator(segRow, seg, 'vlt-ind');
  // the thumb's body (it carries the shadow) follows the same clip, on the same curve
  const thumb = document.createElement('span');
  thumb.className = 'vlt-thumb';
  thumb.setAttribute('aria-hidden', 'true');
  segRow.prepend(thumb);
  let segAt = 0;
  const placeThumb = () => { const b = seg[segAt]; thumb.style.transform = `translateX(${b.offsetLeft}px)`; thumb.style.width = `${b.offsetWidth}px`; };
  new ResizeObserver(() => {
    thumb.classList.remove('go');
    placeThumb();
    requestAnimationFrame(() => requestAnimationFrame(() => thumb.classList.add('go')));
  }).observe(segRow);
  const moveSeg = (k: number) => { segAt = k; slide(k); placeThumb(); };
  segScroll.classList.add('has-ind');
  moveSeg(Math.max(0, seg.findIndex((s) => s.getAttribute('aria-checked') === 'true')));
  const segInView = (b: HTMLElement) => {
    if (segScroll.scrollWidth <= segScroll.clientWidth) return;
    const r = b.getBoundingClientRect(), box = segScroll.getBoundingClientRect(), pad = 16;
    const d = r.left < box.left + pad ? r.left - box.left - pad : r.right > box.right - pad ? r.right - box.right + pad : 0;
    if (d) segScroll.scrollTo({ left: segScroll.scrollLeft + d, behavior: reduced.matches ? 'auto' : 'smooth' });
  };
  const pickSeg = (b: HTMLButtonElement, focus = false) => {
    kind = b.dataset.filter!;
    seg.forEach((s) => { s.setAttribute('aria-checked', String(s === b)); s.tabIndex = s === b ? 0 : -1; });
    moveSeg(seg.indexOf(b));
    segInView(b);
    if (focus) b.focus({ preventScroll: true });
    applyFilter();
  };
  seg.forEach((b, i) => {
    b.addEventListener('click', () => pickSeg(b));
    b.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      pickSeg(seg[(i + d + seg.length) % seg.length], true);
    });
  });

  // ---------- entrance ----------
  // only the cards on the first screen arrive, in reading order. blur only where there's gpu to spare.
  // each card's shader or film waits until the card has landed, so nothing heavy runs under the animation
  function enter() {
    const lis = [...cards.values()].map((c) => c.li).filter((li) => !li.hidden);
    if (reduced.matches) { wall.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, fill: 'backwards' }); return; }
    intro.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: EASE, fill: 'backwards' });
    const soft = matchMedia('(hover: hover) and (pointer: fine)').matches && navigator.hardwareConcurrency >= 8;
    const vh = innerHeight;
    const shown = lis.filter((li) => { const r = li.getBoundingClientRect(); return r.top < vh && r.bottom > 0; });
    shown.forEach((li, i) => {
      const delay = Math.min(i * 45, 270);
      const from: Keyframe = soft ? { opacity: 0, filter: 'blur(6px)', transform: 'scale(1.03)' } : { opacity: 0, transform: 'scale(1.03)' };
      const to: Keyframe = soft ? { opacity: 1, filter: 'blur(0px)', transform: 'none' } : { opacity: 1, transform: 'none' };
      const a = li.animate([from, to], { duration: 520, delay, easing: EASE, fill: 'backwards' });
      const slug = li.dataset.slug!;
      held.add(slug);
      void Promise.race([a.finished.catch(() => {}), sleep(delay + 520)]).then(() => { held.delete(slug); wakes.get(slug)?.(); });
    });
  }

  // ---------- start ----------
  // a link to a piece opens its card over the wall, with the wall under it in history, so back lands on the vault
  // a write-up's own page (/vault/<slug>/) opens the same way and then straight into reading, so history runs wall,
  // card, page and back walks down through them
  const reading = root.dataset.read;
  const first = reading ?? new URLSearchParams(location.search).get('piece');
  if (first && byslug.has(first)) {
    const u = new URL(location.href);
    u.searchParams.delete('piece');
    history.replaceState(null, '', reading ? '/vault/' : u.pathname + u.search + u.hash);
    const c = cards.get(first)!;
    c.li.scrollIntoView({ block: 'center', behavior: 'instant' });
    void quick.open(first, c.hit, { land: true }).then(() => { if (reading) void quick.read(true, { instant: true }); });
  } else enter();
}
