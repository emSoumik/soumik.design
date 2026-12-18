// take 2: sticker desk. the stickers (.stk) can be picked up and moved; a tap squishes one; pressing space on the demo makes a few hop.
// the hero is a compact Macintosh whose screen is a macOS desktop (menu bar, drive, Finder, Quick Look) and the before/after window gets
// Markup, the way Preview marks up a file. mount() runs once on load for every take: it stays idle unless root.dataset.take === '2'
// and follows the dev bar's 'fp:take' event. motion is transform and opacity only; reduced motion keeps dragging but drops every spring.
export function mount(root: HTMLElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let ac: AbortController | null = null;
  let mo: MutationObserver | null = null;
  let hro: ResizeObserver | null = null;
  let clock = 0;
  let top = 20;
  let built = false;

  // pieces marked data-pin live in the nth small-calls board, so they ride along with it
  const build = () => {
    if (built) return;
    built = true;
    buildMac();
    buildMarkup();
    const boards = root.querySelectorAll<HTMLElement>('.fp-call-stage');
    root.querySelectorAll<HTMLElement>('.stk[data-pin]').forEach((s) => boards[Number(s.dataset.pin)]?.append(s));
  };

  const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  const el = (cls: string, html = '', tag = 'div') => {
    const e = document.createElement(tag);
    e.className = cls;
    if (html) e.innerHTML = html;
    return e;
  };
  const hide = (n: Element) => n.setAttribute('aria-hidden', 'true');

  // ---- the Mac: the demo lives in its screen; the chin has the one real control, the power button
  const box = root.querySelector<HTMLElement>('.fp-box');
  const desk = root.querySelector<HTMLElement>('.fp-desk');
  const keys = root.querySelector<HTMLElement>('.fp-keys');
  let power: HTMLButtonElement | null = null;
  let appName: HTMLElement | null = null;
  let timeEl: HTMLElement | null = null;
  const setPower = (on: boolean) => {
    if (!box || !desk || !power) return;
    box.dataset.crt = on ? 'on' : 'off';
    power.setAttribute('aria-pressed', String(on));
    desk.toggleAttribute('inert', !on);
    keys?.toggleAttribute('inert', !on);
    if (!on && desk.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
  };
  const APPLE = 'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701';
  // a drive in the real macOS style: a flat silver slab, a darker underside, a light and a slot
  const DRIVE = '<svg viewBox="0 0 64 48" aria-hidden="true"><rect x="2" y="6" width="60" height="38" rx="8" fill="#a4a6ad"/><rect x="2" y="4" width="60" height="34" rx="8" fill="#dcdde2"/><rect x="2.5" y="4.5" width="59" height="33" rx="7.5" fill="none" stroke="#fff" stroke-opacity=".7"/><rect x="9" y="30" width="30" height="3" rx="1.5" fill="#9b9ca3"/><circle cx="52" cy="31.5" r="2.6" fill="#8a8c93"/></svg>';
  const buildMac = () => {
    if (!box || !desk) return;
    // the two windows move into one screen layer so the whole picture can collapse like a tube
    const screen = el('crt-screen');
    // everything on the screen lives in a fixed logical size, scaled to the glass
    const fit = el('crt-fit');
    screen.append(fit);
    desk.querySelectorAll(':scope > .fp-win').forEach((w) => fit.append(w));
    const glass = el('crt-glass');
    hide(glass);
    // the menu bar: the app name follows the front window; the clock is the visitor's own
    const mb = el('mb', `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${APPLE}"/></svg><b class="mb-app">Finder</b><span>File</span><span>Edit</span><span>View</span><span class="mb-x">Go</span><span class="mb-x">Window</span><span>Help</span><time></time>`);
    hide(mb);
    appName = mb.querySelector('.mb-app');
    timeEl = mb.querySelector('time');
    const hd = el('mb-hd', `${DRIVE}<span>Macintosh HD</span>`);
    hide(hd);
    fit.prepend(mb, hd);
    desk.prepend(glass, screen);
    // --k = glass width / logical width, kept by one observer
    const phone = matchMedia('(max-width: 700px)');
    const rescale = () => fit.style.setProperty('--k', String(desk.clientWidth / (phone.matches ? 400 : 800)));
    rescale();
    new ResizeObserver(rescale).observe(desk);
    phone.addEventListener('change', rescale);
    addEventListener('orientationchange', rescale);
    const line = el('crt-line');
    const vig = el('crt-vig'), glare = el('crt-glare');
    [vig, glare, line].forEach(hide);
    desk.append(vig, glare, line);

    const chin = el('crt-chin');
    chin.setAttribute('role', 'group');
    chin.setAttribute('aria-label', 'Macintosh controls');
    const drive = el('mac-drive', '<i></i>');
    hide(drive);
    const vents = el('mac-vents', '<i></i><i></i><i></i><i></i><i></i><i></i>');
    hide(vents);
    power = el('crt-btn crt-power', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v8M7.2 7.6a7 7 0 1 0 9.6 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>', 'button') as HTMLButtonElement;
    power.type = 'button';
    power.setAttribute('aria-label', 'Power');
    power.setAttribute('aria-pressed', 'true');
    power.addEventListener('click', () => setPower(box.dataset.crt === 'off'));
    const led = el('crt-led');
    hide(led);
    chin.append(drive, el('crt-gap'), vents, led, power);
    desk.after(chin);
  };
  const tick = () => {
    if (timeEl) timeEl.textContent = new Intl.DateTimeFormat('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date());
  };
  const front = () => {
    if (appName) appName.textContent = root.querySelector('.fp-stage')?.hasAttribute('data-open') ? 'Quick Look' : 'Finder';
  };

  // ---- markup: the before/after window is annotated like a Preview window. a pen button in the title bar; on, it shows four colours
  // and undo, and drawing happens on a canvas over the body. strokes are kept as fractions of the body so a resize keeps them in place
  const COLOURS: [string, string][] = [['Red', '#e8412f'], ['Yellow', '#ffd04a'], ['Blue', '#0a84ff'], ['Ink', '#1f1d1b']];
  const ICON_PEN = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L18.5 9.5a2.83 2.83 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
  const ICON_UNDO = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L5 10l4-4"/><path d="M5 10h10.5a4 4 0 0 1 0 8H15"/></svg>';
  const buildMarkup = () => {
    const win = root.querySelector<HTMLElement>('.fp-cmp-win');
    const body = win?.querySelector<HTMLElement>('.fp-cmp-body');
    const bar = win?.querySelector<HTMLElement>('.fp-bar');
    if (!win || !body || !bar) return;
    const tools = el('mk-bar');
    tools.setAttribute('role', 'toolbar');
    tools.setAttribute('aria-label', 'Markup');
    const swatches = el('mk-sw');
    swatches.setAttribute('role', 'radiogroup');
    swatches.setAttribute('aria-label', 'Pen colour');
    swatches.hidden = true;
    COLOURS.forEach(([name, c], i) => {
      const b = el('mk-dot', '', 'button') as HTMLButtonElement;
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-label', name);
      b.setAttribute('aria-checked', String(i === 0));
      b.dataset.c = c;
      b.style.setProperty('--c', c);
      swatches.append(b);
    });
    const undo = el('mk-undo', ICON_UNDO, 'button') as HTMLButtonElement;
    undo.type = 'button';
    undo.setAttribute('aria-label', 'Undo last stroke');
    undo.disabled = true;
    undo.hidden = true;
    const pen = el('mk-pen', ICON_PEN, 'button') as HTMLButtonElement;
    pen.type = 'button';
    pen.setAttribute('aria-label', 'Markup');
    pen.setAttribute('aria-pressed', 'false');
    tools.append(swatches, undo, pen);
    bar.append(tools);

    const cv = el('mk-cv', '', 'canvas') as HTMLCanvasElement;
    hide(cv);
    body.append(cv);
    const cx = cv.getContext('2d')!;
    type Stroke = { c: string; p: [number, number][] };
    const strokes: Stroke[] = [];
    let colour = COLOURS[0][1];
    let w = 1, h = 1;
    const path = (st: Stroke) => {
      const p = st.p.map(([x, y]) => [x * w, y * h]);
      cx.strokeStyle = st.c;
      cx.fillStyle = st.c;
      cx.lineWidth = 3;
      cx.lineCap = 'round';
      cx.lineJoin = 'round';
      if (p.length === 1) { cx.beginPath(); cx.arc(p[0][0], p[0][1], 1.5, 0, Math.PI * 2); cx.fill(); return; }
      // smooth: quadratic curves through the midpoints of the samples
      cx.beginPath();
      cx.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length - 1; i++) cx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
      cx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
      cx.stroke();
    };
    const redraw = () => { cx.clearRect(0, 0, cv.width, cv.height); strokes.forEach(path); };
    const fit = () => {
      const r = cv.getBoundingClientRect();
      if (!r.width) return;
      const d = Math.min(devicePixelRatio || 1, 3);
      w = r.width; h = r.height;
      cv.width = Math.round(w * d); cv.height = Math.round(h * d);
      cx.setTransform(d, 0, 0, d, 0, 0);
      redraw();
    };
    new ResizeObserver(fit).observe(cv);
    const sync = () => { undo.disabled = !strokes.length; };

    let cur: Stroke | null = null;
    const pt = (e: PointerEvent): [number, number] => { const r = cv.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)]; };
    cv.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      cv.setPointerCapture(e.pointerId);
      cur = { c: colour, p: [pt(e)] };
      strokes.push(cur);
      redraw();
      sync();
    });
    cv.addEventListener('pointermove', (e) => {
      if (!cur) return;
      // coalesced samples keep a fast stroke round instead of angular
      (e.getCoalescedEvents?.() ?? [e]).forEach((m) => cur!.p.push(pt(m)));
      redraw();
    });
    const end = () => { cur = null; };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);

    const setOn = (on: boolean) => {
      pen.setAttribute('aria-pressed', String(on));
      win.dataset.mk = on ? 'on' : 'off';
      swatches.hidden = undo.hidden = !on;
      cur = null;
    };
    pen.addEventListener('click', () => setOn(pen.getAttribute('aria-pressed') !== 'true'));
    undo.addEventListener('click', () => { strokes.pop(); redraw(); sync(); });
    swatches.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-c]');
      if (!b) return;
      colour = b.dataset.c!;
      swatches.querySelectorAll('[role=radio]').forEach((n) => n.setAttribute('aria-checked', String(n === b)));
    });
    // Escape finishes marking up, Cmd or Ctrl Z undoes (only while it is on)
    window.addEventListener('keydown', (e) => {
      if (pen.getAttribute('aria-pressed') !== 'true') return;
      if (e.key === 'Escape') { setOn(false); pen.focus({ preventScroll: true }); }
      else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && strokes.length) { e.preventDefault(); strokes.pop(); redraw(); sync(); }
    });
  };

  const fx = (el: HTMLElement) => el.querySelector<HTMLElement>('.stk-fx');
  const play = (el: HTMLElement | null, cls: string) => {
    if (!el || reduced.matches) return;
    el.classList.remove('is-squish', 'is-drop', 'is-hop');
    void el.offsetWidth;
    el.classList.add(cls);
    el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
  };

  // ---- dragging. a mouse grabs at once; a finger has to hold for 220ms without moving 8px, so a swipe over a sticker still scrolls the page
  const grab = (el: HTMLElement, id: number, sx: number, sy: number, touch: boolean) => {
    el.setPointerCapture(id);
    const ox = parseFloat(el.style.getPropertyValue('--dx')) || 0;
    const oy = parseFloat(el.style.getPropertyValue('--dy')) || 0;
    // the one layout read per grab: how far it may travel inside the slot it sits in (a little spill off the edge, never lost)
    const pr = (el.parentElement as HTMLElement).getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const slack = el.closest('.fp-call-stage, .fp-cmp-stage') ? 0 : 28;
    const minX = Math.min(ox, ox + pr.left - r.left - slack), maxX = Math.max(ox, ox + pr.right - r.right + slack);
    const minY = Math.min(oy, oy + pr.top - r.top - slack), maxY = Math.max(oy, oy + pr.bottom - r.bottom + slack);
    const t0 = performance.now();
    let nx = ox, ny = oy, lastX = ox, tilt = 0, moved = 0, raf = 0;
    el.style.setProperty('--z', String(++top));
    el.classList.add('is-drag');
    // once held, the page must not scroll under the finger: touch-action can't change mid-gesture, so cancel this gesture's touchmoves
    const stop = (t: Event) => t.preventDefault();
    if (touch) el.addEventListener('touchmove', stop, { passive: false });

    const frame = () => {
      raf = 0;
      el.style.setProperty('--dx', nx + 'px');
      el.style.setProperty('--dy', ny + 'px');
      if (!reduced.matches) {
        tilt = clamp(tilt * 0.6 + (nx - lastX) * 0.9, -9, 9);
        el.style.setProperty('--tilt', tilt + 'deg');
      }
      lastX = nx;
    };
    const move = (m: PointerEvent) => {
      moved = Math.max(moved, Math.hypot(m.clientX - sx, m.clientY - sy));
      nx = clamp(ox + m.clientX - sx, minX, maxX);
      ny = clamp(oy + m.clientY - sy, minY, maxY);
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('touchmove', stop);
      if (raf) cancelAnimationFrame(raf);
      frame();
      el.classList.remove('is-drag');
      el.style.setProperty('--tilt', '0deg');
      const tap = moved < 5 && performance.now() - t0 < 400;
      play(fx(el), tap ? 'is-squish' : 'is-drop');
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };
  const down = (e: PointerEvent) => {
    const el = (e.target as Element).closest<HTMLElement>('.stk');
    if (!el || !root.contains(el) || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const { pointerId: id, clientX: sx, clientY: sy } = e;
    if (e.pointerType === 'mouse') { e.preventDefault(); grab(el, id, sx, sy, false); return; }
    const off = () => {
      clearTimeout(timer);
      el.removeEventListener('pointermove', mv);
      el.removeEventListener('pointerup', tap);
      el.removeEventListener('pointercancel', off);
    };
    const mv = (m: PointerEvent) => { if (Math.hypot(m.clientX - sx, m.clientY - sy) > 8) off(); };
    const tap = () => { off(); play(fx(el), 'is-squish'); };
    const timer = window.setTimeout(() => { off(); grab(el, id, sx, sy, true); }, 220);
    el.addEventListener('pointermove', mv);
    el.addEventListener('pointerup', tap);
    el.addEventListener('pointercancel', off);
  };

  // space on the demo: a few of the desk's stickers hop
  const hop = () => {
    if (reduced.matches) return;
    root.querySelectorAll<HTMLElement>('.fp-deco[data-at^="stage"] .stk').forEach((s, i) => {
      if (i % 2) return;
      const f = fx(s);
      if (f) { f.style.setProperty('--hd', i * 35 + 'ms'); play(f, 'is-hop'); }
    });
  };

  // the hero's stickers sit on the title's own lines: measure the h1 (right edge, top, height) and how much room is left beside it
  const heroEl = root.querySelector<HTMLElement>('.fp-hero');
  const measureHero = () => {
    const h1 = heroEl?.querySelector<HTMLElement>('h1');
    if (!heroEl || !h1) return;
    const hr = heroEl.getBoundingClientRect(), r = h1.getBoundingClientRect();
    const pr = heroEl.querySelector('.fp-pitch')?.getBoundingClientRect();
    const side = pr && pr.top < r.bottom - 4;
    const room = (side && pr ? pr.left : hr.right) - r.right;
    heroEl.style.setProperty('--h1r', Math.round(r.right - hr.left) + 'px');
    heroEl.style.setProperty('--h1t', Math.round(r.top - hr.top) + 'px');
    heroEl.style.setProperty('--h1h', Math.round(r.height) + 'px');
    heroEl.dataset.room = room >= 150 ? 'wide' : room >= 76 ? 'narrow' : 'none';
  };

  const start = () => {
    if (ac) return;
    build();
    if (heroEl) {
      hro = new ResizeObserver(measureHero);
      hro.observe(heroEl);
      heroEl.querySelector('h1') && hro.observe(heroEl.querySelector('h1') as Element);
      document.fonts?.ready.then(measureHero);
      measureHero();
    }
    ac = new AbortController();
    root.addEventListener('pointerdown', down, { signal: ac.signal });
    tick();
    front();
    clock = window.setInterval(tick, 30000);
    const stage = root.querySelector<HTMLElement>('.fp-stage');
    if (stage) {
      mo = new MutationObserver(() => { front(); if (stage.hasAttribute('data-open')) hop(); });
      mo.observe(stage, { attributes: true, attributeFilter: ['data-open'] });
    }
  };
  const stop = () => {
    ac?.abort();
    ac = null;
    mo?.disconnect();
    mo = null;
    hro?.disconnect();
    hro = null;
    clearInterval(clock);
    // off this take the monitor is simply on again
    if (box) delete box.dataset.crt;
    desk?.removeAttribute('inert');
    keys?.removeAttribute('inert');
    if (power) power.setAttribute('aria-pressed', 'true');
  };
  const sync = () => (root.dataset.take === '2' ? start() : stop());
  root.addEventListener('fp:take', sync);
  sync();
}
