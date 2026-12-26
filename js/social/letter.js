// the letter: four profiles standing in one envelope, the way they'd come in the post. all four are in sight at once, one
// is pulled up and open, and the envelope itself is the email: the address is on its front, press it and it's copied.
// every card keeps its place in the pile, so nothing fades or flips. a card is opened by sliding the ones in front of it
// down, one number, 0 to 3, that a finger holds one to one: drag the pile, or tap the edge you want
import { h, addStyle, nests } from './kit.js';
import { overlay, motion, clamp, lerp, ss, copyText, EMAIL, mail, SHARED } from './phone.js';
import { PROFILE, TICK, pic } from './cards.js';
import { MAIL } from './mail.js';
import { draft } from './wordmark.js';

// springs with no overshoot, as [stiffness, damping]
const SOFT = [300, 34.5], COME = [340, 37];
const DIP = 24, FOOT = 86;
const GARDEN = ['.......4.4.4...', '..3.3..44444...', '..333..34443..2', '...2....333..22', '...1.....3....1', '.1.11..2.3.2.11', '..11....232...1', '121121122321121'];
const CSS = `
.lte .ph-scrim { background: rgba(255,255,255,.82); -webkit-backdrop-filter: blur(22px) saturate(1.7); backdrop-filter: blur(22px) saturate(1.7); } :root[data-theme="dark"] .lte .ph-scrim { background: rgba(6,7,10,.6); }
.lte { --paper: #fff; --edge: rgba(31,29,27,.1); --fold: rgba(31,29,27,.085); } :root[data-theme="dark"] .lte { --paper: #22242c; --edge: rgba(255,255,255,.15); --fold: rgba(0,0,0,.24); }
.lte button { padding: 0; border: 0; background: none; cursor: pointer; } .lte p { margin: 0; } .lte img, .lte svg { display: block; } .lte img { -webkit-user-drag: none; }
.lte-b { position: absolute; will-change: transform, opacity; touch-action: none; }
/* only the things you can see take a touch: the space round them is the page, and on a short phone, the cross */
.lte-b { pointer-events: none; } .lte-c, .lte-e { pointer-events: auto; touch-action: none; }
.lte-s { position: absolute; left: 10px; right: 10px; bottom: 6px; border-radius: 26px; box-shadow: 0 2px 8px rgba(31,29,27,.08), 0 30px 60px -18px rgba(31,29,27,.38), 0 60px 90px -40px rgba(31,29,27,.4); } :root[data-theme="dark"] .lte-s { box-shadow: 0 30px 70px -14px #000; }
.lte-w { position: absolute; left: -30px; right: -30px; top: -40px; overflow: hidden; }
.lte-c { position: absolute; left: 40px; right: 40px; top: 40px; border-radius: 26px; background: var(--bg); color: var(--fg); will-change: transform; box-shadow: 0 -1px 2px rgba(0,0,0,.1), 0 -10px 22px -8px rgba(0,0,0,.26); }
.lte-c::after { content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; box-shadow: inset 0 1px 0 var(--rim), inset 0 0 0 .5px var(--rim); }
.lte-li { --bg: linear-gradient(#1173d4, #0a62bd); --fg: #fff; --dim: rgba(255,255,255,.8); --rim: rgba(255,255,255,.34); --btn: #fff; --on: #0a5cb0; --line: 255,255,255; --ol: rgba(255,255,255,.95); --pt: #0d69c8; --fill: 255,255,255; --solid: #fff; } :root[data-theme="dark"] .lte-li { --bg: linear-gradient(#0d5298, #0a417b); --pt: #0b498a; --rim: rgba(255,255,255,.22); }
.lte-gh { --bg: #10151c; --fg: #fff; --dim: rgba(255,255,255,.68); --rim: rgba(255,255,255,.2); --btn: #238636; --on: #fff; }
.lte-ig { --bg: #fff; --fg: #1f1d1b; --dim: rgba(31,29,27,.64); --rim: rgba(31,29,27,.1); --btn: #4a5df9; --on: #fff; } :root[data-theme="dark"] .lte-ig { --bg: #1a1b21; --fg: #f1efe8; --dim: rgba(241,239,232,.66); --rim: rgba(255,255,255,.16); }
.lte-x { --bg: #04060d; --fg: #fff; --dim: rgba(255,255,255,.7); --rim: rgba(255,255,255,.22); --btn: #fff; --on: #0f1419; }
.lte .lte-h { position: absolute; z-index: 3; left: 0; top: 0; width: 100%; display: flex; align-items: center; justify-content: flex-end; padding: 0 20px; border-radius: 26px 26px 0 0; font: 500 15px/1 var(--ui); } .lte-h span { color: var(--dim); }
.lte-a { position: absolute; left: 0; right: 0; overflow: hidden; } .lte-a > * { will-change: transform; }
.lte-bp { height: 100%; } .lte-li .lte-a::before { content: ''; position: absolute; inset: 0; background: repeating-linear-gradient(90deg, rgba(255,255,255,.1) 0 .5px, transparent .5px 14px) -1px 0, repeating-linear-gradient(rgba(255,255,255,.1) 0 .5px, transparent .5px 14px); -webkit-mask: linear-gradient(transparent, #000 30%, #000 70%, transparent); mask: linear-gradient(transparent, #000 30%, #000 70%, transparent); }
.lte-g { display: grid; grid-template-columns: repeat(15, 1fr); position: absolute; left: 20px; right: 20px; } .lte-g i { aspect-ratio: 1; border-radius: 22%; background: rgba(255,255,255,.065); } .lte-g i[style] { background: var(--g); }
.lte-ph { display: grid; grid-template-columns: 2fr 1fr; grid-template-rows: 1fr 1fr; gap: 3px; height: 100%; } .lte-ph picture { position: relative; overflow: hidden; } .lte-ph picture:first-child { grid-row: 1 / 3; } .lte-ph img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.lte-x .lte-a { border-radius: 26px 26px 0 0; } .lte-x .lte-a img { position: absolute; width: 100%; height: 108%; object-fit: cover; object-position: 84% 50%; } .lte-x .lte-a::after { content: ''; position: absolute; inset: 0; background: linear-gradient(rgba(4,6,13,.86), rgba(4,6,13,.6) 40px, rgba(4,6,13,0) 86px, rgba(4,6,13,0) 74%, #04060d); }
.lte-f { position: absolute; left: 18px; right: 18px; height: ${FOOT}px; display: flex; align-items: center; gap: 12px; } .lte-f > i { position: relative; flex: none; } .lte-f > i img { width: 52px; height: 52px; border-radius: 50%; } .lte-f > i::after { content: ''; position: absolute; inset: 0; border-radius: 50%; box-shadow: inset 0 0 0 1px rgba(128,128,128,.3); }
.lte-ig .lte-f > i { box-shadow: 0 0 0 2.5px var(--bg), 0 0 0 4.5px #e1306c; border-radius: 50%; margin: 0 3px; }
.lte-f > span { flex: 1; min-width: 0; } .lte-n { display: flex; align-items: center; gap: 5px; font: 600 18px/23px var(--ui); letter-spacing: -.012em; white-space: nowrap; } .lte-n svg { width: 18px; height: 18px; color: #1d9bf0; } .lte-f p + p { color: var(--dim); font-size: 14px; line-height: 19px; white-space: nowrap; }
.lte .lte-f > a { flex: none; height: 44px; padding: 0 20px; display: grid; place-items: center; border-radius: 22px; background: var(--btn); color: var(--on); font: 600 15px/1 var(--ui); transition: scale .14s cubic-bezier(.23, 1, .32, 1); } .lte-f > a:active { scale: .96; }
.lte-e { position: absolute; left: 0; right: 0; bottom: 0; color: var(--ink); } .lte-e > svg { position: absolute; inset: 0; overflow: visible; } .lte-v { filter: drop-shadow(0 -1px 1px rgba(0,0,0,.09)) drop-shadow(0 -5px 9px rgba(0,0,0,.17)); }
.lte-m { position: absolute; left: 0; right: 0; bottom: 8px; height: 56px; display: flex; } .lte .lte-m button { display: flex; align-items: center; color: inherit; font: 500 var(--fs)/1 var(--ui); letter-spacing: -.012em; } .lte .lte-m .em-c { flex: 1; justify-content: space-between; padding: 0 12px 0 22px; text-align: left; } .lte .lte-m .lte-o { width: 54px; justify-content: center; padding-right: 10px; } .lte-m svg { width: 20px; height: 20px; } .lte-m button:active { opacity: .55; }
.lte-i { position: absolute; left: 0; top: 0; width: 24px; height: 24px; pointer-events: none; will-change: transform; } .lte-i svg { width: 24px; height: 24px; }
.lte .lte-k { position: absolute; display: grid; place-items: center; color: var(--ink-on); isolation: isolate; } .lte-k::before { content: ''; position: absolute; z-index: -1; inset: 4px 0; border-radius: 18px; background: var(--ink); } .lte-k svg { width: 19px; height: 19px; } .lte-k:active::before { opacity: .8; }
.lte.sm .lte-f { left: 14px; right: 14px; gap: 9px; } .lte.sm .lte-f > i img { width: 44px; height: 44px; } .lte.sm .lte-n { font-size: 15.5px; } .lte.sm .lte-m .em-c { padding: 0 6px 0 18px; } .lte.sm .lte-m .lte-o { width: 46px; } .lte.sm .lte-f p + p { font-size: 13px; } .lte.sm .lte-f > a { padding: 0 13px; font-size: 14px; }
@media (prefers-reduced-transparency: reduce) { .lte .ph-scrim { background: var(--card); -webkit-backdrop-filter: none; backdrop-filter: none; } }
`;

