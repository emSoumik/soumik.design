// one person, four places. there is one card and it never slides away: the face stays and the profile changes round it.
// the photo travels to where each app keeps it, the card takes that profile's height, the one button stays under the
// thumb and takes its colour. all of it is drawn from a single number, 0 to 3, that a finger can hold anywhere between
// two profiles: push the card, or run a thumb along the icons. drag it down and it goes back up into the pill
import { h, addStyle, nests } from './kit.js';
import { overlay, motion, clamp, lerp, ss, SHARED } from './phone.js';
import { PROFILE, TICK, PIN, LINK, pic } from './cards.js';
import { MAIL, mailOver, bindMail } from './mail.js';

// springs with no overshoot, as [stiffness, damping]: settling, arriving, and staying with a thumb
const SOFT = [330, 36], COME = [400, 40], NEAR = [1500, 77];
const PAD = 20, BTN = 48;
const GARDEN = ['...............', '..........4.4..', '..3.3.....444..', '..333..2...4...', '...3..222..1...', '...1...2...11..', '..11...1..11...', '...11.11...1...', '121121122112121'];
// each app's own button, light then dark: fill, words
const INK = [[[10, 102, 194], [113, 183, 251]], [[31, 35, 40], [240, 243, 246]], [[74, 93, 249], [74, 93, 249]], [[15, 20, 25], [239, 243, 244]]];
const ON = [[[255, 255, 255], [11, 26, 42]], [[255, 255, 255], [31, 35, 40]], [[255, 255, 255], [255, 255, 255]], [[255, 255, 255], [15, 20, 25]]];

