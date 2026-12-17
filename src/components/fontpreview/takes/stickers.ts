// take 2: sticker desk. the stickers (.stk) can be picked up and moved; a tap squishes one; pressing space on the demo makes a few hop.
// mount() runs once on load for every take: it stays idle unless root.dataset.take === '2' and follows the dev bar's 'fp:take' event.
// motion is transform and opacity only; one rAF-throttled pointer read; reduced motion keeps dragging but drops every spring.
export function mount(root: HTMLElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  let ac: AbortController | null = null;
  let mo: MutationObserver | null = null;
  let top = 20;
  let built = false;

  // pieces marked data-pin live in the nth small-calls board, so they ride along with it
  const build = () => {
    if (built) return;
    built = true;
    buildCrt();
    buildPaint();
    const boards = root.querySelectorAll<HTMLElement>('.fp-call-stage');
    root.querySelectorAll<HTMLElement>('.stk[data-pin]').forEach((s) => boards[Number(s.dataset.pin)]?.append(s));
    // a pair of eyes over the top edge of three format tiles
    const tiles = root.querySelectorAll<HTMLElement>('.fp-fmt-row li');
    [0, 3, 5].forEach((n, k) => {
      const li = tiles[n];
      if (!li) return;
      const e = document.createElement('span');
      e.className = 'stk-eyes';
      e.setAttribute('aria-hidden', 'true');
      e.innerHTML = '<i style="--bd:' + k * 1.7 + 's"><b></b></i><i style="--bd:' + (k * 1.7 + 0.08) + 's"><b></b></i>';
      li.append(e);
    });
  };

  const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  const el = (cls: string, html = '', tag = 'div') => {
    const e = document.createElement(tag);
    e.className = cls;
    if (html) e.innerHTML = html;
    return e;
  };

  // ---- the monitor: the demo lives in a CRT's screen; the chin has real controls (power, two knobs, a space button)
  const box = root.querySelector<HTMLElement>('.fp-box');
  const desk = root.querySelector<HTMLElement>('.fp-desk');
  const keys = root.querySelector<HTMLElement>('.fp-keys');
  let power: HTMLButtonElement | null = null;
  let spaceBtn: HTMLButtonElement | null = null;
  const setPower = (on: boolean) => {
    if (!box || !desk || !power) return;
    box.dataset.crt = on ? 'on' : 'off';
    power.setAttribute('aria-pressed', String(on));
    desk.toggleAttribute('inert', !on);
    keys?.toggleAttribute('inert', !on);
    if (spaceBtn) spaceBtn.disabled = !on;
    if (!on && desk.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
  };
  const knob = (label: string, v0: number, apply: (v: number) => void) => {
    const k = el('crt-knob', '<i></i>');
    k.tabIndex = 0;
    k.setAttribute('role', 'slider');
    k.setAttribute('aria-label', label);
    k.setAttribute('aria-valuemin', '0');
    k.setAttribute('aria-valuemax', '100');
    let v = v0;
    const set = (n: number) => {
      v = clamp(Math.round(n), 0, 100);
      k.setAttribute('aria-valuenow', String(v));
      k.style.setProperty('--a', (v / 100) * 270 - 135 + 'deg');
      apply(v);
    };
    set(v0);
    k.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 8 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -8 : 0;
      if (e.key === 'Home') set(0); else if (e.key === 'End') set(100); else if (d) set(v + d); else return;
      e.preventDefault();
    });
    k.addEventListener('pointerdown', (e) => {
      k.setPointerCapture(e.pointerId);
      const y0 = e.clientY, x0 = e.clientX, a = v;
      const mv = (m: PointerEvent) => set(a + (y0 - m.clientY) * 0.8 + (m.clientX - x0) * 0.4);
      const up = () => { k.removeEventListener('pointermove', mv); k.removeEventListener('pointerup', up); k.removeEventListener('pointercancel', up); };
      k.addEventListener('pointermove', mv);
      k.addEventListener('pointerup', up);
      k.addEventListener('pointercancel', up);
    });
    return k;
  };
  const buildCrt = () => {
    if (!box || !desk) return;
    // the two windows move into one screen layer so the whole picture can collapse like a tube
    const screen = el('crt-screen');
    desk.querySelectorAll(':scope > .fp-win').forEach((w) => screen.append(w));
    const glass = el('crt-glass');
    glass.setAttribute('aria-hidden', 'true');
    desk.prepend(glass, screen);
    const line = el('crt-line');
    const vig = el('crt-vig'), dim = el('crt-dim'), glare = el('crt-glare');
    [vig, dim, glare, line].forEach((n) => n.setAttribute('aria-hidden', 'true'));
    desk.append(vig, dim, glare, line);

    const chin = el('crt-chin');
    chin.setAttribute('role', 'group');
    chin.setAttribute('aria-label', 'Monitor controls');
    chin.append(el('crt-slot'), el('crt-grille', '<i></i><i></i><i></i><i></i><i></i><i></i>'));
    chin.append(el('crt-gap'));
    const br = knob('Brightness', 88, (v) => desk.style.setProperty('--dim', String(((100 - v) / 100) * 0.55)));
    const ct = knob('Contrast', 55, (v) => { desk.style.setProperty('--gl', String(v / 100)); desk.style.setProperty('--vg', String(0.45 + v / 180)); });
    spaceBtn = el('crt-btn crt-space', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10v5h14v-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>', 'button') as HTMLButtonElement;
    spaceBtn.type = 'button';
    spaceBtn.setAttribute('aria-label', 'Space: preview the selected file');
    spaceBtn.addEventListener('click', () => root.querySelector<HTMLElement>('.fp-key.is-space')?.click());
    power = el('crt-btn crt-power', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v8M7.2 7.6a7 7 0 1 0 9.6 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>', 'button') as HTMLButtonElement;
    power.type = 'button';
    power.setAttribute('aria-label', 'Power');
    power.setAttribute('aria-pressed', 'true');
    power.addEventListener('click', () => setPower(box.dataset.crt === 'off'));
    const led = el('crt-led');
    led.setAttribute('aria-hidden', 'true');
    chin.append(br, ct, spaceBtn, led, power);
    desk.after(chin);
  };

  // ---- paint: the before/after window dressed as an old paint program, with a pixel scribble pad on the board
  const SW = ['#1f1d1b', '#ffffff', '#e8412f', '#ff9a5c', '#ffd04a', '#1f8a3a', '#2a5bd7', '#f7a8c4', '#7a7a7a', '#c8c8cc', '#a02a1f', '#c46a2c', '#c9a02a', '#14602a', '#1a3a99', '#c27590'];
  const TOOLS = [
    '<path d="M3 3h10v10H3z" stroke-dasharray="2 2"/>', '<path d="M3 11l5-6 5 5-3 3H5z"/>', '<path d="M4 9l4-5 4 5-4 4zM13 11v2"/>', '<path d="M4 12l6-6 2 2-6 6H4zM10 4l2 2"/>',
    '<path d="M3 13l8-8 2 2-8 8H3z"/>', '<path d="M3 13c0-3 3-3 3-1s2 1 7-8"/>', '<path d="M4 5h.1M7 3h.1M9 6h.1M6 8h.1M10 9h.1M4 11h.1M8 12h.1"/>', '<path d="M4 4h8M8 4v9"/>',
    '<path d="M3 13L13 3"/>', '<path d="M3 12C5 3 10 13 13 4"/>', '<path d="M3 5h10v7H3z"/>', '<ellipse cx="8" cy="8" rx="5" ry="3.6"/>',
  ];
  const buildPaint = () => {
    const win = root.querySelector<HTMLElement>('.fp-cmp-win');
    const stage = root.querySelector<HTMLElement>('.fp-cmp-stage');
    const body = win?.querySelector<HTMLElement>('.fp-cmp-body');
    const bar = win?.querySelector<HTMLElement>('.fp-bar');
    if (!win || !stage || !body || !bar) return;
    bar.after(el('pt-menu', '<span>File</span><span>Edit</span><span>View</span><span>Image</span><span>Colors</span><span>Help</span>'));
    const row = el('pt-row');
    body.before(row);
    row.append(el('pt-tools', TOOLS.map((d) => `<span><svg viewBox="0 0 16 16" fill="none" stroke="#1f1d1b" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg></span>`).join('')), body);
    const sw = el('pt-sw', '<span class="pt-cur"><i></i><i></i></span><span class="pt-grid">' + SW.map((c, i) => `<i data-c="${c}" style="background:${c}"${i === 0 ? ' class="on"' : ''}></i>`).join('') + '</span>');
    win.append(sw);
    const pad = el('pt-pad', '<canvas width="32" height="18"></canvas><span class="pt-hint">Scribble here</span>');
    stage.append(pad);
    [sw, pad].forEach((n) => n.setAttribute('aria-hidden', 'true'));
    const cv = pad.querySelector('canvas')!;
    const cx = cv.getContext('2d')!;
    let colour = SW[0];
    const cur = sw.querySelector<HTMLElement>('.pt-cur i')!;
    cur.style.background = colour;
    sw.addEventListener('pointerdown', (e) => {
      const c = (e.target as HTMLElement).closest<HTMLElement>('[data-c]');
      if (!c) return;
      colour = c.dataset.c!;
      cur.style.background = colour;
      sw.querySelectorAll('.on').forEach((n) => n.classList.remove('on'));
      c.classList.add('on');
    });
    // a square brush, one canvas pixel per cell; strokes are joined so a fast drag has no gaps
    let drawing = false, px = 0, py = 0, rect: DOMRect, moved = false, lastTap = 0;
    const cell = (e: PointerEvent) => [clamp(Math.floor(((e.clientX - rect.left) / rect.width) * cv.width), 0, cv.width - 1), clamp(Math.floor(((e.clientY - rect.top) / rect.height) * cv.height), 0, cv.height - 1)];
    const dot = (x0: number, y0: number, x1: number, y1: number) => {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      cx.fillStyle = colour;
      for (let i = 0; i <= n; i++) cx.fillRect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), 1, 1);
    };
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch {}
      rect = cv.getBoundingClientRect();
      [px, py] = cell(e);
      drawing = true; moved = false;
      pad.classList.add('is-used');
      dot(px, py, px, py);
    });
    cv.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      const [x, y] = cell(e);
      if (x !== px || y !== py) moved = true;
      dot(px, py, x, y);
      px = x; py = y;
    });
    const end = () => {
      if (!drawing) return;
      drawing = false;
      const t = performance.now();
      if (!moved && t - lastTap < 350) { cx.clearRect(0, 0, cv.width, cv.height); lastTap = 0; } else lastTap = moved ? 0 : t;
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('dblclick', () => cx.clearRect(0, 0, cv.width, cv.height));
  };
  const fx = (el: HTMLElement) => el.querySelector<HTMLElement>('.stk-fx');
  const play = (el: HTMLElement | null, cls: string) => {
    if (!el || reduced.matches) return;
    el.classList.remove('is-squish', 'is-drop', 'is-hop');
    void el.offsetWidth;
    el.classList.add(cls);
    el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
  };

  const down = (e: PointerEvent) => {
    const el = (e.target as Element).closest<HTMLElement>('.stk');
    if (!el || !root.contains(el) || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    const ox = parseFloat(el.style.getPropertyValue('--dx')) || 0;
    const oy = parseFloat(el.style.getPropertyValue('--dy')) || 0;
    // the one layout read per grab: how far it may travel inside the slot it sits in (a little spill off the edge, never lost)
    const pr = (el.parentElement as HTMLElement).getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const slack = el.closest('.fp-call-stage, .fp-cmp-stage') ? 0 : 28;
    const minX = Math.min(ox, ox + pr.left - r.left - slack), maxX = Math.max(ox, ox + pr.right - r.right + slack);
    const minY = Math.min(oy, oy + pr.top - r.top - slack), maxY = Math.max(oy, oy + pr.bottom - r.bottom + slack);
    const sx = e.clientX, sy = e.clientY, t0 = performance.now();
    let nx = ox, ny = oy, lastX = ox, tilt = 0, moved = 0, raf = 0;
    el.style.setProperty('--z', String(++top));
    el.classList.add('is-drag');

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

  // the eyes follow the pointer: one number pair for the whole page, set once a frame
  let gx = 0, gy = 0, graf = 0;
  const gaze = (e: PointerEvent) => {
    gx = (e.clientX / innerWidth) * 2 - 1;
    gy = (e.clientY / innerHeight) * 2 - 1;
    if (!graf) graf = requestAnimationFrame(() => {
      graf = 0;
      root.style.setProperty('--gx', gx.toFixed(2));
      root.style.setProperty('--gy', gy.toFixed(2));
    });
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

  const start = () => {
    if (ac) return;
    build();
    ac = new AbortController();
    const o = { signal: ac.signal };
    root.addEventListener('pointerdown', down, o);
    if (hover.matches) window.addEventListener('pointermove', gaze, { passive: true, signal: ac.signal });
    const stage = root.querySelector<HTMLElement>('.fp-stage');
    if (stage) {
      mo = new MutationObserver(() => { if (stage.hasAttribute('data-open')) hop(); });
      mo.observe(stage, { attributes: true, attributeFilter: ['data-open'] });
    }
  };
  const stop = () => {
    ac?.abort();
    ac = null;
    mo?.disconnect();
    mo = null;
    // off this take the monitor is simply on again
    if (box) delete box.dataset.crt;
    desk?.removeAttribute('inert');
    keys?.removeAttribute('inert');
    if (power) power.setAttribute('aria-pressed', 'true');
    if (spaceBtn) spaceBtn.disabled = false;
  };
  const sync = () => (root.dataset.take === '2' ? start() : stop());
  root.addEventListener('fp:take', sync);
  sync();
}
