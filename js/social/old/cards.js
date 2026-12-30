// the four profile cards, each laid out the way its own app shows a profile, in that app's light or dark. the words and
// numbers are what the public profiles said on 22 dec 2026: update PROFILE when they drift. linkedin hides its page behind
// a sign-in, so its card says only what this site already says
import { EASE, attrs } from './kit.js';

export const PROFILE = {
  LinkedIn: { head: 'Design engineer', place: 'Bengaluru, India' },
  Instagram: { bio: 'blr · digital logbook', followers: '591', following: '1,748' },
  X: { bio: 'Design eng', place: 'blr', followers: '335', following: '1,321' },
};
// each card's own height at full width; the takes that need one height for all stretch them
export const TALL = { LinkedIn: 282, GitHub: 226, Instagram: 330, X: 296 };
export const TINT = { LinkedIn: '#0a66c2', GitHub: '#1f2328', Instagram: '#e1306c', X: '#0f1419' };

export const CSS = `
.sc { --bg: #fff; --fg: #1f1d1b; --dim: rgba(31,29,27,.66); --cell: #eceeec; --ring: rgba(31,29,27,.12); --hair: rgba(31,29,27,.14); --w: 340px;
  position: relative; display: flex; flex-direction: column; width: var(--w); box-sizing: border-box; overflow: hidden; background: var(--bg); color: var(--fg); text-decoration: none; text-align: left; font: 400 14px/1.35 var(--ui); -webkit-tap-highlight-color: transparent; -webkit-touch-callout: none; user-select: none; -webkit-user-select: none; }
.sc * { box-sizing: border-box; } .sc p { margin: 0; } .sc img { display: block; object-fit: cover; -webkit-user-drag: none; } .sc b { font-weight: 600; }
.sc-me { border-radius: 50%; background: var(--bg); }
.sc-b { width: 100%; flex: none; } .sc-b img { width: 100%; height: 100%; }
.sc-n { display: flex; align-items: center; gap: 5px; font: 600 19px/1.2 var(--ui); letter-spacing: -.01em; }
.sc-n svg { width: 18px; height: 18px; flex: none; }
.sc-d { color: var(--dim); } .sc-lk { color: var(--link); font-weight: 500; }
.sc-r { display: flex; align-items: center; gap: 14px; } .sc-r > span { display: flex; align-items: center; gap: 4px; } .sc-r svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.sc-go { display: grid; place-items: center; height: 36px; padding: 0 18px; border-radius: 18px; background: var(--btn); color: var(--on, #fff); font: 600 14.5px/1 var(--ui); transition: filter .16s, transform .16s ${EASE}; }
.sc:active .sc-go { transform: scale(.96); }
@media (hover: hover) and (pointer: fine) { .sc:hover .sc-go { filter: brightness(1.12); } .sc.gh:hover .sc-t > svg { transform: translate(3px, -3px); color: var(--fg); } }
/* linkedin */
.sc.li { --btn: #0a66c2; --link: #0a66c2; } .li .sc-b { height: 98px; background: #f4f7ff; } .li .sc-b img { object-position: 50% 40%; }
.li .sc-me { position: relative; width: 88px; height: 88px; margin: -56px 0 0 18px; border: 4px solid var(--bg); }
.li .sc-in { padding: 8px 20px 18px; display: flex; flex-direction: column; flex: 1; } .li .sc-n svg { color: var(--link); }
.li .sc-in p:nth-of-type(2) { margin-top: 3px; font-size: 15px; } .li .sc-in p:nth-of-type(3) { margin-top: 3px; font-size: 13.5px; }
.li .sc-r { margin-top: auto; padding-top: 12px; gap: 8px; } .li .sc-go { flex: 1; justify-content: center; } .li .sc-go + .sc-go { background: none; box-shadow: inset 0 0 0 1.2px var(--link); color: var(--link); }
/* github: a year of squares, planted */
.gh { justify-content: space-between; } .gh .sc-g { --c: calc((var(--w) - 36px - 14 * 4.4px) / 15); display: grid; grid-template-columns: repeat(15, var(--c)); grid-auto-rows: var(--c); gap: 4.4px; margin: auto; padding-top: 6px; }
.sc-g i { border-radius: 3.4px; background: var(--cell); } .sc-g i b { display: block; height: 100%; border-radius: inherit; background: var(--g); }
.sc-t { display: flex; align-items: center; justify-content: space-between; padding: 0 20px 17px; } .sc-t b { display: block; font: 600 16px/1.3 var(--ui); } .sc-t svg { width: 19px; height: 19px; color: var(--dim); transition: transform .3s ${EASE}, color .2s; }
/* instagram */
.sc.ig { --btn: #4a5df9; --link: #385898; } .ig .sc-top { display: flex; align-items: center; gap: 18px; padding: 18px 18px 0; }
.ig .sc-ring { position: relative; flex: none; width: 78px; height: 78px; display: grid; place-items: center; } .ig .sc-me { width: 66px; height: 66px; }
.ig .sc-ring svg { position: absolute; inset: 0; transform: rotate(-90deg); } .ig .sc-ring circle { fill: none; stroke: #e1306c; stroke-width: 2.4; stroke-linecap: round; }
.ig .sc-h { font: 600 17px/1.2 var(--ui); } .ig .sc-c { display: flex; gap: 20px; margin-top: 8px; font-size: 13px; line-height: 1.25; color: var(--dim); } .ig .sc-c b { display: block; font-size: 16px; color: var(--fg); }
.ig .sc-bio { padding: 10px 18px 12px; } .ig .sc-go { height: 34px; margin: 0 18px 14px; border-radius: 10px; }
.ig .sc-ph { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2px; margin-top: auto; overflow: hidden; } .ig .sc-ph img { width: 100%; aspect-ratio: 1; }
/* x */
.sc.x { --btn: #0f1419; --link: #1777c2; } .x .sc-b { height: 106px; background: #04060f; }
.x .sc-top { display: flex; justify-content: space-between; align-items: flex-start; padding: 0 16px; } .x .sc-me { position: relative; width: 78px; height: 78px; margin-top: -40px; border: 4px solid var(--bg); } .x .sc-go { margin-top: 12px; }
.x .sc-in { display: flex; flex-direction: column; flex: 1; padding: 5px 18px 18px; } .x .sc-n svg { color: #1d9bf0; } .x .sc-in > p:nth-of-type(3) { margin: 9px 0 5px; font-size: 15px; } .x .sc-r + .sc-r { margin-top: auto; padding-top: 8px; gap: 18px; } .x .sc-r b { color: var(--fg); }
:root[data-theme="dark"] .sc { --bg: #15161b; --fg: #f1efe8; --dim: rgba(241,239,232,.66); --cell: #262932; --ring: rgba(241,239,232,.16); --hair: rgba(241,239,232,.18); }
:root[data-theme="dark"] .sc.li { --btn: #71b7fb; --on: #0b1a2a; --link: #71b7fb; } :root[data-theme="dark"] .sc.ig { --link: #b3c4ff; } :root[data-theme="dark"] .sc.x { --btn: #eff3f4; --on: #0f1419; --link: #58b4f4; --bg: #0b0c0f; }
.sc-ring-in { position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 0 0 1px var(--ring); pointer-events: none; z-index: 3; }
`;

