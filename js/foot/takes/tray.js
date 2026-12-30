// ---- tray: over the map, how many came and who's here now (tops.js). under it, one small object that says where to find me: point at a
// network and the object itself becomes that profile, slide along and it becomes the next. say hi turns it into the email, alone
import { useCss } from '../counter/shared.js';
import { SOCIALS, EMAIL } from '../../content.js';
import { icon } from '../../icons.js';
import { mountTop } from './tops.js';
import { CSS as CARDS, card, play } from '../../social/cards.js';

// the footer's cards say less than the page's own: a name, a face, one button
const BAR = 52, REST = 252, SHORT = { LinkedIn: 258, GitHub: 226, Instagram: 268, X: 234 }, EASE = 'cubic-bezier(.32, .72, 0, 1)';
const CSS = `
.tr-top { padding: 0 20px; margin-bottom: 26px; text-align: center; }
.tr-slot { height: ${BAR}px; } .dl-row .tr-top { margin-bottom: 30px; }
.ft[data-deck="tray"] .dl-row { margin-top: 28px; } .ft[data-panel][data-deck="tray"] .ft-end { display: none; }
html.dk-rise .sf:has(.ft[data-deck="tray"]) { padding-bottom: var(--dock-f, 22px); } /* it takes the seat the dock leaves (js/dock/rise.js) */
/* it lives on the page, not in the footer, whose link and button styles would reach into the cards */
.tray { --w: min(320px, 100vw - 24px); --bg: #fff; --ink: #1f1d1b; --dim: rgba(31, 29, 27, .68); --wash: rgba(31, 29, 27, .065); --line: rgba(31, 29, 27, .1); position: absolute; z-index: 40; left: 0; top: 0; width: 0; height: 0; font: 400 14px/20px var(--ui); color: var(--ink); }
:root[data-theme="dark"] .tray { --bg: #15161b; --ink: #f1efe8; --dim: rgba(241, 239, 232, .7); --wash: rgba(241, 239, 232, .1); --line: rgba(241, 239, 232, .15); }
.tr-box { position: absolute; bottom: 0; left: 0; width: ${REST}px; height: ${BAR}px; transform: translateX(-50%); overflow: hidden; border-radius: 26px; background: var(--bg); box-shadow: 0 0 0 1px var(--line), 0 1px 2px rgba(31, 29, 27, .04), 0 8px 20px -8px rgba(31, 29, 27, .14); }
/* at rest there's no object, only the icons in white on the ground (it's dark at every hour); the surface comes with a card */
.tray:not([data-on]) { --ink: #fff; --dim: rgba(255, 255, 255, .74); } .tray:not([data-on]) .tr-box { background: transparent; box-shadow: none; } .tray:not([data-on]) .tr-hi::before { opacity: 0; }
.tray[data-on] .tr-box { width: var(--w); }
.tray[data-on] .tr-box { box-shadow: 0 0 0 1px var(--line), 0 2px 6px rgba(31, 29, 27, .05), 0 28px 56px -16px rgba(31, 29, 27, .3); }
.tr-strip { position: absolute; left: 0; top: 0; display: flex; align-items: flex-start; visibility: hidden; opacity: 0; } .tray[data-on="card"] .tr-strip { visibility: visible; opacity: 1; }
.tr-strip .sc { --w: min(320px, 100vw - 24px); flex: none; } .tray .li .sc-in p:nth-of-type(3), .tray .ig .sc-bio, .tray .x .sc-r { display: none; } .tray .ig .sc-go { margin-top: 16px; } .tray .sc-ring-in, .tray .li :is(.em-b, .em) { display: none; }
.tr-bar { position: absolute; left: 50%; width: ${REST}px; margin-left: -${REST / 2}px; bottom: 0; display: flex; align-items: center; height: ${BAR}px; padding: 0 6px; box-sizing: border-box; }
.tray button { border: 0; margin: 0; padding: 0; background: none; color: inherit; cursor: pointer; font: inherit; -webkit-tap-highlight-color: transparent; }
.tray a { -webkit-tap-highlight-color: transparent; }
.tr-ic { position: relative; display: grid; place-items: center; flex: 1; height: 44px; color: var(--dim); } .tr-ic svg { position: relative; width: 21px; height: 21px; } .tr-ic.at { color: var(--ink); }
.tr-dot { position: absolute; left: 0; top: 6px; width: 40px; height: 40px; border-radius: 50%; background: var(--wash); opacity: 0; } .tray[data-on="card"] .tr-dot { opacity: 1; }
.tray .tr-do > * { display: flex; align-items: center; justify-content: center; gap: 8px; height: 44px; border-radius: 22px; background: var(--ink); color: var(--bg); font: 500 15px/1 var(--ui); white-space: nowrap; text-decoration: none; } .tray .tr-hi { margin-left: 9px; } .tr-hi::before { content: ''; position: absolute; left: -5px; top: 13px; width: 1px; height: 18px; background: var(--line); }
.tr-mail { position: absolute; left: 0; right: 0; bottom: 0; padding: 18px 20px 20px; box-sizing: border-box; visibility: hidden; opacity: 0; } .tray[data-on="mail"] .tr-mail { visibility: visible; opacity: 1; } .tray[data-on="mail"] .tr-bar { visibility: hidden; opacity: 0; }
.tr-mail header { display: flex; align-items: center; justify-content: space-between; font: 400 14px/20px var(--ui); color: var(--dim); } .tray .tr-x { display: grid; place-items: center; width: 44px; height: 44px; margin: -12px -12px -12px 0; color: var(--dim); } .tr-x svg { width: 17px; height: 17px; }
.tr-at { margin: 6px 0 20px; font: 500 19px/26px var(--ui); letter-spacing: -.012em; user-select: all; overflow-wrap: anywhere; }
.tr-do { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } .tray .tr-do button { background: var(--wash); color: var(--ink); } .tr-do svg { width: 17px; height: 17px; }
.tr-sw { display: grid; } .tr-sw > * { grid-area: 1 / 1; display: flex; align-items: center; justify-content: center; gap: 8px; } .tr-sw > :last-child, [data-copied] .tr-sw > :first-child { opacity: 0; } [data-copied] .tr-sw > :last-child { opacity: 1; }
.tr-say { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.tray .tr-do > *:active { transform: scale(.97); } .tray :focus-visible { outline: 2px solid var(--ink); outline-offset: -3px; border-radius: 22px; } .tray .tr-do a:focus-visible { outline-color: var(--bg); outline-offset: -4px; }
@media (hover: hover) { .tr-ic:hover, .tr-x:hover { color: var(--ink); } }
@media (max-width: 560px) { .dl-row .tr-top { margin-bottom: 24px; } .ft[data-deck="tray"] .dl-row { margin-top: 22px; } }
@media (prefers-reduced-motion: no-preference) {
  .tr-box { transition: height 420ms ${EASE}, width 420ms ${EASE}, box-shadow 300ms var(--ease), background-color 260ms ease-out; } .tray[data-on] .tr-box { transition-duration: 420ms, 420ms, 300ms, 120ms; }
  .tr-strip { transition: opacity 160ms ease-out, visibility 0s 300ms; } .tray[data-on="card"] .tr-strip { transition: opacity 160ms ease-out, visibility 0s; } .tray[data-slide] .tr-strip, .tray[data-slide] .tr-dot { transition: transform 420ms ${EASE}, opacity 160ms ease-out; }
  .tr-dot { transition: opacity 160ms ease-out; }
  .tr-bar, .tr-mail { transition: opacity 120ms ease-out, visibility 0s 120ms; } .tray:not([data-on="mail"]) .tr-bar, .tray[data-on="mail"] .tr-mail { transition: opacity 220ms ease-out 90ms, visibility 0s; }
  .tr-sw > * { transition: opacity 180ms ease-out; } .tray .tr-do > * { transition: transform 160ms ease-out; } .tr-ic { transition: color 160ms ease-out; }
}
`;

