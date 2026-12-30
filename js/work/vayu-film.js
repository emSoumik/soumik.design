// inline film switch (App | Film 1:56), case-study player with chapters, and cinema expand overlay for #work-vayu.
import { playerMarkup } from '../player/markup.js';
import { net } from '../device.js';
const A = '/assets/work/vayu/';
const SRC = `${A}film-720.v2.mp4`;
const SMALL = `${A}film-480.v2.mp4`;
const POSTER = `${A}title.s.webp`;
const D = 116;
const CHAPTERS = [
  [0, 'The street'],
  [27, 'Your body knows'],
  [41, 'Designing for India'],
  [82, 'Vayu'],
  [92, 'The app and the watch'],
];
const PHONE = { l: 0.372, r: 0.628, t: 0.069, b: 0.931, rad: 0.042 };
const OUT = 'cubic-bezier(.32, .72, 0, 1)';
const GLIDE = 'cubic-bezier(.22, 1, .36, 1)';
const EASE = 'cubic-bezier(.23, 1, .32, 1)';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
const el = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};

const appClips = (stage) => [...stage.querySelectorAll('video:not([data-vyfilm])')];
const holdApp = (stage) => appClips(stage).forEach((c) => c.pause());
const freeApp = (stage) => {
  // only the theme's own clip: the other one is display: none, and playing it would fetch it
  if (!reduced() && net() !== 'save') appClips(stage).forEach((c) => { if (c.offsetParent) c.play()?.catch?.(() => {}); });
};

// preserve playback state when moving the active video between inline and expanded stages
function moveNode(parent, child, video) {
  const wasPlaying = video && !video.paused;
  if (typeof parent.moveBefore === 'function') parent.moveBefore(child, null);
  else parent.append(child);
  if (wasPlaying && video.paused) video.play()?.catch?.(() => {});
}

// the film segment's mark: play, or pause while the film runs (crossfaded in css)
const PP = () => `<span class="vyf-pp">${I.playSm.replace(' style="transform:translateX(.5px)"', '')}<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="4" y="3" width="2.75" height="10" rx=".9"/><rect x="9.25" y="3" width="2.75" height="10" rx=".9"/></svg></span>`;
const I = {
  phone: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="1.75" width="7" height="12.5" rx="1.6"/><path d="M7.25 12h1.5"/></svg>',
  playSm: '<svg style="transform:translateX(.5px)" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.5 3.1v9.8a.65.65 0 0 0 1 .55l7.7-4.9a.65.65 0 0 0 0-1.1l-7.7-4.9a.65.65 0 0 0-1 .55Z"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
};

function createFilm() {
  const v = document.createElement('video');
  v.playsInline = true;
  v.preload = 'none';
  v.dataset.vyfilm = '';
  v.setAttribute('disablepictureinpicture', '');
  v.setAttribute('aria-hidden', 'true');
  return v;
}

function createSwitch(stage, onSelect) {
  const seg = el(`<div class="vyf-seg" role="radiogroup" aria-label="Show Vayu app or film">
    <button type="button" role="radio" data-k="app" aria-checked="true" tabindex="0">${I.phone}<span>App</span></button>
    <button type="button" role="radio" data-k="film" aria-checked="false" tabindex="-1" aria-description="press again to play or pause">${PP()}<span>Film</span><small>1:56</small></button>
    <span class="vyf-ink-wrap" aria-hidden="true"><span class="vyf-ink"><span>${I.phone}<span>App</span></span><span>${PP()}<span>Film</span><small>1:56</small></span></span></span>
  </div>`);
  const slot = stage.parentElement.querySelector('.vyf-slot');   // its place, printed with the page
  if (slot) slot.replaceWith(seg); else stage.after(seg);

  const btns = [...seg.querySelectorAll('button')];
  const [bApp, bFilm] = btns;
  const wrap = seg.querySelector('.vyf-ink-wrap');
  const ink = seg.querySelector('.vyf-ink');
  let active = 'app';

  const paint = (instant = false) => {
    const on = active === 'film' ? bFilm : bApp;
    const l = on.offsetLeft - wrap.offsetLeft;
    const r = Math.max(0, wrap.clientWidth - l - on.offsetWidth);
    if (instant) seg.classList.add('is-instant');
    ink.style.clipPath = `inset(0 ${r}px 0 ${l}px round 999px)`;
    bApp.setAttribute('aria-checked', String(active === 'app'));
    bFilm.setAttribute('aria-checked', String(active === 'film'));
    bApp.tabIndex = active === 'app' ? 0 : -1;
    bFilm.tabIndex = active === 'film' ? 0 : -1;
    if (instant) {
      void seg.offsetWidth;
      seg.classList.remove('is-instant');
    }
  };

  const set = (next, instant = false) => {
    active = next;
    paint(instant);
  };

  bApp.addEventListener('click', () => onSelect('app', false));
  bFilm.addEventListener('click', () => onSelect('film', false));
  seg.addEventListener('keydown', (e) => {
    let next = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = active === 'app' ? 'film' : 'app';
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = active === 'film' ? 'app' : 'film';
    else if (e.key === 'Home') next = 'app';
    else if (e.key === 'End') next = 'film';
    if (!next) return;
    e.preventDefault();
    onSelect(next, true);
    (next === 'film' ? bFilm : bApp).focus();
  });

  const ro = new ResizeObserver(() => paint(true));
  ro.observe(seg);
  let dead = false;
  document.fonts?.ready?.then(() => { if (!dead) paint(true); });
  paint(true);
  requestAnimationFrame(() => { if (!dead) seg.classList.add('is-ready'); });

  return {
    el: seg,
    set,
    destroy() {
      dead = true;
      ro.disconnect();
      seg.remove();
    },
  };
}

