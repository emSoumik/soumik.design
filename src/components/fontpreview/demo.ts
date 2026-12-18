// the hero: a finder window with a folder of fonts, quick look, and a row of keys under them. the keys are the remote:
// click them, or press the real ones and watch them go down. space opens and closes the preview, ↑ ↓ move between
// files (the preview follows), return or a double click opens a folder, esc closes.
// the real keys are taken only when the demo is yours: focus is in the window or on its keys, or the mouse is over them.
// anywhere else space and the arrows scroll the page the way they always do (the arrows and esc act once the preview is open).
// left alone it plays itself by pressing its own keys; any touch stops it, and it picks up again after a quiet spell
// (and whenever the demo scrolls back into view). it never runs while the pointer is over it, and under reduced motion never.
import { FONTS, DOWNLOADS, type Font } from './fonts';
import { specimen, face as setFace, regular, esc } from './specimen';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const IDLE = 8000;
const narrow = matchMedia('(max-width: 700px)');

const ICON = {
  folder: '<svg viewBox="0 0 20 16"><path d="M1 3.2C1 2 2 1 3.2 1h4.3c.6 0 1.1.3 1.5.7L10 3h6.8C18 3 19 4 19 5.2v8.6c0 1.2-1 2.2-2.2 2.2H3.2C2 16 1 15 1 13.8z" fill="#5ab0f7"/><path d="M1 5.6C1 4.7 1.7 4 2.6 4h14.8c.9 0 1.6.7 1.6 1.6v8.2c0 1.2-1 2.2-2.2 2.2H3.2C2 16 1 15 1 13.8z" fill="#84c6fb"/></svg>',
  font: '<svg viewBox="0 0 16 20"><path d="M1.5 1.5h9l4 4v13h-13z" fill="#fff" stroke="#c8c8cc"/><path d="M10.5 1.5v4h4" fill="#ececef" stroke="#c8c8cc"/><text x="8" y="15.5" text-anchor="middle" font-size="7" font-family="Georgia, serif" fill="#3a3a3c">Aa</text></svg>',
  pdf: '<svg viewBox="0 0 16 20"><path d="M1.5 1.5h9l4 4v13h-13z" fill="#fff" stroke="#c8c8cc"/><rect x="3" y="12" width="10" height="4.5" rx="1" fill="#e5483d"/></svg>',
  img: '<svg viewBox="0 0 16 20"><path d="M1.5 1.5h9l4 4v13h-13z" fill="#fff" stroke="#c8c8cc"/><path d="M3.5 16l3-4 2 2.5 1.5-1.5 2.5 3z" fill="#34a37b"/><circle cx="10.5" cy="9" r="1.3" fill="#f2b33d"/></svg>',
  mov: '<svg viewBox="0 0 16 20"><path d="M1.5 1.5h9l4 4v13h-13z" fill="#fff" stroke="#c8c8cc"/><rect x="3.5" y="10" width="9" height="6.5" rx="1" fill="#3a3a3c"/><path d="M7 11.8v2.9l2.4-1.45z" fill="#fff"/></svg>',
};

type Row = { name: string; kind: string; folder?: boolean; icon?: keyof typeof ICON; font?: Font };
type State = { dir: 'Downloads' | 'Fonts'; sel: number; ql: boolean; dark: boolean };
type Key = 'esc' | 'up' | 'space' | 'down';

// the hint says the one next move, with the key drawn in
const K = (k: string) => `<kbd>${k}</kbd>`;
const HINT = {
  pick: `Pick a font, then press ${K('space')}`,
  space: `Press ${K('space')} to see the whole font`,
  open: `${K('↑')} ${K('↓')} next font, ${K('esc')} to close`,
  // phones: a swipe down on the preview's bar closes it too
  openTouch: `${K('↑')} ${K('↓')} next font, swipe down to close`,
  // on a phone the hint sits under the keys: a tap selects, the space key (or a second tap) opens
  tap: `Tap a file, then press ${K('space')}`,
  folder: `Open the Fonts folder`,
  file: `Press ${K('space')} to look inside`,
};

