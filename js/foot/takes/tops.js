// who came, under the footer's world: a sentence the visitors write themselves, never a plain status line
import { useCss } from '../counter/shared.js';
import { country, fmt, people } from './world.js';

const CSS = `
.tp { position: relative; text-align: center; color: var(--f-ink); }
.sf .tp p { margin: 0; } .tp-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.tp[data-k="carets"] { min-height: 84px; }
.sf .tp-doc { display: inline-block; position: relative; max-width: 100%; font: 500 34px/1.24 var(--allo-head, var(--f-sans)); letter-spacing: -.02em; font-variant-numeric: tabular-nums; white-space: pre-wrap; min-height: 1.24em; }
.tp-pick { position: absolute; background: var(--c); opacity: .18; border-radius: 2px; pointer-events: none; }
.tp-car { position: absolute; left: 0; top: 0; width: 2px; background: var(--c); pointer-events: none; } .tp-car span { position: absolute; left: 0; bottom: 100%; padding: 3px 8px 4px; border-radius: 9px 9px 9px 0; background: var(--c); color: var(--on); font: 500 12px/15px var(--f-sans); letter-spacing: 0; white-space: nowrap; }
.tp[data-k="carets"] { padding-top: 22px; }

@media (max-width: 560px) { .sf .tp-doc { font-size: min(21px, 5.4vw); } .tp[data-k="carets"] { min-height: 52px; } }
@media (prefers-reduced-motion: no-preference) { .tp-car[data-idle] { animation: tp-blink 1.1s steps(1) infinite; } .tp[data-off] .tp-car[data-idle] { animation-play-state: paused; } .tp-car { transition: transform 160ms cubic-bezier(.23, 1, .32, 1); } .tp-car[data-busy] { transition: none; } }
@keyframes tp-blink { 50% { opacity: 0; } }
`;
const COL = [['#1f1d1b', '#fff'], ['#e8412f', '#fff'], ['#2f6fdb', '#fff'], ['#ffc42e', '#2a1d00'], ['#1f8a4c', '#fff']];
// __jp is only there on /jp pages: it hands back the japanese for a finished sentence
const t = (s) => globalThis.__jp?.(s) ?? s;
const tint = (i) => { const [c, on] = COL[i % COL.length]; return i ? `--c:${c};--on:${on}` : '--c:var(--f-ink);--on:var(--f-paper)'; };
const hidden = (x) => {
  const jp = Boolean(globalThis.__jp), dot = jp ? '。' : '.', gap = jp ? '' : ' ';
  return `<p class="tp-sr">${t(x.came)}${dot}${x.here ? `${gap}${t(x.here)}${dot}` : ''}</p>`;
};
const seen = (el, f) => { const io = new IntersectionObserver(([e]) => f(e.isIntersecting)); io.observe(el); return () => io.disconnect(); };

