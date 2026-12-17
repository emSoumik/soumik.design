// the quick look specimen, shared by the hero demo and the before/after window: the family set in itself, its
// details, sizes 72 to 14, the character set and every glyph. html only; the page styles it under .fq
import { latin, glyphs, type Font } from './fonts';

export const SIZES = [72, 48, 36, 24, 18, 14];
const SAMPLE = 'The quick brown fox jumps over the lazy dog';
export const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const MOON = '<svg class="moon" viewBox="0 0 16 16" aria-hidden="true"><path d="M13.2 10.1A5.6 5.6 0 0 1 5.9 2.8a5.6 5.6 0 1 0 7.3 7.3z" fill="currentColor"/></svg>';
const SUN = '<svg class="sun" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="3" fill="currentColor" stroke="none"/><path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1"/></svg>';

// tools: false for a window that only shows, never asks (the before/after one)
export function specimen(f: Font, tools = true) {
  const sample = f.sample ?? SAMPLE;
  return `
    <div class="fq-head">
      <div><p class="fq-fam">${esc(f.family)}</p><p class="fq-face"></p><p class="fq-meta">${esc(f.format)} · ${f.faces.length} faces · ${esc(f.by)}</p></div>
      ${tools ? `<div class="fq-tools">
        <label><span class="sr">Face</span><select data-face>${f.faces.map((x, i) => `<option value="${i}">${x.name}</option>`).join('')}</select></label>
        <button type="button" class="fq-theme" data-dark aria-label="Dark background" aria-pressed="false">${MOON}${SUN}</button>
      </div>` : ''}
    </div>
    <p class="fq-k">Sizes</p>
    ${SIZES.map((z) => `<p class="fq-size" style="--s:${z}"><small>${z}</small><span>${esc(sample)}</span></p>`).join('')}
    <p class="fq-k" data-set>Character set</p>
    ${latin(f).map((l) => `<p class="fq-set">${esc(l)}</p>`).join('')}
    <p class="fq-k">Glyphs</p>
    <div class="fq-grid">${glyphs(f).map((g) => `<span>${esc(g)}</span>`).join('')}</div>`;
}

// set the body in the chosen face, and keep the menu and the theme switch saying the same thing
export function face(body: HTMLElement, f: Font, i: number, dark = false) {
  const x = f.faces[i];
  body.style.fontFamily = `"${f.family}", ui-serif, Georgia, serif`;
  body.style.fontWeight = String(x.w);
  body.style.fontStyle = x.i ? 'italic' : 'normal';
  const sel = body.querySelector<HTMLSelectElement>('[data-face]');
  if (sel) sel.value = String(i);
  const name = body.querySelector('.fq-face');
  if (name) name.textContent = x.name;
  const t = body.querySelector<HTMLButtonElement>('[data-dark]');
  if (t) { t.setAttribute('aria-pressed', String(dark)); t.setAttribute('aria-label', dark ? 'Light background' : 'Dark background'); }
}

// variable fonts and collections list thinnest first; the preview opens on regular
export const regular = (f: Font) => Math.max(0, f.faces.findIndex((x) => x.name === 'Regular'));