// the controls are the shared player (js/player/): this only adds what the home film does differently. a tap on the
// picture in the card opens the film big (pausing and skipping happen there), and f expands before it goes full screen
function createPlayer(mountPlayer, v, { onChapter, onRequestExpand, onRequestCollapse, onFullscreen }) {
  const ui = el(playerMarkup({
    id: `vyf-ch-${Math.random().toString(36).slice(2, 7)}`,
    duration: D,
    chapters: CHAPTERS,
    expand: true,
    cls: 'fp vyf-ui',
    attrs: 'data-fp="home" tabindex="-1" role="group" aria-label="The Vayu film, 1 minute 56 seconds. Space plays or pauses, arrow keys skip, M toggles sound, C opens chapters, F expands."',
  }));
  let player = null;
  player = mountPlayer(ui, v, {
    src: SRC,
    small: SMALL,
    duration: D,
    chapters: CHAPTERS,
    onChapter,
    onExpand: onRequestExpand,
    onCollapse: onRequestCollapse,
    onFull: onFullscreen,
    onTap: (e) => {
      if (player.expanded || player.fullscreen) return false;
      if (e.button <= 0) onRequestExpand();
      return true;
    },
    onKey: (k) => {
      if (k !== 'f') return false;
      if (player.expanded || player.fullscreen) onFullscreen(); else onRequestExpand();
      return true;
    },
  });
  return player;
}

function createStageFilm(stage, v, shade) {
  const card = el('<div class="vfs" hidden><div class="vfs-pic"></div></div>');
  const pic = card.querySelector('.vfs-pic');
  pic.append(v, shade);
  stage.append(card);

  let anims = [];
  let shown = false;
  const stageR = () => Math.min(28, Math.max(18, innerWidth * 0.022));

  const build = (opening) => {
    const still = reduced();
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const phone = `inset(${PHONE.t * h}px ${(1 - PHONE.r) * w}px ${(1 - PHONE.b) * h}px ${PHONE.l * w}px round ${PHONE.rad * w}px)`;
    const full = `inset(0px 0px 0px 0px round ${stageR()}px)`;
    const t = opening
      ? { duration: still ? 180 : 620, easing: GLIDE, fill: 'both' }
      : { duration: still ? 140 : 400, easing: OUT, fill: 'both' };
    const k = (a, b) => (opening ? [a, b] : [b, a]);
    const app = [...appClips(stage), ...stage.querySelectorAll('.wk-still img')];   // the clips and their stills go together
    return [
      pic.animate(
        still
          ? k({ opacity: 0, clipPath: full }, { opacity: 1, clipPath: full })
          : opening
            ? [{ clipPath: phone, opacity: 0 }, { opacity: 1, offset: 0.25 }, { clipPath: full, opacity: 1 }]
            : [{ clipPath: full, opacity: 1 }, { opacity: 1, offset: 0.7 }, { clipPath: phone, opacity: 0 }],
        t,
      ),
      v.animate(k({ transform: still ? 'none' : 'scale(1.08)' }, { transform: 'none' }), t),
      ...app.map((c) => c.animate(k({ opacity: 1, transform: 'none' }, { opacity: 0, transform: still ? 'none' : 'scale(.96)' }), { ...t, duration: t.duration * 0.6 })),
    ];
  };

  const running = () => anims.some((a) => a.playState === 'running');
  const go = (opening) => {
    if (opening === shown) return Promise.resolve();
    shown = opening;
    card.classList.toggle('is-open', opening);
    if (opening) card.hidden = false;
    if (running()) anims.forEach((a) => a.reverse());
    else {
      anims.forEach((a) => a.cancel());
      anims = build(opening);
    }
    const mine = anims;
    if (opening) holdApp(stage);
    else freeApp(stage);
    return Promise.all(mine.map((a) => a.finished)).then(() => {
      if (mine !== anims || shown !== opening) return;
      if (!opening) {
        card.hidden = true;
        anims.forEach((a) => a.cancel());
        anims = [];
      }
    }).catch(() => {});
  };

  return {
    card,
    pic,
    open: () => go(true),
    close: () => { v.pause(); return go(false); },
    get shown() { return shown; },
    destroy() {
      anims.forEach((a) => a.cancel());
      card.remove();
      freeApp(stage);
    },
  };
}

