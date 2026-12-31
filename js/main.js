// soumik.design: wires the page together. the garden, the bee and butterflies, the work below.
import { css } from './content.js';
import { createGarden as pixelGarden } from './garden/pixels.js';
import { feel } from './feel.js';
import { mountTide } from './tide/index.js';
import { dockGlide } from './dock/highlight.js';
import { mountDock } from './dock/index.js';
import { getDeviceProfile, onNetworkChange, net } from './device.js';
import { ahead, warmImage } from './ahead.js';

// mochi, the cat in the corner, is switched off for now. flip this to bring her back; her code is in companions/mochi.js
const MOCHI = false;

let profile = getDeviceProfile();
onNetworkChange(() => { profile = getDeviceProfile(); });
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(hover: none)').matches;


setTimeout(() => document.querySelector('.mark h1').classList.remove('load'), 3400);

// ---- sound: on by default, remembered; every press clicks softly
const snd = document.getElementById('snd');
const paintSnd = () => snd.setAttribute('aria-pressed', String(!feel.muted)); // the name stays "Sound": pressed already says on or off
paintSnd(); feel.onMute(paintSnd);
// the icon animates only after the saved state has painted, never on load
requestAnimationFrame(() => requestAnimationFrame(() => snd.classList.add('live')));
snd.addEventListener('click', () => { if (!feel.muted) feel.tap(); feel.muted = !feel.muted; if (!feel.muted) feel.hello(); });
// ios only shows :active (the top bar's press) where something listens for touches
document.querySelector('.top')?.addEventListener('touchstart', () => {}, { passive: true });
document.addEventListener('click', e => { if (e.target.closest('a, button') && !e.target.closest('.mo, #snd, #clear, #night, #hint')) feel.tap(); }, true);
// copying the email in the footer grows a flower out of it (js/foot/); it answers with its own note a beat after the tap
// the footer's copy: a sparkle's note as the glint sets off round the capsule
document.addEventListener('foot:copied', e => { const { x, glint } = e.detail || {}; if (glint) feel.sparkle(x); });
document.addEventListener('foot:scrub', e => { const { v, x } = e.detail || {}; feel.scrub(v, x); });

// the first visit's loader (js/loader/) covers the page until all of this is in: the garden (whole, not stitching in), the
// bee and butterflies, then what's below. each step says so with more(); arrived() lets it open
const boot = window.__boot;
let covered = !!boot;
boot?.lift.then(() => { covered = false; });

// ---- garden + bee. pixel flowers by default; ?garden=ink brings back the watercolour
const canvas = document.getElementById('garden');
const ink = new URLSearchParams(location.search).get('garden') === 'ink';
let garden = { plant() {}, patches: () => [] };
const rectsOf = (sel, pad = 0) => {
  const c = canvas.getBoundingClientRect();
  return [...document.querySelectorAll(sel)].map(el => {
    const r = el.getBoundingClientRect();
    return [r.left - c.left - pad, r.top - c.top - pad, r.right - c.left + pad, r.bottom - c.top + pad];
  });
};
const KEEP = '.mark, .cw, .top, .nav, .hint';
// dev only: ?slow=3000 waits that long before building the garden, to see the waiting sprout and the tap replay
if (import.meta.env.DEV || import.meta.env.PUBLIC_PREVIEW) { const ms = +new URLSearchParams(location.search).get('slow'); if (ms > 0) await new Promise(r => setTimeout(r, ms)); }
try {
  if (ink) {
    const { createGarden } = await import('./garden/watercolour.js');
    garden = createGarden(canvas, { initial: 'auto',
      bed: (w, h, mob) => mob ? { cx: w / 2, cy: h * .52, bw: Math.min(250, w - 120), bh: 160 } : { cx: w / 2, cy: h * .6, bw: Math.min(620, w - 80), bh: 150 } });
  } else {
    garden = pixelGarden(canvas, {
      initial: 'auto',
      // scattered around the name like a sampler, kept off the type and the links
      field: (w, h, mob) => ({
        rect: mob ? [20, h * .12, w - 20, h * .66] : [40, h * .1, w - 40, h * .72],
        avoid: rectsOf(KEEP, mob ? 8 : 16),
        n: mob ? 4 : 12,
      }),
      whole: () => covered,
      onStitch: (f, part, p) => feel.stitch({ id: f.id, kind: f.kind, part, p, x: f.x }),
      onBloom: f => feel.plant(1, f.x, { id: f.id, kind: f.kind }),
      onMorph: (f, how) => feel.morph(how, f.x, { kind: f.kind }),
      onSparkle: (ms, x) => setTimeout(() => feel.sparkle(x), ms),
      onGrown: () => grown(),
    });
  }
} catch (e) { console.warn('garden unavailable', e); }

