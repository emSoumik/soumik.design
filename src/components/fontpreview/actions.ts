// the page's plain buttons, on both layouts: copy the command or the agent prompt, send the link to a mac, and the
// format stickers that open their file in whichever demo is showing
import { INSTALL, AGENT, FONTS_CSS } from './data';
import { latestDmg } from './latest';

const TEXT: Record<string, string> = { install: INSTALL, agent: AGENT };

// the demo's fonts, asked for only once a demo is near, and never before the page has loaded: hundreds of KB of
// specimens mustn't race the headline. resolves once the stylesheet is in (or failed)
let fonts: Promise<void> | undefined;
export const loadFonts = () => (fonts ??= new Promise<void>((done) => {
  const add = () => {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = FONTS_CSS;
    l.onload = l.onerror = () => done();
    document.head.append(l);
  };
  if (document.readyState === 'complete') add(); else addEventListener('load', () => setTimeout(add), { once: true });
}));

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
  // a release newer than this build: point every download at it
  latestDmg().then((url) => url && root.querySelectorAll<HTMLAnchorElement>('[data-dl]').forEach((a) => { a.href = url; a.removeAttribute('target'); }));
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
