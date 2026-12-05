// the film player's controls as one html string: the case study renders it at build time (Player.astro, set:html),
// the home film builds it at runtime (js/work/vayu-film.js). only the controls layer; the picture stays with each page.
// pure strings, so it runs in node too
import { BADGE } from './badge.js';

export const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const PLAY = '<path d="M4.5 2.9v10.2a.7.7 0 0 0 1.07.6l8.1-5.1a.7.7 0 0 0 0-1.2l-8.1-5.1a.7.7 0 0 0-1.07.6Z"/>';
const LINE = 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const I = {
  play: `<svg class="i-play" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">${PLAY}</svg>`,
  pause: '<svg class="i-pause" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3.5" y="2.5" width="3" height="11" rx="1"/><rect x="9.5" y="2.5" width="3" height="11" rx="1"/></svg>',
  snd: `<svg viewBox="0 0 16 16" ${LINE}><path d="M2.5 6h2.3L8 3.4v9.2L4.8 10H2.5z" fill="currentColor"/><path class="on" d="M10.6 6a2.8 2.8 0 0 1 0 4M12.6 4.2a5.4 5.4 0 0 1 0 7.6"/><path class="off" d="M10.8 6.2l3.4 3.6M14.2 6.2l-3.4 3.6"/></svg>`,
  chaps: `<svg viewBox="0 0 16 16" ${LINE}><path d="M2.75 4h.01M2.75 8h.01M2.75 12h.01M6 4h7.5M6 8h7.5M6 12h7.5"/></svg>`,
  full: `<svg class="i-full" viewBox="0 0 16 16" ${LINE}><path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/></svg>`,
  unfull: `<svg class="i-unfull" viewBox="0 0 16 16" ${LINE}><path d="M6 2.5V6H2.5M10 2.5V6h3.5M10 13.5V10h3.5M6 13.5V10H2.5"/></svg>`,
  expand: `<svg class="i-exp" viewBox="0 0 16 16" ${LINE}><path d="M9.5 2.5h4v4M13.5 2.5l-4.2 4.2M6.5 13.5h-4v-4M2.5 13.5l4.2-4.2"/></svg>`,
  collapse: `<svg class="i-col" viewBox="0 0 16 16" ${LINE}><path d="M13.5 6.5h-4v-4M9.5 6.5l4.2-4.2M2.5 9.5h4v4M6.5 9.5l-4.2 4.2"/></svg>`,
};

// id: unique per page (the chapter list's id). poster: the play pill with the running time, shown until it first plays.
// expand: the home film's expand/collapse button. cls and attrs go on the layer itself (the home film makes it the root)
export function playerMarkup({ id, duration, chapters, poster = false, expand = false, cls = '', attrs = '' }) {
  const spans = chapters.map(([t], i) => (chapters[i + 1]?.[0] ?? duration) - t);
  return `<div class="fp-ui${cls ? ` ${cls}` : ''}"${attrs ? ` ${attrs}` : ''}>
  <div class="fp-mid" aria-hidden="true">
    ${poster ? `<span class="fp-poster"><svg viewBox="0 0 16 16" fill="currentColor">${PLAY}</svg>${fmt(duration)}</span>` : ''}
    <span class="fp-flash pbadge" data-kind="play">${BADGE}</span>
    <span class="fp-skip is-back">−10s</span><span class="fp-skip is-fwd">+10s</span>
  </div>
  <div class="fp-bar">
    <div class="fp-l">
      <span class="fp-chap" aria-hidden="true"></span>
      <button type="button" class="fp-btn" data-play aria-label="Play">${I.play}${I.pause}</button>
      <button type="button" class="fp-btn" data-snd aria-pressed="false" aria-label="Sound">${I.snd}</button>
      <span class="fp-time" aria-hidden="true" data-now>0:00</span>
    </div>
    <div class="fp-scrub" data-track role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="${duration}" aria-valuenow="0" aria-valuetext="0:00, ${esc(chapters[0][1])}">
      <span class="fp-rail">${spans.map((s) => `<span class="fp-seg" style="flex: ${s}"><i></i></span>`).join('')}</span>
      <span class="fp-tip" aria-hidden="true"></span>
    </div>
    <div class="fp-r">
      <span class="fp-time is-left" aria-hidden="true" data-left>−${fmt(duration)}</span>
      <button type="button" class="fp-btn" data-chs aria-expanded="false" aria-controls="${id}" aria-label="Chapters">${I.chaps}</button>
      <button type="button" class="fp-btn" data-full aria-label="Full screen">${I.full}${I.unfull}</button>
      ${expand ? `<button type="button" class="fp-btn" data-exp aria-label="Expand film">${I.expand}${I.collapse}</button>` : ''}
      <div class="fp-menu" id="${id}" hidden>
        <p class="fp-menu-h" aria-hidden="true">Chapters</p>
        <ol aria-label="Chapters">
          ${chapters.map(([t, name], i) => `<li><button type="button" data-ch="${i}"><span class="t">${fmt(t)}</span>${esc(name)}</button></li>`).join('')}
        </ol>
      </div>
    </div>
  </div>
</div>`;
}