function createOverlay(v, shade, player, inlinePic, stage, read, isFsOpen) {
  const layer = el(`<div class="vfa" role="dialog" aria-modal="false" aria-label="The Vayu film" hidden>
    <div class="vfa-dim"></div>
    <div class="vfa-box">
      <div class="vfa-stage"><div class="vfa-pic"></div></div>
      <div class="vfa-foot">
        <div class="vfa-meta"><strong>Vayu</strong><span class="vfa-ch" data-vfa-ch>01 · ${CHAPTERS[0][1]}</span></div>
        <div class="vfa-acts">
          ${read ? `<a class="vfa-read" href="${read}">Read the case study <span aria-hidden="true">→</span></a>` : ''}
          <button type="button" class="vfa-close" data-close aria-label="Close expanded player">${I.close}</button>
        </div>
      </div>
    </div>
  </div>`);
  document.body.append(layer);

  const dim = layer.querySelector('.vfa-dim');
  const box = layer.querySelector('.vfa-box');
  const vfaStage = layer.querySelector('.vfa-stage');
  const pic = layer.querySelector('.vfa-pic');
  const foot = layer.querySelector('.vfa-foot');
  const chLabel = layer.querySelector('[data-vfa-ch]');
  const closeBtn = layer.querySelector('[data-close]');

  let open = false;
  let anims = [];
  let y0 = 0;

  const layout = () => {
    const vw = document.documentElement.clientWidth;
    const vh = innerHeight;
    const g = Math.max(16, Math.min(48, vw * 0.04));
    const top = Math.max(g, 20) + 48;
    const dr = document.getElementById('pt-dock')?.getBoundingClientRect();
    const bottom = dr && dr.height && dr.top > vh * 0.5 ? dr.top - 14 : vh - g;
    const fh = 56;
    const w = Math.floor(Math.max(220, Math.min(1240, vw - 2 * g, (bottom - top - fh) * 16 / 9)));
    const h = Math.round(w * 9 / 16);
    const y = Math.round(top + Math.max(0, (bottom - top - h - fh) / 2));
    const x = Math.round((vw - w) / 2);
    Object.assign(box.style, { left: `${x}px`, top: `${y}px`, width: `${w}px` });
    const R = vw < 640 ? 12 : 16;
    pic.style.borderRadius = `${R}px`;
    return { x, y, w, h, R };
  };

  // the card crops the film to its own shape (cover) and the big one shows it whole, so the film scales evenly from the
  // card while a clip opens out from the card's crop and corners: the picture never squashes on the way
  const cardR = () => parseFloat(getComputedStyle(inlinePic).borderTopLeftRadius) || 18;
  const flipFrom = (rect, F) => {
    if (!rect || rect.bottom < 0 || rect.top > innerHeight || rect.width < 20) return null;
    const s = Math.max(rect.width / F.w, rect.height / F.h);
    const ox = (F.w * s - rect.width) / 2, oy = (F.h * s - rect.height) / 2;
    return {
      transform: `translate(${rect.left - ox - F.x}px, ${rect.top - oy - F.y}px) scale(${s})`,
      clipPath: `inset(${oy / s}px ${ox / s}px round ${cardR() / s}px)`,
    };
  };
  const whole = (F) => `inset(0px 0px round ${F.R}px)`;
  const SHADOW = [{ boxShadow: '0 24px 60px -24px rgba(0, 0, 0, 0), 0 0 0 1px rgba(0, 0, 0, 0)' }, {}];

  // back (the browser's button, a phone's back swipe) closes the film rather than leaving the page
  let pushed = false;
  const onPop = () => {
    if (!pushed) return;
    pushed = false;
    history.scrollRestoration = 'auto';
    if (open) collapse({ pause: false });
  };
  addEventListener('popstate', onPop);

  const onScroll = () => { if (!isFsOpen?.() && Math.abs(scrollY - y0) > innerHeight * 0.85) collapse({ pause: true }); };
  const onKey = (e) => { if (!isFsOpen?.() && e.key === 'Escape') { e.preventDefault(); collapse({ pause: true }); } };
  const onResize = () => { if (open && !anims.some((a) => a.playState === 'running')) layout(); };

  const expand = () => {
    if (open) return;
    open = true;
    anims.forEach((a) => a.cancel());
    anims = [];
    const fromRect = inlinePic.getBoundingClientRect();
    layer.hidden = false;
    const F = layout();
    moveNode(pic, v, v);
    pic.append(shade);
    vfaStage.append(player.el);
    player.detachHost();
    player.attachHost(vfaStage);
    player.setExpanded(true);
    inlinePic.closest('.vfs').style.opacity = '0';
    stage.dataset.vyExpanded = '1';
    y0 = scrollY;
    if (!pushed) { history.pushState({ ...(history.state || {}), vyf: 1 }, ''); pushed = true; }

    const still = reduced();
    const start = still ? null : flipFrom(fromRect, F);
    const stageKey = start
      ? [start, { transform: 'none', clipPath: whole(F) }]
      : [{ transform: still ? 'none' : 'scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }];
    const grow = vfaStage.animate(stageKey, { duration: still ? 180 : 500, easing: GLIDE, fill: 'both' });
    anims = [
      dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: still ? 160 : 320, easing: EASE, fill: 'both' }),
      grow,
      foot.animate([{ opacity: 0, transform: still ? 'none' : 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 240, delay: still ? 0 : 220, easing: EASE, fill: 'both' }),
    ];
    // the clip only shapes the flight; once it lands the film's own corners and shadow take over
    const mine = anims;
    grow.finished.then(() => {
      if (mine !== anims || !open) return;
      // their end states are the elements' own, and a held animation would pin the veil while a swipe moves it
      anims.forEach((a) => a.cancel());
      anims = [];
      if (start) pic.animate(SHADOW, { duration: 220, easing: EASE });
    }).catch(() => {});

    player.exp.focus({ preventScroll: true });
    player.wake();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onResize);
    document.addEventListener('keydown', onKey);
  };

  // from: where a swipe left the film (its transform and the dim's opacity), so the way home starts there
  const collapse = ({ pause = false, from = null } = {}) => {
    if (!open) return Promise.resolve();
    open = false;
    player.openMenu(false, false);
    if (pause) v.pause();
    removeEventListener('scroll', onScroll);
    removeEventListener('resize', onResize);
    document.removeEventListener('keydown', onKey);
    delete stage.dataset.vyExpanded;
    if (pushed) { pushed = false; history.scrollRestoration = 'manual'; history.back(); setTimeout(() => { history.scrollRestoration = 'auto'; }, 400); }

    const F = layout();
    const still = reduced();
    const dest = still ? null : flipFrom(inlinePic.getBoundingClientRect(), F);
    const at = { transform: from?.transform || 'none', clipPath: whole(F) };
    // it lands on the card exactly, so the swap back is invisible; off screen it just fades where it is
    const stageKey = dest
      ? [at, dest]
      : [{ transform: at.transform, opacity: 1 }, { transform: `${at.transform === 'none' ? '' : at.transform} scale(.96)`.trim(), opacity: 0 }];
    vfaStage.style.transform = '';

    anims.forEach((a) => a.cancel());
    anims = [
      dim.animate([{ opacity: from?.dim ?? 1 }, { opacity: 0 }], { duration: still ? 140 : 300, easing: EASE, fill: 'both' }),
      vfaStage.animate(stageKey, { duration: still ? 140 : 380, easing: OUT, fill: 'both' }),
      foot.animate([{ opacity: from ? 0 : 1 }, { opacity: 0 }], { duration: 120, easing: EASE, fill: 'both' }),
    ];

    const mine = anims;
    const focusInside = layer.contains(document.activeElement);
    return Promise.all(mine.map((a) => a.finished)).then(() => {
      if (open || mine !== anims) return;
      moveNode(inlinePic, v, v);
      inlinePic.append(shade);
      inlinePic.closest('.vfs').append(player.el);
      inlinePic.closest('.vfs').style.opacity = '';
      player.detachHost();
      player.attachHost(inlinePic.closest('.vfs'));
      player.setExpanded(false);
      layer.hidden = true;
      anims.forEach((a) => a.cancel());
      anims = [];
      if (focusInside) player.exp.focus({ preventScroll: true });
    }).catch(() => {});
  };

  // swipe the big film down to put it back: it follows the finger (shrinking a little as it goes, the page showing
  // through), and a flick or a long enough pull sends it home; anything less springs back
  let drag = null;
  const onDown = (e) => {
    if (!open || e.pointerType === 'mouse' || drag || isFsOpen?.() || e.target.closest('.fp-bar, .fp-menu')) return;
    if (anims.some((a) => a.playState === 'running')) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dy: 0, on: false, t0: 0 };
  };
  const onMove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return;
      if (Math.abs(dx) > Math.abs(dy)) { drag = null; return; }
      drag.on = true;
      drag.t0 = performance.now();
      vfaStage.setPointerCapture(e.pointerId);
    }
    // pulling up meets more and more friction; down follows the finger
    drag.dy = dy;
    const y = dy > 0 ? dy : -Math.sqrt(-dy) * 4;
    const k = Math.max(0, Math.min(1, y / 420));
    vfaStage.style.transform = `translateY(${y.toFixed(1)}px) scale(${(1 - k * 0.18).toFixed(4)})`;
    vfaStage.style.transformOrigin = '50% 50%';
    dim.style.opacity = String(1 - k * 0.9);
    foot.style.opacity = String(Math.max(0, 1 - k * 3));
    e.preventDefault();
  };
  const onUp = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (!d.on) return;
    // the tap that would toggle play on release belongs to the swipe
    e.stopImmediatePropagation();
    const from = { transform: vfaStage.style.transform, dim: parseFloat(dim.style.opacity) || 0 };
    const reset = () => { vfaStage.style.transform = ''; vfaStage.style.transformOrigin = ''; dim.style.opacity = ''; foot.style.opacity = ''; };
    // a long pull, or a flick: speed over the whole pull past ~0.11 px/ms sends it home whatever the distance
    const speed = d.dy / Math.max(1, performance.now() - d.t0);
    if (d.dy > 110 || (d.dy > 24 && speed > 0.11)) {
      // the flight home is measured from the film's real box, so carry the swipe into it at the same origin
      const r = vfaStage.getBoundingClientRect();
      reset();
      const F = layout();
      const s = r.width / F.w;
      // a swipe puts it back like the minimize button: it keeps playing in the card
      collapse({ pause: false, from: { transform: `translate(${r.left - F.x}px, ${r.top - F.y}px) scale(${s})`, dim: from.dim } });
      return;
    }
    const back = [{ transform: from.transform }, { transform: 'translateY(0px) scale(1)' }];
    reset();
    vfaStage.style.transformOrigin = '50% 50%';
    const t = { duration: reduced() ? 0 : 420, easing: 'cubic-bezier(.34, 1.36, .64, 1)' };
    const a = vfaStage.animate(back, t);
    dim.animate([{ opacity: from.dim }, { opacity: 1 }], { duration: t.duration, easing: EASE });
    foot.animate([{ opacity: 0 }, { opacity: 1 }], { duration: t.duration, easing: EASE });
    a.finished.then(() => { vfaStage.style.transformOrigin = ''; }).catch(() => {});
  };
  vfaStage.addEventListener('pointerdown', onDown);
  vfaStage.addEventListener('pointermove', onMove);
  vfaStage.addEventListener('pointerup', onUp);
  vfaStage.addEventListener('pointercancel', (e) => { if (drag && e.pointerId === drag.id) { drag = null; vfaStage.style.transform = ''; vfaStage.style.transformOrigin = ''; dim.style.opacity = ''; foot.style.opacity = ''; } });

  layer.querySelector('.vfa-read')?.addEventListener('click', (e) => {
    if (!pushed || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
    e.preventDefault();
    pushed = false;
    location.replace(e.currentTarget.href);
  });
  dim.addEventListener('click', () => collapse({ pause: true }));
  closeBtn.addEventListener('click', () => collapse({ pause: true }));

  return {
    frame: vfaStage,
    pic,
    isOpen: () => open,
    setChapter: (c, title) => { chLabel.textContent = `${String(c + 1).padStart(2, '0')} · ${title}`; },
    expand,
    collapse,
    destroy() {
      open = false;
      removeEventListener('popstate', onPop);
      removeEventListener('scroll', onScroll);
      removeEventListener('resize', onResize);
      document.removeEventListener('keydown', onKey);
      anims.forEach((a) => a.cancel());
      layer.remove();
    },
  };
}

