// the visit counter: the total beside the last four weeks as hairline bars. run a finger or the pointer along them
// (or arrow keys) and the line reads that day ("412 visits on tue 2 dec"), with a quiet note per day, higher on busier
// ones. the line itself is a button: press it and the card of where visitors are opens out of it (places.js)
import { fmt, plural, sinceText, useCss, onReveal, mountReel } from './shared.js';
import { card } from './places.js';

const CSS = `
.vc2 { display: inline-flex; align-items: center; gap: 10px; min-height: 44px; font: 400 13px/1.25 var(--f-sans); color: var(--f-ink3); }
.vc2-chart {
  position: relative;
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 44px;
  padding: 15px 0;
  box-sizing: border-box;
  cursor: ew-resize;
  touch-action: pan-y;
  -webkit-tap-highlight-color: transparent;
  outline: none;
}
.vc2-chart:focus-visible { outline: 2px solid var(--f-ink); outline-offset: -6px; border-radius: 6px; }
.vc2-bar {
  flex: none;
  width: 2px;
  height: max(2px, calc(var(--h) * 15px));
  border-radius: 1px;
  background: color-mix(in oklab, var(--f-ink) 34%, transparent);
  transform-origin: 50% 100%;
  transition: background-color 120ms var(--f-ease);
}
.vc2-bar[data-last] { background: color-mix(in oklab, var(--f-ink) 78%, transparent); }
.vc2-bar[data-zero] { background: var(--f-line); }
.vc2[data-scrub] .vc2-bar { background: color-mix(in oklab, var(--f-ink) 14%, transparent); }
.vc2[data-scrub] .vc2-bar[data-on] { background: var(--f-ink); transition: none; }
@media (prefers-reduced-motion: no-preference) {
  .vc2:not(.is-go) .vc2-bar { transform: scaleY(0); }
  .vc2.is-go .vc2-bar { transition: transform 560ms var(--f-ease) calc(var(--i) * 14ms), background-color 120ms var(--f-ease); }
}
.vc2-say { display: inline-grid; white-space: nowrap; }
.vc2-say > span { grid-area: 1 / 1; display: inline-flex; align-items: center; gap: .3em; }
.vc2-n { font-weight: 500; color: var(--f-ink); }
.vc2-day { opacity: 0; }
.vc2[data-scrub] .vc2-all { opacity: 0; }
.vc2[data-scrub] .vc2-day { opacity: 1; }
@media (prefers-reduced-motion: no-preference) {
  .vc2-say > span { transition: opacity 160ms var(--f-ease); }
}
@media (hover: hover) and (pointer: fine) {
  .vc2-chart:hover ~ .vc2-say, .vc2[data-scrub] .vc2-say { color: var(--f-ink2); }
}
@media (max-width: 720px) {
  .sf-vis .vc2 { display: flex; width: 100%; justify-content: space-between; gap: 12px; }
  .sf-vis .vc2-say { justify-items: end; }
  .sf-vis .vc2-say > span { justify-content: flex-end; }
}
@media (max-width: 359px) {
  .sf-vis .vc2 { gap: 8px; font-size: 12.5px; }
  .sf-vis .vc2-chart { gap: 1px; }
}
.vc2-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
`;

const DAY = 864e5;
const wd = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' });
const dm = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

// `more` turns the line into a disclosure button and hands it over: more({ btn, root, reduced }) returns its cleanup
export const mount = (el, d, { reduced = false } = {}) => mountDays(el, d, { reduced, more: (o) => card({ ...o, visits: d }) });

const MORE_CSS = `
.sf-vis .vc2-more { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 2px; color: inherit; cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; transition: color 180ms var(--f-ease), transform 150ms var(--f-ease); }
.vc2-more:active { transform: scale(.98); }
.vc2-more svg { flex: none; width: 12px; height: 12px; color: var(--f-ink3); transition: color 180ms var(--f-ease); }
@media (prefers-reduced-motion: no-preference) { .vc2-more svg { transition: transform 420ms var(--f-morph), color 180ms var(--f-ease); } }
.vc2-more[aria-expanded="true"] svg { transform: rotate(180deg); color: var(--f-ink); }
.vc2-more[aria-expanded="true"] .vc2-say, .vc2-more[aria-expanded="true"] .vc2-n { color: var(--f-ink); }
@media (hover: hover) and (pointer: fine) {
  .vc2-more:hover .vc2-say { color: var(--f-ink2); }
  .vc2-more:hover svg { color: var(--f-ink); }
}
`;
const CHEVRON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