export function mount(ctx) {
  const { btn, list, icon, reduced } = ctx, style = addStyle(SHARED + MAIL + CSS), I = PROFILE.Instagram;
  const LEAF = { 1: '#0f6a35', 2: '#1f9d48', 3: '#35c45c', 4: '#62e584' };
  const art = [
    '<div class="lte-bp"></div>',
    `<div class="lte-g">${GARDEN.map((r) => [...r].map((c) => (c === '.' ? '<i></i>' : `<i style="--g:${LEAF[c]}"></i>`)).join('')).join('')}</div>`,
    `<div class="lte-ph">${[1, 2, 3].map((n) => pic(`post-${n}`, 130)).join('')}</div>`, pic('banner-x', 720, '', 240)];
  const who = [['Soumik Halder', 'Design engineer'], ['Soumik Halder', ''], ['Soumik', `${I.followers} followers`], [`Soumik ${TICK}`, 'Design engineer']];
  const root = h(`<div class="ph lte" id="so-panel" role="dialog" aria-modal="true" aria-label="Find me elsewhere"><div class="ph-scrim"></div><button type="button" class="lte-k" aria-label="Close">${icon('close')}</button>
<div class="lte-b"><div class="lte-s"></div><div class="lte-w">${list.map((s, i) => `<div class="lte-c lte-${['li', 'gh', 'ig', 'x'][i]}"><button type="button" class="lte-h" aria-label="Show ${s.label}, ${s.handle}"><span>${i > 1 ? '@' : ''}${s.handle}</span></button><div class="lte-a">${art[i]}</div><div class="lte-f"><i>${pic('me', 52)}</i><span><p class="lte-n">${who[i][0]}</p>${who[i][1] ? `<p>${who[i][1]}</p>` : ''}</span><a href="${s.href}" target="_blank" rel="noopener me" draggable="false" aria-label="${i ? 'Follow' : 'Connect'} on ${s.label} (opens in a new tab)">${i ? 'Follow' : 'Connect'}</a></div></div>`).join('')}</div>
<div class="lte-e"><svg class="lte-v" aria-hidden="true"></svg><div class="lte-m"><button type="button" class="em-c" aria-label="Copy ${EMAIL}"><span class="em-s"><span>${EMAIL}</span><span aria-hidden="true">Copied, say hi</span></span><span class="em-s em-i">${icon('copy')}${icon('check')}</span></button><button type="button" class="lte-o" aria-label="Write an email">${icon('out')}</button></div></div></div>
${list.map((s) => `<i class="lte-i">${icon(s.label)}</i>`).join('')}<span class="ph-said" role="status"></span></div>`);
  document.body.append(root);
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const scrim = $('.ph-scrim'), x = $('.lte-k'), body = $('.lte-b'), under = $('.lte-s'), well = $('.lte-w'), cards = $$('.lte-c'), heads = $$('.lte-h'), arts = $$('.lte-a'), feet = $$('.lte-f'), env = $('.lte-e'), icons = $$('.lte-i'), copy = $('.em-c'), said = $('.ph-said');
  const put = (n, css) => Object.assign(n.style, css), px = (v) => `${v}px`;

  let W = 358, HEAD = 52, BODY = 250, EV = 96, top = 0, left = 0, wall = 0, nest = [], at = -1, rim = '';
  function lay(r) {
    W = Math.min(366, innerWidth - 24); left = (innerWidth - W) / 2; root.classList.toggle('sm', W < 330);
    const room = innerHeight - r.bottom - 14 - Math.min(26, innerHeight * .03), low = room < 540; HEAD = low ? 46 : 52; EV = low ? 88 : 98;
    const CH = Math.round(Math.min(312, room - HEAD * 3 - EV)), cw = W - 20, art = CH - HEAD - FOOT; BODY = CH - HEAD; wall = HEAD * 3 + CH; // where the envelope's shoulders are
    top = innerHeight - Math.min(26, innerHeight * .03) - wall - EV; nest = nests(btn);
    put(body, { left: px(left), top: px(top), width: px(W), height: px(wall + EV) }); put(well, { height: px(wall + 40 + DIP + 10) }); put(under, { top: px(0) }); put(env, { height: px(EV) }); env.style.setProperty('--fs', px(Math.min(18, W / (W < 330 ? 21 : 19.5))));
    cards.forEach((n) => { n.style.height = px(CH + 60); }); heads.forEach((n) => { n.style.height = px(HEAD); }); feet.forEach((n) => { n.style.top = px(CH - FOOT); });
    arts.forEach((n, i) => put(n, i === 3 ? { top: '0px', height: px(HEAD + art + 6) } : { top: px(HEAD - (i === 0 ? 6 : 0)), height: px(art + (i === 0 ? 6 : 0)) }));
    const gap = 4.5, cell = Math.min((cw - 40 - gap * 14) / 15, (art - gap * 7) / 8), g = $('.lte-g'); put(g, { gridTemplateColumns: `repeat(15, ${cell}px)`, gap: px(gap), justifyContent: 'space-between' });
    const word = (cw - 46) / 2770 * 734 + 26; draft($('.lte-bp'), cw, art + 6); $('.lte-bp').style.paddingTop = px(Math.max(0, (art - word) / 2)); // in the middle of its board
    // the envelope: soft shoulders, a shallow v, and the two folds that run up to it
    const m = W / 2, e = $('.lte-v'); e.setAttribute('viewBox', `0 0 ${W} ${EV}`); e.setAttribute('width', W); e.setAttribute('height', EV);
    const v = `M0 15Q0 0 15 1.6L${m - 16} ${DIP - 1.6}Q${m} ${DIP + 1} ${m + 16} ${DIP - 1.6}L${W - 15} 1.6Q${W} 0 ${W} 15`, all = `${v}V${EV - 30}Q${W} ${EV} ${W - 30} ${EV}H30Q0 ${EV} 0 ${EV - 30}Z`;
    e.innerHTML = `<defs><linearGradient id="lte-l" x1="0" x2="1"><stop stop-color="var(--fold)" stop-opacity="0"/><stop offset="1" stop-color="var(--fold)"/></linearGradient><linearGradient id="lte-r" x1="1" x2="0"><stop stop-color="var(--fold)" stop-opacity="0"/><stop offset="1" stop-color="var(--fold)"/></linearGradient><clipPath id="lte-cl"><path d="${all}"/></clipPath></defs><path d="${all}" fill="var(--paper)"/><g clip-path="url(#lte-cl)"><path d="M0 0L${m} ${DIP}L0 ${EV * .36}Z" fill="url(#lte-l)"/><path d="M${W} 0L${m} ${DIP}L${W} ${EV * .36}Z" fill="url(#lte-r)"/></g><path d="${all}" fill="none" stroke="var(--edge)" stroke-width=".7"/>`;
    rim = [1, -1].map((s) => { const X = (a) => (s > 0 ? a : W - a); return `M${m} ${DIP}L${X(W - 15)} 1.6Q${X(W)} 0 ${X(W)} 15V${EV - 30}Q${X(W)} ${EV} ${X(W - 30)} ${EV}H${m}`; });
    put(x, { left: px(r.left), top: px(r.top), width: px(r.width), height: px(r.height) });
  }

  // ---- how far each card has slid down, from the one number, and all of it coming up out of the envelope
  const down = (i, p) => i * HEAD + clamp(i - p) * BODY;
  const INKS = ['#fff', '#fff', '', '#fff'];
  function draw() {
    if (!nest.length) return; const o = clamp(show.x), p = clamp(place.x, 0, 3), y = pull.x + (1 - o) * 90;
    scrim.style.opacity = clamp(o * 1.4) * (1 - clamp(pull.x / 520) * .5); btn.style.opacity = o > .02 ? 0 : ''; x.style.opacity = clamp(o * 5); x.firstElementChild.style.cssText = `opacity:${ss(.3, .9, o)};transform:rotate(${(o - 1) * 90}deg)`;
    body.style.transform = `translate3d(0, ${y}px, 0)`; body.style.opacity = clamp(o * 3 - .2); under.style.opacity = o; under.style.top = `${lerp(wall - HEAD * .4, 0, o)}px`;
    cards.forEach((n, i) => {
      const d = lerp(wall - HEAD * .4 + i * 5, down(i, p), o); n.style.transform = `translate3d(0, ${d}px, 0)`;
      // the picture settles as its card clears
      // shut, it's only an edge: no scraps of picture in the next card's corners
      if (i < 3) arts[i].style.opacity = clamp((down(i + 1, p) - down(i, p) - HEAD) / 36);
      if (i) arts[i].firstElementChild.style.transform = `translate3d(0, ${clamp(i - p) * 14}px, 0)`;
      // the pill's own icons go to the cards, the lowest first, and stay on them
      const lag = (3 - i) * .05, fl = clamp((o - lag) / .66), t = fl * (2 - fl), k = icons[i], c = nest[i], over = lerp(c.y, top + y + d + HEAD / 2, t) > top + y + d; k.style.transform = `translate3d(${lerp(c.x, left + 10 + 32, t) - 12}px, ${lerp(c.y, top + y + d + HEAD / 2, t) - 12}px, 0) scale(${lerp(.75, .92, t)})`; k.style.color = over ? INKS[i] : ''; k.style.opacity = o > .02 ? 1 : 0;
    });
    const now = Math.round(p); if (now !== at) mark(now);
  }
  function mark(i) {
    const first = at < 0; at = i; heads.forEach((n, k) => n.setAttribute('aria-expanded', k === i)); feet.forEach((n, k) => { n.inert = k !== i; });
    if (!first && sh.isOpen) ctx.feel.tap?.();
  }
  const place = motion(draw), show = motion(draw), pull = motion(draw);
  const to = (i, v = null) => { i = clamp(i, 0, 3); if (reduced) place.set(i); else place.to(i, SOFT, null, v); };

  let first = 0;
  const sh = overlay(ctx, { root,
    show(r) {
      if (show.x < .02) { btn.style.opacity = ''; lay(r); at = -1; place.set(first); clear(); }
      if (reduced) { pull.set(0); show.set(1); root.animate([{ opacity: 0 }, { opacity: 1 }], 140); return; }
      pull.to(0, COME); show.to(1, [210, 28]);
    },
    hide(instant, after) { if (instant) { show.set(0); pull.set(0); after(); return; } show.to(0, COME, after); if (pull.x) pull.to(0, COME); },
  });

  // ---- hands: the pile moves with the finger, one to one. past the first card, down puts it all away
  let g = null, moved = 0;
  body.addEventListener('pointerdown', (e) => { if (e.isPrimary && sh.isOpen) g = { id: e.pointerId, x: e.clientX, y: e.clientY, env: env.contains(e.target), on: false, log: [[e.timeStamp, e.clientY]] }; });
  body.addEventListener('pointermove', (e) => {
    if (!g || e.pointerId !== g.id) return; g.log.push([e.timeStamp, e.clientY]);
    if (!g.on) { if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 8) return; g.on = true; g.y = e.clientY; g.from = g.raw = place.x; g.was = pull.x; // a quick flick may be only this one reading
      try { body.setPointerCapture(e.pointerId); } catch {} if (!g.env) place.stop(); return; }
    const dy = e.clientY - g.y, raw = g.env ? 0 : g.from - (dy + g.was) / BODY, over = g.env ? g.was + dy : raw < 0 ? -raw * BODY : raw > 3 ? (3 - raw) * BODY : 0;
    pull.set(over < 0 ? over * .16 : over); if (!g.env && !reduced) place.set(clamp(raw, 0, 3)); g.raw = raw;
  });
  const lift = (e) => {
    if (!g || e.pointerId !== g.id) return; const q = g; g = null; if (!q.on) return; moved = performance.now();
    const b = q.log.at(-1), a = q.log.find((n) => b[0] - n[0] <= 100), dt = e.timeStamp - b[0] < 90 && b[0] - a[0] > 4 ? (b[0] - a[0]) / 1000 : 0, v = dt ? (b[1] - a[1]) / dt : 0;
    if (e.type === 'pointerup' && pull.x > 0 && pull.x + v * .16 > 110) { sh.close(); return; }
    if (reduced) pull.set(0); else pull.to(0, SOFT, null, pull.x ? v : 0);
    if (q.env) return;
    // where the flick was heading, never more than one card along
    const home = Math.round(q.from), aim = clamp(q.raw, 0, 3) - v / BODY * .16, far = Math.abs(aim - home); to(far > .3 ? (far > 1.5 ? Math.round(clamp(q.raw, 0, 3)) : home + Math.sign(aim - home)) : home, pull.x ? null : -v / BODY);
  };
  body.addEventListener('pointerup', lift); body.addEventListener('pointercancel', lift);
  root.addEventListener('click', (e) => { if (performance.now() - moved < 350) { e.preventDefault(); e.stopPropagation(); } }, true);
  root.addEventListener('dragstart', (e) => e.preventDefault());
  heads.forEach((n, i) => { n.addEventListener('click', () => to(i)); n.addEventListener('focus', () => { if (n.matches(':focus-visible')) to(i); }); });
  root.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); to(at + d); } });
  scrim.addEventListener('click', () => sh.close()); x.addEventListener('click', () => sh.close());

  // ---- the address. copied: it says so, and a glint leaves the v both ways and meets under it
  let t = 0; const clear = () => { clearTimeout(t); copy.classList.remove('done'); said.textContent = ''; };
  copy.addEventListener('click', async () => {
    const ok = await copyText(EMAIL); clear(); said.textContent = ok ? 'Email address copied' : `Copy failed. The address is ${EMAIL}`;
    if (!ok) { getSelection()?.selectAllChildren(copy.querySelector('span span')); return; }
    copy.classList.add('done'); ctx.feel.sparkle?.(.5); t = setTimeout(clear, 2100); if (reduced) return;
    env.insertAdjacentHTML('beforeend', `<svg class="em-g" width="${W}" height="${EV}" viewBox="0 0 ${W} ${EV}" aria-hidden="true">${rim.map((d) => `<path pathLength="1000" d="${d}" stroke-dasharray="110 3000"/>`).join('')}</svg>`);
    const s = env.lastElementChild; Promise.all([...s.children].map((n) => n.animate([{ strokeDashoffset: 110, opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .75 }, { strokeDashoffset: -940, opacity: 0 }], { duration: 760, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'both' }).finished)).then(() => s.remove(), () => {});
  });
  $('.lte-o').addEventListener('click', () => { location.href = mail; });

  // the pill opens on whichever of its icons was touched
  const ac = new AbortController();
  btn.addEventListener('click', (e) => { if (sh.isOpen) return; if (!e.detail) { first = 0; return; } const near = nests(btn).map((n) => Math.abs(n.x - e.clientX)); first = near.indexOf(Math.min(...near)); if (show.x > .02) to(first); }, { capture: true, signal: ac.signal });
  return { open: (o) => sh.open(o), close: sh.close, toggle: sh.toggle, destroy() { ac.abort(); clearTimeout(t); sh.drop(); [place, show, pull].forEach((s) => s.stop()); btn.style.opacity = ''; style.remove(); } };
}
