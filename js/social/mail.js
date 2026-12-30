// the email. it's soumik's, not a network's, so it isn't repeated: it sits once, beside Connect on the linkedin card, and
// opens in place like the footer's capsule. press Email and the button widens over the row into the address; press that
// and it's copied, a glint runs both ways round the rim and meets on the far side, and the row goes back by itself
import { copyText, EMAIL, mail } from './phone.js';

export const MAIL = `
.em { position: absolute; inset: 0; z-index: 2; display: flex; border-radius: var(--er, 18px); color: var(--on, #fff); visibility: hidden; clip-path: inset(0 0 0 var(--l, 50%) round var(--er, 18px)); opacity: 0; transition: clip-path .2s cubic-bezier(.32, .72, 0, 1), opacity .1s linear .1s, visibility 0s .2s; }
.em-on > .em { visibility: visible; opacity: 1; clip-path: inset(0 0 0 0 round var(--er, 18px)); transition: clip-path .32s cubic-bezier(.32, .72, 0, 1), opacity 0s; } .em-on.em-lit > .em { clip-path: none; }
.em-on > :not(.em) { color: transparent !important; transition: color .08s linear; }
.em::before { content: ''; position: absolute; inset: 0; border-radius: inherit; background: var(--btn); }
.em button { position: relative; display: flex; align-items: center; height: 100%; padding: 0; border: 0; background: none; color: inherit; font: 500 var(--ef, 14px)/1 var(--ui); letter-spacing: 0; text-align: left; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.em svg { display: block; width: 18px; height: 18px; } .em .em-c { flex: 1; min-width: 0; justify-content: space-between; padding-left: 16px; } .em .em-w { flex: none; width: 44px; justify-content: center; } .em-w svg, .em-i svg { opacity: .86; }
.em-s { display: grid; align-items: center; } .em-s > * { grid-area: 1 / 1; transition: opacity .16s, transform .22s cubic-bezier(.23, 1, .32, 1); white-space: nowrap; } .em-s > :last-child { opacity: 0; transform: translateY(5px); } .em-i > :last-child { transform: scale(.6); }
.em-c.done .em-s > :first-child { opacity: 0; transform: translateY(-5px); } .em-c.done .em-s > :last-child { opacity: 1; transform: none; }
.em button:active { opacity: .7; } .em button:focus-visible { outline: 2px solid currentColor; outline-offset: -4px; border-radius: inherit; }
.em-g { position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none; } .em-g path { fill: none; stroke: #fff; stroke-linecap: round; stroke-width: 2.2; filter: drop-shadow(0 0 2px #fff) drop-shadow(0 0 6px rgba(255, 216, 77, .95)); }
@media (prefers-reduced-motion: reduce) { .em, .em * { transition: none !important; } }
`;
// buttons, not links: on wide screens this sits inside a card that is itself a link
export const mailOver = (icon, tab = '') => `<span class="em"><button type="button" class="em-c"${tab} aria-label="Copy ${EMAIL}"><span class="em-s"><span>${EMAIL}</span><span aria-hidden="true">Copied, say hi</span></span><span class="em-s em-i">${icon('copy')}${icon('check')}</span></button><button type="button" class="em-w"${tab} aria-label="Write an email">${icon('out')}</button></span>`;

// host holds the buttons, the opener (.em-b) and the line that opens over them
export function bindMail(host, ctx, said) {
  const over = host.querySelector('.em'), opener = host.querySelector('.em-b'), c = host.querySelector('.em-c'), text = c.querySelector('span span'); let t = 0;
  over.inert = true;
  const quiet = (e) => { e.preventDefault(); e.stopPropagation(); };
  const close = () => { clearTimeout(t); if (!host.classList.contains('em-on')) return; const had = over.contains(document.activeElement); host.classList.remove('em-on', 'em-lit'); over.inert = true; if (had) opener.focus({ preventScroll: true }); t = setTimeout(() => c.classList.remove('done'), 200); };
  const open = () => { clearTimeout(t); c.classList.remove('done'); const h = host.getBoundingClientRect(), b = opener.getBoundingClientRect(); over.style.setProperty('--l', `${(b.left - h.left) * (host.offsetWidth / h.width)}px`); over.getBoundingClientRect(); over.inert = false; host.classList.add('em-on'); ctx.feel.tap?.(); if (opener.matches(':focus-visible')) c.focus({ preventScroll: true }); };
  function glint() {
    const w = over.offsetWidth, h = over.offsetHeight, r = h / 2, x = w - 58;
    const ways = [`M${x} 0H${w - r}A${r} ${r} 0 0 1 ${w - r} ${h}H${r}A${r} ${r} 0 0 1 ${r} 0H${x}`, `M${x} 0H${r}A${r} ${r} 0 0 0 ${r} ${h}H${w - r}A${r} ${r} 0 0 0 ${w - r} 0H${x}`];
    over.querySelector('.em-g')?.remove();
    over.insertAdjacentHTML('beforeend', `<svg class="em-g" style="width:${w}px;height:${h}px" viewBox="0 0 ${w} ${h}" aria-hidden="true">${ways.map((d) => `<path pathLength="1000" d="${d}" stroke-dasharray="70 2000"/>`).join('')}</svg>`);
    const svg = over.lastElementChild;
    Promise.all([...svg.children].map((p) => p.animate([{ strokeDashoffset: 70, opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .75 }, { strokeDashoffset: -470, opacity: 0 }], { duration: 720, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'both' }).finished)).then(() => svg.remove(), () => {});
  }
  opener.addEventListener('click', (e) => { quiet(e); open(); });
  over.addEventListener('click', quiet);
  host.querySelector('.em-w').addEventListener('click', () => { location.href = mail; });
  c.addEventListener('click', async () => {
    const ok = await copyText(EMAIL); clearTimeout(t);
    if (said) said.textContent = ok ? 'Email address copied' : `Copy failed. The address is ${EMAIL}`;
    if (!ok) { getSelection()?.selectAllChildren(text); return; }
    host.classList.add('em-lit'); c.classList.add('done'); if (!ctx.reduced) glint();
    const r = c.getBoundingClientRect(); ctx.feel.sparkle?.(r.right / innerWidth);
    t = setTimeout(() => { if (said) said.textContent = ''; host.classList.remove('em-lit'); over.getBoundingClientRect(); close(); }, 2100);
  });
  return { open, close, get isOpen() { return host.classList.contains('em-on'); }, stop: () => clearTimeout(t) };
}
