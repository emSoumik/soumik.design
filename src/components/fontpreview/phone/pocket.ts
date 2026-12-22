// the little mac (PocketMac.astro). on the page it plays itself like a screen recording: a finger taps a font, the key
// it stands for shows on the glass, quick look answers. expanded, the same screen fills the phone and the hand is yours
import { FILES } from '../data';
import { preview, face, regular, hud } from '../quicklook';
import { loadFonts } from '../actions';

const OUT = 'cubic-bezier(.23, 1, .32, 1)';

export function mountPocket(root: HTMLElement, el: HTMLElement, phone: MediaQueryList) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = <T extends Element = HTMLElement>(s: string) => el.querySelector<T>(s)!;
  const glass = $('[data-glass]'), screen = $('[data-screen]'), win = $('[data-win]'), body = $('[data-body]'), say = $('[data-say]');
  const cap = $('[data-hud]'), dot = $('[data-dot]'), full = $<HTMLDialogElement>('[data-full]'), pause = $('[data-pause]');
  const files = [...el.querySelectorAll<HTMLButtonElement>('[data-file]')];
  const s = { i: 0, open: false, on: true, dark: false, face: regular(FILES[0]), big: false, paused: false };

  new ResizeObserver(() => glass.style.setProperty('--mk', String(glass.clientWidth / 390))).observe(glass);

  // ---- drawing
  const fill = () => {
    const x = FILES[s.i];
    preview(body, x, { on: s.on, face: s.face, dark: s.dark });
    $('[data-title]').textContent = x.name;
    win.dataset.look = body.dataset.look!;
  };
  const select = (i: number, slide = 0) => {
    s.i = (i + FILES.length) % FILES.length;
    s.face = regular(FILES[s.i]);
    files.forEach((b, n) => b.setAttribute('aria-pressed', String(n === s.i)));
    if (!s.open) return;
    fill();
    if (slide && !reduced) body.animate([{ translate: `${slide * 40}px 0`, opacity: .2 }, { translate: '0 0', opacity: 1 }], { duration: 240, easing: OUT });
  };

  // where the window sits while it's still a file
  const asFile = () => {
    const a = files[s.i].querySelector('.pm-ic')!.getBoundingClientRect(), b = win.getBoundingClientRect();
    const k = screen.getBoundingClientRect().width / screen.offsetWidth || 1;
    return `translate(${(a.left + a.width / 2 - b.left - b.width / 2) / k}px, ${(a.top + a.height / 2 - b.top - b.height / 2) / k}px) scale(${a.width / b.width})`;
  };
  let flight: Animation | undefined;
  const setOpen = (open: boolean, now = false) => {
    if (open === s.open) return;
    s.open = open;
    win.inert = !open;
    win.setAttribute('aria-hidden', String(!open));
    flight?.cancel();
    const still = now || reduced;
    if (open) {
      win.setAttribute('data-open', '');
      fill();
      if (!still) flight = win.animate([{ transform: asFile(), opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: OUT });
      return;
    }
    if (still) { win.removeAttribute('data-open'); return; }
    flight = win.animate([{ transform: 'none', opacity: 1 }, { transform: asFile(), opacity: 0 }], { duration: 240, easing: OUT, fill: 'forwards' });
    flight.finished.then((a) => { if (!s.open) win.removeAttribute('data-open'); a.cancel(); }).catch(() => {});
  };

  // every move is a key on a mac, so it shows as one
  const press = (k: string) => {
    hud(cap, k);
    if (k === ' ') setOpen(!s.open);
    else if (k === 'Escape') setOpen(false);
    else { const d = k === 'ArrowRight' ? 1 : -1; select(s.i + d, d); }
  };
  const setOn = (on: boolean) => {
    s.on = on;
    el.toggleAttribute('data-off', !on);
    el.querySelectorAll<HTMLElement>('[data-on]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.on === '1') === on)));
    if (s.open) fill(); else press(' ');
  };
  const tell = () => { say.textContent = s.open ? `Previewing ${FILES[s.i].name}` : `${FILES[s.i].name} selected`; };

  // ---- the recording
  let run = 0, seen = false, later = 0, playing = false;
  const wait = (ms: number, g: number) => new Promise<void>((ok, no) => setTimeout(() => (g === run ? ok() : no(new Error('stop'))), ms));
  const stop = () => { run++; playing = false; clearTimeout(later); dot.removeAttribute('data-on'); dot.removeAttribute('data-press'); };
  const can = () => phone.matches && seen && !s.big && !s.paused && !reduced && !document.hidden;
  const play = async () => {
    if (playing || !can()) return;
    playing = true;
    const g = ++run;
    const tap = async (b: Element) => {
      const a = b.getBoundingClientRect(), r = screen.getBoundingClientRect(), k = r.width / screen.offsetWidth;
      dot.setAttribute('data-on', '');
      dot.style.translate = `${(a.left + a.width / 2 - r.left) / k}px ${(a.top + a.height / 2 - r.top) / k}px`;
      await wait(700, g);
      dot.setAttribute('data-press', ''); await wait(130, g); dot.removeAttribute('data-press');
    };
    try {
      setOpen(false, true);
      await wait(500, g);
      for (let n = s.i; ; n = (n + 3) % FILES.length) {
        await tap(files[n].querySelector('.pm-ic')!);
        select(n); await wait(350, g);
        dot.removeAttribute('data-on');
        press(' '); await wait(1700, g);
        body.scrollTo({ top: 130, behavior: 'smooth' }); await wait(1300, g);
        press('ArrowRight'); await wait(1600, g);
        press('ArrowRight'); await wait(1600, g);
        press(' '); await wait(800, g);
      }
    } catch { /* stopped */ }
  };
  const rest = (ms: number) => { stop(); later = window.setTimeout(play, ms); };

  // ---- open big, and back
  const box = () => { const r = glass.getBoundingClientRect(); return `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 10px)`; };
  const grow = () => {
    if (s.big) return;
    stop();
    setOpen(false, true);
    const from = box();
    s.big = true;
    full.append(screen);
    screen.classList.add('is-big');
    screen.inert = false;
    full.showModal();
    history.pushState({ pocket: true }, '');
    if (!reduced) screen.animate([{ clipPath: from }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], { duration: 380, easing: OUT });
  };
  const home = () => {
    if (screen.parentElement !== full) return;
    setOpen(false, true);
    glass.prepend(screen);
    screen.classList.remove('is-big');
    screen.inert = true;
    if (full.open) full.close();
    rest(900);
  };
  const shrink = () => {
    if (!s.big) return;
    s.big = false;
    if (reduced) return home();
    const a = screen.animate([{ clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: box() }], { duration: 280, easing: OUT, fill: 'forwards' });
    a.finished.then(() => { home(); a.cancel(); }).catch(() => {});
  };
  const leave = () => { if (history.state?.pocket) history.back(); else shrink(); };
  addEventListener('popstate', shrink);
  full.addEventListener('cancel', (e) => { e.preventDefault(); if (s.open) press('Escape'); else leave(); });
  full.addEventListener('close', () => { s.big = false; home(); });
  phone.addEventListener('change', () => { if (!phone.matches) { stop(); if (s.big) leave(); } else play(); });

  // ---- hands
  let tick: (() => void) | undefined;
  const feel = () => {
    navigator.vibrate?.(8);
    if (tick) tick(); else import('../../../../js/feel.js').then((m) => { tick = () => m.feel.tap(); tick(); }).catch(() => {});
  };
  el.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    if (b.hasAttribute('data-grow')) return grow();
    if (b.hasAttribute('data-pause')) {
      s.paused = !s.paused;
      b.toggleAttribute('data-off', s.paused);
      b.setAttribute('aria-label', s.paused ? 'Play the demo' : 'Pause the demo');
      if (s.paused) stop(); else play();
      return;
    }
    if (b.hasAttribute('data-shrink')) return leave();
    if (b.dataset.file) { feel(); select(Number(b.dataset.file)); press(' '); }
    else if (b.hasAttribute('data-close')) press('Escape');
    else if (b.dataset.on) setOn(b.dataset.on === '1');
    else if (b.hasAttribute('data-dark')) { s.dark = !s.dark; face(body, FILES[s.i], s.face, s.dark); win.dataset.look = body.dataset.look!; }
    tell();
  });
  body.addEventListener('change', (e) => {
    const sel = e.target as HTMLSelectElement;
    if (!sel.matches('[data-face]')) return;
    s.face = Number(sel.value);
    face(body, FILES[s.i], s.face, s.dark);
  });
  // the keycap in the headline, and the format stickers on desktop's row
  root.addEventListener('fx:do', (e) => {
    if (!phone.matches) return;
    const d = (e as CustomEvent<{ open?: string; act?: string }>).detail;
    const i = d.open ? FILES.findIndex((f) => f.id === d.open) : -1;
    if (i < 0 && d.act !== 'space') return;
    rest(12000);
    if (i < 0) press(' ');
    else { hud(cap, ' '); setOpen(false, true); select(i); setOpen(true); tell(); }
    const r = $('.pm-book').getBoundingClientRect();
    if (r.bottom > innerHeight - 80 || r.top < 0) $('.pm-book').scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
  });

  // swipe the preview for the next font
  let sx = 0, sy = 0;
  body.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
  body.addEventListener('pointerup', (e) => {
    const dx = e.clientX - sx;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - sy)) { feel(); press(dx < 0 ? 'ArrowRight' : 'ArrowLeft'); tell(); }
  });
  // or pull its title bar down to put it away
  const bar = $('[data-bar]');
  let pid = -1, y0 = 0, dy = 0;
  bar.addEventListener('pointerdown', (e) => {
    if ((e.target as Element).closest('button')) return;
    pid = e.pointerId; y0 = e.clientY; dy = 0;
    bar.setPointerCapture(pid);
  });
  bar.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid) return;
    dy = e.clientY - y0;
    win.style.translate = `0 ${dy > 0 ? dy : dy / 5}px`;
  });
  const release = (e: PointerEvent) => {
    if (e.pointerId !== pid) return;
    pid = -1;
    const at = win.style.translate;
    win.style.translate = '';
    if (dy > 70) { press(' '); tell(); }
    else if (at && !reduced) win.animate([{ translate: at }, { translate: '0 0' }], { duration: 240, easing: OUT });
  };
  bar.addEventListener('pointerup', release);
  bar.addEventListener('pointercancel', release);

  new IntersectionObserver(([e]) => {
    const now = e.intersectionRatio >= .6;
    if (now === seen) return;
    seen = now;
    if (seen) play(); else if (!s.big) stop();
  }, { threshold: [0, .6] }).observe($('.pm-book'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else play(); });
  loadFonts();

  const clock = $('[data-clock]');
  clock.textContent = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date());
  select(0);
}