// ---- carets: the sentence is a document, and the people here are writing it. someone selects a few words, types over them, and
// another picks up from there. when the map settles on a place, you write that part yourself
function carets(el, x) {
  const gap = globalThis.__jp ? '' : ' '; // __jp: only on /jp
  const now = Math.min(4, x.d?.now || 1), first = t(`${people(x.total)} found this page.`), main = `${first}${x.d?.now ? `${gap}${t(x.d.now === 1 ? 'Now it’s just you.' : `${x.d.now} of us are still reading.`)}` : ''}`;
  el.innerHTML = `${hidden(x)}<p class="tp-doc" aria-hidden="true"><span></span></p>`; const doc = el.querySelector('.tp-doc'), words = doc.firstChild, txt = document.createTextNode(''); words.append(txt);
  const C = Array.from({ length: Math.max(now, 1) }, (_, i) => { const e = document.createElement('i'); e.className = 'tp-car'; e.style.cssText = tint(i); e.innerHTML = `<span>${t(i ? 'Someone' : 'You')}</span>`; e.setAttribute('data-idle', ''); doc.append(e); return { e, at: 0 }; });
  let run = 0, dead = false, on = false, started = false, hop = 0, mark = [];
  // each sentence is typed out once. after that it's simply there, however often you come back to it
  const typed = new Set();
  const box = (i, b) => { const r = document.createRange(), n = txt.length; if (!n) return { x: b.width / 2, y: 0, h: 40 }; const k = Math.min(i, n); r.setStart(txt, k ? k - 1 : 0); r.setEnd(txt, k || 1); const q = [...r.getClientRects()].pop(); return { x: (k ? q.right : q.left) - b.left, y: q.top - b.top, h: q.height }; };
  const put = (c) => { const q = box(c.at, doc.getBoundingClientRect()); c.e.style.height = `${q.h * .84}px`; c.e.style.transform = `translate(${q.x.toFixed(1)}px, ${(q.y + q.h * .08).toFixed(1)}px)`; };
  const lay = () => {
    const b = doc.getBoundingClientRect();
    const qs = C.map((c) => box(c.at, b));
    C.forEach((c, i) => { const q = qs[i]; c.e.style.height = `${q.h * .84}px`; c.e.style.transform = `translate(${q.x.toFixed(1)}px, ${(q.y + q.h * .08).toFixed(1)}px)`; });
  };
  const clear = () => { mark.forEach((n) => n.remove()); mark = []; };
  const pick = (c, a, b) => { clear(); if (a >= b) return; const r = document.createRange(); r.setStart(txt, a); r.setEnd(txt, b); const o = doc.getBoundingClientRect(); mark = [...r.getClientRects()].map((q) => { const n = document.createElement('i'); n.className = 'tp-pick'; n.style.cssText = `--c:${c.e.style.getPropertyValue('--c')};left:${q.left - o.left}px;top:${q.top - o.top}px;width:${q.width}px;height:${q.height}px`; doc.append(n); return n; }); };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const write = async (to, who) => {
    const id = ++run, c = C[who % C.length], ok = () => id === run && !dead, again = typed.has(to); typed.add(to); clear();
    if (x.reduced || again) { C.forEach((k) => { k.e.removeAttribute('data-busy'); k.e.setAttribute('data-idle', ''); }); txt.data = to; C.forEach((k, i) => { k.at = [to.length, to.indexOf(' '), to.indexOf('.')][i] ?? 0; }); return lay(); }
    const was = txt.data; let a = 0; while (a < was.length && a < to.length && was[a] === to[a]) a++; while (a && a < was.length && was[a - 1] !== ' ') a--; // whole words change, as a person would do it
    let z = 0; while (z < was.length - a && z < to.length - a && was[was.length - 1 - z] === to[to.length - 1 - z]) z++; while (z && to[to.length - z] !== ' ') z--;
    c.e.removeAttribute('data-idle'); c.at = was.length - z; put(c); await wait(was ? 260 : 60); if (!ok()) return;
    if (a < was.length - z) { pick(c, a, was.length - z); await wait(420); if (!ok()) return; clear(); }
    c.e.setAttribute('data-busy', ''); const tail = to.slice(to.length - z), mid = to.slice(a, to.length - z); const shift = to.length - was.length;
    C.forEach((k) => { if (k !== c && k.at > a) k.at = Math.max(a, k.at + shift); });
    for (let i = 0; i <= mid.length; i++) { txt.data = to.slice(0, a) + mid.slice(0, i) + tail; c.at = a + i; lay(); await wait(mid[i - 1] === ' ' ? 54 : 24 + Math.random() * 26); if (!ok()) return; }
    c.e.removeAttribute('data-busy'); c.e.setAttribute('data-idle', '');
  };
  const place = (o) => { const p = x.pts[o.i], mine = o.kind === 'you'; if (!p) return null; return t(mine ? `${fmt(p.n)} of them from ${country(p.code)}, like you.` : `${people(p.n)} came from ${country(p.code)}.`); };
  // the map's own tour (your country, the world again, the replay when you come back down) moves the sentence only to say
  // something new. a place you pick always shows, and leaving it brings the sentence back
  let on0 = null, picked = false; const say = (o) => {
    if (!started) { on0 = o; return; }
    if (o.kind === 'sun') return;
    const t = ((o.kind === 'you' || o.kind === 'land') && place(o)) || main;
    if (t === txt.data || (o.kind !== 'land' && !picked && typed.has(t))) return;
    picked = o.kind === 'land';
    write(t, t === main ? 1 : 0);
  };
  const start = async () => { if (started) return; started = true; await write(first, 1); await wait(500); if (!dead && txt.data === first) await write(main, 2); if (on0 && (on0.i >= 0) && !dead) { await wait(1200); say(on0); } };
  const rove = () => {
    clearTimeout(hop); hop = 0;
    if (dead || !on || x.reduced || C.length <= 1) return;
    hop = setTimeout(() => {
      if (dead || !on) return;
      const k = C[1 + Math.floor(Math.random() * (C.length - 1))];
      if (k.e.hasAttribute('data-idle') && txt.length) {
        const s = [...txt.data].flatMap((l, i) => (l === ' ' ? [i] : [])).concat(txt.length);
        k.at = s[Math.floor(Math.random() * s.length)];
        put(k);
      }
      rove();
    }, 1700 + Math.random() * 1600);
  };
  let moveRaf = 0, moveX = 0, moveY = 0;
  doc.addEventListener('pointermove', (e) => {
    const c = C[0];
    if (e.pointerType !== 'mouse' || !c.e.hasAttribute('data-idle')) return;
    moveX = e.clientX; moveY = e.clientY;
    if (moveRaf) return;
    moveRaf = requestAnimationFrame(() => {
      moveRaf = 0;
      const p = document.caretPositionFromPoint?.(moveX, moveY) || document.caretRangeFromPoint?.(moveX, moveY), i = p?.offset ?? p?.startOffset;
      if ((p?.offsetNode || p?.startContainer) === txt && i !== c.at) { c.at = i; put(c); }
    });
  }, { passive: true });
  el.setAttribute('data-off', '');
  const ro = new ResizeObserver(lay); ro.observe(el); document.fonts?.ready.then(lay);
  const off = seen(el, (v) => { on = v; el.toggleAttribute('data-off', !v); if (v) { start(); rove(); } else { clearTimeout(hop); hop = 0; } });
  lay();
  return { tell: say, off() { dead = true; run++; clearTimeout(hop); cancelAnimationFrame(moveRaf); off(); ro.disconnect(); } };
}

export function mountTop(el, x) {
  useCss('ft-css-tp', CSS); let undo = {}, told = null; el.classList.add('tp'); el.dataset.k = 'carets';
  // the row and the stage are in place by the next frame
  const raf = requestAnimationFrame(() => { if (x.came) undo = carets(el, x); if (told) undo.tell?.(told); });
  return { tell: (o) => { told = o; undo.tell?.(o); }, destroy() { cancelAnimationFrame(raf); undo.off?.(); } };
}