export function tray(row, x) {
  useCss('ft-css-sc', CARDS); useCss('ft-css-tr', CSS);
  const soc = SOCIALS.filter((s) => s.label !== 'Email'), top = document.createElement('div');
  top.className = 'tr-top';
  row.innerHTML = '<div class="tr-slot"></div>'; const slot = row.firstChild;
  row.prepend(top);
  const T = mountTop(top, x);

  const el = document.createElement('div'); el.className = 'tray'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Find me elsewhere');
  el.innerHTML = `<div class="tr-box"><div class="tr-strip" inert>${soc.map((s) => card(s, icon)).join('')}</div>
    <div class="tr-bar"><i class="tr-dot"></i>${soc.map((s) => `<a class="tr-ic" href="${s.href}" target="_blank" rel="noopener me" aria-label="${s.label}, ${s.handle} (opens in a new tab)">${icon(s.label)}</a>`).join('')}<button type="button" class="tr-ic tr-hi" aria-label="Email me" aria-expanded="false" aria-controls="tr-mail">${icon('Email')}</button></div>
    <div class="tr-mail" id="tr-mail" role="group" aria-label="Email me" inert><header>Email me<button type="button" class="tr-x" aria-label="Close">${icon('close')}</button></header><p class="tr-at">${EMAIL}</p>
      <div class="tr-do"><button type="button"><span class="tr-sw"><span>${icon('copy')}Copy</span><span aria-hidden="true">${icon('check')}Copied</span></span></button><a href="mailto:${EMAIL}">Write${icon('out')}</a></div></div>
    <span class="tr-say" role="status"></span></div>`;
  document.body.append(el);
  const $ = (s) => el.querySelector(s), box = $('.tr-box'), strip = $('.tr-strip'), bar = $('.tr-bar'), dot = $('.tr-dot'), mail = $('.tr-mail'), hi = $('.tr-hi'), copy = $('.tr-do button'), said = $('.tr-say'), cards = [...strip.children], links = [...bar.querySelectorAll('a')];
  let on = '', at = -1, out = 0, t = 0, from = 0, finger = false;
  cards.forEach((c, i) => { c.style.height = `${SHORT[soc[i].label]}px`; c.tabIndex = -1; });
  const place = () => { const r = slot.getBoundingClientRect(); el.style.transform = `translate(${Math.round(r.left + r.width / 2 + scrollX)}px, ${Math.round(r.bottom + scrollY)}px)`; };
  const set = (v, i = -1) => {
    clearTimeout(out); if (v === on && i === at) return;
    const was = on; on = v; if (v) { if (!was) from = scrollY; el.dataset.on = v; } else delete el.dataset.on;
    el.toggleAttribute('data-slide', was === 'card' && v === 'card'); // it slides from one to the next, and only appears in place the first time
    if (v === 'card') { at = i; strip.style.transform = `translateX(${-i * cards[0].offsetWidth}px)`; dot.style.transform = `translateX(${links[i].offsetLeft + links[i].offsetWidth / 2 - 20}px)`; if (!x.reduced) play(cards[i], was ? 0 : 40); } else at = -1;
    box.style.height = `${v === 'card' ? SHORT[soc[i].label] + BAR : v === 'mail' ? mail.offsetHeight : BAR}px`;
    links.forEach((a, n) => a.classList.toggle('at', n === at)); strip.inert = v !== 'card'; bar.inert = v === 'mail'; mail.inert = v !== 'mail'; hi.setAttribute('aria-expanded', String(v === 'mail'));
  };
  const later = () => { clearTimeout(out); out = setTimeout(() => { if (on === 'card') set(''); }, 180); };
  el.addEventListener('pointerdown', (e) => { finger = e.pointerType !== 'mouse'; }, true);
  links.forEach((a, i) => {
    a.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) set('card', i); }); // a real move: not the bar coming back under a resting pointer
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) set('card', i); });
    // under a finger the icon only shows the card; the card is what leaves the site
    a.addEventListener('click', (e) => { if (!finger) return; e.preventDefault(); if (at === i) set(''); else set('card', i); });
  });
  hi.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && on === 'card') later(); }); hi.addEventListener('focus', () => { if (hi.matches(':focus-visible') && on === 'card') set(''); });
  bar.addEventListener('pointerenter', () => clearTimeout(out)); strip.addEventListener('pointerenter', () => clearTimeout(out));
  box.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') later(); });
  hi.addEventListener('click', () => { set('mail'); copy.focus({ preventScroll: true }); });
  const back = () => { set(''); hi.focus({ preventScroll: true }); }; $('.tr-x').addEventListener('click', back);
  copy.addEventListener('click', async () => {
    clearTimeout(t); try { await navigator.clipboard.writeText(EMAIL); } catch { getSelection()?.selectAllChildren($('.tr-at')); said.textContent = 'Couldn’t copy. The address is selected'; return; }
    copy.setAttribute('data-copied', ''); said.textContent = 'Email address copied'; const r = copy.getBoundingClientRect(); document.dispatchEvent(new CustomEvent('foot:copied', { detail: { x: r.left + r.width / 2, glint: true } }));
    t = setTimeout(() => { copy.removeAttribute('data-copied'); said.textContent = ''; }, 2000);
  });
  const key = (e) => { if (e.key !== 'Escape' || !on) return; if (on === 'mail') back(); else set(''); }, away = (e) => { if (on && !el.contains(e.target)) set(''); }, gone = () => { if (on && Math.abs(scrollY - from) > 60) set(''); };
  document.addEventListener('keydown', key); document.addEventListener('pointerdown', away); addEventListener('scroll', gone, { passive: true }); addEventListener('resize', place);
  el.addEventListener('focusout', (e) => { if (on === 'card' && !el.contains(e.relatedTarget) && e.target.matches('a')) later(); });
  const ro = new ResizeObserver(place); ro.observe(document.body); ro.observe(row); place();
  return { place, tell: T.tell, destroy() { T.destroy(); clearTimeout(out); clearTimeout(t); ro.disconnect(); el.remove(); top.remove(); document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', away); removeEventListener('scroll', gone); removeEventListener('resize', place); } };
}
