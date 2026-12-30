// PROTOTYPE: who came and who's here now, over the footer's map, as something people do and not a line of text.
// ?top=cursors|island|wave|carets, the Dev panel's Footer tab, or [ and ]. flags, label, flowers, threads, replay and the plain sentence were rejected 27 dec
import { useCss, plural } from '../counter/shared.js';
import { country, fmt, people, note } from './world.js';

const CSS = `
.tp { position: relative; text-align: center; color: var(--f-ink); }
.sf .tp p { margin: 0; } .tp-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.ft[data-take="2"][data-deck="tray"] { position: relative; } /* what floats over the scene is measured from it */

/* cursors */
.tr-top.tp[data-k="cursors"] { margin-bottom: 8px; }
.tp-air { position: absolute; z-index: 5; left: 0; top: 0; width: 100%; pointer-events: none; overflow: clip; overflow-clip-margin: 60px; }
.tp-cur { position: absolute; left: 0; top: 0; color: var(--c); will-change: transform; } .tp-cur svg { display: block; width: 22px; height: 22px; filter: drop-shadow(0 1px 2px rgba(0, 0, 0, .22)); transform-origin: 3px 3px; }
.tp-cur > span { position: absolute; left: 17px; top: 19px; padding: 6px 12px 7px; border-radius: 4px 15px 15px 15px; background: var(--c); color: var(--on); font: 500 13.5px/17px var(--f-sans); font-variant-numeric: tabular-nums; white-space: nowrap; } .tp-cur[data-flip] > span { left: auto; right: 6px; border-radius: 15px 4px 15px 15px; }
.tp-cur[data-own] svg { opacity: 0; } /* your real pointer is right there: only the tag follows it */
.tp-bit { position: absolute; left: 0; top: 0; width: 6px; height: 6px; }

/* carets */
.tp[data-k="carets"] { min-height: 84px; }
.sf .tp-doc { display: inline-block; position: relative; max-width: 100%; font: 500 34px/1.24 var(--allo-head, var(--f-sans)); letter-spacing: -.02em; font-variant-numeric: tabular-nums; white-space: pre-wrap; min-height: 1.24em; }
.tp-pick { position: absolute; background: var(--c); opacity: .18; border-radius: 2px; pointer-events: none; }
.tp-car { position: absolute; left: 0; top: 0; width: 2px; background: var(--c); pointer-events: none; } .tp-car span { position: absolute; left: 0; bottom: 100%; padding: 3px 8px 4px; border-radius: 9px 9px 9px 0; background: var(--c); color: var(--on); font: 500 12px/15px var(--f-sans); letter-spacing: 0; white-space: nowrap; }
.tp[data-k="carets"] { padding-top: 22px; }

@media (max-width: 560px) { .sf .tp-doc { font-size: 25px; } .tp[data-k="carets"] { min-height: 100px; } }
@media (prefers-reduced-motion: no-preference) { .tp-car[data-idle] { animation: tp-blink 1.1s steps(1) infinite; } .tp-car { transition: transform 160ms cubic-bezier(.23, 1, .32, 1); } .tp-car[data-busy] { transition: none; } }
@keyframes tp-blink { 50% { background: transparent; } }
`;
const COL = [['#1f1d1b', '#fff'], ['#e8412f', '#fff'], ['#2f6fdb', '#fff'], ['#ffc42e', '#2a1d00'], ['#1f8a4c', '#fff']];
const tint = (i) => { const [c, on] = COL[i % COL.length]; return i ? `--c:${c};--on:${on}` : '--c:var(--f-ink);--on:var(--f-paper)'; };
const hidden = (x) => `<p class="tp-sr">${x.came}.${x.here ? ` ${x.here}.` : ''}</p>`;
const seen = (el, f) => { const io = new IntersectionObserver(([e]) => f(e.isIntersecting)); io.observe(el); return () => io.disconnect(); };