// the garden is built (or failed): the waiting sprout opens and the hint takes over. only a load slow enough for the sprout to
// have shown (.waited) gets the handover; a fast one just gets the hint, on its old timing
const waited = performance.now() > 1250;
document.documentElement.classList.toggle('waited', waited);
document.documentElement.classList.add('ready');
window.__free?.();   // the projects below may draw now (index.astro holdJs)

// bee, butterflies, and custom cursor load right after the initial garden paint
const spots = () => garden.patches().flatMap(p => p.flowers);
const FLY_MAX = innerWidth <= 640 ? 2 : 5;
let bee = { el: null, rect: () => ({ left: 0, top: 0, width: 0, height: 0 }), talk() {}, visit() {}, flyTo() {}, release() {} };
let flies = { count: 0, add() {}, visit() {}, scatter() {} };
let cursor = { tapped() {} };
const mountCompanions = async () => {
  const [{ createBee, BEE_CSS }, { createButterflies, BUTTERFLY_CSS }, cursorMod] = await Promise.all([
    import('./garden/bee.js'),
    import('./garden/butterflies.js'),
    touch ? Promise.resolve(null) : import('./garden/cursor.js'),
  ]);
  css(BEE_CSS + BUTTERFLY_CSS);
  bee = createBee({ spots, start: 2.4 });
  flies = createButterflies({ host: document.querySelector('.hero'), spots, count: FLY_MAX,
    busy: () => [bee.at()] });
  if (cursorMod) cursor = cursorMod.createCursor({ canvas, hover: (x, y) => garden.hover?.(x, y), peek: (x, y, id) => garden.peek?.(x, y, id) });
};
// after the page change that brought you here, so it doesn't drop its frames
const company = Promise.resolve(window.__pt).then(() => new Promise(r => setTimeout(r, 0))).then(mountCompanions).catch(e => console.warn('companions unavailable', e));
// while she's off, everything that talks to her talks to a quiet stand-in
const mochi = MOCHI ? (await import('./companions/mochi.js')).createMochi() : { say() {}, watch() {}, hush() {}, arrive() {}, mood() {} };

const hint = document.getElementById('hint'), words = hint.querySelector('.words');
let planted = 0, sinceClear = 0;
// one line at a time, and it moves on with what they do: plant one; once it's grown, tap it (it becomes another of its
// kind); then the line leaves them to it. the button stays for the keyboard, and shows itself when it's reached
const TAP = matchMedia('(hover: none)').matches ? 'tap' : 'click';
const LINES = [`${TAP} anywhere to grow a flower`, '', `${TAP} the flower to change it`, ''];
let hintStep = 0, hintT, hintMore = 0;
function sayHint(text) {
  clearTimeout(hintT);
  if (words.textContent === text && !hint.classList.contains('gone')) return;
  const was = !hint.classList.contains('gone');
  hint.classList.add('gone');
  // the flower above the words acts out the step the new line belongs to
  if (text) hintT = setTimeout(() => { words.textContent = text; hint.dataset.step = hintStep; hint.classList.remove('gone'); }, was && !reduced ? 380 : 0);
}
function hintTo(step) { if (step !== hintStep) { hintStep = step; hintMore = 0; sayHint(line()); } }
const line = () => hint.matches(':focus-visible') ? 'plant a flower' : LINES[hintStep];
hint.addEventListener('focus', () => sayHint(line()));
hint.addEventListener('blur', () => sayHint(LINES[hintStep]));
const any = a => a[Math.floor(Math.random() * a.length)];

// ---- butterflies: one turns up once the garden has grown, more join as it fills in
let inviteT;
const want = () => garden.patches().length < 3 ? 0 : Math.min(FLY_MAX, 1 + Math.floor(garden.patches().length / 5));
function invite(ms) { clearTimeout(inviteT); inviteT = setTimeout(() => { if (flies.count < want()) flies.add(); }, reduced ? 0 : ms); }
function grown() { invite(1500); if (hintStep === 1) hintTo(2); }

// ---- clear: everything unstitches, the butterflies scatter, fresh soil
const clearBtn = document.getElementById('clear'), clearTip = document.getElementById('clear-tip');
const root = document.documentElement;

