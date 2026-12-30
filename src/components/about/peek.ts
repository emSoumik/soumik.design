// PROTOTYPE (about lab): the hover preview every take shares. one card, rising out of the link it previews (the way
// raphaelsalaja.com does it) and gliding from link to link while it's up instead of closing and reopening. a short
// wait before the first card, none for the next. videos play only while their card is up. fine pointers only (a tap
// on a phone just follows the link); keyboard focus shows it too, escape hides it. the card is decoration over a real
// link, so it's aria-hidden and never takes the pointer
import './peek.css';
import { PEEKS, type Peek } from './copy';

const FIRST = 260; // ms before the first card
const WARM = 400; // a card gone less than this long ago: the next opens at once
const GAP = 10;
const EDGE = 12;

const fine = matchMedia('(hover: hover) and (pointer: fine)');
const still = matchMedia('(prefers-reduced-motion: reduce)');

const pic = (src: string, w: number, h: number) =>
  `<picture><source srcset="${src}.avif" type="image/avif"><img src="${src}.webp" width="${w}" height="${h}" alt="" decoding="async"></picture>`;

function body(p: Peek) {
  const m = p.media;
  const host = p.href.startsWith('http') ? new URL(p.href).hostname.replace(/^www\./, '') : '';
  const meta = [p.meta, host && `${host} ↗`].filter(Boolean).join(' · ');
  // a small square picture is a person: it sits beside the name, not over the card
  if (m && m.kind === 'img' && m.w <= 200) {
    return `<div class="pk-who"><span class="pk-face">${pic(m.src, m.w, m.h)}</span><div class="pk-txt"><b>${p.title}</b><p>${p.line}</p></div></div>`;
  }
  let media = '';
  if (m) {
    const box = `style="aspect-ratio:${m.w} / ${m.h}"`;
    if (m.kind === 'video' && !still.matches) {
      media = `<div class="pk-media" ${box}><video muted playsinline loop preload="none" poster="${m.poster}.webp" width="${m.w}" height="${m.h}"><source src="${m.src}.webm" type="video/webm"><source src="${m.src}.mp4" type="video/mp4"></video></div>`;
    } else {
      media = `<div class="pk-media" ${box}>${pic(m.kind === 'video' ? m.poster! : m.src, m.w, m.h)}</div>`;
    }
  }
  return `${media}<div class="pk-txt"><b>${p.title}</b><p>${p.line}</p>${meta ? `<small>${meta}</small>` : ''}</div>`;
}