export function mountDays(el, d, { reduced = false, more = null } = {}) {
  useCss('vc-css-2', CSS);
  if (more) useCss('vc-css-2-more', MORE_CSS);
  const vStr = fmt(d.views);
  const since = sinceText(d.since);
  const visits = plural(d.views, 'visit', 'visits');

  // the bars start at the first day with anything in it
  let days = Array.isArray(d.days) ? d.days.slice() : [];
  const first = days.findIndex((n) => n > 0);
  days = first < 0 ? [] : days.slice(first);
  const chart = days.length >= 3;
  const max = Math.max(1, ...days);
  const end = d.day ? new Date(d.day + 'T00:00:00Z') : new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00Z');
  const last = days.length - 1;

  // 'today' and 'yesterday' only when they are: a day-old cached answer keeps its dates
  const today = Date.parse(new Date().toISOString().slice(0, 10) + 'T00:00:00Z');
  const when = (i) => {
    const t = new Date(end - (last - i) * DAY);
    const ago = Math.round((today - t) / DAY);
    if (ago === 0) return 'today';
    if (ago === 1) return 'yesterday';
    return `on ${wd.format(t).toLowerCase()} ${dm.format(t).toLowerCase()}`;
  };
  const dayText = (i) => `${fmt(days[i])} ${plural(days[i], 'visit', 'visits')} ${when(i)}`;
  const dayHtml = (i) => `<b class="vc2-n">${fmt(days[i])}</b><span>${plural(days[i], 'visit', 'visits')} ${when(i)}</span>`;

  el.innerHTML =
    `<span class="vc2${reduced ? ' is-go' : ''}">` +
    (chart
      ? `<span class="vc2-chart" tabindex="0" role="slider" aria-label="Visits per day" aria-valuemin="1" aria-valuemax="${days.length}" aria-valuenow="${days.length}" aria-valuetext="${dayText(last)}">` +
        days.map((n, i) => `<span class="vc2-bar" style="--h:${(n / max).toFixed(3)};--i:${i}"${i === last ? ' data-last' : ''}${n ? '' : ' data-zero'}></span>`).join('') +
        `</span>`
      : '') +
    (more ? `<button type="button" class="vc2-more" aria-expanded="false" aria-label="${vStr} ${visits}${since ? ` ${since}` : ''}. Show more">` : '') +
    `<span class="vc2-say">` +
    `<span class="vc2-all"><span class="vc2-n" data-r></span><span>${visits}${since ? ` ${since}` : ''}</span></span>` +
    `<span class="vc2-day" aria-hidden="true"></span>` +
    `</span>` +
    (more ? `${CHEVRON}</button>` : '') +
    `</span>` +
    // the button already says it; without one, the reader gets the sentence the reel can't speak
    (more ? '' : `<span class="vc2-sr">${vStr} ${visits}${since ? ` ${since}` : ''}</span>`);

  const root = el.querySelector('.vc2');
  const reel = mountReel(root.querySelector('[data-r]'), [vStr], { reduced, duration: 760, stagger: 30 });
  let t = 0;
  const stop = onReveal(el, reduced, () => {
    root.classList.add('is-go');
    if (reduced) reel.reveal();
    else t = setTimeout(() => reel.reveal(), 160);
  });
  const unmore = more ? more({ btn: root.querySelector('.vc2-more'), root, reduced }) || (() => {}) : () => {};
  if (!chart) return () => { clearTimeout(t); stop(); unmore(); };

  const box = root.querySelector('.vc2-chart');
  const bars = [...box.children];
  const out = root.querySelector('.vc2-day');
  let on = -1;

  // hold the line at its widest day, so scrubbing never nudges the row beside it (measured once it's shown)
  const say = root.querySelector('.vc2-say');
  const widest = days.reduce((w, _, i) => (dayText(i).length > dayText(w).length ? i : w), 0);
  const raf = requestAnimationFrame(() => {
    if (on >= 0) return;
    out.innerHTML = dayHtml(widest);
    say.style.minWidth = Math.ceil(say.getBoundingClientRect().width) + 'px';
    out.replaceChildren();
  });

  const pick = (i, sound = true) => {
    i = Math.max(0, Math.min(last, i));
    if (i === on) return;
    if (on >= 0) bars[on].removeAttribute('data-on');
    on = i;
    bars[i].setAttribute('data-on', '');
    root.setAttribute('data-scrub', '');
    out.innerHTML = dayHtml(i);
    box.setAttribute('aria-valuenow', String(i + 1));
    box.setAttribute('aria-valuetext', dayText(i));
    if (sound) {
      const r = bars[i].getBoundingClientRect();
      document.dispatchEvent(new CustomEvent('foot:scrub', { detail: { v: days[i] / max, x: (r.left + r.width / 2) / innerWidth } }));
    }
  };
  const done = () => {
    if (on >= 0) bars[on].removeAttribute('data-on');
    on = -1;
    root.removeAttribute('data-scrub');
  };
  const at = (x) => {
    const r = box.getBoundingClientRect();
    return Math.floor(((x - r.left) / r.width) * days.length);
  };

  let down = false;
  // hovering reads the days silently; a press, a drag or the keys play them
  const move = (e) => { if (e.pointerType === 'mouse' || down) pick(at(e.clientX), down); };
  const press = (e) => {
    down = true;
    try { box.setPointerCapture(e.pointerId); } catch {}
    pick(at(e.clientX));
  };
  const lift = (e) => { down = false; if (e.pointerType !== 'mouse') done(); };
  // a click leaves focus on the chart, but only keyboard focus holds a day
  const leave = (e) => { if (e.pointerType === 'mouse' && !box.matches(':focus-visible')) done(); };
  const key = (e) => {
    const k = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
    if (k) pick((on < 0 ? last : on) + k);
    else if (e.key === 'Home') pick(0);
    else if (e.key === 'End') pick(last);
    else if (e.key === 'Escape') { done(); return; }
    else return;
    e.preventDefault();
  };
  const focus = () => { if (box.matches(':focus-visible')) pick(on < 0 ? last : on, false); };

  box.addEventListener('pointermove', move);
  box.addEventListener('pointerdown', press);
  box.addEventListener('pointerup', lift);
  box.addEventListener('pointercancel', lift);
  box.addEventListener('pointerleave', leave);
  box.addEventListener('keydown', key);
  box.addEventListener('focus', focus);
  box.addEventListener('blur', done);

  return () => {
    clearTimeout(t);
    cancelAnimationFrame(raf);
    stop();
    unmore();
    box.removeEventListener('pointermove', move);
    box.removeEventListener('pointerdown', press);
    box.removeEventListener('pointerup', lift);
    box.removeEventListener('pointercancel', lift);
    box.removeEventListener('pointerleave', leave);
    box.removeEventListener('keydown', key);
    box.removeEventListener('focus', focus);
    box.removeEventListener('blur', done);
  };
}