// ---- the dock tucks into its yellow bud while you garden; a tap on the bud opens it again. its layout never changes:
// the pill clips shut round the avatar and carries it to the middle (index.astro), from offsets measured whenever its size does
const nav = document.querySelector('.nav'), navMe = nav.querySelector('.me'), navMore = nav.querySelector('.more');
dockGlide(nav, '.seg', '.me');
if (navMe) {
  new ResizeObserver(() => {
    const n = nav.getBoundingClientRect(), m = navMe.getBoundingClientRect(), d = m.height, s = nav.style;
    s.setProperty('--dk-t', `${m.top - n.top}px`); s.setProperty('--dk-b', `${n.bottom - m.bottom}px`);
    s.setProperty('--dk-l', `${m.left - n.left}px`); s.setProperty('--dk-r', `${n.right - m.left - d}px`);
    s.setProperty('--dk-dx', `${n.left + n.width / 2 - (m.left + d / 2)}px`);
  }).observe(nav);
}
// tucked after you've scrolled away, the next scroll opens it again (as crossing the top line does)
const untuckOnScroll = () => tuck(false);
function tuck(on) {
  root.classList.toggle('tuck', on);
  navMore.inert = on;
  if (on) {
    root.classList.remove('open');
    if (root.classList.contains('moved')) addEventListener('scroll', untuckOnScroll, { once: true, passive: true });
  } else removeEventListener('scroll', untuckOnScroll);
}

const CLEAR_AT = 3;
let clearing = false, nightClear = null, clearTipShown = false, clearTipT = 0;
function showClear(on = true) {
  if (!nightClear && !garden.clear) return;
  clearBtn.classList.toggle('on', on);
  clearBtn.tabIndex = on ? 0 : -1;
  if (!on) hideClearTip();
}
function hideClearTip() {
  clearTimeout(clearTipT); clearTipT = 0;
  clearTip?.classList.remove('on');
  clearTip?.setAttribute('aria-hidden', 'true');
}
function maybeHintClear(text = 'garden’s full: clear for fresh soil') {
  if (!clearTip || clearTipShown || !clearBtn.classList.contains('on')) return;
  clearTipShown = true;
  clearTip.textContent = text;
  clearTip.setAttribute('aria-hidden', 'false');
  clearTip.classList.add('on');
  clearTimeout(clearTipT);
  clearTipT = setTimeout(hideClearTip, 4500);
  addEventListener('scroll', hideClearTip, { once: true, passive: true });
}
const clearCtrl = {
  claim(fn) { nightClear = fn; clearTipShown = false; hideClearTip(); showClear(false); },
  release() { nightClear = null; clearTipShown = false; hideClearTip(); showClear(sinceClear >= CLEAR_AT && (garden.count?.() ?? garden.patches().length) > 0); },
  show(on) { if (nightClear) showClear(on); },
  hint(text) { if (nightClear) maybeHintClear(text); },
  resetHint() { clearTipShown = false; hideClearTip(); },
};
clearBtn.addEventListener('click', async () => {
  hideClearTip();
  if (nightClear) { nightClear(clearBtn); return; }
  if (clearing) return;
  clearing = true;
  clearBtn.classList.remove('dig'); void clearBtn.offsetWidth; clearBtn.classList.add('dig');
  clearTimeout(inviteT);
  flies.scatter();
  feel.clear();
  bee.talk(any(['all gone!', 'oh! fresh soil', 'bzz… where’d they go?', 'again? yes!']), 1800);
  await garden.clear();
  sinceClear = 0;
  clearTipShown = false;
  showClear(false);
  // keep the focus somewhere sensible for keyboard folks
  if (document.activeElement === clearBtn) hint.focus({ preventScroll: true });
  hintTo(0);
  clearing = false;
});
function plant(x, y, slop) {
  const p = garden.plant(x, y, slop);
  tuck(true);
  cursor.tapped(p);
  // a tap on a flower turns it into another of its kind; that's not a new planting, though the bee may come and look
  if (p?.morphed) {
    hintTo(3);
    if (Math.random() < .3) setTimeout(() => bee.visit(p.flowers[0]), reduced ? 0 : 600);
    return;
  }
  if (ink) feel.plant(1);
  planted++; sinceClear++;
  // a visitor who keeps planting may see the day drift into evening (night/scene.js): build the night behind the page.
  // not on data saver or 2g, and not on a phone, where two webgl contexts aren't worth a drift that may never come
  if (planted === 6 && profile.canPrefetchNight) whenIdle(() => getNight().catch(() => {}));
  // a few more planted instead of touching one: they've got it
  if (hintStep === 0) hintTo(1); else if (hintStep === 2 && ++hintMore > 3) hintTo(3);
  if (sinceClear >= CLEAR_AT) showClear();
  if (garden.count && garden.cap && garden.count() >= Math.ceil(garden.cap() * .75)) maybeHintClear();
  const fl = p?.flowers?.length ? p.flowers[Math.floor(Math.random() * p.flowers.length)] : null;
  // usually the bee rushes over; now and then a butterfly gets there first and the bee lets it
  if (fl && flies.count && Math.random() < .3) {
    setTimeout(() => flies.visit(fl), reduced ? 0 : 900);
    setTimeout(() => bee.talk(any(['after you', 'ooh, a butterfly', 'fine, that one’s yours'])), reduced ? 0 : 1300);
  } else if (fl) setTimeout(() => bee.visit(fl), reduced ? 0 : 700);
  invite(2600);
}
// somewhere open in the field, for the keyboard and the hint
function plantSomewhere() {
  const w = canvas.clientWidth, h = canvas.clientHeight, m = w <= 640;
  const avoid = rectsOf(KEEP, 20);
  for (let i = 0; i < 40; i++) {
    const x = 30 + Math.random() * (w - 60), y = h * (m ? .14 : .12) + Math.random() * h * (m ? .5 : .58);
    // bare soil only: on a flower it would turn that one instead
    if (!avoid.some(([a, b, c, d]) => x > a && x < c && y > b && y < d + 50) && !garden.flowerAt?.(x, y)) return plant(x, y);
  }
  plant(w / 2, h * .55);
}
hint.addEventListener('click', plantSomewhere);

