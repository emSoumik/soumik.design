// The projects section: lives on the home page, directly below the garden hero.
// mountWork(section) -> { destroy() }
// Fills <section id="projects"> with an opener, then three projects: WhyClub (five screens straight on the page, the
// same row its case study opens on), then two on one stage shape: Vayu (the phone app looping in a device, the watch
// beside it) and Font Preview (its Quick Look demo looping). The page's closing is the site footer (src/components/SiteFoot.astro), not part of this section. Mochi (js/mochi.js) narrates from the corner; nothing here knows about her.
// Night mode sets data-theme="dark" on <html>; the section turns pitch black from the same tokens.
import { WHYCLUB, VAYU, FONTPREVIEW, READER } from '../content.js';
import { icon } from '../icons.js';
import { mountVayuFilm } from './vayu-film.js';
import { ship } from './ship.js';

const MONO = 'var(--allo)';
const A = (n) => `/assets/work/whyclub/${n}`;
const V = (n) => `/assets/work/vayu/${n}`;
// the vayu cover is the phone alone on the page, no card: one cut on white, one on the night's black
const VY_ALT = 'Vayu on a phone: the hour dial is swiped, the Routes tab compares the walk, and the city changes so the sky and the air number turn from yellow to orange to purple.';
const R = (n) => `/assets/work/reader/${n}`;
const RD_ALT = 'Reader on a phone: a crowded row of tabs files into one list, a post opens as its author made it, a cluttered page becomes a quiet one, and it reads aloud with each sentence highlighted.';
const F = (n) => `/assets/work/font-preview/${n}`;
const FP_ALT = 'Font Preview: a Mac opens on a folder of identical font files, then each press of Space brings one out at poster size, with every weight, size and glyph.';

function injectCSS() {
  if (document.getElementById('wk-css')) return;
  const s = document.createElement('style');
  s.id = 'wk-css';
  s.textContent = STYLE;
  document.head.appendChild(s);
}

const pic = (src, alt, w = 392, h = 848, sizes = '') => {
  const avif = sizes ? `${src}.s.avif 400w, ${src}.avif ${w}w` : `${src}.avif`;
  const webp = sizes ? `${src}.s.webp 400w, ${src}.webp ${w}w` : `${src}.webp`;
  const sz = sizes ? ` sizes="${sizes}"` : '';
  return `<picture><source type="image/avif" srcset="${avif}"${sz}><img src="${src}.webp"${sizes ? ` srcset="${webp}"${sz}` : ''} alt="${alt}" width="${w}" height="${h}" loading="lazy" decoding="async" draggable="false"></picture>`;
};
// the poster is the video's background too: ios safari paints a starting clip blank until its first frame decodes
// phones get the clips that have one (MOBILE) as a "-m" cut sized for a phone's stage, mp4 first: h.264 is decoded in
// hardware on every phone, vp9 on cheap ones often isn't, and a software decode fights the night's canvases for the cpu
const MOBILE = new Set([R('reader-film'), R('reader-film-night'), A('p-hero'), V('vy-cover-phone'), V('vy-cover-phone-night'), F('fp-film'), F('fp-film-night')]);
const PHONE = '(max-width: 640px)';
const clip = (src, alt, poster = src, w = '', h = '') =>
  `<video muted loop playsinline disablepictureinpicture preload="none" poster="${poster}.webp" style="background:url(${poster}.webp) top / cover no-repeat"${w ? ` width="${w}" height="${h}"` : ''} aria-label="${alt}">${MOBILE.has(src) ? `<source media="${PHONE}" type="video/mp4" src="${src}-m.v2.mp4"><source media="${PHONE}" type="video/webm" src="${src}-m.v2.webm">` : ''}<source type="video/webm" src="${src}.v2.webm"><source type="video/mp4" src="${src}.v2.mp4"></video>`;