const A = '/assets/social/';
const pic = (n, w, cls = '', hh = w) => `<picture><source srcset="${A}${n}.avif" type="image/avif"><img${cls ? ` class="${cls}"` : ''} src="${A}${n}.webp" alt="" width="${w}" height="${hh}" decoding="async" draggable="false"></picture>`;
const PIN = '<svg viewBox="0 0 24 24"><path d="M12 21c4.5-4.4 7-7.8 7-11a7 7 0 1 0-14 0c0 3.2 2.5 6.6 7 11z"/><path d="M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"/></svg>';
const LINK = '<svg viewBox="0 0 24 24"><path d="M9.5 14.5l5-5"/><path d="M11 6.5l1-1a4.6 4.6 0 0 1 6.5 6.5l-1 1"/><path d="M13 17.5l-1 1a4.6 4.6 0 0 1-6.5-6.5l1-1"/></svg>';
const TICK = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 1.5l2.7 2 3.3-.2 1 3.2 2.7 2-1.1 3.2 1.1 3.2-2.7 2-1 3.2-3.3-.2-2.7 2-2.7-2-3.3.2-1-3.2-2.7-2 1.1-3.2L2.3 8.5l2.7-2 1-3.2 3.3.2z"/><path d="M8.2 11.9l2.7 2.7 5-5.3" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const TULIPS = ['...............', '.3.3.......4.4.', '.333..2.2..444.', '..3...222...4..', '..1....2....1..', '.11...11....11.', '..1....1....1..'];
const LEAF = { 1: '#9be9a8', 2: '#40c463', 3: '#30a14e', 4: '#216e39' };
const L = PROFILE.LinkedIn, I = PROFILE.Instagram, T = PROFILE.X;
const BODY = {
  LinkedIn: () => `<div class="sc-b">${pic('banner-in', 720, '', 234)}</div>${pic('me', 88, 'sc-me sc-pop')}<div class="sc-in"><p class="sc-n">Soumik Halder</p><p>${L.head}</p><p class="sc-d">${L.place} · <span class="sc-lk">soumik.design</span></p><div class="sc-r"><span class="sc-go">Connect</span><span class="sc-go">Message</span></div></div>`,
  GitHub: (s, icon) => `<div class="sc-g">${TULIPS.map((r, y) => [...r].map((c, x) => `<i>${LEAF[c] ? `<b data-d="${x * 14 + (6 - y) * 42}" style="--g:${LEAF[c]}"></b>` : ''}</i>`).join('')).join('')}</div><div class="sc-t"><span><b>Soumik Halder</b><span class="sc-d">${s.handle}</span></span>${icon('out')}</div>`,
  Instagram: (s) => `<div class="sc-top"><span class="sc-ring"><svg viewBox="0 0 78 78"><circle cx="39" cy="39" r="37" pathLength="1"/></svg>${pic('me', 66, 'sc-me')}</span><div><p class="sc-h">${s.handle}</p><div class="sc-c"><span><b>${I.followers}</b>followers</span><span><b>${I.following}</b>following</span></div></div></div><p class="sc-bio">${I.bio}<br><span class="sc-lk">soumik.design</span></p><span class="sc-go">Follow</span><div class="sc-ph">${[1, 2, 3].map((n) => pic(`post-${n}`, 130)).join('')}</div>`,
  X: (s) => `<div class="sc-b">${pic('banner-x', 720, '', 240)}</div><div class="sc-top">${pic('me', 78, 'sc-me sc-pop')}<span class="sc-go">Follow</span></div><div class="sc-in"><p class="sc-n">Soumik ${TICK}</p><p class="sc-d">@${s.handle}</p><p>${T.bio}</p><div class="sc-r sc-d"><span>${PIN}${T.place}</span><span>${LINK}<span class="sc-lk">soumik.design</span></span></div><div class="sc-r sc-d"><span><b>${T.following}</b> Following</span><span><b>${T.followers}</b> Followers</span></div></div>`,
};
const CLS = { LinkedIn: 'li', GitHub: 'gh', Instagram: 'ig', X: 'x' };
export const card = (s, icon, { still, head = '' } = {}) => `<a class="sc ${CLS[s.label]}" data-k="${s.label}" draggable="false" ${attrs(s)}${still ? ' tabindex="-1" aria-hidden="true"' : ''}>${head}${BODY[s.label](s, icon)}<i class="sc-ring-in"></i></a>`;

