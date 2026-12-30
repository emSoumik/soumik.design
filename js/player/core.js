// the film player's behaviour, shared by the case study (src/components/project/Player.astro) and the home film
// (js/work/vayu-film.js). it wires controls built by markup.js: play, sound, the chapter timeline and list, times,
// skips, keys, the bar that sleeps while it plays, and the centre badge. what differs comes in as options; each page
// keeps its own picture, full screen and expand.
// root carries the state classes (playing, started, awake, loud, menu, scrub, is-fs, is-expanded) and takes the keys.
// with the player focused: space or k plays, ← → skip 5s (j l 10s), shift ← → jump chapters, m sound, c chapters,
// f full screen, p picture in picture, 0-9 jump to a tenth
import playerCss from './player.css?inline';
import { pulse as pulseBadge } from './badge.js';
import { fmt } from './markup.js';

function injectPlayerCss() {
  // the case study ships the same file with the page (Player.astro)
  if (document.getElementById('pl-css') || document.querySelector('[data-player]')) return;
  const s = document.createElement('style');
  s.id = 'pl-css';
  s.textContent = playerCss;
  document.head.append(s);
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// save-data or a 2g/3g connection
export const lean = () => {
  const c = navigator.connection;
  return !!c && (!!c.saveData || /^(slow-2g|2g|3g)$/.test(c.effectiveType || ''));
};

/**
 * @param {HTMLElement} root
 * @param {HTMLVideoElement} v
 * @param {{ src: string, small?: string, duration: number, chapters: [number, string][], host?: HTMLElement,
 *   soundStarts?: boolean, screen?: { el: HTMLElement, autoplay?: boolean }, onFull?: () => void,
 *   onExpand?: () => void, onCollapse?: () => void, onChapter?: (c: number, name: string) => void,
 *   onTap?: (e: PointerEvent) => boolean | void, onKey?: (k: string, e: KeyboardEvent) => boolean | void }} o
 */
export function mountPlayer(root, v, o) {
  injectPlayerCss();
  const D = o.duration, ch = o.chapters;
  const ends = ch.map(([t], i) => ch[i + 1]?.[0] ?? D);
  const q = (s) => root.querySelector(s);
  const play = q('[data-play]'), snd = q('[data-snd]'), chs = q('[data-chs]'), full = q('[data-full]'), exp = q('[data-exp]');
  const menu = q('.fp-menu'), track = q('[data-track]'), rail = q('.fp-rail'), tip = q('.fp-tip');
  const now = q('[data-now]'), left = q('[data-left]'), chap = q('.fp-chap'), flash = q('.fp-flash');
  const poster = !!q('.fp-poster');
  const segs = [...root.querySelectorAll('.fp-seg')];
  const chBtns = [...root.querySelectorAll('[data-ch]')];

  // held: they paused it themselves, so coming back on screen never starts it. begun: it has been played once.
  // heard: sound has been on once
  let held = false, begun = !!o.screen?.autoplay, heard = false;
  let idle = 0, chapT = 0, tapT = 0, lastTap = 0, last = -1, pending = null;
  let expanded = false, isFs = false, host = null;

  // nothing but the poster loads until someone plays or seeks: then the file is attached, the lighter one on
  // save-data, a slow connection or a narrow low-density screen. a seek that comes first waits for the metadata
  const load = () => {
    if (v.getAttribute('src')) return;
    v.preload = 'auto';
    v.src = o.small && (lean() || (innerWidth <= 600 && devicePixelRatio < 2)) ? o.small : o.src;
  };
  v.addEventListener('loadedmetadata', () => { if (pending !== null) { v.currentTime = pending; pending = null; } });
  const cur = () => pending ?? (v.currentTime || 0);

  const chapterAt = (t) => { let i = 0; ch.forEach(([s], k) => { if (t >= s) i = k; }); return i; };
  // the chapter's name shows at the foot for a moment when it begins
  const name = (c) => {
    chap.textContent = `${String(c + 1).padStart(2, '0')}  ${ch[c][1]}`;
    chap.classList.add('on');
    clearTimeout(chapT);
    chapT = setTimeout(() => chap.classList.remove('on'), 2400);
  };
  const tick = () => {
    const t = cur(), c = chapterAt(t);
    segs.forEach((s, i) => s.style.setProperty('--p', String(Math.max(0, Math.min(1, (t - ch[i][0]) / (ends[i] - ch[i][0]))))));
    now.textContent = fmt(t);
    left.textContent = `−${fmt(Math.max(0, D - t))}`;
    track.setAttribute('aria-valuenow', String(Math.round(t)));
    track.setAttribute('aria-valuetext', `${fmt(t)}, ${ch[c][1]}`);
    if (c !== last) {
      chBtns.forEach((b, i) => (i === c ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
      o.onChapter?.(c, ch[c][1]);
      if (last !== -1 && !v.paused) name(c);
      last = c;
    }
  };

  // the controls go after two still seconds while it plays, and come back on any movement, focus or tap
  const wake = () => {
    root.classList.add('awake');
    clearTimeout(idle);
    if (!v.paused) idle = setTimeout(() => {
      const a = document.activeElement;
      // a mouse click leaves focus on a button; only a visible keyboard focus keeps them up
      if (!menu.hidden || (a && a !== root && root.contains(a) && a.matches(':focus-visible'))) return;
      root.classList.remove('awake');
    }, 2000);
  };
  const sync = () => {
    root.classList.toggle('playing', !v.paused);
    if (!v.paused) root.classList.add('started');
    root.classList.toggle('loud', !v.muted);
    play.setAttribute('aria-label', v.paused ? 'Play' : 'Pause');
    snd.setAttribute('aria-pressed', String(!v.muted));
    wake();
  };

  // with a poster pill, the pill is the answer until it has played; after, the badge
  const pulse = (kind) => { if (!poster || root.classList.contains('started')) pulseBadge(flash, kind); };
  const start = () => { held = false; begun = true; load(); v.play()?.catch?.(() => {}); };
  const toggle = () => {
    if (v.paused) { start(); pulse('play'); }
    else { held = true; v.pause(); pulse('pause'); }
  };
  const seekTo = (t) => {
    load();
    const to = Math.max(0, Math.min(D - .1, t));
    if (v.readyState === 0) pending = to; else v.currentTime = to;
    tick(); wake();
  };
  // soundStarts (the case study): the first time you ask for sound you get the whole story from the top, and sound on
  // always plays
  const sound = (on) => {
    v.muted = !on;
    if (o.soundStarts) {
      if (on && !heard) { heard = true; seekTo(0); }
      if (on) start();
    }
    wake();
  };
  const chapter = (d) => {
    const c = chapterAt(cur());
    // back goes to the start of this chapter first, unless you're already at its start
    const to = d < 0 && cur() - ch[c][0] > 2 ? c : Math.max(0, Math.min(ch.length - 1, c + d));
    seekTo(ch[to][0]);
    name(to);
  };

  // chapters: a small list on the picture. esc or a click elsewhere closes it, and focus goes back to its button
  const open = (yes, focus = true) => {
    menu.hidden = !yes;
    chs.setAttribute('aria-expanded', String(yes));
    root.classList.toggle('menu', yes);
    if (yes) (chBtns[chapterAt(cur())] ?? chBtns[0]).focus();
    else if (focus) chs.focus();
    wake();
  };
  const tap = (el, fn) => el.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
  tap(chs, () => open(menu.hidden));
  chBtns.forEach((b, i) => tap(b, () => { seekTo(ch[i][0]); name(i); start(); open(false); }));
  menu.addEventListener('keydown', (e) => {
    const i = chBtns.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.stopPropagation(); open(false); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); chBtns[(i + (e.key === 'ArrowDown' ? 1 : -1) + chBtns.length) % chBtns.length].focus(); }
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); chBtns[e.key === 'Home' ? 0 : chBtns.length - 1].focus(); }
    // tab leaves the list from its button, so focus carries on from where the list was
    else if (e.key === 'Tab') open(false);
    else return;
    e.stopPropagation();
  });
  const outside = (e) => { if (!menu.hidden && !menu.contains(e.target) && !chs.contains(e.target)) open(false, false); };
  document.addEventListener('pointerdown', outside);

  v.addEventListener('play', sync);
  v.addEventListener('pause', sync);
  v.addEventListener('volumechange', sync);
  v.addEventListener('timeupdate', tick);
  tap(play, toggle);
  tap(snd, () => sound(v.muted));
  tap(full, () => o.onFull?.());
  if (exp) tap(exp, () => { open(false, false); (expanded ? o.onCollapse : o.onExpand)?.(); });

  // the picture: a mouse click toggles at once. a finger waits a beat to see if it's a double tap on a side
  const onUp = (e) => {
    if (e.target.closest?.('.fp-bar, .fp-menu') || o.onTap?.(e)) return;
    if (e.pointerType === 'mouse') { toggle(); return; }
    const r = host.getBoundingClientRect(), x = (e.clientX - r.left) / (r.width || 1);
    const t = performance.now();
    if (t - lastTap < 280 && (x < .35 || x > .65)) {
      clearTimeout(tapT); lastTap = 0;
      const fwd = x > .5;
      seekTo(cur() + (fwd ? 10 : -10));
      const s = q(fwd ? '.fp-skip.is-fwd' : '.fp-skip.is-back');
      s.classList.remove('go'); void s.offsetWidth; s.classList.add('go');
      return;
    }
    lastTap = t;
    // the first tap on sleeping controls only wakes them, like every phone player
    const asleep = !root.classList.contains('awake') && !v.paused;
    tapT = setTimeout(() => { if (asleep) wake(); else toggle(); }, 240);
  };
  const onMove = (e) => { if (e.pointerType === 'mouse') wake(); };
  const detachHost = () => {
    if (!host) return;
    host.removeEventListener('pointermove', onMove);
    host.removeEventListener('pointerup', onUp);
    host = null;
  };
  const attachHost = (el) => {
    detachHost();
    host = el;
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
  };
  if (o.host) attachHost(o.host);
  root.addEventListener('pointermove', onMove);
  root.addEventListener('focusin', wake);
  root.addEventListener('keydown', wake);

  // cache scrubber geometry on pointerenter/pointerdown so pointermove/scrub never forces synchronous layout
  let rRect = null, bRect = null, tipHalf = 0, tipCh = -1;
  const syncScrubRects = () => {
    rRect = rail.getBoundingClientRect();
    bRect = track.getBoundingClientRect();
    tipHalf = tip.offsetWidth / 2;
  };
  const at = (x) => {
    const r = rRect || rail.getBoundingClientRect();
    return Math.max(0, Math.min(1, (x - r.left) / (r.width || 1)));
  };
  const hover = (x) => {
    if (!rRect || !bRect) syncScrubRects();
    const p = at(x), t = p * D, c = chapterAt(t);
    const label = `${fmt(t)}  ${ch[c][1]}`;
    if (tip.textContent !== label) tip.textContent = label;
    if (c !== tipCh || !tipHalf) { tipCh = c; tipHalf = tip.offsetWidth / 2; }
    const r = rRect, b = bRect, w = tipHalf;
    const px = Math.max(w - (r.left - b.left) - 8, Math.min(r.right - b.left - w + 8, r.left - b.left + p * r.width));
    tip.style.transform = `translateX(${px.toFixed(1)}px) translateX(-50%)`;
  };
  track.addEventListener('click', (e) => e.stopPropagation());
  track.addEventListener('pointerenter', syncScrubRects, { passive: true });
  track.addEventListener('pointerleave', () => { rRect = bRect = null; }, { passive: true });
  track.addEventListener('pointermove', (e) => hover(e.clientX));
  track.addEventListener('pointerdown', (e) => {
    track.setPointerCapture(e.pointerId);
    root.classList.add('scrub');
    syncScrubRects();
    seekTo(at(e.clientX) * D); hover(e.clientX);
    const move = (m) => { seekTo(at(m.clientX) * D); hover(m.clientX); };
    const up = () => { track.removeEventListener('pointermove', move); root.classList.remove('scrub'); rRect = bRect = null; };
    track.addEventListener('pointermove', move);
    track.addEventListener('pointerup', up, { once: true });
    track.addEventListener('pointercancel', up, { once: true });
  });
  // the slider's own keys: up and down step like right and left, end goes to the last second
  track.addEventListener('keydown', (e) => {
    const k = e.key;
    if (k === 'ArrowRight' || k === 'ArrowUp') e.shiftKey ? chapter(1) : seekTo(cur() + 5);
    else if (k === 'ArrowLeft' || k === 'ArrowDown') e.shiftKey ? chapter(-1) : seekTo(cur() - 5);
    else if (k === 'Home') seekTo(0);
    else if (k === 'End') seekTo(D - 1);
    else return;
    e.preventDefault(); e.stopPropagation();
  });

  // keys, only while the player has focus, so space still scrolls the page everywhere else
  root.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('.fp-menu')) return;
    const k = e.key.toLowerCase();
    if ((k === ' ' || k === 'enter') && e.target.tagName === 'BUTTON') return;
    let done = true;
    if (o.onKey?.(k, e)) { /* the page took it */ }
    else if (k === ' ' || k === 'k') toggle();
    else if (k === 'arrowright' || k === 'l') e.shiftKey ? chapter(1) : seekTo(cur() + (k === 'l' ? 10 : 5));
    else if (k === 'arrowleft' || k === 'j') e.shiftKey ? chapter(-1) : seekTo(cur() - (k === 'j' ? 10 : 5));
    else if (k === 'm') sound(v.muted);
    else if (k === 'c') open(menu.hidden);
    else if (k === 'f') o.onFull?.();
    else if (k === 'p' && document.pictureInPictureEnabled && !v.disablePictureInPicture) (document.pictureInPictureElement ? document.exitPictureInPicture() : v.requestPictureInPicture()).catch(() => {});
    else if (k === 'home') seekTo(0);
    else if (/^[0-9]$/.test(k)) seekTo((Number(k) / 10) * D);
    else done = false;
    if (done) e.preventDefault();
  });

  // screen (the case study): once begun, on screen it plays and off screen it pauses; under reduced motion, save-data
  // or a slow connection it waits for play. a tab opened in the background starts it when you come to it, and a
  // silent film stops while the tab is hidden
  let io = null, vis = null;
  if (o.screen) {
    let seen = false;
    const auto = () => { if (seen && begun && !reduced() && !lean() && !held && !document.hidden) { load(); v.play()?.catch?.(() => {}); } };
    io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen) auto();
      else if (!isFs && !v.paused) v.pause();
    }, { threshold: .4 });
    io.observe(o.screen.el);
    vis = () => { if (document.hidden) { if (v.muted && !v.paused) v.pause(); } else auto(); };
    document.addEventListener('visibilitychange', vis);
  }

  sync();
  tick();

  return {
    el: root,
    full,
    exp,
    load,
    wake,
    tick,
    openMenu: open,
    attachHost,
    detachHost,
    // sound: true or false sets it first; left out, it keeps what it was
    play: (on) => { if (on !== undefined) v.muted = !on; start(); },
    get expanded() { return expanded; },
    get fullscreen() { return isFs; },
    setExpanded(yes) {
      expanded = yes;
      root.classList.toggle('is-expanded', yes);
      exp?.setAttribute('aria-label', yes ? 'Collapse film' : 'Expand film');
    },
    setFullscreen(yes) {
      isFs = yes;
      root.classList.toggle('is-fs', yes);
      full.setAttribute('aria-label', yes ? 'Exit full screen' : 'Full screen');
    },
    destroy() {
      clearTimeout(idle); clearTimeout(chapT); clearTimeout(tapT);
      detachHost();
      document.removeEventListener('pointerdown', outside);
      io?.disconnect();
      if (vis) document.removeEventListener('visibilitychange', vis);
    },
  };
}