// ---- cursors: everyone here now, moving about the footer together. yours carries your number. press, and they come over for a high five.
// two windows of this site in one browser already see each other for real (BroadcastChannel); everyone else is a stand-in until there's
// a room for them on the server. stand-ins never answer for a real person: they only make up the number that's here
const ARROW = '<svg viewBox="0 0 22 22"><path d="M3.2 2.4 19 8.6a1 1 0 0 1-.1 1.9l-6.3 1.8a1 1 0 0 0-.7.7l-1.9 6.2a1 1 0 0 1-1.9 0L2 3.6a1 1 0 0 1 1.2-1.2z" fill="currentColor" stroke="var(--f-paper, #fff)" stroke-width="1.5"/></svg>';
function cursors(el, x, scene) {
  el.innerHTML = hidden(x); const air = document.createElement('div'); air.className = 'tp-air'; air.setAttribute('aria-hidden', 'true'); scene.append(air);
  const me = Math.random().toString(36).slice(2), room = 'BroadcastChannel' in window ? new BroadcastChannel('foot-cursors') : null, want = Math.min(5, x.d?.now || 1) - 1;
  let W = 0, H = 0, raf = 0, last = 0, on = false, sent = 0, tail = 0, hue = 1; const all = [], mouse = { x: 0, y: 0, in: false };
  const size = () => { const r = scene.getBoundingClientRect(), row = scene.querySelector('.dl-row').getBoundingClientRect(); W = document.documentElement.clientWidth; H = row.top - r.top - 24; const p = air.offsetParent?.getBoundingClientRect() || r; air.style.cssText = `left:${-p.left}px;top:${r.top - p.top}px;width:${W}px;height:${H}px`; };
  const make = (kind, a, b, id) => { const e = document.createElement('div'); e.className = 'tp-cur'; e.style.cssText = tint(kind === 'me' ? 0 : hue++ % 4 + 1); e.innerHTML = `${ARROW}<span>${kind === 'me' ? `You, visitor ${fmt(x.total)}` : 'Here now'}</span>`; air.append(e); const c = { e, kind, id, x: a, y: b, tx: a, ty: b, vx: 0, vy: 0, wait: 1 + Math.random() * 2, at: performance.now(), say: e.lastChild, w: e.lastChild.offsetWidth }; if (kind !== 'me' && !x.reduced) e.animate([{ opacity: 0, scale: .8 }, { opacity: 1, scale: 1 }], { duration: 220, easing: 'cubic-bezier(.23, 1, .32, 1)' }); all.push(c); return c; };
  const drop = (c) => { all.splice(all.indexOf(c), 1); if (x.reduced) return c.e.remove(); c.e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).finished.then(() => c.e.remove(), () => {}); };
  size(); const you = make('me', ...(x.phone ? [W * .04, H * .74] : [W * .7, H * .12])), SPOT = [[.14, .2], [.72, .5], [.3, .7], [.84, .16]];
  const fill = () => { const real = all.filter((c) => c.kind === 'real').length, sham = all.filter((c) => c.kind === 'sham'); while (sham.length > Math.max(0, want - real)) drop(sham.pop()); while (sham.length < Math.max(0, want - real)) { const [a, b] = SPOT[sham.length % 4]; sham.push(make('sham', a * W, b * H)); } };
  fill();
  const put = (c) => { c.e.style.transform = `translate3d(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px, 0)`; c.e.toggleAttribute('data-flip', !!c.left || c.x + c.w + 24 > W); };
  const roam = (c) => { c.left = false; for (let k = 0; k < 8; k++) { c.tx = 16 + Math.random() * (W - 130); c.ty = 6 + Math.random() * (H - 56); if (all.every((o) => o === c || Math.hypot(o.tx - c.tx, o.ty - c.ty) > 150)) break; } c.wait = 1.4 + Math.random() * 3.4; };
  const talk = (c, t, ms = 1500) => { clearTimeout(c.t); c.was ??= c.say.textContent; c.say.textContent = t; c.t = setTimeout(() => { c.say.textContent = c.was; }, ms); };
  // a high five: a few pixels fly off where the two points meet
  const clap = (a, b) => { note(.7, a); if (x.reduced) return; for (let i = 0; i < 12; i++) { const n = document.createElement('i'), q = i / 12 * 6.283 + Math.random() * .4, d = 26 + Math.random() * 34; n.className = 'tp-bit'; n.style.background = COL[i % 4 + 1][0]; air.append(n); n.animate([{ transform: `translate(${a}px, ${b}px)`, opacity: 1 }, { transform: `translate(${a + Math.cos(q) * d}px, ${b + Math.sin(q) * d}px)`, opacity: 1, offset: .7 }, { transform: `translate(${a + Math.cos(q) * d * 1.1}px, ${b + Math.sin(q) * d * 1.1 + 6}px)`, opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.16, 1, .3, 1)' }).finished.then(() => n.remove(), () => {}); } };
  const BESIDE = [[-14, 6, true], [-4, -46], [-34, 44, true], [70, -44]]; // each comes in on its own side, so the tags don't pile up
  const five = (a, b, from) => all.forEach((c, i) => { if (c === from || c.kind === 'me') return; if (c.kind === 'sham') { const [p, q, left] = BESIDE[(i - 1) % 4]; c.tx = a + p; c.ty = b + q; c.left = left; c.five = [a, b]; c.wait = 1.1; } });
  const step = (t) => {
    raf = 0; const dt = Math.min(.034, (t - last) / 1000 || .016); last = t;
    for (const c of [...all]) {
      if (c.kind === 'real' && t - c.at > 6000) { drop(c); fill(); continue; }
      if (c === you && mouse.in) { c.x = c.tx = mouse.x; c.y = c.ty = mouse.y; c.vx = c.vy = 0; put(c); continue; }
      const far = Math.hypot(c.tx - c.x, c.ty - c.y);
      if (c.five && far < 12) { clap(...c.five); talk(c, 'Hi!'); c.five = null; }
      if (c.kind === 'sham' && far < 3 && (c.wait -= dt) <= 0) roam(c);
      const k = c.kind === 'real' ? 170 : c.five ? 70 : 15, d = 2 * Math.sqrt(k); c.vx += ((c.tx - c.x) * k - c.vx * d) * dt; c.vy += ((c.ty - c.y) * k - c.vy * d) * dt; c.x += c.vx * dt; c.y += c.vy * dt; put(c);
    }
    if (on && !document.hidden) raf = requestAnimationFrame(step);
  };
  const go = () => { if (!on || document.hidden) return; if (x.reduced) return all.forEach((c) => { c.x = c.tx; c.y = c.ty; put(c); }); if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
  const send = (m) => room?.postMessage({ id: me, x: you.x / W, y: you.y / H, ...m });
  const at = (e) => {
    const r = air.getBoundingClientRect(), a = e.clientX - r.left, b = e.clientY - r.top, own = b > 0 && b < H && a > 0 && a < W, m = e.pointerType === 'mouse';
    if (m) { mouse.in = own; you.e.toggleAttribute('data-own', own); if (own) { mouse.x = a; mouse.y = b; you.x = you.tx = a; you.y = you.ty = b; if (x.reduced) put(you); } } else if (own && e.type === 'pointerdown') { you.tx = a; you.ty = b; if (x.reduced) { you.x = a; you.y = b; put(you); } }
    if (!own) return; const t = performance.now(); if (t - sent > 33 || e.type === 'pointerdown') { sent = t; send({ x: a / W, y: b / H, five: e.type === 'pointerdown' }); } else { clearTimeout(tail); tail = setTimeout(() => send({}), 40); } // and always where it came to rest
    if (e.type === 'pointerdown' && !x.reduced) five(a, b);
  };
  if (room) room.onmessage = ({ data: m }) => {
    if (!m || m.id === me) return; let c = all.find((o) => o.id === m.id); if (m.bye) { if (c) { drop(c); fill(); } return; }
    if (!c) { c = make('real', m.x * W, m.y * H, m.id); fill(); send({}); } // someone new: tell them where you are
    c.at = performance.now(); c.tx = m.x * W; c.ty = m.y * H; if (m.five) { clap(c.tx, c.ty); talk(c, 'Hi!'); } if (x.reduced) { c.x = c.tx; c.y = c.ty; put(c); }
  };
  const beat = setInterval(() => send({}), 900), bye = () => send({ bye: true }); send({}); all.forEach(put);
  addEventListener('pointermove', at, { passive: true }); addEventListener('pointerdown', at, { passive: true }); addEventListener('pagehide', bye); document.addEventListener('visibilitychange', go);
  const ro = new ResizeObserver(size); ro.observe(scene); const off = seen(scene, (v) => { on = v; size(); go(); });
  return { off() { clearTimeout(tail); clearInterval(beat); bye(); room?.close(); cancelAnimationFrame(raf); on = false; off(); ro.disconnect(); all.forEach((c) => clearTimeout(c.t)); air.remove(); removeEventListener('pointermove', at); removeEventListener('pointerdown', at); removeEventListener('pagehide', bye); document.removeEventListener('visibilitychange', go); } };
}

// ---- carets: the sentence is a document, and the people here are writing it. someone selects a few words, types over them, and
// another picks up from there. when the map settles on a place, you write that part yourself
function carets(el, x) {
  const now = Math.min(4, x.d?.now || 1), main = `${people(x.total)} found this page.${x.d?.now ? ` ${x.d.now === 1 ? 'Now it’s just you.' : `${x.d.now} of us are still reading.`}` : ''}`, first = `${people(x.total)} found this page.`;
  el.innerHTML = `${hidden(x)}<p class="tp-doc" aria-hidden="true"><span></span></p>`; const doc = el.querySelector('.tp-doc'), words = doc.firstChild, txt = document.createTextNode(''); words.append(txt);
  const C = Array.from({ length: Math.max(now, 1) }, (_, i) => { const e = document.createElement('i'); e.className = 'tp-car'; e.style.cssText = tint(i); e.innerHTML = `<span>${i ? 'Someone' : 'You'}</span>`; e.setAttribute('data-idle', ''); doc.append(e); return { e, at: 0 }; });
  let run = 0, dead = false, on = false, started = false, hop = 0, back = 0, mark = [];
  const box = (i) => { const r = document.createRange(), n = txt.length, b = doc.getBoundingClientRect(); if (!n) return { x: b.width / 2, y: 0, h: 40 }; const k = Math.min(i, n); r.setStart(txt, k ? k - 1 : 0); r.setEnd(txt, k || 1); const q = [...r.getClientRects()].pop(); return { x: (k ? q.right : q.left) - b.left, y: q.top - b.top, h: q.height }; };
  const put = (c) => { const q = box(c.at); c.e.style.height = `${q.h * .84}px`; c.e.style.transform = `translate(${q.x.toFixed(1)}px, ${(q.y + q.h * .08).toFixed(1)}px)`; };
  const lay = () => C.forEach(put), clear = () => { mark.forEach((n) => n.remove()); mark = []; };
  const pick = (c, a, b) => { clear(); if (a >= b) return; const r = document.createRange(); r.setStart(txt, a); r.setEnd(txt, b); const o = doc.getBoundingClientRect(); mark = [...r.getClientRects()].map((q) => { const n = document.createElement('i'); n.className = 'tp-pick'; n.style.cssText = `--c:${c.e.style.getPropertyValue('--c')};left:${q.left - o.left}px;top:${q.top - o.top}px;width:${q.width}px;height:${q.height}px`; doc.append(n); return n; }); };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const write = async (to, who) => {
    const id = ++run, c = C[who % C.length], ok = () => id === run && !dead; clear();
    if (x.reduced) { txt.data = to; C.forEach((k, i) => { k.at = [to.length, to.indexOf(' '), to.indexOf('.')][i] ?? 0; }); return lay(); }
    const was = txt.data; let a = 0; while (a < was.length && a < to.length && was[a] === to[a]) a++; while (a && a < was.length && was[a - 1] !== ' ') a--; // whole words change, as a person would do it
    let z = 0; while (z < was.length - a && z < to.length - a && was[was.length - 1 - z] === to[to.length - 1 - z]) z++; while (z && to[to.length - z] !== ' ') z--;
    c.e.removeAttribute('data-idle'); c.at = was.length - z; put(c); await wait(was ? 260 : 60); if (!ok()) return;
    if (a < was.length - z) { pick(c, a, was.length - z); await wait(420); if (!ok()) return; clear(); }
    c.e.setAttribute('data-busy', ''); const tail = to.slice(to.length - z), mid = to.slice(a, to.length - z); const shift = to.length - was.length;
    C.forEach((k) => { if (k !== c && k.at > a) k.at = Math.max(a, k.at + shift); });
    for (let i = 0; i <= mid.length; i++) { txt.data = to.slice(0, a) + mid.slice(0, i) + tail; c.at = a + i; lay(); await wait(mid[i - 1] === ' ' ? 54 : 24 + Math.random() * 26); if (!ok()) return; }
    c.e.removeAttribute('data-busy'); c.e.setAttribute('data-idle', '');
  };
  const place = (o) => { const p = x.pts[o.i], mine = o.kind === 'you'; if (!p) return null; return mine ? `${fmt(p.n)} of them from ${country(p.code)}, like you.` : `${people(p.n)} came from ${country(p.code)}.`; };
  let on0 = null; const say = (o) => { if (!started) { on0 = o; return; } clearTimeout(back); const t = o.kind === 'you' || o.kind === 'land' ? place(o) : null; if (!t) { if (txt.data !== main) write(main, 1); return; } write(t, 0); back = setTimeout(() => write(main, 2), 6500); };
  const start = async () => { if (started) return; started = true; await write(first, 1); await wait(500); if (!dead && txt.data === first) await write(main, 2); if (on0 && (on0.i >= 0) && !dead) { await wait(1200); say(on0); } };
  const rove = () => { hop = setTimeout(() => { if (on && !x.reduced && C.length > 1) { const k = C[1 + Math.floor(Math.random() * (C.length - 1))]; if (k.e.hasAttribute('data-idle') && txt.length) { const s = [...txt.data].flatMap((l, i) => (l === ' ' ? [i] : [])).concat(txt.length); k.at = s[Math.floor(Math.random() * s.length)]; put(k); } } rove(); }, 1700 + Math.random() * 1600); };
  // your caret goes where you point
  doc.addEventListener('pointermove', (e) => { const c = C[0]; if (e.pointerType !== 'mouse' || !c.e.hasAttribute('data-idle')) return; const p = document.caretPositionFromPoint?.(e.clientX, e.clientY) || document.caretRangeFromPoint?.(e.clientX, e.clientY), i = p?.offset ?? p?.startOffset; if ((p?.offsetNode || p?.startContainer) === txt && i !== c.at) { c.at = i; put(c); } });
  const ro = new ResizeObserver(lay); ro.observe(el); document.fonts?.ready.then(lay); const off = seen(el, (v) => { on = v; if (v) start(); }); rove(); lay();
  return { tell: say, off() { dead = true; run++; clearTimeout(hop); clearTimeout(back); off(); ro.disconnect(); } };
}

const DEVCSS = import.meta.env.DEV ? `
/* island */
.tr-top.tp[data-k="island"] { height: 48px; margin-bottom: 24px; z-index: 6; }
.tp-isle { position: absolute; left: 50%; top: 0; translate: -50% 0; overflow: hidden; border-radius: 24px; background: #111; color: #fff; box-shadow: 0 10px 28px -12px rgba(0, 0, 0, .45); }
:root[data-theme="dark"] .tp-isle { background: #1b1c21; box-shadow: 0 0 0 1px rgba(255, 255, 255, .1); }
.sf .tp-face { position: absolute; left: 50%; top: 0; translate: -50% 0; display: flex; align-items: center; gap: 10px; height: 48px; padding: 0 20px; border: 0; background: none; color: inherit; font: 500 15px/20px var(--f-sans); font-variant-numeric: tabular-nums; white-space: nowrap; cursor: pointer; opacity: 0; visibility: hidden; } .sf .tp-isle .tp-face b { font-weight: 600; color: #fff; } .sf .tp-isle .tp-who b { font-weight: 500; }
.tp-isle[data-on="rest"] [data-f="rest"], .tp-isle[data-on="news"] [data-f="news"], .tp-isle[data-on="open"] [data-f="open"] { opacity: 1; visibility: visible; }
.tp-isle i { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--c); } .tp-dots { display: flex; gap: 4px; }
.sf .tp-face[data-f="open"] { flex-direction: column; align-items: stretch; gap: 0; width: min(320px, calc(100vw - 32px)); height: auto; padding: 8px; cursor: default; }
.sf .tp-who { display: flex; align-items: center; gap: 12px; height: 48px; padding: 0 12px; border-radius: 16px; color: inherit; text-decoration: none; } .tp-who b { flex: 1; text-align: left; font-weight: 500; } .tp-who span { color: rgba(255, 255, 255, .62); font-size: 14px; }
@media (hover: hover) and (pointer: fine) { .tp-who[href]:hover { background: rgba(255, 255, 255, .1); } .tp-who[href]:hover span { color: #fff; } }
.tp-isle :focus-visible { outline: 2px solid #fff; outline-offset: -4px; border-radius: 20px; }
.ft[data-take="2"] .tp[data-k="island"] ~ * .dl-tag { visibility: hidden; } /* the island says it */

/* wave */
.tr-top.tp[data-k="wave"] { height: 48px; margin-bottom: 24px; }
.sf .tp-wave { display: inline-grid; place-items: center; height: 48px; padding: 0; border: 0; border-radius: 24px; background: var(--f-ink); color: var(--f-paper); font: 500 16px/22px var(--f-sans); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; cursor: pointer; } .sf .tp-wave:active { transform: scale(.97); } .tp-wave:focus-visible { outline: 2px solid var(--f-ink); outline-offset: 3px; }
@media (prefers-reduced-motion: no-preference) { .tp-isle { transition: width 380ms cubic-bezier(.32, .72, 0, 1), height 380ms cubic-bezier(.32, .72, 0, 1); } .tp-face { transition: opacity 110ms ease-out, visibility 0s 110ms; } .tp-isle[data-on="rest"] [data-f="rest"], .tp-isle[data-on="news"] [data-f="news"], .tp-isle[data-on="open"] [data-f="open"] { transition: opacity 200ms ease-out 100ms, visibility 0s; } .tp-wave { transition: width 280ms cubic-bezier(.23, 1, .32, 1), transform 160ms ease-out; } }
` : '';
// ---- island: one black capsule that is always about somebody. at rest it holds a dot for each person here and how many have come; when
// somebody moves about the site it stretches to say so, on a country it becomes that country, and pressed it opens into who is where,
// each row a way to go there too. SAMPLE: the other people and where they are. a real one would send the page they're on and nothing else
const SPOTS = [['In the garden', '/'], ['Reading about Vayu', '/projects/vayu/'], ['Looking at WhyClub', '/projects/whyclub/'], ['In the vault', '/vault/'], ['Trying Font Preview', '/projects/font-preview/'], ['On the blog', '/blog/']];
function island(el, x) {
  const n = Math.min(5, x.d?.now || 1), who = Array.from({ length: n - 1 }, (_, i) => ({ at: (i * 2 + 1) % SPOTS.length })), dots = `<span class="tp-dots">${Array.from({ length: n }, (_, i) => `<i style="--c:${i ? COL[(i - 1) % 4 + 1][0] : '#fff'}"></i>`).join('')}</span>`;
  el.innerHTML = `${hidden(x)}<div class="tp-isle"><button type="button" class="tp-face" data-f="rest" aria-expanded="false" aria-label="${x.came}, ${x.here}. See who is where">${dots}<b>${fmt(x.total)}</b></button><button type="button" class="tp-face" data-f="news" tabindex="-1" aria-hidden="true"></button>
    <div class="tp-face" data-f="open" role="group" aria-label="Here now" inert><a class="tp-who" data-me><i style="--c:#fff"></i><b>You</b><span>Visitor ${fmt(x.total)}</span></a>${who.map((_, i) => `<a class="tp-who"><i style="--c:${COL[i % 4 + 1][0]}"></i><b></b><span>Join</span></a>`).join('')}</div></div>`;
  const $ = (q) => el.querySelector(q), box = $('.tp-isle'), face = (f) => $(`[data-f="${f}"]`), rest = face('rest'), news = face('news'), open = face('open'), rows = [...open.querySelectorAll('.tp-who:not([data-me])')];
  let on = '', land = null, seenIt = false, t = 0, back = 0, k = 0;
  const fill = () => rows.forEach((r, i) => { const [w, h] = SPOTS[who[i].at]; r.href = h; r.children[1].textContent = w; });
  const set = (f) => { on = f; box.dataset.on = f; const a = face(f); box.style.width = `${a.offsetWidth}px`; box.style.height = `${a.offsetHeight}px`; open.inert = f !== 'open'; rest.inert = f !== 'rest'; news.inert = f !== 'news'; rest.setAttribute('aria-expanded', String(f === 'open')); };
  const calm = () => { if (on === 'open') return; if (land) { news.innerHTML = land; set('news'); } else set('rest'); };
  const move = () => { // somebody goes somewhere else
    if (!who.length) return; const i = k++ % who.length; do who[i].at = (who[i].at + 1 + Math.floor(Math.random() * 3)) % SPOTS.length; while (who.some((o, j) => j !== i && o.at === who[i].at)); fill();
    if (on === 'open') return; news.innerHTML = `<i style="--c:${COL[i % 4 + 1][0]}"></i>${SPOTS[who[i].at][0]}`; set('news'); clearTimeout(back); back = setTimeout(calm, 2600);
  };
  const beat = () => { t = setTimeout(() => { if (seenIt && !document.hidden) move(); beat(); }, 5200); };
  const show = (e) => { clearTimeout(back); set('open'); if (!e.detail) rows[0]?.focus({ preventScroll: true }); note(.6, innerWidth / 2); }, shut = (f) => { if (on !== 'open') return; on = ''; calm(); if (f) (land ? news : rest).focus({ preventScroll: true }); };
  rest.addEventListener('click', show); news.addEventListener('click', show); const key = (e) => { if (e.key === 'Escape' && on === 'open') shut(true); }, away = (e) => { if (!box.contains(e.target)) shut(); };
  document.addEventListener('keydown', key); document.addEventListener('pointerdown', away); fill(); set('rest'); document.fonts?.ready.then(() => on && set(on)); const off = seen(el, (v) => { seenIt = v; if (!v) shut(); }); beat();
  return { tell(o) { const p = x.pts[o.i]; land = p && (o.kind === 'land' || o.kind === 'you') ? `<b>${fmt(p.n)}</b>from ${country(p.code)}${o.kind === 'you' ? ', like you' : ''}` : null; clearTimeout(back); calm(); }, off() { clearTimeout(t); clearTimeout(back); off(); document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', away); } };
}

// ---- wave: one button. press it and a wave leaves your country through every dot on the map, counting the people as it passes them;
// whoever is here now waves back, and theirs closes in on you. two windows of one browser really wave at each other; other replies are SAMPLE
function wave(el, x) {
  const P = x.P, others = Math.max(0, (x.d?.now || 1) - 1), ask = others ? `Wave to the ${others === 1 ? 'one other person' : `${others} others`} here` : 'Send a wave', me = Math.random().toString(36).slice(2), room = 'BroadcastChannel' in window ? new BroadcastChannel('foot-wave') : null;
  el.innerHTML = `${hidden(x)}<button type="button" class="tp-wave"><span></span></button><span class="tp-sr" role="status"></span>`; const btn = el.querySelector('.tp-wave'), lab = btn.firstChild, live = el.querySelector('[role="status"]');
  const far = (p) => { const [c, r] = from(), dx = Math.abs(p.at[0] - c) % LAPS; return Math.hypot(Math.min(dx, LAPS - dx), p.at[1] - r); }, from = () => x.pts.find((p) => p.code === x.you)?.at || P.home, LAPS = 125;
  let raf = 0, timers = [], met = false, busy = false; const later = (f, ms) => timers.push(setTimeout(f, ms)), stop = () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers = []; P.surge = null; };
  const say = (t) => { lab.textContent = t; btn.style.width = `${Math.ceil(lab.offsetWidth) + 44}px`; };
  const run = (ms, f, end) => { const t0 = performance.now(), step = (t) => { const u = Math.min(1, Math.max(0, (t - t0) / ms)); f(u); if (u < 1) raf = requestAnimationFrame(step); else end?.(); }; raf = requestAnimationFrame(step); };
  const quiet = () => { busy = false; P.surge = null; P.redraw?.(); say(ask); };
  const reply = (t) => { const [c, r] = from(); say(t); live.textContent = t; if (!x.reduced) run(1500, (u) => { P.surge = { c, r, d: 84 * (1 - u) ** 1.5, amp: Math.min(1, u * 5) }; P.redraw?.(); }, () => { P.surge = null; P.redraw?.(); note(1, innerWidth / 2); }); later(quiet, 3400); };
  const count = (ms, end, ripple) => { const all = x.pts.map((p) => [far(p), p.n]).sort((a, b) => a[0] - b[0]), sum = all.reduce((a, b) => a + b[1], 0) || 1, [c, r] = from(); run(ms, (u) => { const d = 84 * u; say(`${fmt(Math.round(all.reduce((a, [q, n]) => a + n * Math.min(1, Math.max(0, (d - q) / 5 + 1)), 0) / sum * x.total))} people`); if (ripple) { P.surge = { c, r, d, amp: 1 - u ** 4 }; P.redraw?.(); } }, () => { P.surge = null; P.redraw?.(); say(`${people(x.total)} so far`); end(); }); };
  btn.addEventListener('click', () => {
    if (busy) return; stop(); busy = met = true; room?.postMessage({ id: me }); note(.3, innerWidth / 2); live.textContent = `Wave sent past ${people(x.total)}`;
    const end = () => later(() => (others ? reply(others === 1 ? 'They waved back' : `${others} waved back`) : quiet()), 1100);
    if (x.reduced) { say(`${people(x.total)} so far`); return end(); }
    const near = P.on?.kind === 'world'; x.pick('world'); later(() => count(2300, end, true), near ? 0 : 650);
  });
  if (room) room.onmessage = ({ data }) => { if (data?.id === me || busy) return; stop(); busy = true; reply('Someone waved at you'); };
  // the first time the world lights up, it counts by itself, so nobody has to press to find out
  const greet = () => { if (met) return; met = true; if (x.reduced) return; count(1700, () => later(quiet, 1700), false); };
  say(x.reduced ? ask : people(x.total)); document.fonts?.ready.then(() => say(lab.textContent)); later(() => { if (!met) say(ask); }, 6000);
  return { tell: (o) => { if (o.kind === 'world') greet(); }, off() { stop(); room?.close(); P.redraw?.(); } };
}

export const TOPS = [{ n: 'cursors', name: 'Cursors', mount: cursors }, ...(import.meta.env.DEV ? [{ n: 'island', name: 'Island', mount: island }, { n: 'wave', name: 'Wave', mount: wave }] : []), { n: 'carets', name: 'Carets', mount: carets }];
let now = new URLSearchParams(location.search).get('top'); if (!TOPS.some((t) => t.n === now)) now = TOPS[0].n;
const subs = new Set();
export const topNow = () => now;
export const setTop = (n) => { now = n; const u = new URL(location.href); u.searchParams.set('top', n); history.replaceState(history.state, '', u); subs.forEach((f) => f()); };
export function mountTop(el, x, scene) {
  useCss('ft-css-tp', CSS + DEVCSS); let undo = {}, told = null; el.classList.add('tp');
  const put = () => { undo.off?.(); undo = {}; el.textContent = ''; el.dataset.k = now; if (x.came) undo = TOPS.find((t) => t.n === now).mount(el, x, scene) || {}; if (told) undo.tell?.(told); };
  requestAnimationFrame(put); subs.add(put); // the row and the stage are in place by then
  return { tell: (o) => { told = o; undo.tell?.(o); }, destroy() { subs.delete(put); undo.off?.(); } };
}