// whyclub: five screens in the order you'd shop, home a size up in the middle and playing, a name and a line under each
const WHY_SZ = '(max-width: 640px) 22vw, 150px';
const LINEUP = [
  { media: pic(A('m-02'), 'The shop on a phone: a two-column grid of tees with prices.', 784, 1696, WHY_SZ), name: 'Shop', does: 'Two to a row. The + is quick add.' },
  { media: pic(A('m-04'), 'Quick add open over the shop: photos, the price, sizes and Add to bag.', 784, 1696, WHY_SZ), name: 'Quick add', does: 'Size and price, without leaving.' },
  { media: clip(A('p-hero'), 'The home page on a phone, swiping between drops.'), name: 'Home', does: 'One drop per screen. Swipe for the next.', main: true },
  { media: pic(A('m-03'), 'The product page on a phone for the Please, I’m a Star tee.', 784, 1696, WHY_SZ), name: 'Product', does: 'Details rise over the photo.' },
  { media: pic(A('m-cart'), 'The bag with one tee, a free socks offer and the order summary.', 784, 1696, WHY_SZ), name: 'Bag', does: 'Each piece on one line, then checkout.' },
];
// the lineup's entrance: the four phones spring out from behind home once the row is in view (see the css)
// a bare screen in the case study's glass: the bezel is drawn as rings, so it never changes the screen's size.
// data-at pairs it with the same screen in the case study's opening, so the page transition can carry it across
const screen = (media, at, pt) => `<div class="wk-scr" data-at="${at}"><div class="wk-glass"${pt ? ` data-pt-src="${pt}"` : ''}>${media}</div></div>`;
const arrow = '<span aria-hidden="true">→</span>';
const out = '<span aria-hidden="true">↗</span>';
// a site's own favicon, for the outside links
const ico = (n) => `<img src="/assets/brand/sites/${n}.png" alt="" width="16" height="16" decoding="async">`;
// the github mark, for the open-source link
const GH = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>';

