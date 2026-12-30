// what quick look shows for any file, shared by both demos. html only; quicklook.css styles it under .ql
import { LATIN, GLYPHS, type Item } from './data';
import { icon, esc } from './icons';
import { loadFont } from './actions';

const SIZES = [72, 48, 36, 24, 18, 12];
const SAMPLE = 'The quick brown fox jumps over the lazy dog';
const MOON = '<svg class="moon" viewBox="0 0 16 16" aria-hidden="true"><path d="M13.2 10.1A5.6 5.6 0 0 1 5.9 2.8a5.6 5.6 0 1 0 7.3 7.3z" fill="currentColor"/></svg>';
const SUN = '<svg class="sun" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="3" fill="currentColor" stroke="none"/><path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1"/></svg>';

// variable fonts and collections list thinnest first; the preview opens on regular
export const regular = (x: Item) => Math.max(0, x.font?.faces.findIndex((f) => f.name === 'Regular') ?? 0);

export type Opts = { on: boolean; face?: number; dark?: boolean };

const plain = (x: Item, note: string) => `<div class="ql-plain"><span class="ql-bigic">${icon(x)}</span><p>${esc(x.name)}</p><small>${esc(note)}</small></div>`;

function specimen(x: Item) {
  const f = x.font!;
  const sample = f.sample ?? SAMPLE;
  const set = f.set ?? LATIN;
  const glyphs = [...(f.glyphs ? (f.glyphs.match(/./gu) ?? []) : [...GLYPHS])];
  return `<div class="ql-head">
      <div class="ql-id"><p class="ql-fam">${esc(f.family)}</p><p class="ql-face" data-face-name></p><p class="ql-meta">${esc(f.format)} · ${f.faces.length} face${f.faces.length > 1 ? 's' : ''} · ${esc(f.by)}</p></div>
      <div class="ql-tools">
        <label><span class="sr">Face</span><select data-face>${f.faces.map((s, i) => `<option value="${i}">${s.name}</option>`).join('')}</select></label>
        <button type="button" class="ql-theme" data-dark aria-label="Dark background" aria-pressed="false">${MOON}${SUN}</button>
      </div>
    </div>
    <p class="ql-k">Sizes</p>
    ${SIZES.map((z) => `<p class="ql-size" style="--s:${z}"><small>${z}</small><span>${esc(sample)}</span></p>`).join('')}
    <p class="ql-k" data-set>Character set</p>
    ${set.map((l) => `<p class="ql-set">${esc(l)}</p>`).join('')}
    <p class="ql-k" data-glyphs>Glyphs</p>
    <div class="ql-grid">${glyphs.map((g) => `<span>${esc(g)}</span>`).join('')}</div>`;
}

// fill the preview body for a file. `on` is font preview installed; off is macos by itself: one line for a font,
// and only the icon for a web font
export function preview(body: HTMLElement, x: Item, o: Opts) {
  body.removeAttribute('style');
  body.dataset.type = x.type;
  body.dataset.look = o.dark && o.on && x.type === 'font' ? 'dark' : 'light';
  body.scrollTop = 0;
  if (x.type === 'font' && !o.on) {
    if (x.ext === 'woff' || x.ext === 'woff2') { body.innerHTML = plain(x, `${x.kind}. macOS on its own shows only the icon.`); return; }
    loadFont(x.font!.family);
    body.innerHTML = `<div class="ql-oneline"><p style="font-family:'${x.font!.family}',serif">${esc(x.font!.sample ?? SAMPLE)}</p><small>macOS on its own shows one line.</small></div>`;
    return;
  }
  if (x.type === 'font') { loadFont(x.font!.family); body.innerHTML = specimen(x); face(body, x, o.face ?? regular(x), o.dark); return; }
  if (x.html) { body.innerHTML = `<article class="ql-doc">${x.html}</article>`; return; }
  if (x.type === 'image') { body.innerHTML = `<div class="ql-img"><picture><source srcset="${x.src}.avif" type="image/avif" /><img src="${x.src}.webp" alt="${esc(x.name)}" width="${x.w}" height="${x.h}" draggable="false" /></picture></div>`; return; }
  if (x.type === 'text' || x.type === 'pdf') { body.innerHTML = `<pre class="ql-text">${esc(x.text ?? '')}</pre>`; return; }
  body.innerHTML = plain(x, x.text ?? x.kind);
}

// set the specimen in one face, and keep the menu and the theme switch saying the same thing
export function face(body: HTMLElement, x: Item, i: number, dark = false) {
  const s = x.font!.faces[i];
  body.style.fontFamily = `'${x.font!.family}', ui-serif, Georgia, serif`;
  body.style.fontWeight = String(s.w);
  body.style.fontStyle = s.i ? 'italic' : 'normal';
  const sel = body.querySelector<HTMLSelectElement>('[data-face]');
  if (sel) sel.value = String(i);
  const name = body.querySelector('[data-face-name]');
  if (name) name.textContent = s.name;
  body.dataset.look = dark ? 'dark' : 'light';
  const t = body.querySelector<HTMLButtonElement>('[data-dark]');
  if (t) { t.setAttribute('aria-pressed', String(dark)); t.setAttribute('aria-label', dark ? 'Light background' : 'Dark background'); }
}

// the key that was just pressed, shown over the screen the way a screen recording shows it
const CAPS: Record<string, string> = { ' ': 'space', Escape: 'esc', Enter: 'return', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
export function hud(el: HTMLElement, key: string) {
  el.textContent = CAPS[key] ?? key;
  el.getAnimations().forEach((a) => a.cancel());
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const at = (opacity: number, transform: string, offset: number) => ({ opacity, offset, transform: still ? 'none' : transform });
  el.animate([at(0, 'translateY(10%) scale(.94)', 0), at(1, 'none', .1), at(1, 'translateY(9%) scale(.97)', .2), at(1, 'none', .34), at(1, 'none', .8), at(0, 'none', 1)], { duration: 1100, easing: 'ease-out' });
}
