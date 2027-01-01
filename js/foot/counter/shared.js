// shared pieces for the footer visit counter: formatting, dates, the reveal observer, the rolling-digit reel, country names
const nf = new Intl.NumberFormat('en');
export const fmt = (n) => nf.format(n);
export const plural = (n, one, many) => (n === 1 ? one : many);

// 'since 14 nov' (includes year once it isn't the current year), lowercase for the line, 'since 14 Nov' in the card
export function sinceText(s, cased = false) {
  if (!s) return '';
  const d = new Date(s + 'T00:00:00Z');
  if (Number.isNaN(+d)) return '';
  const opts = { day: 'numeric', month: 'short', timeZone: 'UTC' };
  if (d.getUTCFullYear() !== new Date().getFullYear()) opts.year = 'numeric';
  const day = d.toLocaleDateString('en-GB', opts);
  return 'since ' + (cased ? day : day.toLowerCase());
}

export function useCss(id, text) {
  if (!document.getElementById(id)) {
    document.head.insertAdjacentHTML('beforeend', `<style id="${id}">${text}</style>`);
  }
}

export function onReveal(el, reduced, cb) {
  if (reduced || !('IntersectionObserver' in window)) {
    cb();
    return () => {};
  }
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    cb();
  }, { threshold: 0.35 });
  io.observe(el);
  return () => io.disconnect();
}

const REEL_CSS = `
.vcr { position: relative; flex: none; display: inline-flex; align-items: center; font-variant-numeric: tabular-nums; line-height: 1.25; -webkit-user-select: none; user-select: none; }
/* the real number, transparent over the strips, so selecting and copying the row gives 12,431 and not 0123456789 */
.vcr-txt { position: absolute; inset: 0; color: transparent; white-space: nowrap; overflow: hidden; -webkit-user-select: text; user-select: text; }
.vcr-w { display: inline-grid; grid-template-columns: 1fr; }
.vcr-w.is-out { grid-template-columns: 0fr; opacity: 0; }
.vcr-clip { min-width: 0; overflow: hidden; display: block; }
.vcr-d {
  display: flex;
  justify-content: center;
  width: 1ch;
  height: var(--vcr-h, 1.25em);
  overflow: hidden;
  -webkit-mask-image: linear-gradient(to bottom, transparent, #000 14%, #000 86%, transparent);
  mask-image: linear-gradient(to bottom, transparent, #000 14%, #000 86%, transparent);
}
.vcr-sep { display: inline-flex; align-items: center; justify-content: center; height: var(--vcr-h, 1.25em); padding-inline: .03em; }
.vcr-strip {
  display: flex;
  flex-direction: column;
  transform: translateY(calc(var(--d, 0) * -1 * var(--vcr-h, 1.25em)));
}
.vcr-strip > span { display: grid; place-items: center; height: var(--vcr-h, 1.25em); flex: none; }
.vcr-init .vcr-strip,
.vcr-init .vcr-w { transition: none !important; }
@media (prefers-reduced-motion: no-preference) {
  .vcr-w { transition: grid-template-columns 260ms var(--f-ease), opacity 180ms var(--f-ease); }
  .vcr-strip { transition: transform var(--vcr-t, 760ms) var(--vcr-e, cubic-bezier(.22, 1, .36, 1)) var(--vcr-del, 0ms); }
}
`;

const DIGITS = '<span>0</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span><span>0</span>';

// right-aligned rolling digit reel: shared place values spin smoothly between numbers while extra leading places glide shut
export function mountReel(host, pool, { reduced = false, duration = 760, toggleDuration = 480, stagger = 34, dir = 'rtl' } = {}) {
  useCss('vc-css-reel', REEL_CSS);
  const maxLen = Math.max(...pool.map((s) => s.length));
  const root = document.createElement('span');
  root.className = reduced ? 'vcr' : 'vcr vcr-init';
  root.setAttribute('aria-hidden', 'true');

  const slots = new Array(maxLen);
  for (let k = maxLen - 1; k >= 0; k--) {
    const wrap = document.createElement('span');
    wrap.className = 'vcr-w';
    const clip = document.createElement('span');
    clip.className = 'vcr-clip';
    const isSep = k % 4 === 3;
    if (isSep) {
      clip.innerHTML = '<span class="vcr-sep">,</span>';
    } else {
      clip.innerHTML = `<span class="vcr-d"><span class="vcr-strip">${DIGITS}</span></span>`;
    }
    wrap.append(clip);
    root.append(wrap);
    slots[k] = { wrap, strip: isSep ? null : clip.querySelector('.vcr-strip'), cur: 0 };
  }
  const txt = document.createElement('span');
  txt.className = 'vcr-txt';
  root.append(txt);
  host.replaceChildren(root);

  let revealed = reduced;
  let current = pool[0];

  function paint(str, { initial = false, animate = true } = {}) {
    current = str;
    txt.textContent = str;
    const len = str.length;
    const dur = initial ? duration : toggleDuration;
    const step = initial ? stagger : Math.min(24, stagger);
    const digitCount = str.replace(/\D/g, '').length;
    let digitIdx = 0;

    for (let k = maxLen - 1; k >= 0; k--) {
      const slot = slots[k];
      const active = k < len;
      slot.wrap.classList.toggle('is-out', !active);
      if (!active || !slot.strip) continue;
      const ch = str[len - 1 - k];
      const n = Number(ch);
      const target = initial && animate && n === 0 && k < len - 1 ? 10 : (n === 0 && slot.cur === 10 ? 10 : n);
      const order = dir === 'ltr' ? digitIdx : (digitCount - 1 - digitIdx);
      slot.strip.style.setProperty('--vcr-t', `${dur}ms`);
      slot.strip.style.setProperty('--vcr-del', animate ? `${order * step}ms` : '0ms');
      slot.strip.style.setProperty('--d', String(animate ? target : n));
      slot.cur = animate ? target : n;
      digitIdx++;
    }
  }

  if (reduced) {
    paint(current, { initial: true, animate: false });
  } else {
    // hold visible slots at 0 until scrolled into view so every digit visibly rolls in
    paint(current, { initial: true, animate: false });
    slots.forEach((s) => { if (s.strip) { s.strip.style.setProperty('--d', '0'); s.cur = 0; } });
  }

  return {
    reveal() {
      if (revealed) return;
      revealed = true;
      requestAnimationFrame(() => {
        root.classList.remove('vcr-init');
        requestAnimationFrame(() => paint(current, { initial: true, animate: !reduced }));
      });
    },
    set(next) {
      if (next === current) return;
      if (!revealed) { current = next; txt.textContent = next; return; }
      paint(next, { initial: false, animate: !reduced });
    },
  };
}

// a country as you'd say it in a sentence: 'the US', 'the Netherlands', 'India'
const SAY = { US: 'the US', GB: 'the UK', AE: 'the UAE', NL: 'the Netherlands', PH: 'the Philippines', CZ: 'Czechia', KR: 'South Korea', RU: 'Russia', HK: 'Hong Kong', TW: 'Taiwan', CD: 'DR Congo' };
let names, namesLang;
export function country(code) {
  const ja = typeof document !== 'undefined' && document.documentElement.lang === 'ja';
  if (!ja && SAY[code]) return SAY[code];
  try {
    const lang = ja ? 'ja' : 'en';
    if (!names || namesLang !== lang) { names = new Intl.DisplayNames([lang], { type: 'region' }); namesLang = lang; }
    return names.of(code) || code;
  } catch {
    return code;
  }
}