function createFullscreen(v, shade, player, stageFilm, overlay) {
  const layer = el(`<div class="vyf-fs" role="dialog" aria-modal="true" aria-label="The Vayu film, full screen" hidden>
    <div class="vyf-fs-dim"></div>
    <div class="vyf-fs-stage"><div class="vyf-fs-frame"><div class="vyf-fs-pic"></div></div></div>
  </div>`);
  document.body.append(layer);

  const fsDim = layer.querySelector('.vyf-fs-dim');
  const fsStage = layer.querySelector('.vyf-fs-stage');
  const fsFrame = layer.querySelector('.vyf-fs-frame');
  const fsPic = layer.querySelector('.vyf-fs-pic');

  let open = false;
  let anims = [];
  let saved = null;
  let scrollLocked = false;
  let savedOverflow = '';
  let savedPadRight = '';

  const lockScroll = () => {
    if (scrollLocked) return;
    scrollLocked = true;
    const doc = document.documentElement;
    const gap = Math.max(0, innerWidth - doc.clientWidth);
    savedOverflow = doc.style.overflow;
    savedPadRight = doc.style.paddingRight;
    doc.style.overflow = 'hidden';
    if (gap) doc.style.paddingRight = `${gap}px`;
  };

  const unlockScroll = () => {
    if (!scrollLocked) return;
    scrollLocked = false;
    const doc = document.documentElement;
    doc.style.overflow = savedOverflow;
    doc.style.paddingRight = savedPadRight;
  };

  const onKey = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (player.el.classList.contains('menu')) player.openMenu(false);
      else exit();
    }
  };

  const enter = () => {
    if (open) return;
    open = true;
    const source = overlay.isOpen() ? 'overlay' : 'inline';
    const sourcePic = source === 'overlay' ? overlay.pic : stageFilm.pic;
    const sourceHost = source === 'overlay' ? overlay.frame : stageFilm.card;
    const from = sourcePic.getBoundingClientRect();
    saved = { from, source, sourcePic, sourceHost };

    sourceHost.style.opacity = '0';
    layer.hidden = false;
    lockScroll();
    moveNode(fsPic, v, v);
    fsPic.append(shade);
    fsFrame.append(player.el);
    player.detachHost();
    player.attachHost(fsFrame);
    player.setFullscreen(true);

    const to = fsPic.getBoundingClientRect();
    const still = reduced();
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const sx = from.width / (to.width || 1);
    const sy = from.height / (to.height || 1);

    anims.forEach((a) => a.cancel());
    anims = [
      fsDim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: still ? 160 : 260, easing: 'ease-out', fill: 'both' }),
      fsStage.animate(
        still || from.width < 20
          ? [{ opacity: 0 }, { opacity: 1 }]
          : [{ transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` }, { transform: 'none' }],
        { duration: still ? 180 : 440, easing: GLIDE, fill: 'both' },
      ),
    ];

    player.full.focus({ preventScroll: true });
    player.wake();
    document.addEventListener('keydown', onKey);
  };

  const exit = () => {
    if (!open) return Promise.resolve();
    open = false;
    player.openMenu(false, false);
    document.removeEventListener('keydown', onKey);

    const { sourcePic, sourceHost } = saved;
    const dest = sourcePic.getBoundingClientRect();
    const to = fsPic.getBoundingClientRect();
    const still = reduced();
    const visible = dest.width >= 20 && dest.bottom > 0 && dest.top < innerHeight;
    const dx = dest.left + dest.width / 2 - (to.left + to.width / 2);
    const dy = dest.top + dest.height / 2 - (to.top + to.height / 2);
    const sx = dest.width / (to.width || 1);
    const sy = dest.height / (to.height || 1);

    const focusInside = layer.contains(document.activeElement);
    anims.forEach((a) => a.cancel());
    anims = [
      fsDim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: still ? 140 : 240, easing: 'ease-out', fill: 'both' }),
      fsStage.animate(
        still || !visible
          ? [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: still ? 'none' : 'scale(.96)' }]
          : [{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` }],
        { duration: still ? 140 : 320, easing: OUT, fill: 'both' },
      ),
    ];

    const mine = anims;
    return Promise.all(mine.map((a) => a.finished)).then(() => {
      if (open || mine !== anims) return;
      moveNode(sourcePic, v, v);
      sourcePic.append(shade);
      sourceHost.append(player.el);
      sourceHost.style.opacity = '';
      player.detachHost();
      player.attachHost(sourceHost);
      player.setFullscreen(false);
      layer.hidden = true;
      unlockScroll();
      anims.forEach((a) => a.cancel());
      anims = [];
      if (focusInside) player.full.focus({ preventScroll: true });
    }).catch(() => {});
  };

  return {
    isOpen: () => open,
    enter,
    exit,
    destroy() {
      open = false;
      document.removeEventListener('keydown', onKey);
      anims.forEach((a) => a.cancel());
      unlockScroll();
      layer.remove();
    },
  };
}

