// the page's plain buttons, on both layouts: copy the command or the agent prompt, send the link to a mac, and the
// format stickers that open their file in whichever demo is showing
import { INSTALL, AGENT, FONTS_CSS } from './data';

const TEXT: Record<string, string> = { install: INSTALL, agent: AGENT };

// the demo's fonts, asked for as the page loads idle. resolves once the stylesheet is in (or failed)
let fonts: Promise<void> | undefined;
export const loadFonts = () => (fonts ??= new Promise<void>((done) => {
  const l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = FONTS_CSS;
  l.onload = l.onerror = () => done();
  document.head.append(l);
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
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-copy], [data-share], [data-fmt], [data-space], [data-dl]');
    if (!b) return;
    if (b.dataset.copy) flash(b, (await copy(TEXT[b.dataset.copy])) ? 'Copied' : 'Select and copy it');
    else if (b.hasAttribute('data-share')) {
      const url = location.href.split('#')[0];
      if (navigator.share) { try { await navigator.share({ title: 'Font Preview', url }); } catch {} }
      else flash(b, (await copy(url)) ? 'Link copied' : url);
    } else if (b.dataset.fmt) root.dispatchEvent(new CustomEvent('fx:do', { detail: { open: b.dataset.fmt } }));
    else if (b.hasAttribute('data-space')) root.dispatchEvent(new CustomEvent('fx:do', { detail: { act: 'space' } }));
    // after a download click, say the one thing macos will ask
    else if (b.hasAttribute('data-dl')) root.setAttribute('data-got', '');
  });
}