// ---- tapping the garden. a mouse acts the moment the button goes down; a finger dips the flower the moment it lands
// and acts as it lifts, so a swipe to scroll never plants anything. the bee and the butterflies perch right on the
// flowers, so a tap on one sitting on a flower startles it and turns the flower too, instead of needing a second tap
// once it's flown. a fingertip gets a little slop round each flower; a mouse is precise and barely needs any
const SLOP = { mouse: 4, touch: 14 };
const local = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
let down = null;
addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0) return;
  const perched = e.target.closest?.('.bee, .bf');
  if (e.target !== canvas && !perched) return;
  const [x, y] = local(e), mouse = e.pointerType === 'mouse', slop = mouse ? SLOP.mouse : SLOP.touch;
  if (perched && !garden.flowerAt?.(x, y, slop)) return;
  garden.press?.(x, y, slop);
  if (!mouse) { down = { id: e.pointerId, x, y, sx: e.clientX, sy: e.clientY, slop }; return; }
  // fast clicks on the canvas shouldn't start selecting the page's text
  if (e.target === canvas) e.preventDefault();
  plant(x, y, slop);
}, true);
addEventListener('pointerup', e => {
  garden.release?.();
  if (!down || e.pointerId !== down.id) return;
  const d = down; down = null;
  if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 12) plant(d.x, d.y, d.slop);
}, true);
addEventListener('pointercancel', e => { if (down?.id === e.pointerId) { down = null; garden.release?.(); } }, true);

// custom cursor is attached with companions after initial garden paint
canvas.addEventListener('pointerleave', () => garden.hover?.(-1, -1));

// taps made while the garden was still loading (recorded by the inline script in index.astro) get planted now, one after another
const early = (window.__early || []).splice(0);
if (early.length) {
  early.forEach(([x, y, type], i) => setTimeout(() => plant(x, y, type === 'mouse' ? SLOP.mouse : SLOP.touch), reduced ? 0 : (waited ? 700 : 0) + i * 140));
}

// ---- projects: one scroll below; mounted when it gets close
const work = document.getElementById('projects');
// the tide (js/tide/): how the projects come in from the garden. it owns the "projects" press (to()) once it's ready;
// until then it's a plain smooth scroll and the tide runs off it
const tide = mountTide({ work, reduced, ready: () => mountWork() });
const toWork = () => tide.to() || work.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
// the dock's projects is a real link to /projects/ (so search finds the page): a plain press scrolls, a new-tab click still goes there
document.querySelectorAll('[data-work]').forEach(b => { b.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  toWork();
}); });
// the dock arrives quiet and fills in once you leave the top (which also untucks it): a line 24px down the hero says when,
// so a scroll never reads or writes anything. projects gets its dot while the list is on screen
new IntersectionObserver(es => { const m = !es[es.length - 1].isIntersecting; root.classList.toggle('moved', m); if (m) tuck(false); })
  .observe(document.querySelector('.moved-at'));