export function mountVayuFilm(art, { read = '' } = {}) {
  if (!art) return () => {};
  const stage = art.querySelector('.wk-stage');
  if (!stage) return () => {};

  if (!document.getElementById('vyf-css')) {
    const s = document.createElement('style');
    s.id = 'vyf-css';
    s.textContent = STYLE;
    document.head.append(s);
  }

  const v = createFilm();
  const shade = el('<span class="vyf-shade" aria-hidden="true"></span>');
  const stageFilm = createStageFilm(stage, v, shade);
  let overlay = null;
  let player = null;
  let fs = null;
  let playerP = null;
  let dead = false;
  let mode = 'app';
  let sw = null;

  const ensurePlayer = () => {
    if (playerP) return playerP;
    playerP = import('../player/core.js').then(({ mountPlayer }) => {
      if (dead) return null;
      player = createPlayer(mountPlayer, v, {
        onChapter: (c, title) => overlay?.setChapter(c, title),
        onRequestExpand: () => { overlay?.expand(); if (v.paused && !v.ended) player.play(!v.muted); },
        onRequestCollapse: () => overlay?.collapse({ pause: false }),
        onFullscreen: () => (fs?.isOpen() ? fs.exit() : fs?.enter()),
      });
      stageFilm.card.append(player.el);
      player.attachHost(stageFilm.card);
      overlay = createOverlay(v, shade, player, stageFilm.pic, stage, read, () => fs?.isOpen());
      fs = createFullscreen(v, shade, player, stageFilm, overlay);
      return player;
    }).catch((e) => { playerP = null; throw e; });
    return playerP;
  };

  const toFilm = (instant = false) => {
    if (mode === 'film') return;
    mode = 'film';
    stage.dataset.vyMode = 'film';
    sw.set('film', instant);
    v.poster ||= POSTER;
    stageFilm.open();
    ensurePlayer().then((p) => {
      if (!p || dead || mode !== 'film') return;
      if (v.ended || v.currentTime > D - 1) v.currentTime = 0;
      p.play(false);
      p.wake();
    }).catch((e) => console.warn('player unavailable', e));
  };

  const toApp = (instant = false) => {
    if (mode === 'app') return;
    mode = 'app';
    stage.dataset.vyMode = 'app';
    sw.el.removeAttribute('data-playing');
    player?.openMenu(false, false);
    sw.set('app', instant);
    if (overlay?.isOpen()) {
      overlay.collapse({ pause: true }).then(() => stageFilm.close());
    } else {
      stageFilm.close();
    }
  };

  sw = createSwitch(stage, (next, instant) => {
    // pressing Film while it's already the film plays or pauses it
    if (next === 'film' && mode === 'film' && !instant) {
      if (!player) { toFilm(instant); return; }
      if (v.paused) player.play(!v.muted); else v.pause();
      return;
    }
    if (next === 'film') toFilm(instant);
    else toApp(instant);
  });
  const mark = () => sw.el.toggleAttribute('data-playing', mode === 'film' && !v.paused);
  v.addEventListener('play', mark);
  v.addEventListener('pause', mark);

  const onStageClick = (e) => {
    if (mode !== 'app' || e.target.closest('.fp-bar, .fp-menu')) return;
    toFilm();
  };
  stage.addEventListener('click', onStageClick);
  stage.dataset.vyMode = 'app';

  // the film's own still comes when a hand comes near the switch, not with the page
  const warm = () => { v.poster ||= POSTER; player?.load(); };
  for (const t of [sw.el, stage]) {
    t.addEventListener('pointerenter', warm);
    t.addEventListener('touchstart', warm, { passive: true });
    t.addEventListener('focusin', warm);
  }

  v.addEventListener('ended', async () => {
    if (fs?.isOpen()) await fs.exit();
    v.currentTime = 0;
    toApp();
  });

  let hid = false;
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting && !overlay?.isOpen() && !fs?.isOpen() && !v.paused) v.pause();
  }, { threshold: 0.2 });
  io.observe(stage);

  const onVis = () => {
    if (document.hidden) {
      if (!v.paused) { hid = true; v.pause(); }
    } else if (hid) {
      hid = false;
      if (mode === 'film') v.play()?.catch?.(() => {});
    }
  };
  document.addEventListener('visibilitychange', onVis);

  return () => {
    dead = true;
    io.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    stage.removeEventListener('click', onStageClick);
    for (const t of [sw.el, stage]) {
      t.removeEventListener('pointerenter', warm);
      t.removeEventListener('touchstart', warm);
      t.removeEventListener('focusin', warm);
    }
    delete stage.dataset.vyMode;
    delete stage.dataset.vyExpanded;
    fs?.destroy();
    overlay?.destroy();
    player?.destroy();
    sw.destroy();
    v.pause();
    v.removeAttribute('src');
    v.load();
    stageFilm.destroy();
  };
}

