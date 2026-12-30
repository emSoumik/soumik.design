// the pretend mac. one logical screen (1120x700) scaled to the glass; every pointer is divided by that scale. state
// lives in S, windows in WIN, files in FS (a copy of data.ts, so things can be moved). the autoplay calls the same
// functions a hand does and never touches focus or the page's scroll
import { DIRS, TRIES, findItem, type Dir, type Item } from '../data';
import { icon, esc } from '../icons';
import { preview, face, regular, hud } from '../quicklook';
import { loadFonts } from '../actions';

export const HINT = 'Click a font to press Space on it. Everything on this Mac works.';
export const GLYPH = '<svg viewBox="0 0 20 16"><rect x="1" y="1" width="18" height="14" rx="4" fill="currentColor"/><path d="M5 11.500 7.700 4.500l2.700 7M5.900 9.300h3.600M15 7.200v4.300M15 9.400a1.700 1.700 0 1 1-3.400 0 1.700 1.700 0 0 1 3.400 0z" fill="none" stroke="#2a5bd7" stroke-width="1.300" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const itemHTML = (x: Item) => `<li${x.opens || x.type === 'app' ? '' : ' data-quick'} role="option" id="mf-${x.id}" data-id="${x.id}" aria-selected="false"><span class="m-ic">${icon(x)}</span><span class="m-nm"><span>${nm(x.name)}</span></span><span class="m-kd">${esc(x.kind)}</span></li>`;