// the hint's breeze stops while the hero is out of sight
const hero = document.querySelector('.hero');
new IntersectionObserver(es => { const off = !es[es.length - 1].isIntersecting; hero.classList.toggle('off', off); root.classList.toggle('past', off); }).observe(hero);
// html.at-work and projects' aria-current are updated inside dock/kit.js whereabouts() so arrow and label share one threshold
// the projects are in the page already; work.js brings them alive. it comes while the garden is being played with (ahead()
// below), or at once on the first move down
let mounted = null;
const mountWork = () => mounted ||= (async () => {
  removeEventListener('scroll', onWorkScroll);
  tide.start();
  try {
    (await import('./work/work.js')).mountWork(work);
    mochi.watch(work.querySelector('#work-whyclub .wk-head'), 'he built all of it. front to back.');
    mochi.watch(work.querySelector('#work-vayu .wk-head'), 'a watch that warns you about bad air.');
    mochi.watch(work.querySelector('#work-fontpreview .wk-head'), 'press space on a font. that’s it.');
    mochi.watch(document.querySelector('.sf-main'), 'say hi. he reads every email.', { threshold: .6 });
  } catch (e) { console.warn('work unavailable', e); mounted = null; }
})();
const onWorkScroll = () => { if (scrollY > 24) mountWork(); };
if (scrollY > 24 || location.hash === '#projects') mountWork();
else addEventListener('scroll', onWorkScroll, { passive: true });
document.querySelectorAll('a[data-work]').forEach(a => {
  ['pointerenter', 'focusin', 'click'].forEach(t => a.addEventListener(t, () => { mountWork(); }, { once: true, passive: true }));
});
const whenIdle = f => 'requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 3000 }) : setTimeout(f, 600);
// ---- socials (js/social/): plain links that paint with the page; loaded only on interaction
const soBtn = document.getElementById('so-btn'), soNav = document.querySelector('[data-so]');
let soP = null, soReady = false;
const loadSocial = () => soP ||= import('./social/index.js').then(m => m.mountSocial({ feel, reduced, touch })).then(c => { soReady = true; return c; }).catch(e => { soP = null; console.warn('socials unavailable', e); });
if (soNav) {
  const preloadWin = () => { if (matchMedia('(min-width: 641px)').matches) import('./social/window.js').catch(() => {}); };
  soNav.addEventListener('pointerover', e => {
    const a = e.target.closest?.('.so-a');
    if (a && !soReady) { preloadWin(); loadSocial().then(c => c?.hover?.(a, 'hover')); }
  }, { passive: true });
  soNav.addEventListener('focusin', e => {
    const a = e.target.closest?.('.so-a');
    if (a && !soReady) { preloadWin(); loadSocial().then(c => c?.hover?.(a, 'focus')); }
  }, { passive: true });
}
if (soBtn) {
  soBtn.addEventListener('pointerdown', () => { if (!soReady) loadSocial(); }, { once: true, passive: true });
  soBtn.addEventListener('click', () => { if (!soReady) loadSocial().then(c => c?.open()); });
}
// heavy work waits for a still page: a gpu busy building shaders can't draw the scroll either, so it runs only once
// nothing has scrolled for a moment (and, if asked, while ok() holds), on idle
let movedAt = 0;
['scroll', 'wheel', 'touchmove'].forEach(t => addEventListener(t, () => { movedAt = performance.now(); }, { passive: true }));
const whenStill = (f, ok = () => true) => {
  const go = () => {
    const w = movedAt + 1200 - performance.now();
    if (w > 0 || !ok()) setTimeout(go, Math.max(w, 400));
    else whenIdle(() => (performance.now() - movedAt < 1200 || !ok() ? go() : f()));
  };
  go();
};

