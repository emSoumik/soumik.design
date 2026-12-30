// the garden post's page: the flower on the first screen, the line you drag, and the home page's night in a frame
import { Pixels, BLOOMS, still } from './pixels';
import { net } from '../../../../js/device.js';
const $ = <T extends Element>(s: string, el: ParentNode = document) => el.querySelector<T>(s);
const ext = (box: Element) => ($<HTMLImageElement>('picture img', box)?.currentSrc.endsWith('.webp') ? 'webp' : 'avif') as 'webp' | 'avif';
const once = (el: Element, go: () => void, near = '60%') => { const o = new IntersectionObserver((e) => { if (e[0].isIntersecting) { o.disconnect(); go(); } }, { rootMargin: `${near} 0px` }); o.observe(el); };
const loaded = (box: Element) => { const i = $<HTMLImageElement>('picture img', box)!; return i.complete && i.naturalWidth ? Promise.resolve() : new Promise<void>((r) => i.addEventListener('load', () => r(), { once: true })); };
const sing = (u: number) => import('../synth').then(({ note }) => note([62, 66, 69, 74][Math.round(u * 3)], { vol: .16, pan: u - .5 })).catch(() => {});

{
  const box = $<HTMLElement>('.bl-top .bl-sheet')!, btn = $<HTMLButtonElement>('.bl-turn')!; let k = 0, busy = false;
  loaded(box).then(async () => {
    let p: Pixels; try { p = new Pixels($('canvas', box)!, ext(box)); p.rest = 1; await p.show(BLOOMS[0]); } catch { btn.remove(); return; }
    box.classList.add('is-live');
    // a tap while one is still turning waits for it
    let next: [number, number] | null = null;
    const turn = async (x: number, y: number) => {
      if (busy) { next = [x, y]; return; } busy = true; const n = (k + 1) % BLOOMS.length;
      try { sing(n / 3); await p.turn(BLOOMS[n], x, y); k = n; } catch { /* it couldn't load: the flower that's here stays */ }
      busy = false; if (next) { const [a, b] = next; next = null; void turn(a, b); }
    };
    let rect = box.getBoundingClientRect();
    const dropRect = () => { rect = box.getBoundingClientRect(); };
    new ResizeObserver(dropRect).observe(box);
    addEventListener('scroll', () => { rect = null as any; }, { passive: true });
    const at = (e: MouseEvent) => { const r = rect || (rect = box.getBoundingClientRect()); return [e.clientX - r.left, e.clientY - r.top] as const; };
    box.addEventListener('pointerenter', dropRect);
    box.addEventListener('pointermove', (e) => { p.touch(...at(e)); }); box.addEventListener('pointerdown', (e) => p.touch(...at(e), 110));
    box.addEventListener('click', (e) => turn(...at(e))); btn.addEventListener('click', () => turn(p.w / 2, p.hh * .55));
    // on a slow line the next flower is fetched when it's asked for
    if (net() === 'fast') (window.requestIdleCallback ?? setTimeout)(() => { for (const b of BLOOMS.slice(1)) p.load(b.name).catch(() => {}); });
  });
}

document.querySelectorAll<HTMLElement>('.bs-split .bs-frame').forEach((box) => once(box, () => loaded(box).then(async () => {
  let p: Pixels; try { p = new Pixels($('canvas', box)!, ext(box)); p.split = .5 * p.w; await p.show(BLOOMS[3]); } catch { $('input', box)?.remove(); $('figcaption', box.parentElement!)!.textContent = 'A white lotus.'; return; }
  const r = $<HTMLInputElement>('input', box)!, set = (v: number) => { p.split = v * p.w; box.style.setProperty('--x', `${v * 100}%`); p.draw(performance.now()); };
  box.classList.add('is-live'); let v = .5, held = false; set(v); new ResizeObserver(() => set(v)).observe(box);
  r.addEventListener('keydown', () => box.classList.remove('is-held')); r.addEventListener('blur', () => box.classList.remove('is-held'));
  r.addEventListener('input', () => { held = true; v = +r.value / 100; set(v); });
  // the finger, not the browser's idea of a thumb
  const drag = (e: PointerEvent) => { const b = box.getBoundingClientRect(); v = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)); r.value = String(Math.round(v * 100)); set(v); };
  r.addEventListener('pointerdown', (e) => { held = true; e.preventDefault(); r.focus({ preventScroll: true, focusVisible: false } as FocusOptions); box.classList.add('is-held'); r.setPointerCapture(e.pointerId); drag(e); }); r.addEventListener('pointermove', (e) => { if (r.hasPointerCapture(e.pointerId)) drag(e); });
  // it shows what it does, once
  if (!still) new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); const t0 = performance.now(); const go = (t: number) => { if (held) return; const q = Math.min(1, (t - t0) / 2600); v = .5 + Math.sin(q * Math.PI * 2) * .2 * (1 - q * .4); set(v); if (q < 1) requestAnimationFrame(go); else { v = .5; set(v); } }; requestAnimationFrame(go); }, { threshold: .6 }).observe(box);
})));

// the real one: the home page's night, in a frame, already dark. without webgl2, on data saver or with less motion the picture stays
document.querySelectorAll<HTMLElement>('.bs-night').forEach((el) => {
  const box = $<HTMLElement>('.bs-sky', el)!, how = net();
  if (!('WebGL2RenderingContext' in window) || how === 'save' || still) { $<HTMLElement>('figcaption', el)!.textContent = 'A still from the home page’s night.'; return; }
  // a whole home page is a lot to start mid-scroll: it waits until you've been still for a moment
  const whenStill = (go: () => void) => { let t = 0; const on = () => { clearTimeout(t); t = window.setTimeout(() => { removeEventListener('scroll', on); go(); }, how === 'slow' ? 1500 : 350); }; addEventListener('scroll', on, { passive: true }); on(); };
  once(el, () => whenStill(() => {
    const f = document.createElement('iframe'); f.title = 'The night garden from the home page'; f.src = '/'; box.append(f);
    f.addEventListener('load', () => {
      const d = f.contentDocument; if (!d) return;
      const s = d.createElement('style'); s.textContent = 'html,body{overflow:hidden!important;height:100%!important}.mark,.soc,.soc-more,.tr-sep,#pt-dock,#hint,.wait,.nt-wait,.foot,.seam,.nt5-hint,#projects,.tr-l,[data-dev-dock],[id^=agentation],[data-agentation]{display:none!important}#night{background:rgba(255,255,255,.16)!important;border-radius:50%!important}'; d.head.append(s);
      const btn = d.getElementById('night') as HTMLButtonElement | null; if (!btn) return; let tries = 0;
      // the scene fades out at the top, so its moon comes down to where it can be seen
      if (btn.parentElement) btn.parentElement.style.translate = '0 11svh';
      const press = () => { if (d.documentElement.dataset.theme === 'dark' || tries++ > 5) return; btn.click(); setTimeout(press, 9000); }; setTimeout(press, 900);
      new MutationObserver((_, o) => { if (d.documentElement.dataset.theme !== 'dark') return; o.disconnect(); setTimeout(() => el.classList.add('is-live'), 2200); }).observe(d.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      // pause the embedded homepage WebGL night loop while scrolled away so it costs 0% GPU/CPU
      new IntersectionObserver(([e]) => {
        d.documentElement.toggleAttribute('data-night-paused', !e.isIntersecting);
        f.contentWindow?.dispatchEvent(new Event('night:sync'));
      }, { rootMargin: '40% 0px' }).observe(el);
    });
    // on a slow line it starts only once you've stayed on it
  }), how === 'slow' ? '0px' : '50%');
});
