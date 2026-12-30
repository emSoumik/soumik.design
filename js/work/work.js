// The projects section: lives on the home page, directly below the garden hero.
// mountWork(section) -> { destroy() }
// Brings <section id="projects"> alive. Its html and css are printed at build time (markup.js), so it reads and scrolls
// before this file arrives. In it: an opener, then the projects: WhyClub (five screens straight on the page, the
// same row its case study opens on), then two on one stage shape: Vayu (the phone app looping in a device, the watch
// beside it) and Font Preview (its Quick Look demo looping). The page's closing is the site footer (src/components/SiteFoot.astro), not part of this section. Mochi (js/mochi.js) narrates from the corner; nothing here knows about her.
// Night mode sets data-theme="dark" on <html>; the section turns pitch black from the same tokens.
import { mountVayuFilm } from './vayu-film.js';
import { ship } from './ship.js';
import { net } from '../device.js';

export function mountWork(section) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // the published case studies (the vayu film's own link needs to know)
  const cases = section.dataset.cases?.split(' ') ?? [];
  // the section is already in the page (markup.js, printed at build time)
  const host = section.querySelector('.wk-col');
  if (!host) return { destroy() {} };
  section.classList.add('wk-mounted');

  const $ = (s) => host.querySelector(s);
  const cleanups = [];
  let dead = false;
  const observe = (el, cb, opts) => {
    if (!('IntersectionObserver' in window)) { cb(true); return null; }
    const io = new IntersectionObserver((es) => cb(es[es.length - 1].isIntersecting, io), opts);
    io.observe(el);
    cleanups.push(() => io.disconnect());
    return io;
  };

  // ---- reveal on scroll ---------------------------------------------------------------
  // the section was readable before this ran, so whatever is already on screen (or above it) stays as it is: the first
  // report says which, and only the rest is armed. one observer for all of it, and nothing here measures by hand
  const row = $('.wk-lineup');
  if (!reduced.matches && 'IntersectionObserver' in window) {
    const els = host.querySelectorAll('[data-wk-r]');
    let armed = false;
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        const past = !armed && e.boundingClientRect.height > 0 && e.boundingClientRect.top < innerHeight;
        if (!(armed ? e.isIntersecting : past)) continue;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
        if (!armed && row && e.target.contains(row)) row.classList.add('is-out');
      }
      if (!armed) { armed = true; section.classList.add('wk-armed'); }
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach((el) => io.observe(el));
    cleanups.push(() => io.disconnect());
  }

  // ---- home is visible right away; the four side screens spring out once ~3/4 of the row is in view ----
  if (row && !reduced.matches && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => {
      const { intersectionRect: on, boundingClientRect: r } = es[es.length - 1];
      if (r.height && (on.height >= Math.min(r.height * 0.72, innerHeight * 0.65) || r.top < 0)) { row.classList.add('is-out'); io.disconnect(); }
    }, { threshold: [0, 0.15, 0.3, 0.45, 0.6, 0.72, 0.85, 1] });
    io.observe(row);
    cleanups.push(() => io.disconnect());
  }

  // ---- continuous handoff from /projects/whyclub/ (PageTransitions): paint captured screen frames immediately so a
  // cold back-navigation never flashes white boxes or restarts the center Home video from 0s
  const ptSnap = window.__ptSnap;
  if (ptSnap?.slug === 'whyclub' && ptSnap.snap) {
    host.querySelectorAll('.wk-lineup [data-at]').forEach((scr) => {
      const idx = scr.dataset.at, url = ptSnap.snap[idx], glass = scr.querySelector('.wk-glass');
      if (!url || !glass) return;
      glass.style.background = `url("${url}") top / cover no-repeat`;
      const img = glass.querySelector('img'), vid = glass.querySelector('video');
      if (img && !vid && !(img.complete && img.naturalWidth > 0)) {
        img.style.opacity = '0';
        const show = () => {
          const vt = document.documentElement.matches(':active-view-transition');
          img.style.transition = vt ? 'none' : 'opacity 140ms ease-out';
          img.style.opacity = '1';
          setTimeout(() => { glass.style.background = ''; img.style.transition = ''; }, 200);
        };
        if (img.decode) img.decode().then(show, show);
        else img.addEventListener('load', show, { once: true });
      }
      if (vid) {
        glass.querySelector('.wk-still')?.classList.add('is-off');
        vid.poster = url;
        vid.style.background = `url("${url}") top / cover no-repeat`;
        const t0 = ptSnap.vt?.[idx];
        if (t0 > 0) {
          vid.dataset.ptTime = String(t0);
          vid.style.opacity = '0';
          vid.preload = 'auto';
        }
      }
    });
  }

  // ---- the clips play while on screen; under reduced motion their stills stand ----------
  // every clip has its still lying over it (markup.js), so nothing here is ever blank: the still comes off when the clip's
  // first frame is really on the glass. how soon a clip is fetched follows the network (device.js net()):
  //   fast   what's on screen first, alone. once all of it is here, the ones around it, one at a time and the way you're
  //          scrolling first, so the next is already moving when you get there (turn())
  //   slow   only once you've stopped on it, and it starts when it can run to the end without a stall
  //   save   not until it's tapped
  const seen = new Set();   // the ones on screen, so a hidden tab can stop them and start them again
  let staggerN = 0;
  const stillOf = (v) => v.parentElement?.querySelector(`.wk-still${v.classList.contains('wk-night') ? '.wk-night' : v.classList.contains('wk-day') ? '.wk-day' : ''}`);
  const bare = (v) => {
    if (v._bare) return; v._bare = true;
    const off = () => { if (v._bare) stillOf(v)?.classList.add('is-off'); };
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(off);
    else requestAnimationFrame(() => requestAnimationFrame(off));
  };
  // autoplay can be refused (ios low power mode): the still stays and a tap plays it
  const play = (v) => v.play()?.catch?.((e) => { if (e?.name === 'NotAllowedError') onTap(v); });
  const onTap = (v) => {
    const stage = v.closest('.wk-stage, .wk-glass');
    if (v._tap || !stage || stage.dataset.vyMode) return;   // vayu's stage has its own tap: the film
    v._tap = true;
    stage.addEventListener('click', () => { v._tap = false; v._ask = true; v.preload = 'auto'; play(v); }, { once: true });
  };
  const playClip = (v) => {
    const raw = v.dataset.ptTime;
    if (raw) {
      delete v.dataset.ptTime;
      const t0 = parseFloat(raw) || 0;
      const startAt = () => {
        if (dead || !seen.has(v)) return;
        const finish = () => { v.style.opacity = ''; play(v); };
        if (t0 > 0 && isFinite(v.duration) && t0 < v.duration) {
          let done = false;
          const go = () => { if (done) return; done = true; finish(); };
          v.addEventListener('seeked', go, { once: true });
          setTimeout(go, 400);
          try { v.currentTime = t0; } catch { go(); }
        } else finish();
      };
      if (v.readyState >= 1) startAt();
      else v.addEventListener('loadedmetadata', startAt, { once: true });
      return;
    }
    v.style.opacity = '';
    play(v);
  };
  const run = (v) => {
    if (dead) return;
    clearTimeout(v._wk);
    if (v.closest('.wk-stage')?.dataset.vyMode === 'film' || !seen.has(v) || reduced.matches || document.hidden) { v.pause(); return; }
    const n = net();
    if (n === 'save' && !v._ask) { onTap(v); return; }
    // staggered so several clips never start decoding in the same frame; on a slow network the wait is longer, so
    // scrolling past a clip costs nothing
    v._wk = setTimeout(() => {
      if (dead || !seen.has(v) || document.hidden) return;
      v.preload = 'auto';
      if (n === 'fast' || v.readyState >= 4 || v.dataset.ptTime) { playClip(v); return; }
      if (!v._cpt) {
        v._cpt = true;
        v.addEventListener('canplaythrough', () => { v._cpt = false; if (!dead && seen.has(v) && !document.hidden) playClip(v); }, { once: true });
        v.load();
      }
    }, n === 'fast' ? 160 * (++staggerN % 3) : v.readyState >= 4 ? 0 : 700);
  };
  const near = new Set();
  const got = (v) => {
    if (v.error || v.networkState === 3) return true;
    const b = v.buffered;
    return v.readyState >= 1 && b.length > 0 && b.end(b.length - 1) >= v.duration - .25 || v.readyState >= 4 && v.networkState === 1;
  };
  let next = null, down = true, lastY = scrollY;
  const letGo = (v) => {
    if (v.preload !== 'auto' || got(v) || v.readyState >= 2) return;
    v._bare = false;
    stillOf(v)?.classList.remove('is-off');
    v.preload = 'none'; v.load();
  };
  const turn = () => {
    if (dead || reduced.matches || document.hidden || net() !== 'fast') return;
    if (scrollY !== lastY) { down = scrollY > lastY; lastY = scrollY; }
    if ([...seen].some((v) => !got(v))) { clips.forEach((v) => { if (!seen.has(v)) letGo(v); }); next = null; return; }
    if (next && near.has(next) && !got(next)) return;
    const mid = innerHeight / 2;
    const candidates = [...near].filter((v) => !seen.has(v) && !got(v));
    if (!candidates.length) { next = null; return; }
    let best = null, bestScore = Infinity;
    for (const v of candidates) {
      const b = v.getBoundingClientRect(), d = b.top + b.height / 2 - mid;
      const score = (d > 0) === down ? Math.abs(d) : Math.abs(d) + 1e5;
      if (score < bestScore) { bestScore = score; best = v; }
    }
    next = best;
    if (next) next.preload = 'auto';
  };
  const clips = [...host.querySelectorAll('video')];
  const nearIO = 'IntersectionObserver' in window ? new IntersectionObserver((es) => {
    for (const e of es) { if (e.isIntersecting) near.add(e.target); else near.delete(e.target); }
    turn();
  }, { rootMargin: '80% 0px' }) : null;
  const seenIO = 'IntersectionObserver' in window ? new IntersectionObserver((es) => {
    for (const e of es) {
      if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target);
      run(e.target);
    }
    turn();
  }, { threshold: 0.35 }) : null;
  if (nearIO) cleanups.push(() => nearIO.disconnect());
  if (seenIO) cleanups.push(() => seenIO.disconnect());
  clips.forEach((v) => {
    v._posterImg = v.parentElement.querySelector('.wk-still img');
    v.addEventListener('playing', () => bare(v));
    ['progress', 'suspend', 'canplaythrough'].forEach((e) => v.addEventListener(e, turn));
    v.addEventListener('error', turn, true);
    if (nearIO && seenIO) { nearIO.observe(v); seenIO.observe(v); }
    else { near.add(v); seen.add(v); run(v); }
  });
  cleanups.push(mountVayuFilm($('#work-vayu'), { read: cases.includes('vayu') ? '/projects/vayu/' : '' }));
  // "then built." turns to "then shipped." once the opener lands (ship.js)
  cleanups.push(ship(section, $('.wk-open > .wk-h2')));
  const onVis = () => { seen.forEach(run); turn(); };
  document.addEventListener('visibilitychange', onVis);
  cleanups.push(() => document.removeEventListener('visibilitychange', onVis));

  return {
    destroy() {
      if (dead) return;
      dead = true;
      section.querySelectorAll('video').forEach((v) => v.pause());
      cleanups.forEach((fn) => fn());
      section.classList.remove('wk-armed', 'wk-mounted');
    },
  };
}
