// the phone page's behaviour: the tap-a-file demo (with a quiet autoplay), the one before/after flip, and the share
// and copy buttons. everything is guarded on the phone width; above it the block is hidden and this does nothing
import { FONTS, latin, type Font } from '../fonts';
import { regular, esc } from '../specimen';

const SAMPLE = 'The quick brown fox jumps over the lazy dog';
const stack = (f: string) => `"${f}", ui-serif, Georgia, serif`;

export function mountMobile() {
  const root = document.querySelector<HTMLElement>('[data-fpm]');
  const phone = matchMedia('(max-width: 700px)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  if (!root || !phone.matches) return;

  const say = root.querySelector<HTMLElement>('[data-say]')!;
  const announce = (t: string) => { say.textContent = ''; requestAnimationFrame(() => (say.textContent = t)); };

  // fonts: the page's loader (one stylesheet for the whole page) once this block nears the screen
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    (window as any).__fpFonts?.load?.();
  }, { rootMargin: '800px 0px' }).observe(root);

  // ---- share and copy
  const flash = (b: HTMLElement, label: string, ms = 2000) => {
    const lab = b.querySelector<HTMLElement>('[data-lab]')!;
    const was = b.dataset.label ?? lab.textContent!;
    b.dataset.label = was;
    lab.textContent = label;
    b.classList.add('done');
    clearTimeout(Number(b.dataset.t));
    b.dataset.t = String(window.setTimeout(() => { lab.textContent = was; b.classList.remove('done'); }, ms));
  };
  // the clipboard api first; an offscreen textarea when it says no (older webviews, no permission)
  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
    const t = document.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.append(t); t.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    t.remove();
    return ok;
  };

  root.querySelectorAll<HTMLButtonElement>('[data-share]').forEach((b) => b.addEventListener('click', async () => {
    const url = location.origin + location.pathname;
    if (navigator.share) {
      try { await navigator.share({ title: 'Font Preview', text: 'Quick Look for fonts, for your Mac', url }); return; }
      catch (e) { if ((e as DOMException).name === 'AbortError') return; }
    }
    if (await copy(url)) { flash(b, 'Link copied'); announce('Link copied'); }
  }));
  root.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const text = b.dataset.copy === 'agent' ? root.dataset.agent! : root.dataset.install!;
    if (await copy(text)) { flash(b, 'Copied'); announce(b.dataset.said ?? 'Copied'); }
    else announce('Could not copy');
  }));

  // ---- the demo
  const demo = root.querySelector<HTMLElement>('[data-demo]')!;
  const strip = demo.querySelector<HTMLElement>('[data-strip]')!;
  const tiles = [...strip.querySelectorAll<HTMLButtonElement>('[data-tile]')];
  const card = demo.querySelector<HTMLElement>('[data-card]')!;
  const body = card.querySelector<HTMLElement>('[data-body]')!;
  const fileName = card.querySelector<HTMLElement>('[data-file]')!;
  const moon = card.querySelector<HTMLButtonElement>('[data-dark]')!;
  let cur = -1, face = 0, dark = false, fade = 0;

  const fmtOf = (f: Font) => f.file.split('.').pop()!.toUpperCase();
  const paint = (f: Font, keepFace = false) => {
    if (!keepFace) face = regular(f);
    const fam = stack(f.family);
    const sample = f.sample ?? SAMPLE;
    const w = (n: number) => sample.split(' ').slice(0, n).join(' ');
    const [set1, set2] = latin(f);
    body.innerHTML = `
      <p class="fpm-name" data-t>${esc(f.family)}</p>
      <p class="fpm-fmeta">${esc(f.format)} · ${f.faces.length} faces</p>
      <div class="fpm-faces" role="group" aria-label="Faces">${f.faces.map((x, i) => `<button type="button" data-face="${i}" aria-pressed="${i === face}">${x.name}</button>`).join('')}</div>
      <span class="fpm-ln s36" data-t>${esc(w(3))}</span>
      <span class="fpm-ln s24" data-t>${esc(f.sample ? sample : w(5))}</span>
      <span class="fpm-ln s17" data-t>${esc(sample)}</span>
      <span class="fpm-ln set" data-t>${esc(set1)}</span>
      <span class="fpm-ln set" data-t>${esc(set2)}</span>`;
    body.style.fontFamily = fam;
    weigh(f);
    fileName.textContent = f.file;
  };
  const weigh = (f: Font) => {
    const x = f.faces[face];
    body.querySelectorAll<HTMLElement>('[data-t]').forEach((n) => { n.style.fontWeight = String(x.w); n.style.fontStyle = x.i ? 'italic' : 'normal'; });
    body.querySelectorAll<HTMLButtonElement>('[data-face]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.face) === face)));
  };

  const select = (i: number, scroll = false) => {
    if (i === cur) return;
    const first = cur < 0;
    cur = i;
    tiles.forEach((t, j) => t.setAttribute('aria-pressed', String(j === i)));
    if (scroll) strip.scrollTo({ left: Math.max(0, tiles[i].offsetLeft - 16), behavior: calm.matches ? 'auto' : 'smooth' });
    if (first || calm.matches) { paint(FONTS[i]); return; }
    clearTimeout(fade);
    body.classList.add('out'); fileName.classList.add('out');
    fade = window.setTimeout(() => { paint(FONTS[i]); body.classList.remove('out'); fileName.classList.remove('out'); }, 160);
  };
  select(0);

  body.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-face]');
    if (!b) return;
    face = Number(b.dataset.face);
    weigh(FONTS[cur]);
  });
  moon.addEventListener('click', () => {
    dark = !dark;
    card.dataset.dark = String(dark);
    moon.setAttribute('aria-pressed', String(dark));
    moon.setAttribute('aria-label', dark ? 'Light background' : 'Dark background');
  });

  // a touch, a key or a tile ends autoplay for good
  let hands = false;
  const stop = () => { hands = true; clear(); };
  tiles.forEach((t, i) => {
    t.addEventListener('click', () => { stop(); select(i); });
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const n = Math.min(tiles.length - 1, Math.max(0, i + d));
      select(n, true);
      tiles[n].focus({ preventScroll: true });
    });
  });
  demo.addEventListener('pointerdown', stop);
  demo.addEventListener('touchstart', stop, { passive: true });
  demo.addEventListener('keydown', stop);

  // autoplay: while the card is mostly on screen and nothing was touched, the next file every 3.2 s. the strip
  // scrolls on its own; the page never does
  let timer = 0, seen = false;
  const clear = () => { clearInterval(timer); timer = 0; };
  const sync = () => {
    clear();
    if (calm.matches || hands || !seen || document.hidden) return;
    timer = window.setInterval(() => select((cur + 1) % tiles.length, true), 3200);
  };
  if (!calm.matches) {
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }, { threshold: .6 }).observe(card);
    document.addEventListener('visibilitychange', sync);
  }

  // ---- the flip: macOS or with Font Preview
  const flip = root.querySelector<HTMLElement>('[data-flip]')!;
  const seg = flip.querySelector<HTMLElement>('.fpm-seg')!;
  const tabs = [...seg.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const panes = [...flip.querySelectorAll<HTMLElement>('.fpm-pane')];
  let touched = false, wait = 0;
  const go = (i: number, focus = false) => {
    seg.dataset.i = String(i);
    tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(i === j)); t.tabIndex = i === j ? 0 : -1; });
    panes.forEach((p, j) => { p.classList.toggle('on', i === j); p.setAttribute('aria-hidden', String(i !== j)); p.toggleAttribute('inert', i !== j); });
    if (focus) tabs[i].focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { touched = true; clearTimeout(wait); go(i); });
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); touched = true; go(e.key === 'Home' ? 0 : tabs.length - 1, true); }
      else if (d) { e.preventDefault(); touched = true; clearTimeout(wait); go((i + d + tabs.length) % tabs.length, true); }
    });
  });
  go(0);
  if (!calm.matches) {
    const target = flip.querySelector<HTMLElement>('[data-flipcard]')!;
    new IntersectionObserver(([e], io) => {
      clearTimeout(wait);
      if (!e.isIntersecting) return;
      wait = window.setTimeout(() => { if (!touched) go(1); io.disconnect(); }, 1200);
    }, { threshold: .7 }).observe(target);
  }
}