// ---- ahead: what's below gets ready while they plant, nearest first (js/ahead.js): the projects' script and the way down
// to them, the headline's face, the five screens, then each project's still. on a fast line the first clip too. with data
// saver on only the scripts come; the pictures wait for the scroll
{
  const pics = () => [...work.querySelectorAll('.wk-lineup img')], stills = () => [...work.querySelectorAll('.wk-stage .wk-still:not(.wk-night) img')];
  const near = [
    mountWork,
    ...(net() === 'save' ? [] : [
      () => document.fonts?.load('500 40px "Allo Display"'),
      () => Promise.all(pics().map(warmImage)),
      ...[0, 1, 2].map(i => () => warmImage(stills()[i])),
    ]),
  ];
  const go = () => ahead([
    ...near,
    ...(net() === 'save' ? [] : [
      () => { const v = work.querySelector('.wk-lineup video'); if (v && net() === 'fast' && !reduced) v.preload = 'auto'; },
    ]),
  ], { still: () => performance.now() - movedAt > 400 });
  if (boot) {
    // under the loader there's nobody to disturb, so it's done now. the garden is planted by here; the rest gets up to
    // three seconds, then carries on behind the open page
    const steps = [() => company, ...near], n = steps.length;
    const all = (async () => { for (let i = 0; i < n; i++) { try { await steps[i](); } catch {} boot.more((i + 1) / n); } })();
    Promise.race([all, new Promise(r => setTimeout(r, net() === 'fast' ? 3000 : 2000))]).then(() => boot.arrived());
    Promise.all([all, boot.lift]).then(go);
  } else if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
}

