// ---- tray: over the map, how many came and who's here now (tops.js). under it, one small object that says where to find me: point at a
// network and the object itself becomes that profile, move along and it becomes the next. the envelope is the fifth: the email
import { useCss } from '../counter/shared.js';
import { SOCIALS, EMAIL } from '../../content.js';
import { icon } from '../../icons.js';
import { mountTop } from './tops.js';
import { CSS as CARDS, card, play } from '../../social/cards.js';

// a slow settle with no overshoot (a critically damped spring), so the box can be watched as it grows
const BAR = 52, REST = 252, SPRING = 'linear(0, .062 5%, .191, .475, .692, .829, .908, .952, .976, .988, 1)', OUT = 'cubic-bezier(.23, 1, .32, 1)';
const CSS = `
.tr-top { padding: 0 20px; margin-bottom: 26px; text-align: center; }
.tr-slot { height: ${BAR}px; } .dl-row .tr-top { margin-bottom: 30px; }
.ft[data-deck="tray"] .dl-row { margin-top: 28px; }
/* it lives on the page, not in the footer, whose link and button styles would reach into the cards. the ground is dark at
   every hour, so it is too */
.tray { --w: min(320px, 100vw - 24px); --bg: #11141d; --ink: #f2f2f0; --dim: rgba(242, 242, 240, .7); --wash: rgba(242, 242, 240, .1); --line: rgba(242, 242, 240, .12); position: absolute; z-index: 40; left: 0; top: 0; width: 0; height: 0; font: 400 14px/20px var(--ui); color: var(--ink); }
.tr-box { position: absolute; bottom: 0; left: 0; width: ${REST}px; height: ${BAR}px; transform: translateX(-50%); overflow: hidden; border-radius: 26px; }
/* at rest there's no object, only the icons on the ground; the surface comes with a card */
.tr-box::before, .tr-box::after { content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; opacity: 0; }
.tr-box::before { background: var(--bg); } .tr-box::after { z-index: 2; box-shadow: inset 0 0 0 1px var(--line); }
.tray[data-on] .tr-box { width: var(--w); box-shadow: 0 24px 60px -16px rgba(0, 0, 0, .65); } .tray[data-on] .tr-box::before, .tray[data-on] .tr-box::after { opacity: 1; }
.tr-strip { position: absolute; inset: 0; }
.tr-strip .sc { --w: min(320px, 100vw - 24px); position: absolute; top: 0; left: 50%; margin-left: calc(var(--w) / -2); background: none; visibility: hidden; opacity: 0; }
/* the shared cards, held in the dark whatever the page is, and trimmed to one button */
.tray .tr-box .tr-strip .sc { --fg: #f2f2f0; --dim: rgba(242, 242, 240, .66); --cell: #232834; --bg: #11141d; --ring: rgba(242, 242, 240, .16); background: none; }
.tray .tr-box .tr-strip .sc.li { --btn: #71b7fb; --on: #0b1a2a; --link: #71b7fb; } .tray .tr-box .tr-strip .sc.ig { --link: #b3c4ff; } .tray .tr-box .tr-strip .sc.x { --btn: #eff3f4; --on: #0f1419; --link: #58b4f4; }
.tray .sc-ring-in, .tray .li .sc-go + .sc-go { display: none; } .tray .li .sc-r { margin-top: 14px; } .tray .ig .sc-go { margin-bottom: 14px; } .tray .gh .sc-g { margin: 18px auto 16px; padding: 0; }
.tr-strip .sc[data-side="-1"] { transform: translateX(-14px); } .tr-strip .sc[data-side="1"] { transform: translateX(14px); }
.tray[data-on] .tr-strip .sc[data-side="0"] { visibility: visible; opacity: 1; }
.tr-bar { position: absolute; z-index: 1; left: 50%; width: ${REST}px; margin-left: -${REST / 2}px; bottom: 0; display: flex; align-items: center; height: ${BAR}px; padding: 0 6px; box-sizing: border-box; }
.tray button { border: 0; margin: 0; padding: 0; background: none; color: inherit; cursor: pointer; font: inherit; -webkit-tap-highlight-color: transparent; }
.tray a { -webkit-tap-highlight-color: transparent; }
.tr-ic { position: relative; display: grid; place-items: center; flex: 1; height: 44px; color: var(--dim); } .tr-ic svg { position: relative; width: 21px; height: 21px; } .tr-ic.at { color: var(--ink); }
.tr-dot { position: absolute; left: 0; top: 6px; width: 40px; height: 40px; border-radius: 50%; background: var(--wash); opacity: 0; } .tray[data-on] .tr-dot { opacity: 1; }
.tr-strip .tr-mail { padding: 22px 20px 8px; box-sizing: border-box; user-select: auto; -webkit-user-select: auto; }
.tr-mail .tr-h { color: var(--dim); }
.tr-mail .tr-at { margin: 6px 0 20px; font: 500 19px/26px var(--ui); letter-spacing: -.012em; user-select: all; overflow-wrap: anywhere; }
.tr-do { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.tray .tr-do > * { display: flex; align-items: center; justify-content: center; gap: 8px; height: 44px; border-radius: 22px; background: var(--ink); color: var(--bg); font: 500 15px/1 var(--ui); white-space: nowrap; text-decoration: none; } .tray .tr-do button { background: var(--wash); color: var(--ink); } .tr-do svg { width: 17px; height: 17px; }
.tr-sw { display: grid; } .tr-sw > * { grid-area: 1 / 1; display: flex; align-items: center; justify-content: center; gap: 8px; } .tr-sw > :last-child, [data-copied] .tr-sw > :first-child { opacity: 0; } [data-copied] .tr-sw > :last-child { opacity: 1; }
.tr-say { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.tray .tr-do > *:active { transform: scale(.97); } .tray :focus-visible { outline: 2px solid var(--ink); outline-offset: -3px; border-radius: 22px; } .tray .tr-do a:focus-visible { outline-color: var(--bg); outline-offset: -4px; }
@media (hover: hover) and (pointer: fine) { .tr-ic:hover { color: var(--ink); } }
@media (max-width: 560px) { .dl-row .tr-top { margin-bottom: 24px; } .ft[data-deck="tray"] .dl-row { margin-top: 22px; } }
@media (prefers-reduced-motion: no-preference) {
  /* closing is quicker than opening */
  .tr-box { transition: width 520ms ${SPRING}, height 520ms ${SPRING}, box-shadow 320ms ease; } .tray[data-on] .tr-box { transition-duration: 680ms, 680ms, 420ms; }
  .tr-box::before, .tr-box::after { transition: opacity 320ms ease 120ms; } .tray[data-on] .tr-box::before, .tray[data-on] .tr-box::after { transition: opacity 200ms ease; }
  /* what was there leaves first, then the next one comes in from the side you moved to */
  .tr-strip .sc { transition: opacity 180ms ease, transform 420ms ${OUT}, visibility 0s 180ms; }
  .tray[data-on] .tr-strip .sc[data-side="0"] { transition: opacity 380ms ease 110ms, transform 620ms ${OUT} 110ms, visibility 0s; }
  .tr-dot { transition: opacity 200ms ease; } .tray[data-slide] .tr-dot { transition: transform 560ms ${SPRING}, opacity 200ms ease; }
  .tr-sw > * { transition: opacity 180ms ease-out; } .tray .tr-do > * { transition: transform 160ms ease-out; } .tr-ic { transition: color 240ms ease; }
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
  el.innerHTML = `<div class="tr-box"><div class="tr-strip">${soc.map((s) => card(s, icon, { write: false })).join('')}<div class="sc tr-mail" id="tr-mail" role="group" aria-label="Email me"><p class="tr-h">Email me</p><p class="tr-at">${EMAIL}</p>
      <div class="tr-do"><button type="button"><span class="tr-sw"><span>${icon('copy')}Copy</span><span aria-hidden="true">${icon('check')}Copied</span></span></button><a href="mailto:${EMAIL}">Write${icon('out')}</a></div></div></div>
    <div class="tr-bar"><i class="tr-dot"></i>${soc.map((s) => `<a class="tr-ic" href="${s.href}" target="_blank" rel="noopener me" aria-label="${s.label}, ${s.handle} (opens in a new tab)">${icon(s.label)}</a>`).join('')}<button type="button" class="tr-ic" aria-label="Email me" aria-expanded="false" aria-controls="tr-mail">${icon('Email')}</button></div></div>
    <span class="tr-say" role="status"></span>`;
  document.body.append(el);
  const $ = (s) => el.querySelector(s), box = $('.tr-box'), bar = $('.tr-bar'), dot = $('.tr-dot'), copy = $('.tr-do button'), said = $('.tr-say'), cards = [...$('.tr-strip').children], keys = [...bar.querySelectorAll('.tr-ic')], hi = keys[soc.length], MAIL = soc.length;
  let at = -1, out = 0, into = 0, t = 0, from = 0, finger = false;
  cards.forEach((c, i) => { c.inert = true; if (i < MAIL) c.tabIndex = -1; });
  let placeRaf = 0;
  const placeNow = () => { placeRaf = 0; const r = slot.getBoundingClientRect(); el.style.transform = `translate(${Math.round(r.left + r.width / 2 + scrollX)}px, ${Math.round(r.bottom + scrollY)}px)`; };
  const place = () => { placeRaf ||= requestAnimationFrame(placeNow); };
  const set = (i) => {
    clearTimeout(out); clearTimeout(into); if (i === at) return;
    const was = at; at = i;
    // read key position and target card height before mutating DOM attributes/styles
    const dotX = i >= 0 ? keys[i].offsetLeft + keys[i].offsetWidth / 2 - 20 : 0;
    const nextH = i < 0 ? BAR : cards[i].offsetHeight + BAR;
    el.toggleAttribute('data-on', i >= 0); if (i >= 0 && was < 0) from = scrollY;
    el.toggleAttribute('data-slide', was >= 0 && i >= 0);
    if (i >= 0) {
      cards.forEach((c, n) => { c.dataset.side = Math.sign(n - i); });
      dot.style.transform = `translateX(${dotX}px)`;
      if (!x.reduced) play(cards[i], was < 0 ? 80 : 0);
    }
    box.style.height = `${nextH}px`;
    cards.forEach((c, n) => { c.inert = n !== i; }); keys.forEach((k, n) => k.classList.toggle('at', n === i)); hi.setAttribute('aria-expanded', String(i === MAIL));
  };
  const later = () => { clearTimeout(into); clearTimeout(out); out = setTimeout(() => { if (!el.contains(document.activeElement) || !document.activeElement.matches(':focus-visible')) set(-1); }, 320); };
  el.addEventListener('pointerdown', (e) => { finger = e.pointerType !== 'mouse'; }, true);
  keys.forEach((k, i) => {
    // a real move (not the bar coming back under a resting pointer), and a short pause before the first one opens
    k.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || !(e.movementX || e.movementY)) return; clearTimeout(out); if (at >= 0) set(i); else { clearTimeout(into); into = setTimeout(() => set(i), 90); } });
    k.addEventListener('focus', () => { if (k.matches(':focus-visible')) set(i); });
    // under a finger the icon only shows the card; the card is what leaves the site
    if (i < MAIL) k.addEventListener('click', (e) => { if (!finger) return; e.preventDefault(); set(at === i ? -1 : i); });
  });
  hi.addEventListener('click', (e) => { if (finger && at === MAIL) { set(-1); return; } set(MAIL); if (!e.detail) copy.focus({ preventScroll: true }); });
  box.addEventListener('pointerenter', () => clearTimeout(out));
  box.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') later(); });
  copy.addEventListener('click', async () => {
    clearTimeout(t); try { await navigator.clipboard.writeText(EMAIL); } catch { getSelection()?.selectAllChildren($('.tr-at')); said.textContent = 'Couldn’t copy. The address is selected'; return; }
    copy.setAttribute('data-copied', ''); said.textContent = 'Email address copied'; const r = copy.getBoundingClientRect(); document.dispatchEvent(new CustomEvent('foot:copied', { detail: { x: r.left + r.width / 2, glint: true } }));
    t = setTimeout(() => { copy.removeAttribute('data-copied'); said.textContent = ''; }, 2000);
  });
  const key = (e) => { if (e.key !== 'Escape' || at < 0) return; const back = el.contains(document.activeElement) && at === MAIL; set(-1); if (back) hi.focus({ preventScroll: true }); }, away = (e) => { if (at >= 0 && !el.contains(e.target)) set(-1); }, gone = () => { if (at >= 0 && Math.abs(scrollY - from) > 60) set(-1); };
  document.addEventListener('keydown', key); document.addEventListener('pointerdown', away); addEventListener('scroll', gone, { passive: true }); addEventListener('resize', place);
  el.addEventListener('focusout', (e) => { if (at >= 0 && e.relatedTarget && !el.contains(e.relatedTarget)) set(-1); });
  const ro = new ResizeObserver(place); ro.observe(row); placeNow();
  return { place: placeNow, tell: T.tell, destroy() { T.destroy(); cancelAnimationFrame(placeRaf); clearTimeout(out); clearTimeout(into); clearTimeout(t); ro.disconnect(); el.remove(); top.remove(); document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', away); removeEventListener('scroll', gone); removeEventListener('resize', place); } };
}