export function mountPeeks(root: ParentNode = document) {
  if (!fine.matches) return () => {};
  const card = document.createElement('div');
  card.className = 'pk';
  card.setAttribute('aria-hidden', 'true');
  const inner = document.createElement('div');
  inner.className = 'pk-in';
  card.append(inner);
  document.body.append(card);

  // each peek's content is built once and kept, so a video keeps its loaded frames between hovers
  const built = new Map<string, HTMLElement>();
  const content = (key: string) => {
    let el = built.get(key);
    if (!el) {
      el = document.createElement('div');
      el.className = 'pk-c';
      el.innerHTML = body(PEEKS[key]);
      if (!PEEKS[key].media || PEEKS[key].media!.w <= 200) el.classList.add('pk-slim');
      built.set(key, el);
    }
    return el;
  };

  let on: HTMLElement | null = null; // the link the card belongs to
  let shown = false;
  let lastHide = 0;
  let timer = 0;
  let px = 0, py = 0;
  let pending: HTMLElement | null = null; // the link waiting out the first delay

  const video = () => inner.querySelector('video');

  function place(link: HTMLElement) {
    // a link that wraps has one box per line: use the one under the pointer (or the first, from the keyboard)
    const rs = [...link.getClientRects()];
    const r = rs.find((b) => py >= b.top - 2 && py <= b.bottom + 2) || rs[0];
    if (!r) return;
    const w = card.offsetWidth, h = card.offsetHeight;
    const cx = r.left + r.width / 2;
    let x = Math.round(Math.min(Math.max(cx - w / 2, EDGE), innerWidth - w - EDGE));
    let below = r.top - h - GAP < EDGE;
    let y = Math.round(below ? r.bottom + GAP : r.top - h - GAP);
    card.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    // it grows out of the link
    card.style.setProperty('--pk-ox', `${Math.round(cx - x)}px`);
    card.style.setProperty('--pk-oy', below ? '0px' : `${h}px`);
  }

  function show(link: HTMLElement) {
    const key = link.dataset.peek!;
    if (!PEEKS[key]) return;
    const moving = shown && on !== link;
    if (on !== link) {
      video()?.pause();
      inner.replaceChildren(content(key));
      card.classList.toggle('pk-slim', inner.firstElementChild!.classList.contains('pk-slim'));
      if (moving) {
        inner.firstElementChild!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
      }
    }
    on = link;
    // from one link to the next the card glides; a fresh card appears where it belongs
    card.classList.toggle('pk-glide', moving && !still.matches);
    place(link);
    if (!shown) {
      // put it in place before it shows, so the first frame isn't a glide from the last spot
      void card.offsetWidth;
      card.dataset.on = '';
      shown = true;
    }
    const v = video();
    if (v) { v.currentTime = 0; v.play().catch(() => {}); }
  }

  function hide() {
    clearTimeout(timer);
    pending = null;
    if (!shown) return;
    shown = false;
    lastHide = performance.now();
    delete card.dataset.on;
    card.classList.remove('pk-glide');
    video()?.pause();
    on = null;
  }

  function want(link: HTMLElement, wait: number) {
    clearTimeout(timer);
    pending = link;
    // start loading its picture now, so the card opens with it
    content(link.dataset.peek!).querySelectorAll('img').forEach((i) => { i.loading = 'eager'; });
    const go = () => { pending = null; show(link); };
    if (wait <= 0) go(); else timer = window.setTimeout(go, wait);
  }

  const over = (e: PointerEvent) => {
    if (!fine.matches || e.pointerType !== 'mouse') return;
    const link = (e.target as Element).closest<HTMLElement>('[data-peek]');
    if (!link || !(root as Node).contains(link)) return;
    px = e.clientX; py = e.clientY;
    // moving across the link's own children
    if (link === pending) return;
    if (link === on && shown) { clearTimeout(timer); return; }
    const warm = shown || performance.now() - lastHide < WARM;
    want(link, warm ? 0 : FIRST);
  };
  const out = (e: PointerEvent) => {
    const link = (e.target as Element).closest<HTMLElement>('[data-peek]');
    if (!link) return;
    const to = (e.relatedTarget as Element | null)?.closest?.('[data-peek]');
    if (to) return; // still inside it, or straight into the next link (its over() takes it)
    clearTimeout(timer);
    timer = window.setTimeout(hide, 90);
  };
  const move = (e: PointerEvent) => { px = e.clientX; py = e.clientY; };
  const focus = (e: FocusEvent) => {
    const link = (e.target as Element).closest<HTMLElement>('[data-peek]');
    if (!link || !link.matches(':focus-visible')) return;
    const r = link.getBoundingClientRect();
    py = r.top + r.height / 2;
    want(link, 0);
  };
  const blur = () => hide();
  const key = (e: KeyboardEvent) => { if (e.key === 'Escape') hide(); };
  const scroll = () => hide();

  document.addEventListener('pointerover', over);
  document.addEventListener('pointerout', out);
  document.addEventListener('pointermove', move, { passive: true });
  document.addEventListener('focusin', focus);
  document.addEventListener('focusout', blur);
  document.addEventListener('keydown', key);
  addEventListener('scroll', scroll, { passive: true });
  // a press follows the link: the card goes at once so it doesn't ride along into the transition
  document.addEventListener('pointerdown', hide);

  return () => {
    document.removeEventListener('pointerover', over);
    document.removeEventListener('pointerout', out);
    document.removeEventListener('pointermove', move);
    document.removeEventListener('focusin', focus);
    document.removeEventListener('focusout', blur);
    document.removeEventListener('keydown', key);
    removeEventListener('scroll', scroll);
    document.removeEventListener('pointerdown', hide);
    card.remove();
  };
}