const CSS = `
.me1 .ph-scrim { background: rgba(255,255,255,.86); -webkit-backdrop-filter: blur(32px) saturate(2); backdrop-filter: blur(32px) saturate(2); } :root[data-theme="dark"] .me1 .ph-scrim { background: rgba(6,7,10,.58); }
.me1 { --link: #0a66c2; --cell: #ebedf0; --l1: #9be9a8; --l2: #40c463; --l3: #30a14e; --l4: #216e39; } :root[data-theme="dark"] .me1 { --card: #15161b; --link: #71b7fb; --cell: #24272f; --l1: #0f6a35; --l2: #1a9b45; --l3: #33bd58; --l4: #56e07a; color: #f1efe8; }
.me1 button { padding: 0; border: 0; background: none; cursor: pointer; } .me1 p { margin: 0; } .me1 img { display: block; -webkit-user-drag: none; }
.me-b { position: absolute; inset: 0; pointer-events: none; will-change: transform, opacity; }
.me-c { position: absolute; border-radius: 32px; background: var(--card); overflow: hidden; pointer-events: auto; touch-action: none; }
.me-h { position: absolute; border-radius: 32px; box-shadow: 0 0 0 .5px rgba(31,29,27,.1), 0 2px 6px rgba(31,29,27,.04), 0 36px 72px -30px rgba(31,29,27,.34); } :root[data-theme="dark"] .me-h { box-shadow: 0 0 0 .5px rgba(241,239,232,.2), 0 36px 72px -30px #000; }
.me-l { position: absolute; left: 0; right: 0; top: 0; will-change: opacity; } .me-p { overflow: hidden; } .me-p img { width: calc(100% + 24px); height: 100%; margin-left: -12px; object-fit: cover; will-change: transform; }
.me-g { display: grid; grid-template-columns: repeat(15, 1fr); gap: 5px; position: absolute; inset: 0; } .me-g i { aspect-ratio: 1; border-radius: 3.6px; background: var(--g, var(--cell)); } .me-g u { aspect-ratio: 1; }
.me-ph { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2px; } .me-ph img { width: 100%; height: auto; aspect-ratio: 1; object-fit: cover; }
.me-f { position: absolute; left: 0; top: 0; width: 88px; height: 88px; transform-origin: 0 0; will-change: transform; } .me-f::before { content: ''; position: absolute; inset: -4px; border-radius: 50%; background: var(--card); opacity: var(--w, 1); } .me-f img { position: relative; width: 88px; height: 88px; border-radius: 50%; }
.me-f svg { position: absolute; inset: -9.5px; width: 107px; height: 107px; transform: rotate(-90deg); } .me-f circle { fill: none; stroke: #e1306c; stroke-width: 2.7; stroke-linecap: round; stroke-dasharray: 1 1; }
.me-t { font: 400 15px/20px var(--ui); } .me-n { display: flex; align-items: center; gap: 5px; font: 600 23px/28px var(--ui); letter-spacing: -.018em; } .me-n svg { width: 20px; height: 20px; color: #1d9bf0; }
.me-d { color: var(--dim); font-size: 14px; } .me-k { color: var(--link); font-weight: 500; } .me-r { display: flex; gap: 16px; } .me-r > span { display: flex; align-items: center; gap: 4px; } .me-r b { font-weight: 600; color: var(--ink); } .me-r svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.me-q { position: absolute; left: ${PAD}px; right: ${PAD}px; bottom: ${PAD}px; height: ${BTN}px; --er: ${BTN / 2}px; --ef: 15px; font: 600 16px/1 var(--ui); }
.me-q > a, .me-q > .em-b { position: absolute; top: 0; height: 100%; display: grid; place-items: center; border-radius: ${BTN / 2}px; transition: scale .14s cubic-bezier(.23, 1, .32, 1); } .me-q > a { left: 0; background: var(--btn); color: var(--on); } .me-q > a span { grid-area: 1 / 1; }
.me-q > .em-b { right: 0; color: var(--link); background: color-mix(in srgb, var(--link) 11%, transparent); font-weight: 600; } .me-q > :is(a, .em-b):active { scale: .97; }
.me-i { position: absolute; display: flex; pointer-events: auto; touch-action: none; } .me-i button { height: 56px; display: grid; place-items: center; } .me-i svg { width: 25px; height: 25px; }
.me-x { position: absolute; width: 44px; height: 44px; display: grid; place-items: center; isolation: isolate; } .me-x::before { content: ''; position: absolute; z-index: -1; inset: 4px; border-radius: 50%; background: var(--card); box-shadow: 0 0 0 .5px var(--hair), 0 6px 16px -8px rgba(31,29,27,.3); } .me-x svg { width: 19px; height: 19px; } .me-x:active { scale: .94; }
.me1.sm .me-t { font-size: 14px; } .me1.sm .me-n { font-size: 20px; } .me1.sm .me-r { gap: 11px; } .me1.sm .me-d { font-size: 13px; } .me1.sm .me-q { --ef: 13px; } .me1.sm .em-i { display: none; } .me1.sm .me-s b { display: block; font-size: 15px; line-height: 17px; } .me1.sm .me-s > span { display: block; line-height: 15px; }
@media (prefers-reduced-transparency: reduce) { .me1 .ph-scrim { background: var(--card); opacity: .96; -webkit-backdrop-filter: none; backdrop-filter: none; } }
`;