// a long name breaks before its extension
const nm = (t: string) => esc(t).replace(/(\.\w+)$/, "<wbr>$1");
type P = { x: number; y: number };
type Box = P & { w: number; h: number };
type Win = Box & { el: HTMLElement; open: boolean; anim?: Animation; was?: Box };
const W = 1120, H = 700, TOP = 32, OUT = 'cubic-bezier(.23, 1, .32, 1)';
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const inout = (t: number) => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export function mount(root: HTMLElement, mac: HTMLElement, wide: MediaQueryList) {
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => mac.querySelector<T>(s)!;
  const $$ = <T extends HTMLElement = HTMLElement>(s: string) => [...mac.querySelectorAll<T>(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const screen = $('[data-screen]'), book = $('.m-book'), glass = $('.m-glass'), files = $('[data-files]'), list = $('[data-list]');
  const desk = $('[data-desk]'), body = $('[data-qbody]'), why = $('[data-why]'), say = $('[data-say]'), cur = $('[data-cur]'), cap = $('[data-hud]');
  const ring = mac.querySelector<SVGSVGElement>('[data-ring]')!;

  const FS = Object.fromEntries(Object.entries(DIRS).map(([k, v]) => [k, [...v]])) as Record<Dir, Item[]>;
  const spot: Record<string, P> = {};
  const S = { dir: 'Fonts' as Dir, where: 'finder' as 'finder' | 'desk', sel: null as string | null, back: [] as Dir[], fwd: [] as Dir[], on: true, ql: null as Item | null, face: 0, dark: false, zoom: false };
  const views: Partial<Record<Dir, 'icons' | 'list'>> = { Fonts: 'list', Recents: 'list' };
  const FINDER: Box = { x: 40, y: 62, w: 600, h: 462 }, QL: P = { x: 532, y: 48 };
  const WIN: Record<string, Win> = {
    finder: { el: $('.m-finder'), open: true, ...FINDER },
    ql: { el: $('.m-ql'), open: false, ...QL, w: 460, h: 544 },
    about: { el: $('.m-about'), open: false, x: 420, y: 150, w: 280, h: 316 },
  };

  /* geometry */
  const scale = () => screen.getBoundingClientRect().width / W || 1;
  const pt = (e: { clientX: number; clientY: number }): P => { const r = screen.getBoundingClientRect(), k = r.width / W; return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; };
  const rel = (el: Element | Range): Box => { const r = el.getBoundingClientRect(), s = screen.getBoundingClientRect(), k = s.width / W; return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k }; };
  new ResizeObserver(() => glass.style.setProperty('--mk', String(glass.clientWidth / W))).observe(glass);

  /* windows */
  let z = 10;
  const place = (w: Win) => { w.el.style.cssText = `width:${w.w}px;height:${w.h}px;translate:${w.x}px ${w.y}px;z-index:${w.el.style.zIndex || z}`; };
  const front = (w: Win) => {
    w.el.style.zIndex = String(++z);
    $('[data-app]').textContent = w === WIN.about ? 'Font Preview' : 'Finder';
  };
  const fit = (w: Win, x: number, y: number) => { w.x = clamp(x, 110 - w.w, W - 110); w.y = clamp(y, TOP, H - 126); };
  // from a small box (an icon, the dock) to the window's own place, or back
  const tiny = (w: Win, from: Box | null) => (reduced.matches || !from ? 'none' : `translate(${from.x - w.x}px, ${from.y - w.y}px) scale(${Math.max(.04, from.w / w.w)}, ${Math.max(.04, from.h / w.h)})`);
  function openWin(w: Win, from: Box | null) {
    front(w);
    w.anim?.cancel();
    w.open = true;
    w.el.dataset.open = '';
    place(w);
    w.anim = w.el.animate([{ transform: tiny(w, from), opacity: 0 }, { opacity: 1, offset: .4 }, { transform: 'none', opacity: 1 }], { duration: reduced.matches ? 1 : 260, easing: OUT });
    return w.anim.finished.catch(() => {});
  }
  function shutWin(w: Win, to: Box | null) {
    if (!w.open) return;
    w.open = false;
    w.anim?.cancel();
    const a = w.anim = w.el.animate([{ transform: 'none', opacity: 1 }, { transform: tiny(w, to), opacity: 0 }], { duration: reduced.matches ? 1 : 180, easing: OUT, fill: 'forwards' });
    a.finished.then(() => { if (!w.open) { delete w.el.dataset.open; a.cancel(); } }).catch(() => {});
    if (w === WIN.about) $('[data-app]').textContent = 'Finder';
  }
  // a new size or place, played from the old box
  function morph(w: Win, b: Box) {
    const old = { x: w.x, y: w.y, w: w.w, h: w.h };
    Object.assign(w, b);
    place(w);
    if (reduced.matches || !w.open) return;
    w.anim?.cancel();
    w.anim = w.el.animate([{ transform: tiny(w, old) }, { transform: 'none' }], { duration: 260, easing: OUT });
  }
  const zoomFinder = () => {
    const w = WIN.finder;
    if (w.was) { const b = w.was; w.was = undefined; morph(w, b); } else { w.was = { x: w.x, y: w.y, w: w.w, h: w.h }; morph(w, { x: 100, y: 48, w: 920, h: 560 }); }
  };

  /* finder */
  const items = () => (S.where === 'desk' ? FS.Desktop : FS[S.dir]);
  const item = (id: string | null) => (id ? items().find((x) => x.id === id) ?? null : null);
  const node = (id = S.sel, where = S.where) => (id ? (where === 'desk' ? desk : list).querySelector<HTMLElement>(`[data-id="${id}"]`) : null);
  const view = () => views[S.dir] ?? 'icons';

  function status() {
    const n = FS[S.dir].length, x = S.where === 'finder' ? item(S.sel) : null;
    $('[data-stat]').textContent = x ? `1 of ${n} selected` : `${n} item${n === 1 ? '' : 's'}`;
    const fold = icon({ id: '', name: '', type: 'folder', kind: '' });
    $('[data-path]').innerHTML = ['Macintosh HD', S.dir].map((t) => `<span>${fold}${t}</span>`).join('<i></i>') + (x ? `<i></i><span>${icon(x)}<em>${esc(x.name)}</em></span>` : '');
  }
  function mark() {
    for (const [box, w] of [[list, 'finder'], [desk, 'desk']] as const) {
      box.querySelectorAll<HTMLElement>('[data-id]').forEach((n) => n.setAttribute('aria-selected', String(S.where === w && n.dataset.id === S.sel)));
    }
    const n = S.where === 'finder' ? node() : null;
    if (n) {
      list.setAttribute('aria-activedescendant', n.id);
      // keep it in sight without ever scrolling the page
      const a = n.offsetTop, b = a + n.offsetHeight, head = view() === 'list' ? 30 : 0;
      if (a - head < files.scrollTop) files.scrollTop = a - head - 4; else if (b > files.scrollTop + files.clientHeight) files.scrollTop = b - files.clientHeight + 8;
    } else list.removeAttribute('aria-activedescendant');
    status();
  }
  function renderFinder() {
    list.innerHTML = FS[S.dir].map(itemHTML).join('');
    list.setAttribute('aria-label', `Files in ${S.dir}`);
    files.dataset.look = view();
    $('[data-empty]').hidden = FS[S.dir].length > 0;
    $('[data-title]').textContent = S.dir;
    $$('[data-go]').forEach((b) => (b.dataset.go === S.dir ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
    $$('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view())));
    $<HTMLButtonElement>('[data-do="back"]').disabled = !S.back.length;
    $<HTMLButtonElement>('[data-do="fwd"]').disabled = !S.fwd.length;
    mark();
  }
  function renderDesk() {
    desk.innerHTML = FS.Desktop.map((x) => itemHTML(x).replace('id="mf-', 'id="md-').replace(' role="option"', '').replace(/ aria-selected="false"/, '')).join('');
    // a free slot down the right edge for anything that hasn't been put somewhere
    FS.Desktop.forEach((x) => {
      if (!spot[x.id]) for (let i = 0; ; i++) {
        const p = { x: 1000 - Math.floor(i / 4) * 108, y: 46 + (i % 4) * 112 };
        if (i > 11 || !FS.Desktop.some((o) => spot[o.id] && Math.abs(spot[o.id].x - p.x) < 60 && Math.abs(spot[o.id].y - p.y) < 70)) { spot[x.id] = p; break; }
      }
      const n = desk.querySelector<HTMLElement>(`[data-id="${x.id}"]`)!;
      n.style.translate = `${spot[x.id].x}px ${spot[x.id].y}px`;
    });
    $('[data-dock="Trash"]').toggleAttribute('data-full', FS.Trash.length > 0);
  }
  function showFinder(from: Element = $('[data-dock="Finder"]')) {
    if (WIN.finder.open) front(WIN.finder); else openWin(WIN.finder, rel(from));
  }
  function nav(dir: Dir, step: 'go' | 'back' | 'fwd' = 'go') {
    if (dir !== S.dir) {
      closeQL();
      if (step === 'go') { S.back.push(S.dir); S.fwd = []; }
      S.dir = dir; S.sel = null; S.where = 'finder';
      files.scrollTop = 0;
      renderFinder();
    }
    showFinder();
  }
  const back = () => { const d = S.back.pop(); if (d) { S.fwd.push(S.dir); nav(d, 'back'); } };
  const fwd = () => { const d = S.fwd.pop(); if (d) { S.back.push(S.dir); nav(d, 'fwd'); } };
  function select(id: string | null, where = S.where) {
    S.where = where; S.sel = id;
    mark();
    const x = item(id);
    if (S.ql && x) showQL(x);
  }
  function step(key: string) {
    const all = items(), n = all.length;
    if (!n) return;
    const i = all.findIndex((x) => x.id === S.sel), grid = S.where === 'finder' && view() === 'icons';
    if (i < 0) return select(all[0].id);
    const cols = grid ? Math.max(1, Math.round(list.clientWidth / list.firstElementChild!.getBoundingClientRect().width * scale())) : 1;
    let to = i;
    if (key === 'ArrowDown') to = i + cols > n - 1 ? (Math.floor(i / cols) < Math.floor((n - 1) / cols) ? n - 1 : i) : i + cols;
    if (key === 'ArrowUp') to = i - cols < 0 ? i : i - cols;
    if (grid && key === 'ArrowRight') to = i + 1;
    if (grid && key === 'ArrowLeft') to = i - 1;
    select(all[clamp(to, 0, n - 1)].id);
  }
  function open(x: Item | null) {
    if (!x) return;
    if (x.opens) nav(x.opens);
    else if (x.id === 'app') about(node()?.querySelector('.m-ic') ?? undefined);
    else showQL(x);
  }
  const about = (from: Element = $('[data-dock="app"]')) => { if (WIN.about.open) front(WIN.about); else openWin(WIN.about, rel(from)); };

  /* moving files between places */
  const homeOf = (id: string) => (Object.keys(FS) as Dir[]).find((d) => d !== 'Recents' && FS[d].some((x) => x.id === id));
  function move(x: Item, to: Dir, at?: P) {
    const from = homeOf(x.id);
    if (!from || x.type === 'app' || x.opens === to || to === 'Recents' || to === 'Applications') return false;
    if (to === 'Desktop' && at) spot[x.id] = { x: clamp(at.x, 4, W - 114), y: clamp(at.y, TOP, H - 180) };
    if (from !== to) {
      FS[from] = FS[from].filter((o) => o.id !== x.id);
      FS[to].push(x);
      if (to !== 'Desktop') delete spot[x.id];
      closeQL();
      S.sel = to === 'Desktop' ? x.id : null;
      if (to === 'Desktop') S.where = 'desk';
      say.textContent = `${x.name} moved to ${to}`;
    } else if (to !== 'Desktop' || !at) return false;
    renderDesk(); renderFinder();
    return true;
  }

  /* quick look */
  const qsize = (x: Item) => {
    if (S.zoom) return { w: 860, h: 572 };
    if (x.type === 'image') { const k = Math.min(500 / x.w!, 460 / x.h!); return { w: Math.round(x.w! * k), h: Math.round(x.h! * k) + 46 }; }
    if (x.html) return { w: 540, h: 580 };
    if (x.type === 'font' && S.on) return { w: 460, h: 544 };
    return { w: 460, h: x.type === 'text' ? 440 : 330 };
  };
  const theme = () => { WIN.ql.el.dataset.look = body.dataset.look!; };
  function showQL(x: Item): Promise<unknown> {
    const fresh = !S.ql || !WIN.ql.open, w = WIN.ql;
    S.ql = x; S.face = regular(x);
    preview(body, x, { on: S.on, face: S.face, dark: S.dark });
    theme();
    $('[data-qname]').textContent = x.name;
    w.el.setAttribute('aria-label', `Quick Look, ${x.name}`);
    if (!playing) say.textContent = `Previewing ${x.name}`;
    Object.assign(w, qsize(x));
    if (!fresh) { place(w); return w.anim?.playState === 'running' ? w.anim.finished.catch(() => {}) : Promise.resolve(); }
    const from = node()?.querySelector('.m-ic');
    return openWin(w, from ? rel(from) : null);
  }
  function closeQL() {
    if (!S.ql) return;
    S.ql = null;
    unring();
    const n = node()?.querySelector('.m-ic');
    shutWin(WIN.ql, n && WIN.finder.open ? rel(n) : null);
    delete WIN.ql.el.dataset.armed;
    // the next one opens where windows open, light and at its normal size
    if (S.zoom) { S.zoom = false; $('[data-do="q-zoom"]').setAttribute('aria-pressed', 'false'); const o = WIN.ql.was; if (o) setTimeout(() => { if (!WIN.ql.open) fit(WIN.ql, o.x, o.y); }, 200); }
    S.dark = false;
  }
  const toggle = () => {
    if (S.ql) return closeQL();
    if (!item(S.sel)) { S.where = 'finder'; if (!FS[S.dir].length) return; select(FS[S.dir][0].id); }
    showQL(item(S.sel)!);
  };
  function zoomQL() {
    if (!S.ql) return;
    const w = WIN.ql;
    S.zoom = !S.zoom;
    if (S.zoom) w.was = { x: w.x, y: w.y, w: w.w, h: w.h };
    const at = S.zoom ? { x: (W - 860) / 2, y: 42 } : w.was ?? QL;
    morph(w, { x: at.x, y: at.y, ...qsize(S.ql) });
    const b = $('[data-do="q-zoom"]');
    b.setAttribute('aria-pressed', String(S.zoom)); b.setAttribute('aria-label', S.zoom ? 'Make preview smaller' : 'Enlarge preview');
  }
  const setFace = (i: number) => { if (S.ql?.font && S.on) { S.face = i; face(body, S.ql, i, S.dark); } };
  const setDark = (d: boolean) => { if (S.ql?.font && S.on) { S.dark = d; face(body, S.ql, S.face, d); theme(); } };
  function setOn(on: boolean) {
    S.on = on;
    $$('[data-on]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.on === '1') === on)));
    mac.toggleAttribute('data-off', !on);
  }
  function reveal(id: string) {
    const dir = (Object.keys(FS) as Dir[]).filter((d) => d !== 'Recents').find((d) => FS[d].some((x) => x.id === id));
    let to = dir ?? 'Fonts';
    if (!dir) { const x = findItem(id); if (!x) return Promise.resolve(); FS.Fonts.push(x); }
    if (to !== S.dir) { nav(to); } else showFinder();
    S.where = 'finder'; S.sel = id;
    mark();
    const p = showQL(item(id)!);
    front(WIN.ql);
    return p;
  }

  /* the red pencil ring around the thing to look at */
  let job = 0;
  function unring() {
    job++;
    delete ring.dataset.on;
    $$('[data-try]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
  }
  function ringAt(b: Box) {
    const rx = b.w / 2 + 16, ry = b.h / 2 + 12, cx = b.x + b.w / 2, cy = b.y + b.h / 2, pow = (v: number) => Math.sign(v) * Math.abs(v) ** (b.w > 300 ? .38 : .78);
    let d = '';
    for (let i = 0; i <= 60; i++) {
      const t = i / 60, a = -2.1 + t * (Math.PI * 2 + .75), g = 1 - .035 * Math.sin(a * 1.5) - .05 * (t - .5);
      d += `${i ? 'L' : 'M'}${(clamp(cx + rx * g * pow(Math.cos(a)), 6, W - 6)).toFixed(1)} ${(cy + ry * (g + t * .1) * pow(Math.sin(a))).toFixed(1)}`;
    }
    ring.firstElementChild!.setAttribute('d', d);
    ring.dataset.on = '';
  }

  /* time that stops when someone takes over */
  let run = 0;
  let playing = false;
  class Stop extends Error {}
  const wait = (ms: number, id: number) => new Promise<void>((ok, no) => setTimeout(() => (id === run ? ok() : no(new Stop())), ms));
  const tween = (ms: number, live: () => boolean, f: (t: number) => void) => new Promise<void>((ok, no) => {
    const t0 = performance.now();
    const go = (now: number) => { if (!live()) return no(new Stop()); const t = clamp((now - t0) / ms, 0, 1); f(inout(t)); t < 1 ? requestAnimationFrame(go) : ok(); };
    requestAnimationFrame(go);
  });
  const glyphTop = () => { const g = body.querySelector<HTMLElement>('[data-glyphs]'); return g ? rel(g).y - rel(body).y + body.scrollTop - 28 : 0; };

  async function doTry(id: string) {
    unring();
    const t = TRIES.find((x) => x.id === id)!;
    why.textContent = say.textContent = t.why;
    toView();
    setOn(id !== 'without');
    S.dark = id === 'dark';
    const at = id === 'regular' ? 'fraunces' : (id === 'glyphs' || id === 'dark') && S.ql?.font ? S.ql.id : 'geist';
    // opening may change folder, which clears the last ring, so this one starts after it
    const shown = reveal(at), me = job;
    $(`[data-try="${id}"]`).setAttribute('aria-pressed', 'true');
    await shown;
    if (me !== job) return;
    if (id === 'glyphs') {
      const a = body.scrollTop, b = glyphTop();
      if (reduced.matches) body.scrollTop = b;
      else try { await tween(520, () => me === job, (k) => { body.scrollTop = a + (b - a) * k; }); } catch { return; }
      // the heading and three whole rows, so the line runs in the gap under the third
      const g = rel(body.querySelector('[data-glyphs]')!), q = rel(body), cell = rel(body.querySelector('.ql-grid span')!);
      return ringAt({ x: q.x + 18, y: g.y - 3, w: q.w - 36, h: cell.y - g.y + cell.h * 3 + 7 });
    }
    const q = body.querySelector(({ web: '.ql-fam', regular: '[data-face]', dark: '[data-dark]', without: '.ql-plain p' } as Record<string, string>)[id]);
    if (!q) return;
    // text is measured by its words, not its box; without the app it's the name and the note under it
    const words = (n: Element) => { const r = document.createRange(); r.selectNodeContents(n); return rel(r); };
    const b = id === 'web' || id === 'without' ? words(q) : rel(q);
    if (id === 'without') { const n = words(body.querySelector('.ql-plain small')!); return ringAt({ x: n.x, y: b.y + 6, w: n.w, h: n.y + n.h - b.y - 6 }); }
    ringAt(id === 'regular' ? { ...b, x: b.x - 10, w: b.w - 2 } : b);
  }

  /* the page asks */
  function toView() {
    const r = book.getBoundingClientRect(), seen = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    if (seen < Math.min(r.height, innerHeight) * .75) book.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'auto' : 'smooth' });
  }
  root.addEventListener('fx:do', (e) => {
    if (!wide.matches) return;
    const d = (e as CustomEvent<{ open?: string; act?: string }>).detail;
    touched();
    unring();
    if (d.open) { setOn(true); why.textContent = HINT; reveal(d.open); }
    else if (d.act === 'space') { flash(' '); showFinder(); toggle(); }
    toView();
  });

  /* hands */
  let last = -1e9, held = false, kbd = false, hot = false, touch = false;
  function touched() {
    mac.dataset.mine = '';
    last = performance.now();
    if (playing) { playing = false; run++; delete cur.dataset.on; }
  }
  const focus = () => (WIN.finder.open ? list : screen).focus({ preventScroll: true });
  addEventListener('pointerdown', () => { kbd = false; delete mac.dataset.kbd; delete WIN.ql.el.dataset.armed; }, true);
  mac.addEventListener('pointerdown', (e) => { touch = e.pointerType === 'touch'; if (!(e.target as Element).closest('[data-pause]')) touched(); }, true);
  book.addEventListener('pointermove', () => { if (!playing) last = performance.now(); }, { passive: true });
  body.addEventListener('wheel', () => { if (WIN.ql.el.hasAttribute('data-armed')) { touched(); unring(); } }, { passive: true });
  screen.addEventListener('pointerenter', (e) => { hot = e.pointerType !== 'touch'; });
  screen.addEventListener('pointerleave', () => { hot = false; });
  screen.addEventListener('dragstart', (e) => e.preventDefault());
  // a press on the chrome keeps the keys with the files, as on a real mac
  screen.addEventListener('mousedown', (e) => { if (!(e.target as Element).closest('select, a')) { e.preventDefault(); focus(); } });

  function drag(e: PointerEvent, to: { start?: () => void; move: (dx: number, dy: number, ev: PointerEvent) => void; end?: (moved: boolean, ev: PointerEvent) => void }) {
    const p0 = pt(e);
    let on = false;
    held = true;
    const mv = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      const p = pt(ev), dx = p.x - p0.x, dy = p.y - p0.y;
      if (!on) { if (Math.hypot(dx, dy) < 4) return; on = true; to.start?.(); screen.dataset.held = ''; }
      to.move(dx, dy, ev);
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      held = false; delete screen.dataset.held; last = performance.now();
      to.end?.(on, ev);
    };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }

  // where a file would land, and the thing to light up while it hovers there
  function target(ev: PointerEvent): { dir?: Dir; el?: Element } {
    const t = document.elementFromPoint(ev.clientX, ev.clientY);
    if (!t || !screen.contains(t)) return {};
    const bin = t.closest('[data-dock="Trash"]'), go = t.closest<HTMLElement>('[data-go]'), it = t.closest<HTMLElement>('[data-id]');
    if (bin) return { dir: 'Trash', el: bin };
    if (go) return { dir: go.dataset.go as Dir, el: go };
    const f = it && (FS[S.dir].find((x) => x.id === it.dataset.id) ?? FS.Desktop.find((x) => x.id === it.dataset.id));
    if (f?.opens) return { dir: f.opens, el: it! };
    if (t.closest('.m-finder')) return { dir: S.dir, el: files };
    if (t.closest('.m-win, .m-dock')) return {};
    return { dir: 'Desktop' };
  }
  function dragFile(e: PointerEvent, x: Item, src: HTMLElement) {
    const ic = src.querySelector('.m-ic')!;
    let ghost: HTMLElement | undefined, lit: Element | undefined;
    const from = rel(ic), p0 = pt(e);
    // the copy is always the big icon, held by its middle
    const o = { x: p0.x - 56, y: p0.y - 34 };
    drag(e, {
      start() {
        ghost = document.createElement('div');
        ghost.className = 'm-ghost';
        ghost.innerHTML = `<span class="m-ic">${icon(x)}</span><span class="m-nm"><span>${nm(x.name)}</span></span>`;
        screen.append(ghost);
        src.dataset.away = '';
        unring();
      },
      move(dx, dy, ev) {
        ghost!.style.translate = `${o.x + dx}px ${o.y + dy}px`;
        const t = target(ev).el;
        if (t !== lit) { lit?.removeAttribute('data-drop'); t?.setAttribute('data-drop', ''); lit = t; }
      },
      end(moved, ev) {
        lit?.removeAttribute('data-drop');
        delete src.dataset.away;
        if (!moved || !ghost) return;
        const p = pt(ev), t = ev.type === 'pointercancel' ? {} : target(ev);
        if (t.dir && move(x, t.dir, { x: p.x - 56, y: p.y - 34 })) { ghost.remove(); return; }
        const g = ghost;
        g.animate([{ translate: g.style.translate, opacity: 1 }, { translate: `${from.x + from.w / 2 - 56}px ${from.y + from.h / 2 - 34}px`, opacity: 0 }], { duration: reduced.matches ? 1 : 240, easing: OUT, fill: 'forwards' }).finished.then(() => g.remove());
      },
    });
  }

  let tapped = { id: '', at: 0 };
  screen.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    const t = e.target as HTMLElement, el = t.closest<HTMLElement>('.m-win');
    WIN.ql.el.toggleAttribute('data-armed', !!t.closest('.m-ql'));
    if (!t.closest('.ql')) unring(); else if (!t.closest('select')) unring();
    if (el) front(WIN[el.dataset.win!]);
    if (t.closest('select, a, button')) return;
    if (t.closest('[data-grab]') && el) {
      const w = WIN[el.dataset.win!], a = { x: w.x, y: w.y };
      return drag(e, { move: (dx, dy) => { fit(w, a.x + dx, a.y + dy); w.el.style.translate = `${w.x}px ${w.y}px`; } });
    }
    const sun = t.closest<HTMLElement>('[data-sun]');
    if (sun) { const a = rel(sun); return drag(e, { move: (dx, dy) => { sun.style.translate = `${clamp(a.x + dx, -40, W - 80)}px ${clamp(a.y + dy, 20, H - 90)}px`; } }); }
    const li = t.closest<HTMLElement>('[data-id]');
    if (li) {
      const where = desk.contains(li) ? 'desk' : 'finder', id = li.dataset.id!, again = S.where === where && S.sel === id, was = !!S.ql;
      select(id, where);
      const x = item(id)!, now = node()!;
      // a finger scrolls the list, so only a mouse or pen carries files out of it. a second tap opens
      // a click without a drag presses space on a file; a folder still wants the second tap on touch
      const x0 = e.clientX, y0 = e.clientY;
      addEventListener('pointerup', (ev) => {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 6) return;
        if (x.opens || x.type === 'app') { if (touch && again) open(x); return; }
        // the second half of a double click must not shut what the first half opened
        const twice = tapped.id === id && ev.timeStamp - tapped.at < 450;
        tapped = { id, at: ev.timeStamp };
        if (twice) return;
        flash(' ');
        if (was && again) closeQL(); else showQL(x);
      }, { once: true });
      // a finger scrolls the list, so only a mouse or pen carries files out of it
      if (touch && where === 'finder') return;
      return dragFile(e, x, now);
    }
    if (!el) select(null, 'desk'); else if (t.closest('[data-files]')) select(null, 'finder');
  });
  screen.addEventListener('dblclick', (e) => {
    const t = e.target as HTMLElement;
    if (touch || t.closest('button, select, a')) return;
    if (t.closest('[data-id]')) { const x = item(S.sel); if (x?.opens || x?.type === 'app') open(x); return; }
    if (t.closest('.m-tool')) zoomFinder(); else if (t.closest('.m-qbar')) zoomQL();
  });

  const DO: Record<string, () => void> = {
    back, fwd, 'f-close': () => { closeQL(); shutWin(WIN.finder, null); }, 'f-min': () => { closeQL(); shutWin(WIN.finder, rel($('[data-dock="Finder"]'))); }, 'f-zoom': zoomFinder,
    'q-close': closeQL, 'q-zoom': zoomQL, 'a-close': () => shutWin(WIN.about, null),
  };
  screen.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    touched();
    if (b.dataset.do) DO[b.dataset.do]();
    else if (b.dataset.go) nav(b.dataset.go as Dir);
    else if (b.dataset.view) { views[S.dir] = b.dataset.view as 'icons' | 'list'; renderFinder(); }
    else if (b.dataset.dock === 'Finder') showFinder();
    else if (b.dataset.dock === 'app') about();
    else if (b.dataset.dock) nav(b.dataset.dock as Dir);
    else if (b.hasAttribute('data-dark')) setDark(!S.dark);
  });
  body.addEventListener('change', (e) => { const s = e.target as HTMLSelectElement; if (s.matches('[data-face]')) { touched(); unring(); setFace(Number(s.value)); if (!kbd) focus(); } });
  mac.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-try], [data-on]');
    if (!b) return;
    touched();
    if (b.dataset.try) return void doTry(b.dataset.try);
    // flip it and show the same file both ways; with nothing open, open the web font, where it matters most
    const on = b.dataset.on === '1';
    unring();
    setOn(on);
    why.textContent = on ? 'With Font Preview, the same file opens as a full specimen.' : TRIES.find((t) => t.id === 'without')!.why;
    if (S.ql?.font) showQL(S.ql); else { S.dark = false; reveal('geist'); }
    toView();
  });

  /* keys: the real ones when focus or the pointer is on the mac. every press shows on the screen */
  const flash = (k: string) => hud(cap, k);
  function press(k: string): boolean {
    if (k !== ' ') unring();
    if (k === ' ') toggle();
    else if (k === 'Enter') open(item(S.sel));
    else if (k === 'Escape') { if (S.ql) closeQL(); else if (WIN.about.open) shutWin(WIN.about, null); else return false; }
    else step(k);
    return true;
  }
  addEventListener('keydown', (e) => {
    if (e.key === 'Tab') { kbd = true; mac.dataset.kbd = ''; return; }
    if (!wide.matches || e.defaultPrevented || e.ctrlKey || e.altKey || !/^( |Enter|Escape|Arrow(Up|Down|Left|Right))$/.test(e.key)) return;
    const a = document.activeElement as HTMLElement | null, inside = !!a && book.contains(a);
    if (!inside && (!hot || (kbd && a !== document.body))) return;
    if (a?.matches('select, input, textarea') && (inside || !hot)) return;
    if (kbd && inside && (e.key === ' ' || e.key === 'Enter') && a!.matches('button, a')) return;
    if (a === body && kbd && e.key.startsWith('Arrow')) return;
    if (e.metaKey) {
      if (e.key === 'ArrowUp') back(); else if (e.key === 'ArrowDown') open(item(S.sel)); else return;
      e.preventDefault(); touched();
      return;
    }
    touched();
    if (!inside) focus();
    if (e.repeat && (e.key === ' ' || e.key === 'Enter')) return e.preventDefault();
    if (press(e.key)) { e.preventDefault(); flash(e.key); }
  });
  /* dock: icons swell under a mouse, their neighbours make room, and the plate opens with them (a clip, not a layout) */
  const dock = $('[data-dock-bar]'), tip = $('[data-tip]'), icons = $$('[data-dock]'), plate = $('.m-plate'), sep = $('.m-sep');
  let mx = 0, want = 0, amt = 0, raf = 0;
  const swell = () => {
    raf = 0;
    amt += (want - amt) * .24;
    if (Math.abs(want - amt) < .004) amt = want;
    const mids = icons.map((n) => n.offsetLeft + n.offsetWidth / 2), ex = mids.map((m) => 24 * amt * Math.exp(-((mx - m) ** 2) / 3600)), all = ex.reduce((a, b) => a + b, 0);
    let run2 = -all / 2;
    icons.forEach((n, i) => {
      n.style.transform = `translateX(${(run2 + ex[i] / 2).toFixed(2)}px) scale(${(1 + ex[i] / 50).toFixed(4)})`;
      run2 += ex[i];
      if (i === 1) sep.style.transform = `translateX(${run2.toFixed(2)}px)`;
    });
    plate.style.clipPath = `inset(0 ${(50 - all / 2).toFixed(2)}px round 22px)`;
    const near = mids.reduce((b, m, i) => (Math.abs(m - mx) < Math.abs(mids[b] - mx) ? i : b), 0);
    if (want) {
      const s = ex.slice(0, near).reduce((a, b) => a + b, 0) - all / 2 + ex[near] / 2;
      tip.textContent = icons[near].getAttribute('aria-label');
      tip.style.translate = `calc(${(mids[near] + s).toFixed(1)}px - 50%) ${-ex[near].toFixed(1)}px`;
      tip.dataset.on = '';
    } else delete tip.dataset.on;
    if (amt !== want) raf = requestAnimationFrame(swell);
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(swell); };
  dock.addEventListener('pointermove', (e) => { if (!fine.matches || reduced.matches || e.pointerType === 'touch') return; mx = pt(e).x - rel(dock).x; want = 1; ask(); });
  dock.addEventListener('pointerleave', () => { want = 0; ask(); });

  /* the ghost hand */
  const c: P = { x: 700, y: 560 };
  const point = () => { cur.style.translate = `${c.x}px ${c.y}px`; };
  async function demo(id: number) {
    const live = () => id === run;
    const go = async (el: Element | null, fx = .5, fy = .5) => {
      if (!el) throw new Stop();
      const b = rel(el), a = { ...c }, to = { x: b.x + b.w * fx, y: b.y + b.h * fy };
      await tween(clamp(Math.hypot(to.x - a.x, to.y - a.y) * 1.7, 380, 850), live, (t) => { c.x = a.x + (to.x - a.x) * t; c.y = a.y + (to.y - a.y) * t - Math.sin(t * Math.PI) * 10; point(); });
    };
    const click = async () => { cur.dataset.press = ''; await wait(110, id); delete cur.dataset.press; };
    const key = async (k: string) => { flash(k); await wait(70, id); press(k); };
    const tell = (t: string) => { why.textContent = t; };
    const scroll = (to: number, ms: number) => { const a = body.scrollTop; return tween(ms, live, (t) => { body.scrollTop = a + (to - a) * t; }); };
    const carry = async (dx: number, dy: number) => {
      const w = WIN.ql, a = { x: w.x, y: w.y }, p = { ...c };
      cur.dataset.press = '';
      await tween(900, live, (t) => { fit(w, a.x + dx * t, a.y + dy * t); w.el.style.translate = `${w.x}px ${w.y}px`; c.x = p.x + w.x - a.x; c.y = p.y + w.y - a.y; point(); });
      delete cur.dataset.press;
    };

    // tidy up first, once
    closeQL();
    shutWin(WIN.about, null);
    setOn(true);
    if (FS.Fonts.length < 4) FS.Fonts = [...DIRS.Fonts];
    WIN.finder.was = undefined;
    if (!WIN.finder.open) { Object.assign(WIN.finder, FINDER); showFinder(); } else morph(WIN.finder, FINDER);
    S.back = []; S.fwd = [];
    if (S.dir !== 'Fonts') { S.dir = 'Fonts'; S.where = 'finder'; }
    S.sel = null;
    views.Fonts = 'list'; delete views.Downloads;
    renderFinder();
    point();
    cur.dataset.on = '';
    await wait(500, id);
    for (;;) {
      Object.assign(WIN.ql, QL);
      tell('Select a font and press Space.');
      await go(list.children[0], .3, .55); await click(); select(FS.Fonts[0].id, 'finder');
      await wait(500, id); await key(' ');
      tell('Name, format and designer first, then sizes, characters and every glyph.');
      await wait(1500, id); await scroll(glyphTop(), 2200); await wait(1100, id); await scroll(0, 900); await wait(400, id);
      tell('Drag the preview anywhere.');
      await go($('.m-qbar'), .7); await carry(-64, 22); await wait(500, id);
      tell('Arrow keys go to the next file. The preview follows.');
      await key('ArrowDown'); await wait(1300, id); await key('ArrowDown'); await wait(1300, id);
      tell('One switch checks it on dark.');
      await go(body.querySelector('[data-dark]')); await click(); setDark(true); await wait(1800, id);
      await key('Escape'); await wait(400, id);
      tell('Images and text open the way they always did.');
      await go($('[data-go="Downloads"]'), .4); await click(); nav('Downloads');
      const pic = FS.Downloads.find((x) => x.type === 'image');
      await wait(400, id);
      if (pic) { await go(node(pic.id, 'finder'), .5, .4); await click(); select(pic.id, 'finder'); await wait(300, id); await key(' '); await wait(1900, id); await key('Escape'); await wait(400, id); }
      await go($('[data-go="Fonts"]'), .4); await click(); nav('Fonts'); S.back = []; renderFinder();
      await wait(500, id);
    }
  }
  let seen = false, off = false, checkT = 0, clockT = 0;
  const pause = $('[data-pause]');
  const clock = $('[data-clock]'), fmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
  const tick = () => { clock.textContent = fmt.format(new Date()).replace(',', ''); };
  const syncClock = () => {
    clearInterval(clockT); clockT = 0;
    if (seen && !document.hidden) { tick(); clockT = window.setInterval(tick, 10000); }
  };
  function check() {
    clearTimeout(checkT); checkT = 0;
    const ok = seen && !off && !held && !reduced.matches && wide.matches && !document.hidden;
    if (playing && !ok) { playing = false; run++; delete cur.dataset.on; delete cur.dataset.press; }
    if (!ok || playing) return;
    // ten quiet seconds, and never under someone who is on the keyboard in here or has a menu open
    const busy = book.contains(document.activeElement) && (kbd || document.activeElement!.matches('select'));
    const left = 10000 - (performance.now() - last);
    if (!busy && left <= 0) {
      playing = true;
      delete mac.dataset.mine;
      unring();
      demo(++run).catch((e) => { delete cur.dataset.press; if (!(e instanceof Stop)) throw e; });
      return;
    }
    checkT = window.setTimeout(check, Math.max(1000, left));
  }
  pause.addEventListener('click', () => {
    off = !off;
    pause.toggleAttribute('data-off', off);
    pause.setAttribute('aria-label', off ? 'Play the demo' : 'Pause the demo');
    if (!off) last = -1e9;
    check();
  });
  new IntersectionObserver(([e]) => { seen = e.intersectionRatio >= .5; check(); syncClock(); }, { threshold: [0, .5] }).observe(book);
  new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { loadFonts(); o.disconnect(); } }, { rootMargin: '600px' }).observe(book);
  document.addEventListener('visibilitychange', () => { check(); syncClock(); });
  tick();

  /* expand: the same laptop, moved into a dialog that fills the window */
  const full = mac.querySelector<HTMLDialogElement>('[data-full]')!, stage = $('.m-stage');
  const home = () => {
    if (book.parentElement !== full) return;
    stage.insertBefore(book, stage.querySelector('.m-stk'));
    stage.style.minHeight = '';
  };
  $('[data-grow]').addEventListener('click', () => {
    const a = book.getBoundingClientRect();
    stage.style.minHeight = `${stage.offsetHeight}px`;
    full.append(book);
    full.showModal();
    const b = book.getBoundingClientRect();
    if (!reduced.matches) book.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 380, easing: OUT });
  });
  full.addEventListener('close', home);
  full.addEventListener('click', (e) => { if (e.target === full || (e.target as Element).closest('[data-shrink]')) full.close(); });

  Object.values(WIN).forEach(place);
  renderFinder();
  renderDesk();
  mac.dataset.ready = '';
}