const STYLE = `
/* modern segmented pill switch: recessed track with elevated sliding thumb */
.vyf-seg {
  --vyf-track: rgba(31, 29, 27, .05);
  --vyf-track-ring: rgba(31, 29, 27, .075);
  --vyf-track-in: rgba(31, 29, 27, .04);
  --vyf-thumb: #fff;
  --vyf-thumb-ring: rgba(31, 29, 27, .06);
  --vyf-thumb-shadow: drop-shadow(0 1px 2px rgba(31, 29, 27, .10)) drop-shadow(0 3px 6px rgba(31, 29, 27, .06));
  position: relative;
  z-index: 1;
  display: flex;
  gap: 2px;
  padding: 4px;
  width: fit-content;
  margin: clamp(16px, 2vw, 22px) auto 0;
  border-radius: 999px;
  background: var(--vyf-track);
  box-shadow: inset 0 0 0 1px var(--vyf-track-ring), inset 0 1px 2px var(--vyf-track-in);
  transition: transform 150ms ${EASE};
  -webkit-user-select: none;
  user-select: none;
}
:root[data-theme="dark"] .vyf-seg {
  --vyf-track: rgba(255, 255, 255, .08);
  --vyf-track-ring: rgba(255, 255, 255, .10);
  --vyf-track-in: rgba(0, 0, 0, .2);
  --vyf-thumb: #1c1c1e;
  --vyf-thumb-ring: rgba(255, 255, 255, .16);
  --vyf-thumb-shadow: drop-shadow(0 2px 6px rgba(0, 0, 0, .5));
}
.vyf-seg:has(button:active) { transform: scale(.985); }
.vyf-seg button, .vyf-ink > span {
  all: unset;
  box-sizing: border-box;
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 36px;
  padding: 0 15px 0 13px;
  border-radius: 999px;
  font: 500 13.5px/1 var(--allo);
  white-space: nowrap;
}
.vyf-seg button {
  color: var(--wk-ink2);
  cursor: pointer;
  touch-action: manipulation;
  transition: color 150ms ease;
}
.vyf-seg button::after { content: ""; position: absolute; inset: -4px 0; }
.vyf-seg button:focus-visible { outline: 2px solid var(--wk-ink); outline-offset: 2px; }
@media (hover: hover) and (pointer: fine) {
  .vyf-seg button:hover { color: var(--wk-ink); }
}
.vyf-seg svg { width: 14px; height: 14px; flex: none; }
.vyf-seg [data-k="film"] svg, .vyf-ink > span:nth-child(2) svg { width: 12px; height: 12px; }
.vyf-seg small { font: inherit; font-variant-numeric: tabular-nums; opacity: .55; }
.vyf-ink-wrap { position: absolute; inset: 4px; pointer-events: none; filter: var(--vyf-thumb-shadow); }
.vyf-ink {
  position: absolute;
  inset: 0;
  display: flex;
  gap: 2px;
  border-radius: 999px;
  background: var(--vyf-thumb);
  color: var(--wk-ink);
  box-shadow: inset 0 0 0 1px var(--vyf-thumb-ring);
}
.vyf-seg.is-ready:not(.is-instant) .vyf-ink { transition: clip-path 280ms ${OUT}; }
.vyf-seg + .wk-cap { margin-top: 14px; }
.vyf-pp { display: grid; width: 12px; height: 12px; flex: none; }
.vyf-seg .vyf-pp svg { grid-area: 1 / 1; width: 12px; height: 12px; transition: opacity 160ms ease, transform 220ms ${EASE}, filter 160ms ease; }
.vyf-pp svg:first-child { translate: .5px 0; }
.vyf-pp svg + svg, .vyf-seg[data-playing] .vyf-pp svg:first-child { opacity: 0; transform: scale(.6); filter: blur(2px); }
.vyf-seg[data-playing] .vyf-pp svg + svg { opacity: 1; transform: none; filter: none; }

/* inline stage film card: .vfs stays unclipped so tooltips and mobile chapter sheet never cut off */
.wk-stage[data-vy-mode="app"] { cursor: pointer; }
.wk-stage[data-vy-mode="film"] { z-index: 3; }
.vfs { position: absolute; inset: 0; z-index: 2; color: #fff; -webkit-tap-highlight-color: transparent; }
.vfs[hidden] { display: none; }
.vfs:not(.is-open) .vyf-ui { opacity: 0; pointer-events: none; }
.vfs-pic { position: absolute; inset: 0; overflow: hidden; border-radius: var(--wk-rad); background: #000; cursor: pointer; }
.wk-root .vfs-pic video, .vfa-pic video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 50%; display: block; }
.vfs-pic video { transform-origin: 50% 50%; }

/* eased bottom shade */
.vyf-shade {
  position: absolute;
  inset: auto 0 0;
  height: min(46%, 128px);
  pointer-events: none;
  background: linear-gradient(to top, rgba(0, 0, 0, .62) 0%, rgba(0, 0, 0, .38) 32%, rgba(0, 0, 0, .14) 64%, transparent 100%);
  opacity: 0;
  transition: opacity 240ms ${EASE};
}
.vfs:has(.vyf-ui:is(.awake, :not(.playing), .scrub, .menu, :has(.fp-bar :focus-visible))) .vyf-shade,
.vfa-stage:has(.vyf-ui:is(.awake, :not(.playing), .scrub, .menu, :has(.fp-bar :focus-visible))) .vyf-shade { opacity: 1; }

/* the shared player's layer (js/player/player.css) as the card's, the big film's and full screen's overlay */
.vyf-ui {
  position: absolute;
  inset: 0;
  z-index: 1;
  outline: none;
  -webkit-user-select: none;
  user-select: none;
  transition: opacity 200ms ${EASE};
}
.vyf-ui.playing:not(.awake) { pointer-events: none; }
.vfs:has(.vyf-ui.playing:not(.awake)) .vfs-pic,
.vfa-stage:has(.vyf-ui.playing:not(.awake)) .vfa-pic { cursor: none; }

/* option a cinema overlay: below dock (50) */
.vfa { position: fixed; inset: 0; z-index: 45; --vfa-ink: #1f1d1b; --vfa-ink2: rgba(31, 29, 27, .62); --vfa-line: rgba(31, 29, 27, .12); --vfa-wash: rgba(31, 29, 27, .05); --vfa-veil: rgba(255, 255, 255, .94); }
:root[data-theme="dark"] .vfa { --vfa-ink: #f2f2f0; --vfa-ink2: rgba(242, 242, 240, .62); --vfa-line: rgba(255, 255, 255, .16); --vfa-wash: rgba(255, 255, 255, .08); --vfa-veil: rgba(0, 0, 0, .90); }
.vfa[hidden] { display: none; }
.vfa-dim { position: absolute; inset: 0; background: var(--vfa-veil); }
@media (hover: hover) and (pointer: fine) {
  .vfa-dim { -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }
}
.vfa-box { position: absolute; color: var(--vfa-ink); }
.vfa-stage { position: relative; z-index: 2; aspect-ratio: 16 / 9; transform-origin: 0 0; will-change: transform; touch-action: none; }
.vfa-pic { position: absolute; inset: 0; overflow: hidden; background: #000; cursor: pointer; box-shadow: 0 24px 60px -24px rgba(0, 0, 0, .42), 0 0 0 1px rgba(0, 0, 0, .08); }
:root[data-theme="dark"] .vfa-pic { box-shadow: 0 24px 60px -24px rgba(0, 0, 0, .8), 0 0 0 1px rgba(255, 255, 255, .12); }
.vfa-foot { position: relative; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px; margin-top: 10px; font: 400 13.5px/1 var(--allo); }
.vfa-meta { display: flex; align-items: center; gap: 10px; min-width: 0; }
.vfa-meta strong { font-weight: 500; color: var(--vfa-ink); }
.vfa-ch { color: var(--vfa-ink2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
.vfa-acts { display: flex; align-items: center; gap: 6px; flex: none; }
.vfa-read {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 0 16px;
  border-radius: 999px;
  color: var(--vfa-ink);
  text-decoration: none;
  font: 500 13.5px/1 var(--allo);
  white-space: nowrap;
  box-shadow: inset 0 0 0 1px var(--vfa-line);
  transition: background-color 180ms ease, transform 150ms ${EASE};
  touch-action: manipulation;
}
.vfa-read span { display: inline-block; transition: transform 400ms cubic-bezier(.3, 1.4, .5, 1); }
.vfa-read:active { transform: scale(.96); }
.vfa-read:focus-visible, .vfa-close:focus-visible { outline: 2px solid var(--vfa-ink); outline-offset: 2px; }
@media (hover: hover) and (pointer: fine) {
  .vfa-read:hover { background: var(--vfa-wash); }
  .vfa-read:hover span { transform: translateX(3px); }
}
.vfa-close {
  all: unset;
  box-sizing: border-box;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 999px;
  cursor: pointer;
  color: var(--vfa-ink2);
  transition: background-color 150ms ease, color 150ms ease, transform 150ms ${EASE};
  touch-action: manipulation;
}
.vfa-close svg { width: 18px; height: 18px; display: block; }
.vfa-close:active { transform: scale(.96); }
@media (hover: hover) and (pointer: fine) { .vfa-close:hover { background: var(--vfa-wash); color: var(--vfa-ink); } }

@media (max-width: 640px) {
  .vyf-ui:not(.is-expanded):not(.is-fs) [data-full] { display: none; }
}

/* seamless in-viewport fullscreen: exact 16:9 fit on pure black with full player UI */
.vyf-fs { position: fixed; inset: 0; z-index: 120; -webkit-tap-highlight-color: transparent; }
.vyf-fs[hidden] { display: none; }
.vyf-fs-dim { position: absolute; inset: 0; background: #000; }
.vyf-fs-stage { position: absolute; inset: 0; display: grid; place-items: center; transform-origin: 50% 50%; will-change: transform; }
.vyf-fs-frame { position: relative; width: min(100dvw, 100dvh * 16 / 9); aspect-ratio: 16 / 9; }
.vyf-fs-pic { position: absolute; inset: 0; overflow: hidden; background: #000; cursor: pointer; }
.vyf-fs-pic video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; display: block; }
.vyf-fs-frame:has(.vyf-ui:is(.awake, :not(.playing), .scrub, .menu, :has(.fp-bar :focus-visible))) .vyf-shade { opacity: 1; }
.vyf-fs-frame:has(.vyf-ui.playing:not(.awake)) .vyf-fs-pic { cursor: none; }
@media (max-width: 520px) {
  .vfa-meta strong { display: none; }
  .vfa-read { padding: 0 12px; font-size: 13px; }
}

@media (prefers-reduced-motion: reduce) {
  .vyf-seg, .vyf-seg button, .vyf-seg.is-ready .vyf-ink,
  .vyf-shade, .vyf-ui, .vfa-read, .vfa-read span, .vfa-close { transition: none !important; }
}
`;