// ---- night: the sun in the top bar. its chunk comes down on idle; the night itself (two webgl2 canvases, their
// programs compiling off the main thread) is built ahead once the page is still: on a phone only where the driver
// compiles in the background (KHR_parallel_shader_compile), otherwise its programs wait for the press. a press paints
// first (the dusk wash) and builds after; if the night isn't ready, the sun's rays light one by one as it gets there
const moon = document.getElementById('night'), ntWait = document.getElementById('nt-wait');
const rays = moon ? [...moon.querySelectorAll('.ry')] : [];
let nightChunk = null, night = null, building = null, ntLoadedT = 0, ntRaysT = 0, ntP = 0, ntCreep = 0;
// night-wait/ loads lazily only when the user interacts with #night
let nWait = null, nWaitP = null;
const rmWait = reduced || !!(import.meta.env.DEV && new URLSearchParams(location.search).get('rm'));
const loadNightWait = () => {
  if (!moon || ink) return Promise.resolve(null);
  return nWaitP ||= import('./night-wait/index.js').then(({ nightWait }) => {
    nWait = nightWait({ hero, canvas, unit: () => garden.unit?.(), button: moon, reduced: rmWait });
    return nWait;
  }).catch(e => { nWaitP = null; console.warn('night-wait unavailable', e); return null; });
};
// dev: ?ntstall=ms holds the main thread that long after the press (a phone compiling shaders), ?nthold=ms keeps the
// night unready with the page free; either skips building the night ahead, so the press is a cold one
const devQ = import.meta.env.DEV ? new URLSearchParams(location.search) : null;
const ntStall = +(devQ?.get('ntstall')) || 0, ntCold = !!(ntStall || devQ?.get('nthold'));
// a fetch that failed (a dropped connection) is tried again on the next ask, not remembered
const loadNight = () => nightChunk ||= import('./night/index.js').catch(e => { nightChunk = null; throw e; });
const painted = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
// the cue: the share of rays lit is how ready the night is (never goes back), the next one breathes while it waits
function nightProgress(p) {
  ntP = Math.max(ntP, Math.min(1, p));
  const n = Math.floor(ntP * rays.length + 1e-6);
  rays.forEach((r, i) => { r.classList.toggle('lit', i < n); r.classList.toggle('next', i === n); });
  nWait?.progress(ntP);
}
// a wait that's stuck (a really slow network): past the time a slow night usually takes, the bee comes over, stands on
// the take's sun or train and says how far along the night is, with the real share, kept current. on arrival it says
// so and flies off. the wait's own pace is untouched
const STALL = 7000;
let beeT = 0, beeOn = false;
const BEE_SAY = {
  sun: { hi: 'slow network… the sun’s waiting', at: n => `${n}% of the night here` },
  train: { hi: 'slow line today', at: n => `${n}% · waiting for the green`, bye: 'green! all aboard' },
};
function beeWatch(on, arrived) {
  clearInterval(beeT); beeT = 0;
  if (!on) {
    if (beeOn) { beeOn = false; bee.el.classList.remove('nw-guest'); bee.release(arrived ? (BEE_SAY[nWait?.take]?.bye || 'there it is!') : ''); if (!arrived) bee.el.classList.remove('talk'); }
    return;
  }
  const t0 = performance.now();
  beeT = setInterval(() => {
    if (!bee.el || performance.now() - t0 < STALL || ntP >= .98 || !nWait?.live()) return;
    const at = nWait.perch(), h = hero.getBoundingClientRect(), say = BEE_SAY[nWait.take] || { hi: 'slow network…', at: n => `still loading · ${n}%` };
    // no perch (a take without one): by the button
    const r = moon.getBoundingClientRect(), x = (at ? at.x + h.left : r.left - 24) + scrollX, y = (at ? at.y + h.top : r.bottom + 30) + scrollY;
    const n = Math.max(1, Math.round(ntP * 100));
    // the first line has its moment (said on the way over), then the share takes over
    if (!beeOn) { beeOn = performance.now(); bee.el.classList.add('nw-guest'); bee.talk(say.hi, 60000); bee.flyTo(x, y); return; }
    bee.flyTo(x, y);
    if (performance.now() - beeOn > 2600) bee.talk(say.at(n), 60000);
  }, 600);
}
function setNightLoading(on, handoff = false) {
  // already waiting (the scene asks too once it's built): keep the cue that's running
  if (on && root.classList.contains('nt-loading')) return;
  clearTimeout(ntLoadedT); clearTimeout(ntRaysT); clearInterval(ntCreep);
  if (on) {
    moon?.setAttribute('aria-busy', 'true');
    root.classList.remove('nt-loaded');
    root.classList.add('nt-loading');
    ntWait?.setAttribute('aria-hidden', 'false');
    // the press paints first (the dusk wash, the button's pop), then the take is cut and set going in the next task:
    // reading the garden's flowers back takes a slow phone a while, and the button mustn't feel dead meanwhile
    loadNightWait().then(async w => { await painted(); if (w && root.classList.contains('nt-loading') && !w.live()) { w.start(); beeWatch(true); } });
    // the rays only go out for a wait you'd notice: a night that's nearly there just sets
    ntP = 0; nightProgress(0);
    ntRaysT = setTimeout(() => root.classList.add('nt-rays'), 250);
    // until the night reports, the code is on its way: a slow creep, never a fake fill
    const t0 = performance.now();
    ntCreep = setInterval(() => nightProgress(.24 * (1 - Math.exp(-(performance.now() - t0) / 900))), 120);
    return;
  }
  moon?.removeAttribute('aria-busy');
  const was = root.classList.contains('nt-loading');
  beeWatch(false, was && handoff);
  root.classList.remove('nt-loading');
  if (was && handoff) {
    nightProgress(1);
    const out = nWait?.done();
    root.classList.add('nt-loaded');
    ntLoadedT = setTimeout(() => { root.classList.remove('nt-loaded', 'nt-rays'); ntWait?.setAttribute('aria-hidden', 'true'); }, 700);
    return out;
  } else {
    nWait?.cancel();
    root.classList.remove('nt-loaded', 'nt-rays');
    ntWait?.setAttribute('aria-hidden', 'true');
  }
}
// the button's sun disc, in hero px with its radius (the icon is an 11-cell grid, the disc about 3.1 cells round its
// middle cell), for a night that starts without the wait. reduced motion keeps the night's own fade
function btnSun() {
  const sv = moon?.querySelector('svg'); if (reduced || !sv) return null;
  const r = sv.getBoundingClientRect(), h = hero.getBoundingClientRect(); if (!r.width) return null;
  return { x: r.left + r.width / 2 - h.left, y: r.top + r.height / 2 - h.top, r: parseFloat(getComputedStyle(sv).width) * 3.1 / 11, btn: true };
}
// one build, whoever asks first (idle, hover, focus, planting, the press). rearm: a night built ahead that lost its
// gpu context before it was ever shown is built again on the next press
const getNight = () => building ||= loadNight().then(m => m.mountNight(moon, {
  rearm: () => { night = null; building = null; },
  prefetch: profile.canPrefetchNight,
  drift: profile.canPrefetchNight,
  lazy: profile.mobile || profile.lowEnd,
  clear: clearCtrl,
  onLoading: setNightLoading,
  fallen: () => nWait?.took() || '',
  sunFrom: () => nWait?.sunFrom() || btnSun(),
  sunTaken: () => nWait?.sunTaken(),
  hold: () => (nWait ? setNightLoading(false, true) : null),
  waiting: () => !!nWait?.live(),
  onProgress: p => { if (root.classList.contains('nt-loading')) { clearInterval(ntCreep); nightProgress(p); } },
})).then(s => (night = s), e => { building = null; throw e; });
const noNight = e => { console.warn('night unavailable', e); setNightLoading(false); if (moon) moon.hidden = true; };
if (moon && 'WebGL2RenderingContext' in window) {
  moon.hidden = false;
  const atHero = () => !hero.classList.contains('off');
  // (not until the loader has opened: building it would stutter the opening)
  const ahead = async () => { await boot?.lift; setTimeout(() => whenStill(() => {
    if (!profile.canPrefetchNight) return;
    loadNight().then(() => {
      if (!profile.canPrefetchNight) return;
      setTimeout(() => whenStill(() => { if (profile.canPrefetchNight) getNight().catch(() => {}); }, atHero), 2000);
    }, () => {});
  }, atHero), 3000); };
  if (profile.canPrefetchNight && !ntCold) {
    if (document.readyState === 'complete') ahead();
    else addEventListener('load', ahead, { once: true });
  }
  // the sundown is a few kb, fetched once the page is in (or 1.5 s from here on a slow one) on every device and network, so a
  // press moves at once. on a phone whose network isn't slow the night's code follows, once the page is still; nothing
  // is built. (safari has no requestIdleCallback)
  let early = 0;
  const fetchAhead = () => {
    if (early++) return;
    if (profile.saveData) return;
    const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 2000 }) : f => setTimeout(f, 200);
    idle(() => {
      loadNightWait();
      if (!ntCold && !profile.slowNet && !profile.canPrefetchNight) whenStill(() => loadNight().catch(() => {}), atHero);
    });
  };
  if (document.readyState === 'complete') fetchAhead();
  else { addEventListener('load', fetchAhead, { once: true }); setTimeout(fetchAhead, 1500); }
  ['pointerenter', 'focus'].forEach(t => moon.addEventListener(t, () => {
    loadNightWait();
    if (ntCold) return;
    if (profile.canPrefetchNight) getNight().catch(() => {});
    else loadNight().catch(() => {});
  }, { once: true }));
  moon.addEventListener('pointerdown', () => { loadNightWait(); loadNight().catch(() => {}); }, { once: true });
  moon.addEventListener('click', async () => {
    feel.press();
    if (night) { night.warm?.(); return; }
    if (feel.context?.state === 'suspended' && !feel.away) feel.context.resume().catch(() => {});
    loadNightWait();
    setNightLoading(true);
    await painted();
    await painted();
    if (ntStall) { const t0 = performance.now(); while (performance.now() - t0 < ntStall); }
    let inst;
    try { inst = await getNight(); } catch (e) { noNight(e); return; }
    inst.warm?.();
    inst.toggle(true);
    if (!nWait && inst.isReady?.()) setNightLoading(false, true);
  });
}

