// the footer's behaviour (src/components/SiteFoot.astro): the capsule that opens in place, copying the address via
// Invoker Commands (with click fallback), soumik's time in bengaluru, warm icon tooltips, back to the top, the reveal,
// the visit count on the home page (js/foot/counter/), and a glint round the rim for every copy.
// on home, main.js hears 'foot:copied'.
import { EMAIL } from '../content.js';
import footCss from './foot.css?inline';

function injectFootCss() {
  if (document.getElementById('sf-css')) return;
  const s = document.createElement('style');
  s.id = 'sf-css';
  s.textContent = footCss;
  document.head.append(s);
}

const TIME = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' });
const clockNow = () => TIME.format(new Date()).toLowerCase().replace(/\s+/g, ' ');

let lastAnnouncement = '';

function selectAddress(el) {
  if (!el) return;
  const sel = getSelection();
  if (!sel) return;
  const r = document.createRange();
  r.selectNodeContents(el);
  sel.removeAllRanges();
  sel.addRange(r);
}

export function mountFoot(root = document.querySelector('[data-sf]')) {
  if (!root) return () => {};
  injectFootCss();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const offs = [];
  const on = (el, ev, fn, o) => { if (!el) return; el.addEventListener(ev, fn, o); offs.push(() => el.removeEventListener(ev, fn, o)); };
  const $ = (s) => root.querySelector(s);
  const $$ = (s) => [...root.querySelectorAll(s)];

  let statusTimer = 0;
  let clockTimer = 0;
  let warmTimer = 0;
  const copiedTimers = new Map();

  const btns = $$('[data-sf-copy]');
  const status = $('[data-sf-status]');

  const announce = (msg, failed = false) => {
    clearTimeout(statusTimer);
    if (!status) return;
    if (!msg) {
      status.textContent = '';
      status.removeAttribute('data-failed');
      return;
    }
    let text = msg;
    if (text === lastAnnouncement) text += ' ';
    lastAnnouncement = text;
    status.textContent = '';
    status.toggleAttribute('data-failed', failed);
    requestAnimationFrame(() => { status.textContent = text; });
    statusTimer = setTimeout(() => announce(''), failed ? 4000 : 2200);
  };

  // copied: light runs round the capsule's rim from above the copy icon, both ways, meets on the far side and the rim
  // glows once. one svg on the open face's edge (stroke centred on it); reduced motion gets only the glow
  function glint(source) {
    const m = source.closest('[data-sf-morph]');
    const face = m?.querySelector('[data-sf-face="b"]');
    const icon = source.querySelector('.c4-copy') || source;
    if (!m || !face) return;
    const w = face.offsetWidth, h = face.offsetHeight, r = h / 2;
    const ir = icon.getBoundingClientRect(), fr = face.getBoundingClientRect();
    const x0 = Math.min(w - r, Math.max(r, (ir.left + ir.width / 2 - fr.left) * (w / fr.width)));
    const cw = `M${x0} 0H${w - r}A${r} ${r} 0 0 1 ${w - r} ${h}H${r}A${r} ${r} 0 0 1 ${r} 0H${x0}`;
    const ccw = `M${x0} 0H${r}A${r} ${r} 0 0 0 ${r} ${h}H${w - r}A${r} ${r} 0 0 0 ${w - r} 0H${x0}`;
    m.querySelector('.c4-glint')?.remove();
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'c4-glint');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('aria-hidden', 'true');
    svg.style.left = `${face.offsetLeft}px`;
    svg.style.width = `${w}px`;
    // each way: a soft tail and a short bright head at its front, run together so the light tapers like a comet
    const ways = [cw, ccw];
    svg.innerHTML = `<path class="gl-rim" pathLength="1000" d="${cw}"/>` +
      ways.map((d) => `<path class="gl-tail" pathLength="1000" d="${d}"/><path class="gl-head" pathLength="1000" d="${d}"/>`).join('');
    m.append(svg);
    const rim = svg.querySelector('.gl-rim');
    const ease = 'cubic-bezier(.65, 0, .35, 1)';
    const TAIL = 150, HEAD = 34, END = 500;
    const done = [];
    if (!reduced.matches) {
      svg.querySelectorAll('.gl-tail, .gl-head').forEach((p) => {
        const len = p.classList.contains('gl-head') ? HEAD : TAIL;
        const lead = TAIL - len;
        p.style.strokeDasharray = `${len} 2000`;
        done.push(p.animate(
          [{ strokeDashoffset: TAIL - lead, opacity: 0 }, { opacity: 1, offset: .14 }, { opacity: 1, offset: .8 }, { strokeDashoffset: -(END - TAIL / 2) - lead, opacity: 0 }],
          { duration: 820, easing: ease, fill: 'forwards' }).finished);
      });
    }
    done.push(rim.animate([{ opacity: 0 }, { opacity: .85, offset: .3 }, { opacity: 0 }],
      { duration: 700, delay: reduced.matches ? 0 : 600, easing: 'ease-out', fill: 'forwards' }).finished);
    Promise.all(done).then(() => svg.remove(), () => {});
    document.dispatchEvent(new CustomEvent('foot:copied', { detail: { x: ir.left + ir.width / 2, glint: true } }));
  }

  async function runCopy(source, target) {
    if (!source) return;
    const text = target?.dataset?.copy || EMAIL;
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {}

    clearTimeout(copiedTimers.get(source));
    source.removeAttribute('data-copied');
    source.removeAttribute('data-failed');
    if (!ok) {
      const addr = source.querySelector('[data-sf-addr]');
      if (addr && !addr.hidden) selectAddress(addr);
      source.setAttribute('data-failed', '');
      announce(`couldn’t copy, the address is ${text}`, true);
      copiedTimers.set(source, setTimeout(() => source.removeAttribute('data-failed'), 3600));
      return;
    }
    void source.offsetWidth;
    source.setAttribute('data-copied', '');
    announce('email copied');
    copiedTimers.set(source, setTimeout(() => source.removeAttribute('data-copied'), 2200));
    glint(source);
  }

  // native Invoker Commands when available; a single click fallback otherwise, so a click never copies twice
  if ('CommandEvent' in window) {
    on(document, 'command', (e) => {
      if (e.command === '--copy' && btns.includes(e.source)) runCopy(e.source, e.target);
    }, true);
  } else {
    btns.forEach((btn) => on(btn, 'click', (e) => {
      if (e.defaultPrevented) return;
      const id = btn.getAttribute('commandfor');
      runCopy(btn, id ? document.getElementById(id) : btn.querySelector('[data-sf-addr]'));
    }));
  }

  // the capsule: one pill that opens in place into the address. the surface and its 1px ring clip to whichever
  // face shows, so only clip-path and opacity move. it stays open until closed, escape, a tap outside or a scroll away
  const morphs = $$('[data-sf-morph]').map((m) => {
    const bg = m.querySelector('.c4-bg-wrap') || m.querySelector('.c4-bg');
    const faces = { a: m.querySelector('[data-sf-face="a"]'), b: m.querySelector('[data-sf-face="b"]') };
    // the white surface clips to the face that shows. the ink (a px past the capsule on every side) clips to "say hi"
    // shut and to the whole open face, ring included
    const ink = m.querySelector('.c4-ink');
    const say = faces.a.querySelector('.c4-say');
    const fit = () => {
      const W = m.offsetWidth, H = m.offsetHeight, open = !!m.dataset.open;
      const f = faces[open ? 'b' : 'a'];
      bg.style.setProperty('--cl', `${Math.max(0, f.offsetLeft)}px`);
      bg.style.setProperty('--cr', `${Math.max(0, W - f.offsetLeft - f.offsetWidth)}px`);
      if (!ink) return;
      const r = open
        ? { x: f.offsetLeft - 1, y: -1, w: f.offsetWidth + 2, h: H + 2 }
        : { x: f.offsetLeft + say.offsetLeft, y: f.offsetTop + say.offsetTop, w: say.offsetWidth, h: say.offsetHeight };
      const px = (v) => `${Math.max(0, v)}px`;
      ink.style.setProperty('--il', px(r.x + 1));
      ink.style.setProperty('--it', px(r.y + 1));
      ink.style.setProperty('--ir', px(W + 1 - r.x - r.w));
      ink.style.setProperty('--ib', px(H + 1 - r.y - r.h));
    };
    const set = (open, focus) => {
      if (open === !!m.dataset.open) return;
      if (open) m.dataset.open = '1';
      else delete m.dataset.open;
      faces.a.inert = open;
      faces.b.inert = !open;
      m.querySelectorAll('[aria-expanded]').forEach((b) => b.setAttribute('aria-expanded', String(open)));
      fit();
      if (focus) (open ? faces.b.querySelector('[data-sf-copy]') : faces.a.querySelector('[data-sf-toggle]'))?.focus({ preventScroll: true });
    };
    m.querySelectorAll('[data-sf-toggle]').forEach((t) => on(t, 'click', () => set(!m.dataset.open, true)));
    on(m, 'keydown', (e) => { if (e.key === 'Escape' && m.dataset.open) set(false, true); });
    on(document, 'pointerdown', (e) => { if (m.dataset.open && !m.contains(e.target)) set(false); });
    const ro = new ResizeObserver(fit);
    ro.observe(m);
    ro.observe(faces.a);
    ro.observe(faces.b);
    offs.push(() => ro.disconnect());
    on(m, 'foot:fit', fit); // it moved or its faces line up another way, at the same size
    document.fonts?.ready.then(fit);
    fit();
    return { m, set, fit };
  });

  // warm tooltips: the first one waits, moving to a neighbour opens it at once
  let tipOpenTimer = 0;
  $$('[data-tip]').forEach((el) => {
    on(el, 'pointerenter', () => {
      clearTimeout(warmTimer);
      clearTimeout(tipOpenTimer);
      if (!root.hasAttribute('data-warm')) tipOpenTimer = setTimeout(() => root.setAttribute('data-warm', ''), 260);
    });
    on(el, 'pointerleave', () => {
      clearTimeout(tipOpenTimer);
      if (root.hasAttribute('data-warm')) {
        clearTimeout(warmTimer);
        warmTimer = setTimeout(() => root.removeAttribute('data-warm'), 320);
      }
    });
  });

  // back to the top
  $$('[data-sf-top]').forEach((a) => on(a, 'click', (e) => {
    e.preventDefault();
    scrollTo({ top: 0, behavior: reduced.matches ? 'auto' : 'smooth' });
  }));

  // bengaluru's time in every clock slot, ticking on the minute
  const clocks = $$('[data-sf-clock]');
  let stopClock = () => {};
  let loadTorph = () => {};
  if (clocks.length) {
    // from the first change on, the minute rolls over like an odometer (torph, fetched near footer): only the digit
    // that changed turns, so the line never blinks
    let ticks = null, gone = false, torphStarted = false;
    stopClock = () => { gone = true; ticks?.forEach((m) => m.destroy()); };
    const tick = () => {
      const now = clockNow();
      clocks.forEach((el, i) => { const t = (el.dataset.pre || '') + now; if (ticks) ticks[i].update(t); else el.textContent = t; });
      clockTimer = setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
    };
    tick();
    loadTorph = () => {
      if (torphStarted || gone) return;
      torphStarted = true;
      Promise.all([import('torph'), import('torph/plugins/odometer')]).then(([{ TextMorph, classic }, { odometer }]) => {
        if (gone) return;
        ticks = clocks.map((el) => { const m = new TextMorph({ element: el, duration: 700, plugins: [classic(), odometer({ trend: 'up' })] }); m.update(el.textContent); return m; });
      }, () => {});
    };
  }

  // reveal on sight; the capsule folds shut once the footer is scrolled away
  const ios = [];
  const watch = (el, cb, opts) => {
    const io = new IntersectionObserver((es) => cb(es[es.length - 1].isIntersecting, io), opts);
    io.observe(el);
    ios.push(io);
  };
  if ('IntersectionObserver' in window) {
    if (!reduced.matches) {
      root.classList.add('sf-armed');
      watch(root.querySelector('.sf-in'), (hit, io) => {
        if (hit) { root.classList.add('is-in'); io.disconnect(); }
      }, { rootMargin: '0px 0px -6% 0px' });
    }
    morphs.forEach(({ m, set }) => watch(m, (hit) => { if (!hit) set(false); }));
    if (clocks.length) watch(root, (hit, io) => { if (hit) { io.disconnect(); loadTorph(); } }, { rootMargin: '500px 0px' });
  }

  // visit counter: fetched once the footer is near
  const slot = $('[data-sf-vis]');
  let stopCounter = () => {};
  let run = 0;
  let near = false;

  async function showCounter() {
    const id = ++run;
    stopCounter();
    stopCounter = () => {};
    if (!slot) return;
    slot.replaceChildren();
    slot.hidden = true;
    slot.classList.remove('is-on');
    if (!near) return;
    const { getVisits } = await import('./visits.js');
    const d = await getVisits();
    if (id !== run || !d) return;
    const mod = await import('./counter/days.js');
    if (id !== run) return;
    stopCounter = mod.mount(slot, d, { reduced: reduced.matches }) || (() => {});
    slot.hidden = false;
    requestAnimationFrame(() => slot.classList.add('is-on'));
  }

  if (slot && 'IntersectionObserver' in window) {
    watch(root, (hit, io) => {
      if (hit) { io.disconnect(); near = true; showCounter(); }
    }, { rootMargin: '400px 0px' });
  }

  return () => {
    run++;
    stopCounter();
    copiedTimers.forEach((t) => clearTimeout(t));
    clearTimeout(statusTimer);
    clearTimeout(clockTimer);
    stopClock();
    clearTimeout(warmTimer);
    clearTimeout(tipOpenTimer);
    ios.forEach((io) => io.disconnect());
    offs.forEach((f) => f());
  };
}

// the lower half of the footer on the home page: the edge of the world (js/foot/takes/). fetched as the footer nears; in dev it runs on every page
const takes = () => import('./takes/index.js').then((m) => m.mountTakes()).catch((e) => console.warn('[foot]', e));
if (import.meta.env.DEV) takes();
else {
  const foot = document.querySelector('.nav') && document.querySelector('[data-sf]');
  if (foot && 'IntersectionObserver' in window) {
    new IntersectionObserver((es, io) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); takes(); } }, { rootMargin: '1200px 0px' }).observe(foot);
  }
}
