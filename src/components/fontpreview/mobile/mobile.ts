// the phone block's behaviour: the one before/after flip (it flips itself once) and the share and copy buttons. the live
// demo, formats and small calls run on the desktop's own scripts. guarded on the phone width; above it this does nothing
export function mountMobile() {
  const root = document.querySelector<HTMLElement>('[data-fpm]');
  const phone = matchMedia('(max-width: 700px)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  if (!root || !phone.matches) return;

  const say = root.querySelector<HTMLElement>('[data-say]')!;
  const announce = (t: string) => { say.textContent = ''; requestAnimationFrame(() => (say.textContent = t)); };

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