export function mountWork(section, { standalone = false } = {}) {
  injectCSS();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // the page lists its published case studies in data-cases; a draft gets no link, so nothing here can 404
  const cases = section.dataset.cases?.split(' ') ?? [];
  const read = (id, label) => (cases.includes(id) ? `<a class="wk-read" href="/projects/${id}/">${label} ${arrow}</a>` : '');
  const openTag = standalone ? 'h1' : 'h2';
  const itemTag = standalone ? 'h2' : 'h3';
  const labelHtml = standalone ? 'projects' : '<a href="/projects/">projects</a>';
  const openPrefix = standalone ? '<span class="sr">Projects: </span>' : '';
  const backHtml = standalone ? `<a class="wk-back" href="/">${icon('left')}<span>Back to home</span></a>` : '';

  section.classList.add('wk-root');
  const html = `
    <div class="wk-col">
      ${backHtml}
      <div class="wk-open">
        <p class="wk-label" data-wk-r>${labelHtml}</p>
        <${openTag} class="wk-h2" data-wk-r style="--d:.08s">${openPrefix}Things I designed, <em>then built.</em></${openTag}>
      </div>

      <article class="wk-p" id="work-whyclub">
        <header class="wk-head">
          <${itemTag} class="wk-title" data-wk-r>WhyClub</${itemTag}>
          <p class="wk-idx" data-wk-r>A live store</p>
          <p class="wk-line" data-wk-r>A streetwear label from India that sells oversized graphic tees in small drops. The name came from its founder. Everything else is mine: the design, the graphics, the store and the backend.</p>
          <p class="wk-acts" data-wk-r>
            ${read('whyclub', 'Read the case study')}
            <a class="wk-link wk-gh wk-visit" href="${WHYCLUB.design}" target="_blank" rel="noopener">${ico('whyclub')}Visit WhyClub ${out}</a>
          </p>
        </header>
        <div class="wk-fig" data-wk-r style="--d:.08s">
          <div class="wk-st-why">
            <ol class="wk-lineup" aria-label="Five screens from the store" data-pt-lineup="whyclub">
              ${LINEUP.map((p, i) => `<li${p.main ? ' class="is-main"' : ''}>${screen(p.media, i, p.main && 'whyclub')}<p class="wk-cap"><span data-pt-nm="${i}">${p.name}</span>${p.does}</p></li>`).join('')}
            </ol>
          </div>
        </div>
      </article>

      <article class="wk-p" id="work-vayu">
        <header class="wk-head">
          <${itemTag} class="wk-title" data-wk-r>Vayu</${itemTag}>
          <p class="wk-idx" data-wk-r>A mobile app, made for FigBuild 2026</p>
          <p class="wk-line" data-wk-r>Air-aware routes and a calm daily summary, and a watch that taps your wrist when the air turns bad. It began as a film and a concept for FigBuild 2026 with Shardul N. I redesigned it and built the app on live air data.</p>
          <p class="wk-acts" data-wk-r>
            ${read('vayu', 'Read the case study')}
            <a class="wk-link wk-gh" href="${VAYU.href}" target="_blank" rel="noopener">${ico('devpost')}Devpost ${out}</a>
          </p>
        </header>
        <figure class="wk-fig" data-wk-r style="--d:.08s">
          <div class="wk-stage wk-st-fp wk-st-flat" data-pt-src="vayu">${clip(V('vy-cover-phone'), VY_ALT, V('vy-cover-phone-poster'), 1440, 900).replace('<video ', '<video class="wk-day" ')}${clip(V('vy-cover-phone-night'), '', V('vy-cover-phone-night-poster'), 1440, 900).replace('<video ', '<video class="wk-night" aria-hidden="true" ')}</div>
          <figcaption class="wk-cap"><span>Swipe the hour, change the city, and the sky takes the colour of the air.</span>The app on live air data, in the order you’d use it: today, then the walk.</figcaption>
        </figure>
      </article>

      <article class="wk-p" id="work-reader">
        <header class="wk-head">
          <${itemTag} class="wk-title" data-wk-r>Reader</${itemTag}>
          <p class="wk-idx" data-wk-r>A reading app for web and Android</p>
          <p class="wk-line" data-wk-r>I kept up with design engineers’ blogs across far too many tabs. Reader keeps them in one place, shows each post the way its author made it, and reads it aloud when you’d rather listen.</p>
          <p class="wk-acts" data-wk-r>
            <a class="wk-read" href="/projects/reader/">See how it works ${arrow}</a>
            <a class="wk-link wk-gh" href="${READER.href}" target="_blank" rel="noopener">Open Reader ${out}</a>
          </p>
        </header>
        <figure class="wk-fig" data-wk-r style="--d:.08s">
          <div class="wk-stage wk-st-fp wk-st-flat">${clip(R('reader-film'), RD_ALT, R('reader-film-poster'), 1440, 900).replace('<video ', '<video class="wk-day" ')}${clip(R('reader-film-night'), '', R('reader-film-night-poster'), 1440, 900).replace('<video ', '<video class="wk-night" aria-hidden="true" ')}</div>
          <figcaption class="wk-cap"><span>One quiet place to read.</span>Follow a blog once, and read or listen to what’s new.</figcaption>
        </figure>
      </article>

      <article class="wk-p" id="work-fontpreview">
        <header class="wk-head">
          <${itemTag} class="wk-title" data-wk-r>Font Preview</${itemTag}>
          <p class="wk-idx" data-wk-r>A macOS app, open source</p>
          <p class="wk-line" data-wk-r>Every font file looks the same, until you press Space. Quick Look for fonts on macOS shows the whole family without installing it, WOFF2 included. I kept running into this myself, so I built it.</p>
          <p class="wk-acts" data-wk-r>
            ${read('font-preview', 'Try it here')}
            <a class="wk-link wk-gh" href="${FONTPREVIEW.href}" target="_blank" rel="noopener">${GH}GitHub ${out}</a>
          </p>
        </header>
        <figure class="wk-fig" data-wk-r style="--d:.08s">
          <div class="wk-stage wk-st-fp wk-st-flat" data-pt-src="font-preview">${clip(F('fp-film'), FP_ALT, F('fp-film-poster'), 1440, 900).replace('<video ', '<video class="wk-day" ')}${clip(F('fp-film-night'), '', F('fp-film-night-poster'), 1440, 900).replace('<video ', '<video class="wk-night" aria-hidden="true" ')}</div>
          <figcaption class="wk-cap"><span>Look before you install.</span>The family set in itself: every weight, every size, every glyph, Devanagari too.</figcaption>
        </figure>
      </article>

    </div>`;
  // index.astro holds the section's shape in a <skullet-reveal> while this loads. once skullet is up it reveals the real
  // thing over its skeleton (at once on a fast load); if skullet isn't here yet, the markup just takes the space
  const sk = section.querySelector('skullet-reveal');
  const traced = typeof sk?.show === 'function';
  const t = document.createElement('template');
  t.innerHTML = html;
  const host = t.content.firstElementChild;
  // show() takes a node (a string would land as text)
  if (traced) sk.show(t.content); else section.replaceChildren(t.content);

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
  if (!reduced.matches) {
    section.classList.add('wk-armed');
    host.querySelectorAll('[data-wk-r]').forEach((el) => {
      observe(el, (on, io) => { if (on) { el.classList.add('is-in'); io?.disconnect(); } }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    });
  }

  // ---- home is visible right away; the four side screens spring out once ~3/4 of the row is in view ----
  const row = $('.wk-lineup');
  if (row && !reduced.matches) {
    let io = null;
    const stop = () => {
      io?.disconnect();
      io = null;
      removeEventListener('scroll', check);
    };
    const showRow = () => { row.classList.add('is-out'); stop(); };
    const ready = () => {
      const r = row.getBoundingClientRect();
      if (!r.height) return false;
      const visible = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
      return visible >= Math.min(r.height * 0.72, innerHeight * 0.65) || r.top < 0;
    };
    const check = () => { if (ready()) showRow(); };
    if (!('IntersectionObserver' in window) || ready()) {
      showRow();
    } else {
      io = new IntersectionObserver(check, { threshold: [0, 0.25, 0.5, 0.72, 0.85, 1] });
      io.observe(row.closest('.wk-fig') || row);
      addEventListener('scroll', check, { passive: true });
      cleanups.push(stop);
    }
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
      if (img && !(img.complete && img.naturalWidth > 0)) {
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

  // ---- the clips play while on screen, posters only under reduced motion ----------------
  // seen: the ones on screen, so a hidden tab can stop them and start them again
  const seen = new Set();
  let staggerN = 0;
  const playClip = (v) => {
    const raw = v.dataset.ptTime;
    if (raw) {
      delete v.dataset.ptTime;
      const t0 = parseFloat(raw) || 0;
      const startAt = () => {
        if (dead || !seen.has(v)) return;
        const finish = () => {
          v.style.opacity = '';
          v.play()?.catch?.(() => {});
        };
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
    v.play()?.catch?.(() => {});
  };
  const run = (v) => {
    if (dead) return;
    if (v.closest('.wk-stage')?.dataset.vyMode === 'film') { clearTimeout(v._wk); v.pause(); return; }
    if (seen.has(v) && !reduced.matches && !document.hidden) {
      v.preload = 'auto';
      // staggered so several clips never start decoding in the same frame
      clearTimeout(v._wk);
      v._wk = setTimeout(() => { if (!dead && seen.has(v) && !document.hidden) playClip(v); }, 160 * (++staggerN % 3));
    } else { clearTimeout(v._wk); v.pause(); }
  };
  host.querySelectorAll('video').forEach((v) => {
    // keep a decoded Image handle to the poster so PageTransitions can snapshot Home even before video buffers on slow 4G
    if (v.poster && !v.poster.startsWith('data:')) { const pi = new Image(); pi.src = v.poster; v._posterImg = pi; }
    observe(v, (on) => { if (on) seen.add(v); else seen.delete(v); run(v); }, { threshold: 0.35 });
  });
  cleanups.push(mountVayuFilm($('#work-vayu'), { read: cases.includes('vayu') ? '/projects/vayu/' : '' }));
  // "then built." turns to "then shipped." once the opener lands (ship.js)
  cleanups.push(ship(section, $('.wk-open > .wk-h2')));
  const onVis = () => seen.forEach(run);
  document.addEventListener('visibilitychange', onVis);
  cleanups.push(() => document.removeEventListener('visibilitychange', onVis));

  return {
    destroy() {
      if (dead) return;
      dead = true;
      section.querySelectorAll('video').forEach((v) => v.pause());
      cleanups.forEach((fn) => fn());
      section.classList.remove('wk-root', 'wk-armed');
      section.textContent = '';
    },
  };
}

const STYLE = `
/* every colour comes from these tokens, so night mode only has to swap them */
.wk-root { --wk-paper: #fff; --wk-ink: #1f1d1b; --wk-ink2: rgba(31,29,27,.68); --wk-text: rgba(31,29,27,.72); --wk-line: rgba(31,29,27,.12);
  --wk-line2: rgba(31,29,27,.24); --wk-wash: rgba(31,29,27,.04); --wk-cta: #1f1d1b; --wk-cta-ink: #fff; --wk-cta-hover: #000;
  --wk-bezel: #141414; --wk-bezel-edge: #3b3b3b; --wk-shadow: rgba(0,0,0,.45);
  --wk-stage: #fff; --wk-rad: clamp(18px, 2.2vw, 28px);
  --wk-ease: cubic-bezier(.22,1,.36,1); --wk-spring: cubic-bezier(.3,1.4,.5,1);
  --wk-serif: var(--allo); --wk-mono: ${MONO};
  position: relative; color: var(--wk-ink); background: var(--wk-paper); -webkit-font-smoothing: antialiased;
  padding: clamp(48px, 7vh, 72px) clamp(16px, 4vw, 48px) calc(clamp(56px, 9vh, 96px) + env(safe-area-inset-bottom)); }
/* pitch black, not navy: neutral greys only, the bezels lift off the page with a hairline instead of a shadow */
:root[data-theme="dark"] .wk-root { --wk-paper: #000; --wk-ink: #f2f2f0; --wk-ink2: rgba(242,242,240,.6); --wk-text: rgba(242,242,240,.72); --wk-line: rgba(255,255,255,.12);
  --wk-line2: rgba(255,255,255,.28); --wk-wash: rgba(255,255,255,.06); --wk-cta: #f2f2f0; --wk-cta-ink: #000; --wk-cta-hover: #fff;
  --wk-bezel: #1c1c1e; --wk-bezel-edge: #48484a; --wk-shadow: rgba(0,0,0,0);
  --wk-stage: #0b0b0c; color-scheme: dark; }
.wk-root *, .wk-root *::before, .wk-root *::after { box-sizing: border-box; }
.wk-col { max-width: 880px; margin: 0 auto; }
:where(.wk-root) a { color: inherit; text-decoration: none; }
.wk-root :focus-visible { outline: 2px solid var(--wk-ink); outline-offset: 3px; border-radius: 4px; }
.wk-root ::selection { background: #d9def2; color: var(--wk-ink); }
:root[data-theme="dark"] .wk-root ::selection { background: rgba(217,222,242,.28); color: #fff; }

/* scroll reveal: the text rises and fades in first, then the stage a beat behind (off under reduced motion) */
@media (prefers-reduced-motion: no-preference) {
  .wk-armed [data-wk-r] { opacity: 0; transform: translateY(16px);
    transition: opacity .56s var(--wk-ease) var(--d, 0s), transform .56s var(--wk-ease) var(--d, 0s); }
  .wk-armed [data-wk-r].is-in { opacity: 1; transform: none; }
}

/* opener */
.wk-back { display: inline-flex; align-items: center; gap: 7px; min-height: 44px; padding-right: 12px; margin-bottom: clamp(12px, 2vw, 22px);
  font: 500 14.5px/1 var(--allo-head); font-variation-settings: "ROND" 50; letter-spacing: -.012em; color: var(--wk-ink2);
  transition: color .2s var(--wk-ease), transform .16s var(--wk-ease); }
.wk-back svg { display: block; flex: none; width: 16px; height: 16px; margin-left: -3px; transition: transform .35s var(--wk-spring); }
.wk-back span { transform: translateY(-.5px); }
.wk-back:active { transform: scale(.96); }
@media (min-width: 1120px) {
  .wk-back { position: absolute; left: clamp(24px, 3.5vw, 48px); top: clamp(36px, 6.2vh, 62px); margin-bottom: 0; }
}
@media (hover: hover) and (pointer: fine) { .wk-back:hover { color: var(--wk-ink); } .wk-back:hover svg { transform: translateX(-3px); } }
@media (prefers-reduced-motion: reduce) { .wk-back, .wk-back svg { transition: none; } .wk-back:hover svg { transform: none; } }
.wk-open { display: grid; gap: 14px; margin-bottom: clamp(64px, 9vw, 112px); }
.wk-label { margin: 0; font: 500 15px/1 var(--pixel, ${MONO}); letter-spacing: .02em; color: var(--wk-ink); }
.wk-h2 { margin: 0; max-width: 16em; font: 500 clamp(28px, 3.2vw, 40px)/1.1 var(--wk-serif); letter-spacing: -.035em; text-wrap: balance; }
.wk-h2 em, .wk-hi em { font-style: normal; color: var(--wk-ink2); }
/* the clause moves as one: inline-block locks its line box so torph's TextMorph never shifts h2 height */
.wk-h2 em { display: inline-block; vertical-align: baseline; line-height: 1; white-space: nowrap; }

/* a project: its name, what it is (a book's subtitle: the oblique, sentence case), one line and its links, centred over its stage */
.wk-p + .wk-p { margin-top: clamp(96px, 12vw, 152px); }
.wk-head { display: grid; justify-items: center; text-align: center; max-width: 560px; margin: 0 auto; }
.wk-title { margin: 0; font: 500 clamp(30px, 3.4vw, 40px)/1 var(--wk-serif); letter-spacing: -.035em; padding-bottom: .04em; }
.wk-idx { margin: 8px 0 0; font: italic 400 16px/1.35 var(--allo); letter-spacing: 0; color: var(--wk-ink2); text-wrap: balance; }
.wk-line { margin: 12px 0 0; max-width: 34em; font: 400 15px/1.5 var(--allo); color: var(--wk-text); text-wrap: balance; }
.wk-acts { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 10px 14px; margin: 18px 0 0; }
/* the outside link: a quiet pill */
.wk-link, .wk-read { -webkit-user-select: none; user-select: none; }
.wk-link { position: relative; white-space: nowrap; display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 16px;
  border-radius: 99px; font: 400 11.5px/1 var(--wk-mono); color: var(--wk-ink); box-shadow: inset 0 0 0 1px var(--wk-line);
  transition: background-color .25s, box-shadow .25s, transform .16s var(--wk-ease); }
.wk-gh { gap: 8px; padding-left: 14px; font-size: 12px; }
.wk-gh svg, .wk-gh img { flex: none; }
.wk-visit { font: 300 14px/1 var(--allo); letter-spacing: .005em; }
/* beats the full-bleed media rule on root img, which stretched the favicons */
.wk-root .wk-gh img { width: 16px; height: 16px; border-radius: 4px; object-fit: contain; }
.wk-link span { display: inline-block; transition: transform .4s var(--wk-spring); }
.wk-link:active { transform: scale(.96); }
@media (hover: hover) and (pointer: fine) { .wk-link:hover { background: var(--wk-wash); box-shadow: inset 0 0 0 1px var(--wk-line2); } .wk-link:hover span { transform: translate(2px, -2px); } }
/* the page on this site: the filled pill */
.wk-read { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 20px; border-radius: 99px; background: var(--wk-cta); color: var(--wk-cta-ink);
  font: 500 14px/1 var(--allo); transition: transform .16s var(--wk-ease), background-color .25s; }
.wk-read span { display: inline-block; transition: transform .4s var(--wk-spring); }
.wk-read:active { transform: scale(.96); }
@media (hover: hover) and (pointer: fine) { .wk-read:hover { background: var(--wk-cta-hover); } .wk-read:hover span { transform: translateX(3px); } }

.wk-root img, .wk-root video { display: block; width: 100%; height: 100%; object-fit: cover; object-position: top; -webkit-user-drag: none; user-select: none; }
.wk-root picture { display: contents; }

/* the stage every project sits on: one shape and radius, a hairline ring, a soft lift on hover */
.wk-fig { margin: clamp(32px, 4.5vw, 56px) 0 0; }
.wk-stage { position: relative; overflow: hidden; display: grid; place-items: center; aspect-ratio: 16 / 10; container-type: inline-size;
  border-radius: var(--wk-rad); background: var(--wk-stage);
  box-shadow: 0 0 0 1px var(--wk-line), 0 28px 56px -38px var(--wk-shadow);
  transition: transform .3s var(--wk-ease); }
/* the deeper hover shadow is its own layer under the stage, shown on opacity, so a hover never repaints the stage or its film.
   it shares the stage's grid cell, since the stage clips anything inside it */
@media (hover: hover) and (pointer: fine) {
  .wk-fig:has(> .wk-stage) { display: grid; grid-template-columns: minmax(0, 1fr); }
  .wk-fig:has(> .wk-stage)::before { content: ""; grid-area: 1 / 1; border-radius: var(--wk-rad); pointer-events: none; opacity: 0;
    box-shadow: 0 0 0 1px var(--wk-line), 0 40px 64px -36px var(--wk-shadow); transition: opacity .3s var(--wk-ease), transform .3s var(--wk-ease); }
  .wk-fig > .wk-stage { grid-area: 1 / 1; justify-self: stretch; }
  /* the still figure carries the hover, so a lifted stage can't slide out from under the cursor and loop */
  .wk-fig:hover > .wk-stage { transform: translateY(-3px); }
  .wk-fig:has(> .wk-stage):hover::before { opacity: 1; transform: translateY(-3px); }
}
.wk-fig .wk-cap { margin-top: clamp(18px, 2.4vw, 24px); }
.wk-cap { margin: 16px 0 0; font: 400 12px/1.45 var(--wk-serif); color: var(--wk-ink2); text-align: center; text-wrap: balance; }
.wk-cap span { display: block; margin-bottom: 2px; font-weight: 500; font-size: 12.5px; color: var(--wk-ink); }

/* whyclub: the case study's opening in miniature, five screens with home a size up in the middle, straight on the page:
   no stage, no ring, so the same phones can carry on into the case study when it opens */
.wk-st-why { container-type: inline-size; }
.wk-lineup { list-style: none; margin: 0; padding: clamp(8px, 1.5vw, 16px) 0 0; display: flex; justify-content: center; align-items: center; gap: 1.8cqw; }
.wk-lineup li { width: 14.5cqw; flex: none; }
.wk-lineup li.is-main { width: 17.5cqw; }
/* a name is only as wide as its word, like the case study's, so the page transition carries it across unstretched */
.wk-lineup .wk-cap span { width: fit-content; margin-inline: auto; }
/* the lineup's entrance: played once when the row is in view:home settles, then the four spring out from behind it.
   the observer above adds .is-out; the stagger comes from --t, the spring from the linear() curve.
   every phone rests at transform none, because the page transition carries them on into the case study.
   --x: how far its slot sits from home's middle, so it can start stacked behind home. */
.wk-lineup li:nth-child(1) { --x: 34.1cqw; } .wk-lineup li:nth-child(2) { --x: 17.8cqw; }
.wk-lineup li:nth-child(4) { --x: -17.8cqw; } .wk-lineup li:nth-child(5) { --x: -34.1cqw; }
.wk-lineup li { position: relative; z-index: 1; } .wk-lineup li.is-main { z-index: 3; }
.wk-lineup li:is(:nth-child(2), :nth-child(4)) { z-index: 2; }
@media (prefers-reduced-motion: no-preference) {
  .wk-armed #work-whyclub .wk-fig[data-wk-r]:has(.wk-lineup) { opacity: 1; transform: none; transition: none; }
  .wk-armed .wk-lineup li:not(.is-main) { translate: var(--x) 0; scale: .8; opacity: 0; pointer-events: none;
    transition: translate .95s linear(0, .037, .13, .259, .405, .553, .692, .815, .917, .998, 1.057, 1.096, 1.118, 1.126, 1.123, 1.112, 1.097, 1.078, 1.06, 1.042, 1.026, 1.012, 1.002, .994, .988, .985, .984, .984, .986, .987, .99, .992, .994, .996, .998, 1) var(--t, 0s), scale .95s linear(0, .037, .13, .259, .405, .553, .692, .815, .917, .998, 1.057, 1.096, 1.118, 1.126, 1.123, 1.112, 1.097, 1.078, 1.06, 1.042, 1.026, 1.012, 1.002, .994, .988, .985, .984, .984, .986, .987, .99, .992, .994, .996, .998, 1) var(--t, 0s), opacity .25s linear var(--t, 0s); }
  .wk-armed .wk-lineup li:is(:nth-child(2), :nth-child(4)) { --t: 0s; } .wk-armed .wk-lineup li:is(:nth-child(1), :nth-child(5)) { --t: .12s; }
  .wk-armed .wk-lineup li:not(.is-main) .wk-cap { opacity: 0; transition: opacity .35s ease calc(var(--t, 0s) + .35s); }
  .wk-armed .wk-lineup.is-out li:not(.is-main) { translate: none; scale: none; opacity: 1; pointer-events: auto; }
  .wk-armed .wk-lineup.is-out li:not(.is-main) .wk-cap { opacity: 1; }
}
.wk-scr { container-type: inline-size; }
.wk-glass { position: relative; aspect-ratio: 392 / 848; border-radius: 12.5cqw; overflow: hidden; background: #fff;
  box-shadow: 0 0 0 2.6cqw var(--wk-bezel), 0 0 0 calc(2.6cqw + 1px) var(--wk-bezel-edge), 0 30px 50px -28px var(--wk-shadow); }

/* vayu: the phone sits flat on the page, no card, ring or lift. the clips are white (day) and black (night), so the stage is clear
   and the one that matches the theme shows */
.wk-st-flat, .wk-fig > .wk-st-flat { background: transparent; box-shadow: none; border-radius: 0; overflow: visible; transform: none; }
.wk-fig:has(> .wk-st-flat)::before { display: none; }
.wk-st-flat .wk-day { mix-blend-mode: multiply; }
.wk-st-flat .wk-night { display: none; }
:root[data-theme="dark"] .wk-st-flat .wk-day { display: none; }
:root[data-theme="dark"] .wk-st-flat .wk-night { display: block; }
/* font preview: the film fills the stage, flat on the page like vayu */
.wk-st-fp video { position: absolute; inset: 0; }

/* phones: one column, composed on its own */
@media (max-width: 640px) {
  .wk-root { padding-top: clamp(40px, 6vh, 56px); }
  .wk-title { font-size: clamp(28px, 8.5vw, 34px); }
  .wk-line { margin-top: 18px; }
  .wk-fig { margin-top: 28px; }
  .wk-stage { aspect-ratio: auto; }
  /* exactly the case study's opening row on a phone (its tiny row in Opening.astro): all five across the column, home
     in the middle and the rest .8 of it, 8px apart, product and bag on its left, shop and quick add on its right,
     every name on one line under home. same sizes, so the page transition only has to slide them */
  .wk-st-why { --hw: calc((100cqw - 32px) / 4.2); }
  .wk-lineup { gap: 8px; padding: 0 0 40px; }
  .wk-lineup li { position: relative; width: calc(var(--hw) * .8); }
  .wk-lineup li.is-main { width: var(--hw); }
  .wk-lineup li:nth-child(1) { order: 4; } .wk-lineup li:nth-child(2) { order: 5; } .wk-lineup li:nth-child(3) { order: 3; }
  .wk-lineup li:nth-child(4) { order: 1; } .wk-lineup li:nth-child(5) { order: 2; }
  /* here product and bag stand on the left, shop and quick add on the right, so they come in from those sides */
  .wk-lineup li:nth-child(4) { --x: calc(var(--hw) * 1.7 + 16px); } .wk-lineup li:nth-child(5) { --x: calc(var(--hw) * .9 + 8px); }
  .wk-lineup li:nth-child(1) { --x: calc(var(--hw) * -.9 - 8px); } .wk-lineup li:nth-child(2) { --x: calc(var(--hw) * -1.7 - 16px); }
  .wk-lineup li:is(:nth-child(1), :nth-child(5)) { z-index: 2; } .wk-lineup li:is(:nth-child(2), :nth-child(4)) { z-index: 1; }
  /* 1 and 5 are the inner pair here, so they arrive first */
  .wk-armed .wk-lineup li:is(:nth-child(1), :nth-child(5)) { --t: 0s; } .wk-armed .wk-lineup li:is(:nth-child(2), :nth-child(4)) { --t: .12s; }
  .wk-lineup .wk-cap { position: absolute; left: 50%; top: calc(50% + var(--hw) * 424 / 392 + 19px); translate: -50% 0; margin: 0; font-size: 0; white-space: nowrap; }
  .wk-lineup .wk-cap span { margin: 0; font: 500 12px/1 var(--wk-serif); color: var(--wk-ink2); }
  .wk-cap { font-size: 11px; } .wk-cap span { font-size: 12px; }
  .wk-st-fp { aspect-ratio: 16 / 10; }
}
@media (prefers-reduced-motion: reduce) {
  .wk-root *, .wk-root *::before, .wk-root *::after { animation: none !important; transition-duration: .01s !important; }
}
`;