export function mount(ctx) {
  const { btn, list, icon, reduced } = ctx, style = addStyle(SHARED + MAIL + CSS), L = PROFILE.LinkedIn, I = PROFILE.Instagram, T = PROFILE.X, by = (k) => list.find((s) => s.label === k);
  const cells = (on) => GARDEN.map((r) => [...r].map((c) => (on ? (c === '.' ? '<u></u>' : `<i style="--g:var(--l${c})"></i>`) : '<i></i>')).join('')).join('');
  const root = h(`<div class="ph me1" id="so-panel" role="dialog" aria-modal="true" aria-label="Find me elsewhere"><div class="ph-scrim"></div><button type="button" class="me-x" aria-label="Close">${icon('close')}</button>
<div class="me-b"><div class="me-h"></div><div class="me-c">
<div class="me-l me-p" data-m>${pic('banner-in', 720, '', 234)}</div><div class="me-l" data-m><div class="me-g">${cells(0)}</div><div class="me-g">${cells(1)}</div></div><div class="me-l me-ph" data-m>${[1, 2, 3].map((n) => pic(`post-${n}`, 130)).join('')}</div><div class="me-l me-p" data-m>${pic('banner-x', 720, '', 240)}</div>
<div class="me-l me-t" data-t><p class="me-n">Soumik Halder</p><p>${L.head}</p><p class="me-d">${L.place} · <span class="me-k">soumik.design</span></p></div>
<div class="me-l me-t" data-t><p class="me-n" style="font-size:18px;line-height:23px;letter-spacing:-.01em">Soumik Halder</p><p class="me-d">${by('GitHub').handle}</p></div>
<div class="me-l me-t" data-t><p class="me-n" style="font-size:19px;line-height:24px;letter-spacing:-.01em">${by('Instagram').handle}</p><p class="me-r me-d me-s" style="margin-top:5px"><span><b>${I.followers}</b> followers</span><span><b>${I.following}</b> following</span></p><div class="me-o"><p>${I.bio}</p><p class="me-k">soumik.design</p></div></div>
<div class="me-l me-t" data-t><p class="me-n">Soumik ${TICK}</p><p class="me-d">@${by('X').handle}</p><p style="margin:10px 0 6px">${T.bio}</p><p class="me-r me-d"><span>${PIN}${T.place}</span><span>${LINK}<span class="me-k">soumik.design</span></span></p><p class="me-r me-d" style="margin-top:6px"><span><b>${T.following}</b> Following</span><span><b>${T.followers}</b> Followers</span></p></div>
<div class="me-f">${pic('me', 88)}<svg viewBox="0 0 107 107"><circle cx="53.5" cy="53.5" r="51.8" pathLength="1"/></svg></div>
<div class="me-q"><a target="_blank" rel="noopener me" draggable="false"><span>Connect</span><span>Follow</span></a><button type="button" class="em-b" aria-label="Show the email address">Email</button>${mailOver(icon)}</div>
</div><div class="me-i">${list.map((s) => `<button type="button" aria-label="Show ${s.label}">${icon(s.label)}</button>`).join('')}</div></div><span class="ph-said" role="status"></span></div>`);
  document.body.append(root);
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const scrim = $('.ph-scrim'), body = $('.me-b'), card = $('.me-c'), halo = $('.me-h'), media = $$('[data-m]'), texts = $$('[data-t]'), face = $('.me-f'), ring = $('.me-f circle'), row = $('.me-q'), go = row.firstElementChild, words = [...go.children], mailBtn = $('.em-b'), bar = $('.me-i'), tabs = [...bar.children], x = $('.me-x');
  const plants = $$('.me-g')[1], shots = [...media[2].querySelectorAll('img')], banners = [media[0].querySelector('img'), , , media[3].querySelector('img')];
  const email = bindMail(row, ctx, $('.ph-said'));

  // ---- where everything sits in each profile, for this width
  let jump = null, W = 358, S = 66, foot = 0, at = -1, geo = [], dark = 0;
  function lay(r) {
    W = Math.min(358, innerWidth - 32); const sm = W < 320, left = (innerWidth - W) / 2; root.classList.toggle('sm', sm);
    dark = +(document.documentElement.dataset.theme === 'dark');
    const li = Math.round(W * .325), xb = Math.round(W / 3), g = W - PAD * 2, garden = (g - 70) / 15 * 9 + 40, shot = (W - 4) / 3, end = 22 + BTN + PAD;
    const put = (n, css) => Object.assign(n.style, css);
    put(media[0], { height: `${li}px` }); put(media[3], { height: `${xb}px` }); put(media[1], { left: `${PAD}px`, right: `${PAD}px`, top: `${PAD}px`, height: `${garden}px` }); put(media[2], { top: '172px' });
    const igx = sm ? 112 : 128;
    put(texts[0], { left: `${PAD}px`, top: `${li + 50}px` }); put(texts[1], { left: '78px', top: `${garden + PAD + 17}px` }); put(texts[2], { left: `${igx}px`, top: sm ? '32px' : '39px' }); put(texts[2].querySelector('.me-o'), { position: 'absolute', left: `${PAD - igx}px`, top: sm ? '87px' : '80px', width: '260px' }); put(texts[3], { left: `${PAD}px`, top: `${xb + 48}px` });
    // height, and the photo's place and size
    geo = [{ h: li + 50 + 68 + end, x: PAD - 2, y: li - 48, s: 88, w: 1 }, { h: garden + PAD + 18 + 44 + end, x: PAD, y: garden + PAD + 18, s: 44, w: 0 }, { h: 172 + shot + end, x: PAD + (sm ? 6 : 8), y: 26, s: sm ? 70 : 76, w: 0 }, { h: xb + 48 + 132 + end, x: PAD - 2, y: xb - 44, s: 84, w: 1 }];
    const tall = Math.max(...geo.map((q) => q.h)), vh = innerHeight; foot = Math.round(Math.max(r.bottom + 12 + tall, Math.min(vh - 76, vh * .49 + tall / 2)));
    S = Math.min(68, W / 4.4);
    for (const n of [card, halo]) put(n, { left: `${left}px`, width: `${W}px` });
    put(bar, { left: `${(innerWidth - S * 4) / 2}px`, top: `${foot + 12}px` }); tabs.forEach((n) => { n.style.width = `${S}px`; });
    put(x, { left: `${left + W - 40}px`, top: `${r.top}px` }); body.style.transformOrigin = `${r.left + r.width / 2}px ${r.top + r.height / 2}px`;
  }

  // ---- one number draws the card
  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(' ')})`;
  function draw() {
    const raw = place.x, p = clamp(raw, 0, 3), i = jump ? jump[0] : Math.min(2, Math.floor(p)), j = jump ? jump[1] : i + 1, t = clamp((p - i) / (j - i)), a = geo[i], b = geo[j]; if (!a) return;
    // how much of each profile is here, 0 to 1. only two ever are
    const near = [0, 0, 0, 0]; near[i] = 1 - t; near[j] = t;
    const of = (k) => lerp(a[k], b[k], t), H = of('h'), up = clamp(show.x);
    card.style.top = halo.style.top = `${foot - H}px`; card.style.height = halo.style.height = `${H}px`;
    card.style.translate = halo.style.translate = `${(p - raw) * 90}px 0`;
    face.style.transform = `translate3d(${of('x')}px, ${of('y')}px, 0) scale(${of('s') / 88})`; face.style.setProperty('--w', of('w'));
    const ig = ss(.35, 1, near[2]) * ss(.3, 1, up); ring.style.strokeDashoffset = 1 - ig; ring.style.opacity = clamp(ig * 8);
    for (let k = 0; k < 4; k++) {
      const n = 1 - near[k], d = n * (k > p ? 1 : -1), m = media[k], w = texts[k], on = n < 1;
      m.style.visibility = on ? 'inherit' : 'hidden'; w.style.visibility = n < .52 ? 'inherit' : 'hidden';
      if (on) { m.style.opacity = banners[k] ? 1 : 1 - ss(.05, .7, n); w.style.opacity = 1 - ss(.08, .5, n); w.style.transform = `translate3d(${d * 36}px, 0, 0)`; }
      if (on && banners[k]) m.style.transform = `translate3d(0, ${-ss(0, .75, n) * 101}%, 0)`; // a banner goes up out of the card, never through grey
      const q = near[k]; tabs[k].firstElementChild.style.cssText = `opacity:${lerp(.32, 1, q)};transform:scale(${lerp(.92, 1.08, q)})`;
    }
    // the garden grows up out of its ground row, and the photos close up one after the other
    plants.style.clipPath = `inset(${(1 - ss(.15, 1, near[1]) * ss(.1, 1, up)) * 90}% 0 0 0)`;
    shots.forEach((n, k) => { n.style.transform = `translate3d(${(p > 2 ? -1 : 1) * (1 - near[2]) * (18 + k * 16)}px, 0, 0)`; });
    const g = W - PAD * 2, li = ss(.3, 1, near[0]), away = 1 - near[0], mw = Math.round((g - 8) * .42);
    go.style.width = `${g - li * (mw + 8)}px`; mailBtn.style.width = `${mw}px`; mailBtn.style.opacity = 1 - ss(0, .45, away); mailBtn.style.translate = `${ss(0, .7, away) * 24}px 0`; mailBtn.style.visibility = away < .45 ? 'inherit' : 'hidden';
    words[0].style.opacity = 1 - ss(.36, .52, away); words[1].style.opacity = ss(.48, .64, away);
    row.style.setProperty('--btn', mix(INK[i][dark], INK[j][dark], t)); row.style.setProperty('--on', mix(ON[i][dark], ON[j][dark], t));
    if (away > .12 && email.isOpen) email.close();
    const now = t < .5 ? i : j; if (now !== at) mark(now);
  }
  function mark(i) {
    const first = at < 0; at = i; const s = list[i];
    tabs.forEach((n, k) => n.setAttribute('aria-pressed', k === i)); texts.forEach((n, k) => n.setAttribute('aria-hidden', k !== i));
    go.href = s.href; go.setAttribute('aria-label', `${i ? 'Follow' : 'Connect'} on ${s.label} (opens in a new tab)`); mailBtn.disabled = i > 0;
    if (!first && sh.isOpen) ctx.feel.tap?.();
  }
  // ---- arriving, leaving, and being held on the way
  function float() {
    const o = clamp(show.x), y = pull.x; scrim.style.opacity = clamp(o * 1.5) * (1 - clamp(y / 520) * .5); x.style.opacity = clamp(o * 2 - .6);
    btn.style.opacity = o > .02 ? clamp(1 - o * 2.5) : '';
    body.style.opacity = clamp(o * 2.6 - .15); body.style.transform = `translate3d(0, ${y}px, 0) scale(${lerp(.88, 1, o) * (1 - clamp(y / 1400, 0, .12))})`; draw();
  }
  const place = motion(draw), show = motion(float), pull = motion(float);
  // further than next door: straight there, not through the ones between
  const to = (i, v = null) => {
    i = clamp(i, 0, 3); const here = Math.round(place.x); if (jump && i !== jump[1] && i !== jump[0]) { if (Math.abs(place.x - place.target) < .02) jump = null; else { place.set(place.target); jump = null; } }
    if (!jump && Math.abs(place.x - here) < .02 && Math.abs(i - here) > 1) jump = [here, i];
    if (reduced) place.set(i); else place.to(i, SOFT, () => { jump = null; }, v);
  };

  let first = 0;
  const sh = overlay(ctx, { root,
    show(r) {
      const fresh = show.x < .02; if (fresh) { lay(r); at = -1; email.close(); jump = null; place.set(first); }
      if (reduced) { pull.set(0); show.set(1); root.animate([{ opacity: 0 }, { opacity: 1 }], 140); return; }
      pull.to(0, COME); show.to(1, COME);
    },
    hide(instant, after) { if (instant) { show.set(0); pull.set(0); after(); return; } email.close(); show.to(0, COME, after); if (pull.x) pull.to(0, COME); },
  });

  // ---- hands
  const soft = (v) => (v < 0 ? -Math.abs(v) * .3 : v > 3 ? 3 + (v - 3) * .3 : v);
  let g = null, moved = 0;
  const along = (cx) => (cx - bar.getBoundingClientRect().left) / S - .5;
  body.addEventListener('pointerdown', (e) => { if (!e.isPrimary || !sh.isOpen) return; g = { id: e.pointerId, x: e.clientX, y: e.clientY, bar: bar.contains(e.target), way: '', from: place.x, log: [[e.timeStamp, e.clientX, e.clientY]] }; });
  body.addEventListener('pointermove', (e) => {
    if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y;
    g.log.push([e.timeStamp, e.clientX, e.clientY]);
    if (!g.way) {
      if (Math.hypot(dx, dy) < 8) return; g.way = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; try { body.setPointerCapture(e.pointerId); } catch {}
      // pick it up from wherever it is, even mid-move
      g.x = e.clientX; g.y = e.clientY; if (jump) { place.set(at); jump = null; } g.from = place.x; g.was = pull.x; if (g.way === 'x' && !g.bar) place.stop(); return;
    }
    if (g.way === 'x') { if (g.bar) { const v = clamp(along(e.clientX), 0, 3); if (reduced) place.set(Math.round(v)); else place.to(v, NEAR); } else if (!reduced) place.set(soft(g.from - dx / (W * .6))); }
    else { const y = g.was + dy; pull.set(y < 0 ? y * .18 : y); }
  });
  const lift = (e) => {
    if (!g || e.pointerId !== g.id) return; const q = g; g = null; if (!q.way) return; moved = performance.now();
    // its speed over the last tenth of a second, counted from the touch itself: a quick flick is only two or three readings
    const b = q.log.at(-1), a = q.log.find((n) => b[0] - n[0] <= 100), dt = e.timeStamp - b[0] < 90 && b[0] - a[0] > 4 ? (b[0] - a[0]) / 1000 : 0, vx = dt ? (b[1] - a[1]) / dt : 0, vy = dt ? (b[2] - a[2]) / dt : 0;
    if (q.way === 'x') {
      if (q.bar) { to(Math.round(clamp(along(e.clientX), 0, 3))); return; }
      // land where the flick was heading, never more than one along
      const v = -vx / (W * .6), x0 = reduced ? q.from - (e.clientX - q.x) / (W * .6) : place.x, home = Math.round(q.from), aim = x0 + v * .16; to(clamp(Math.abs(aim - home) > .3 ? home + Math.sign(aim - home) : home, home - 1, home + 1), v);
    } else if (e.type === 'pointerup' && pull.x + vy * .16 > 110) sh.close();
    else if (reduced) pull.set(0); else pull.to(0, SOFT, null, vy);
  };
  body.addEventListener('pointerup', lift); body.addEventListener('pointercancel', lift);
  root.addEventListener('click', (e) => { if (performance.now() - moved < 350) { e.preventDefault(); e.stopPropagation(); } }, true);
  root.addEventListener('dragstart', (e) => e.preventDefault());
  tabs.forEach((n, i) => n.addEventListener('click', () => to(i)));
  card.addEventListener('click', (e) => { if (email.isOpen && !e.target.closest('.em, .em-b')) email.close(); });
  root.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); to(at + d); } if (e.key === 'Escape' && email.isOpen) { e.preventDefault(); e.stopPropagation(); email.close(); } });
  scrim.addEventListener('click', () => sh.close()); x.addEventListener('click', () => sh.close());

  // the pill opens on whichever of its icons was touched
  const ac = new AbortController();
  btn.addEventListener('click', (e) => { if (sh.isOpen) return; if (!e.detail) { first = 0; return; } const near = nests(btn).map((n) => Math.abs(n.x - e.clientX)); first = near.indexOf(Math.min(...near)); if (show.x > .02) to(first); }, { capture: true, signal: ac.signal });
  return { open: (o) => sh.open(o), close: sh.close, toggle: sh.toggle, destroy() { ac.abort(); sh.drop(); [place, show, pull].forEach((s) => s.stop()); email.stop(); btn.style.opacity = ''; style.remove(); } };
}
