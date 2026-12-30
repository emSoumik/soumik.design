// the page's plain buttons, on both layouts: copy the command or the agent prompt, send the link to a mac, and the
// format stickers that open their file in whichever demo is showing
import { INSTALL, AGENT } from './data';
import { latestDmg } from './latest';

const TEXT: Record<string, string> = { install: INSTALL, agent: AGENT };

const FAMILY_QUERY: Record<string, string> = {
  Geist: 'Geist:wght@100..900',
  'Instrument Serif': 'Instrument+Serif:ital@0;1',
  Fraunces: 'Fraunces:ital,opsz,wght@0,9..144,100..900',
  'JetBrains Mono': 'JetBrains+Mono:wght@100..800',
  'Tiro Devanagari Hindi': 'Tiro+Devanagari+Hindi:ital@0;1',
  'Bricolage Grotesque': 'Bricolage+Grotesque:opsz,wght@12..96,200..800',
  Caprasimo: 'Caprasimo',
  'Space Mono': 'Space+Mono:ital,wght@0,400;0,700;1,400;1,700',
};
const loaded = new Map<string, Promise<void>>();
const afterLoad = (fn: () => void) => {
  if (document.readyState === 'complete') fn();
  else addEventListener('load', () => setTimeout(fn), { once: true });
};

// load each demo specimen font on demand so visiting the page doesn't pull all eight variable families up front
export const loadFont = (family: string): Promise<void> => {
  const q = FAMILY_QUERY[family];
  if (!q) return Promise.resolve();
  let p = loaded.get(family);
  if (!p) {
    p = new Promise<void>((done) => afterLoad(() => {
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${q}&display=swap`;
      l.onload = l.onerror = () => done();
      document.head.append(l);
    }));
    loaded.set(family, p);
  }
  return p;
};

// warm only the opening demo font on view; the remaining families load as they are selected
export const loadFonts = () => loadFont('Geist');

async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  const t = document.createElement('textarea');
  t.value = text; t.style.cssText = 'position:fixed;opacity:0';
  document.body.append(t); t.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch {}
  t.remove();
  return ok;
}

export function actions(root: HTMLElement) {
  // check for a newer release lazily on download intent or idle (never during prerender or initial load)
  let checked = false;
  const checkDmg = () => {
    if (checked || document.prerendering) return;
    checked = true;
    latestDmg().then((url) => url && root.querySelectorAll<HTMLAnchorElement>('[data-dl]').forEach((a) => { a.href = url; a.removeAttribute('target'); }));
  };
  const arm = (e: Event) => { if ((e.target as Element | null)?.closest?.('[data-dl]')) checkDmg(); };
  root.addEventListener('pointerenter', arm, { capture: true, passive: true });
  root.addEventListener('focusin', arm, { capture: true, passive: true });
  root.addEventListener('touchstart', arm, { capture: true, passive: true });
  afterLoad(() => {
    const schedule = () => {
      if ('requestIdleCallback' in window) requestIdleCallback(checkDmg, { timeout: 4000 });
      else setTimeout(checkDmg, 2500);
    };
    if (document.prerendering) document.addEventListener('prerenderingchange', schedule, { once: true });
    else schedule();
  });
  const say = root.querySelector<HTMLElement>('[data-page-say]');
  const flash = (b: HTMLElement, words: string) => {
    const lab = b.querySelector<HTMLElement>('[data-lab]') ?? b;
    lab.dataset.was ??= lab.textContent!;
    lab.textContent = words;
    b.setAttribute('data-done', '');
    if (say) say.textContent = words;
    clearTimeout(Number(b.dataset.t));
    b.dataset.t = String(window.setTimeout(() => { lab.textContent = lab.dataset.was!; b.removeAttribute('data-done'); }, 2000));
  };
  root.addEventListener('click', async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-copy], [data-share], [data-fmt], [data-space], [data-dl], [data-guide-link]');
    if (!b) return;
    if (b.dataset.copy) flash(b, (await copy(TEXT[b.dataset.copy])) ? 'Copied' : 'Select and copy it');
    else if (b.hasAttribute('data-share')) {
      const url = location.href.split('#')[0];
      if (navigator.share) { try { await navigator.share({ title: 'Font Preview', url }); } catch {} }
      else flash(b, (await copy(url)) ? 'Link copied' : url);
    } else if (b.dataset.fmt) root.dispatchEvent(new CustomEvent('fx:do', { detail: { open: b.dataset.fmt } }));
    else if (b.hasAttribute('data-space')) root.dispatchEvent(new CustomEvent('fx:do', { detail: { act: 'space' } }));
    // a download saves the file and stays on the page: the button says so, then the walkthrough takes over
    else if (b.hasAttribute('data-dl') || b.hasAttribute('data-guide-link')) {
      const guide = root.querySelector<HTMLElement>('[data-guide]');
      if (!guide) return;
      const url = b.hasAttribute('data-dl') ? (b as HTMLAnchorElement).href : '';
      if (url) { root.setAttribute('data-got', ''); flash(b, url.endsWith('.dmg') ? 'Downloading…' : 'Opening GitHub…'); }
      else e.preventDefault();
      guide.dispatchEvent(new CustomEvent('fx:guide', { detail: { file: url.endsWith('.dmg') ? url.split('/').pop() : '', url } }));
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      // long enough to see the button answer before the page moves
      setTimeout(() => guide.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }), url ? 1100 : 0);
    }
  });
}