// ---- about: the dock's about is a real link to /about/ (with the me view transition). while the dock is tucked it's the bud,
// so a tap opens the dock instead
document.querySelectorAll('[data-about]').forEach(b => b.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (b.closest('.nav') && root.classList.contains('tuck')) { e.preventDefault(); tuck(false); root.classList.add('open'); return; }
  // dev: the about lab (src/pages/lab/_about) stays reachable from localhost's dock, opening the last take seen
  if (import.meta.env.DEV && b.closest('.nav')) { e.preventDefault(); let v = '1'; try { const k = localStorage.getItem('about-lab-v'); if (/^[4-6]$/.test(k)) v = k; } catch {} location.href = `/lab/about/${v}/`; }
}));

// ---- mochi wakes up, then nudges once, unless they're already looking at the work
setTimeout(() => mochi.arrive(), reduced ? 0 : 2600);
setTimeout(() => {
  if (scrollY > innerHeight * .3) return;
  mochi.say('psst. want to see what soumik made?', { action: toWork });
}, 4400);
// /#projects: the browser has already jumped there (index.astro's head); once the real section is in, land on it again,
// at once: a smooth scroll here would be cut short by the tide's first refresh. the tide then lands at the move's end
if (location.hash === '#projects') mountWork().then(() => requestAnimationFrame(() => { work.scrollIntoView({ behavior: 'instant' }); root.classList.remove('landing'); }));

// the dock names the place you're in, and rides up to the top at the foot of the page (js/dock/)
mountDock(nav);

// dev only, never on the live site: the Agentation annotation toolbar when its untracked file is there. glob finds
// nothing for a missing file, so the build never breaks over it
if (import.meta.env.DEV) {
  const local = import.meta.glob(['./dev/agentation.js']);
  for (const load of Object.values(local)) load().catch(err => console.warn('[dev]', err));
}