// a soft key tick on the presses you make, never on the ones the demo makes. the sound module loads on first touch
let tick: (() => void) | undefined;
const warmSound = () => { if (!tick) import('../../../js/feel.js').then((m) => { tick = () => m.feel.tap(); }).catch(() => {}); };

export function demo(root: HTMLElement) {
  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const desk = $('[data-desk]');
  const list = $('[data-list]');
  const ql = $('[data-ql]');
  const qlName = $('[data-ql-name]');
  const qlBody = $('[data-ql-body]');
  const hint = $('[data-hint]');
  const say = $('[data-say]');
  const keys = Object.fromEntries([...root.querySelectorAll<HTMLButtonElement>('[data-key]')].map((k) => [k.dataset.key!, k])) as Record<Key, HTMLButtonElement>;

  let s: State = { dir: 'Fonts', sel: 0, ql: false, dark: false };
  const faces: Record<string, number> = {};
  let shown = '';
  let run = 0;
  let driving = false;
  let inView = false;
  let hovering = false;
  let idle = 0;
  // what last touched the list: a finger selects on the first tap and opens on the second
  let lastPt = 'mouse';

  const rows = (): Row[] => (s.dir === 'Downloads' ? DOWNLOADS : FONTS.map((f) => ({ name: f.file, kind: f.kind, font: f })));
  const rowEl = (i: number) => list.children[i] as HTMLElement | undefined;

  // ---- drawing
  const drawList = () => {
    list.innerHTML = rows().map((r, i) => `<li role="option" id="fp-r${i}" data-i="${i}" aria-selected="false"><span class="fp-ic">${ICON[r.folder ? 'folder' : r.font ? 'font' : r.icon ?? 'pdf']}</span><span class="fp-nm">${esc(r.name)}</span><span class="fp-kd">${esc(r.kind)}</span></li>`).join('');
    root.querySelectorAll('[data-dir]').forEach((el) => (el.textContent = s.dir));
    root.querySelectorAll<HTMLElement>('[data-side]').forEach((el) => {
      const on = el.dataset.side === s.dir;
      el.toggleAttribute('data-on', on);
      if (on) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
    });
    $('[data-back]').toggleAttribute('disabled', s.dir === 'Downloads');
  };
  const drawPreview = () => {
    const r = rows()[s.sel];
    if (!r) return;
    qlName.textContent = r.name;
    const key = s.dir + s.sel;
    if (key !== shown) {
      shown = key;
      if (r.font) {
        qlBody.innerHTML = specimen(r.font);
        qlBody.scrollTop = 0;
      } else {
        qlBody.innerHTML = `<div class="fq-plain"><span class="fp-ic">${ICON[r.folder ? 'folder' : r.icon ?? 'pdf']}</span><p>${esc(r.name)}</p><small>${esc(r.kind)}</small></div>`;
        qlBody.removeAttribute('style');
      }
    }
    if (r.font) setFace(qlBody, r.font, (faces[r.font.family] ??= regular(r.font)), s.dark);
  };
  let lastHint = '';
  const sayHint = () => {
    const r = rows()[s.sel];
    const t = s.ql ? (narrow.matches ? HINT.openTouch : HINT.open) : s.dir === 'Downloads' ? (r?.folder ? HINT.folder : r ? HINT.file : HINT.folder) : narrow.matches ? HINT.tap : s.sel < 0 ? HINT.pick : HINT.space;
    if (t === lastHint) return;
    lastHint = t;
    // the old words dip out and the new ones come up, one beat
    if (reduced) { hint.innerHTML = t; return; }
    hint.classList.add('out');
    setTimeout(() => { hint.innerHTML = t; hint.classList.remove('out'); }, 110);
  };
  narrow.addEventListener('change', () => { lastHint = ''; sayHint(); });
  const set = (next: Partial<State>) => {
    const dirChanged = next.dir && next.dir !== s.dir;
    s = { ...s, ...next };
    if (dirChanged) { drawList(); shown = ''; }
    [...list.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === s.sel)));
    list.setAttribute('aria-activedescendant', s.sel >= 0 ? `fp-r${s.sel}` : '');
    // keep the selection in view inside the list only; scrollIntoView would drag the page along
    const li = rowEl(s.sel), box = list.parentElement!;
    if (li) {
      const a = li.getBoundingClientRect(), b = box.getBoundingClientRect();
      if (a.top < b.top) box.scrollTop -= b.top - a.top + 4;
      else if (a.bottom > b.bottom) box.scrollTop += a.bottom - b.bottom + 4;
    }
    if (s.ql && s.sel < 0) s.ql = false;
    if (!s.ql) ql.removeAttribute('data-engaged');
    if (s.ql) {
      // the window grows out of the file it shows
      const row = rowEl(s.sel);
      if (row && !ql.classList.contains('open')) {
        const d = ql.getBoundingClientRect(), r = row.getBoundingClientRect();
        // the screen may be scaled (take 2's monitor): turn on-screen distances back into the window's own pixels
        const k = ql.offsetWidth ? d.width / ql.offsetWidth / (Number(getComputedStyle(ql).scale) || 1) : 1;
        ql.style.transformOrigin = `${(r.left + 40 - d.left) / k}px ${(r.top + r.height / 2 - d.top) / k}px`;
      }
      drawPreview();
    }
    ql.classList.toggle('open', s.ql);
    ql.setAttribute('aria-hidden', String(!s.ql));
    ql.toggleAttribute('inert', !s.ql);
    ql.dataset.look = s.dark ? 'dark' : 'light';
    root.toggleAttribute('data-open', s.ql);
    // the wallpaper behind the windows wears the selected font's colour and face (css keys off data-font)
    const picked = rows()[s.sel]?.font;
    if (picked) root.dataset.font = String(FONTS.indexOf(picked));
    keys.esc?.setAttribute('aria-disabled', String(!s.ql));
    sayHint();
  };

  // ---- what you can do. mine: the visitor did it (a sound, and the show stops)
  const press = (k: Key, mine = false) => {
    const b = keys[k];
    if (b) { b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 180); }
    if (mine) { tick?.(); if (k === 'space' || k === 'esc') { try { navigator.vibrate?.(8); } catch {} } }
  };
  const space = (mine = false) => {
    press('space', mine);
    if (s.sel < 0) set({ sel: 0 });
    else set({ ql: !s.ql });
    if (mine) tell();
  };
  const tell = () => { const r = rows()[s.sel]; if (r) say.textContent = `${r.name}, ${r.kind}${s.ql ? ', previewing' : ''}`; };
  const step = (d: number, mine = false) => {
    press(d > 0 ? 'down' : 'up', mine);
    const n = rows().length;
    set({ sel: s.sel < 0 ? 0 : Math.max(0, Math.min(n - 1, s.sel + d)) });
    if (mine) tell();
  };
  const close = (mine = false) => { press('esc', mine); set({ ql: false }); };
  const open = (i = s.sel) => { const r = rows()[i]; if (r?.folder) set({ dir: 'Fonts', sel: 0, ql: false }); else if (r) set({ sel: i, ql: true }); };
  const back = () => set({ dir: 'Downloads', sel: 0, ql: false });
  const theme = () => set({ dark: !s.dark });

  // a touch stops the show; after a quiet spell it starts again
  const takeOver = () => {
    warmSound();
    hint.setAttribute('aria-live', 'polite');
    driving = true;
    run++;
    clearTimeout(idle);
    if (!reduced) idle = window.setTimeout(resume, IDLE);
  };
  const resume = () => {
    if (hovering || !inView || document.hidden) { idle = window.setTimeout(resume, 2000); return; }
    driving = false;
    play();
  };
  const keep = () => desk.focus({ preventScroll: true });

  // the preview scrolls under your finger only after you press it; until then the wheel goes to the page
  ql.addEventListener('pointerdown', () => ql.setAttribute('data-engaged', ''));
  const deck = root.querySelector<HTMLElement>('.fp-deck');
  [desk, deck].forEach((el) => {
    el?.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovering = true; if (!driving) run++; } });
    el?.addEventListener('pointerleave', () => { hovering = false; if (driving) { clearTimeout(idle); idle = window.setTimeout(resume, IDLE); } else if (inView) play(); });
  });
  // a press moves focus here so the keys work, but no ring should show for a mouse; the next key press brings it back
  desk.addEventListener('keydown', () => desk.removeAttribute('data-ptr'));
  desk.addEventListener('pointerdown', (e) => {
    desk.setAttribute('data-ptr', '');
    takeOver();
    if (!(e.target as HTMLElement).closest('select, button')) keep();
  });
  list.addEventListener('pointerdown', (e) => { lastPt = e.pointerType; });
  list.addEventListener('click', (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>('li');
    if (!li) return set({ sel: -1, ql: false });
    const i = Number(li.dataset.i);
    // a mouse selects, the way finder does. a finger selects on the first tap and opens on the second (a folder opens at once)
    if (lastPt !== 'mouse') { if (rows()[i].folder) open(i); else if (i === s.sel) { set({ ql: true }); tell(); } else { set({ sel: i }); tell(); } return; }
    set({ sel: i });
  });

  // phones: a swipe down on the preview's bar pulls it away. it follows the finger, and past 80px (or a flick) it closes;
  // otherwise it settles back. nothing is captured until the finger has moved, so the × still taps. reduced motion: no drag, the swipe just closes
  const qlBar = $('.fp-qlbar');
  let sy = 0, dy = 0, t0 = 0, pid = -1, dragging = false;
  const settle = () => { ql.style.removeProperty('translate'); ql.style.removeProperty('transition'); };
  qlBar.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || !s.ql || !narrow.matches) return;
    sy = e.clientY; dy = 0; t0 = performance.now(); pid = e.pointerId; dragging = false;
  });
  qlBar.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid) return;
    const d = e.clientY - sy;
    if (!dragging) {
      if (d < 6) return;
      dragging = true; takeOver();
      try { qlBar.setPointerCapture(pid); } catch {}
      if (!reduced) ql.style.transition = 'none';
    }
    dy = Math.max(0, d);
    if (!reduced) ql.style.translate = `0 ${dy}px`;
  });
  const release = (e: PointerEvent) => {
    if (e.pointerId !== pid) return;
    pid = -1;
    if (!dragging) return;
    dragging = false;
    const fast = dy / Math.max(1, performance.now() - t0) > .6;
    if (e.type !== 'pointercancel' && (dy > 80 || fast)) {
      if (!reduced) { ql.style.transition = 'translate .18s cubic-bezier(.23, 1, .32, 1), opacity .18s cubic-bezier(.23, 1, .32, 1), scale .3s cubic-bezier(.23, 1, .32, 1), visibility 0s .3s'; ql.style.translate = `0 ${Math.max(dy, 0) + 60}px`; }
      set({ ql: false }); keep();
      setTimeout(settle, 340);
    } else if (reduced) settle();
    else { ql.style.transition = 'translate .22s cubic-bezier(.23, 1, .32, 1)'; ql.style.translate = '0 0'; setTimeout(settle, 240); }
  };
  qlBar.addEventListener('pointerup', release);
  qlBar.addEventListener('pointercancel', release);
  list.addEventListener('dblclick', (e) => { const li = (e.target as HTMLElement).closest<HTMLElement>('li'); if (li) open(Number(li.dataset.i)); });
  $('[data-back]').addEventListener('click', () => { back(); keep(); });
  root.querySelectorAll<HTMLElement>('[data-side]').forEach((el) => el.addEventListener('click', () => {
    if (el.dataset.side === 'Downloads') back(); else set({ dir: 'Fonts', sel: 0, ql: false });
    keep();
  }));
  $('[data-ql-close]').addEventListener('click', () => { set({ ql: false }); keep(); });
  qlBody.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('[data-dark]')) { takeOver(); theme(); } });
  qlBody.addEventListener('change', (e) => {
    const sel = (e.target as HTMLElement).closest<HTMLSelectElement>('[data-face]');
    const f = rows()[s.sel]?.font;
    if (!sel || !f) return;
    faces[f.family] = Number(sel.value);
    setFace(qlBody, f, faces[f.family], s.dark);
  });

  // the on-screen keys
  keys.space.addEventListener('click', () => { takeOver(); space(true); });
  keys.up.addEventListener('click', () => { takeOver(); step(-1, true); });
  keys.down.addEventListener('click', () => { takeOver(); step(1, true); });
  keys.esc?.addEventListener('click', () => { takeOver(); close(true); });

  // the real keys. inside the window they always work; out on the page only as the header says
  const busy = (t: EventTarget | null) => t instanceof Element && !!t.closest('a, button, input, select, textarea, summary, [contenteditable], [role="tab"], dialog');
  addEventListener('keydown', (e) => {
    if (e.metaKey && !desk.contains(e.target as Node)) return;
    if (e.ctrlKey || e.altKey || e.defaultPrevented) return;
    const inside = desk.contains(e.target as Node);
    const onKey = e.target instanceof Element && !!e.target.closest('.fp-key') && e.key !== ' ' && e.key !== 'Enter';
    if (!inside && !onKey && (!hovering || busy(e.target))) return;
    if (inside && (e.target as HTMLElement).tagName === 'SELECT') return;
    if (inside && busy(e.target) && (e.key === ' ' || e.key === 'Enter')) return;
    const live = inside || onKey || s.ql;
    let done = true;
    if (e.key === ' ' && !e.shiftKey) space(true);
    else if (!live) done = false;
    else if (e.key === 'Escape') { if (s.ql) close(true); else done = false; }
    else if (e.key === 'ArrowDown' && e.metaKey) open();
    else if (e.key === 'ArrowUp' && e.metaKey) back();
    else if (e.key === 'ArrowDown') step(1, true);
    else if (e.key === 'ArrowUp') step(-1, true);
    else if (e.key === 'Enter') open();
    else if (e.key === 'Backspace' && inside) back();
    else done = false;
    if (done) { e.preventDefault(); takeOver(); }
  });

  // ---- the show: it presses its own keys, slowly, until you touch anything
  const wait = (ms: number, g: number) => new Promise<void>((res, rej) => setTimeout(() => (g === run ? res() : rej()), ms));
  const play = async () => {
    if (reduced || driving || hovering) return;
    const g = ++run;
    try {
      await wait(3200, g);
      // hold the first preview until its face is in, so the specimen never swaps in view
      await Promise.race([(window as any).__fpFonts?.load?.(), wait(1500, g)]);
      await Promise.race([document.fonts.load(`400 1em "${FONTS[0].family}"`).catch(() => {}), wait(1200, g)]);
      {
        set({ dir: 'Fonts', sel: 0, ql: false, dark: false });
        await wait(600, g);
        space();
        await wait(2400, g);
        const cs = qlBody.querySelector<HTMLElement>('[data-set]');
        if (cs) qlBody.scrollTo({ top: cs.offsetTop - 16, behavior: 'smooth' });
        await wait(2400, g);
        qlBody.scrollTo({ top: 0, behavior: 'smooth' });
        await wait(1000, g);
        theme();
        await wait(2000, g);
        for (let i = 1; i < FONTS.length; i++) { step(1); await wait(2200, g); }
        theme();
        await wait(1400, g);
        close();
        await wait(1200, g);
        set({ dir: 'Fonts', sel: 0, ql: false, dark: false });
        // a long breath, then round again
        await wait(14000, g);
        run++;
        play();
      }
    } catch { /* stopped: someone took over, or it left the screen */ }
  };

  drawList();
  set({});
  new IntersectionObserver(([e]) => {
    inView = e.intersectionRatio >= .5;
    if (inView && !driving) play();
    else if (!inView) run++;
  }, { threshold: [0, .5] }).observe(desk);
}