// the same card as something to look at: only its own buttons leave for the app, so a stray tap on it goes nowhere
export const face = (s, icon) => {
  const go = (t) => `<a class="sc-go" href="${s.href}" target="_blank" rel="noopener me" aria-label="${t} on ${s.label} (opens in a new tab)">${t}</a>`;
  const body = BODY[s.label](s, icon).replace(/<span class="sc-go">([^<]*)<\/span>/g, (_, t) => go(t));
  return `<div class="sc ${CLS[s.label]}" role="group" aria-label="${s.label}, ${s.handle}">${s.label === 'GitHub' ? body.replace(/<svg(?![\s\S]*<svg)[\s\S]*<\/svg>/, go('Follow')) : body}</div>`;
};

// a card's own small moment as it arrives
export function play(c, wait = 0) {
  const go = (n, from, d, ms, easing = 'cubic-bezier(.3, 1.4, .5, 1)') => n.animate([from, { opacity: 1, transform: 'none' }], { duration: ms, delay: wait + d, easing, fill: 'backwards' });
  c.querySelectorAll('.sc-g b').forEach((n) => go(n, { opacity: 0, transform: 'scale(.3)' }, 60 + +n.dataset.d, 260));
  c.querySelectorAll('.sc-pop').forEach((n) => go(n, { opacity: 0, transform: 'translateY(16px) scale(.7)' }, 60, 520));
  c.querySelectorAll('.sc-ph img').forEach((n, i) => go(n, { opacity: 0, transform: 'scale(1.12)' }, 80 + i * 60, 460, EASE));
  c.querySelectorAll('.sc-ring circle').forEach((n) => n.animate([{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: 760, delay: wait + 80, easing: EASE, fill: 'backwards' }));
  c.querySelectorAll('.sc-b img').forEach((n) => n.animate([{ transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 900, delay: wait, easing: EASE, fill: 'backwards' }));
}
