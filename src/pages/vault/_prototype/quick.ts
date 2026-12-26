// a piece, opened: a card over the wall, after WhyClub's quick add. it's the only view of a piece (there's no page).
// at the bottom of a phone, centred and two-column on a laptop. it grows out of the card you tapped and shrinks back
// into it. on a phone the card hugs the demo and only its top edge moves from piece to piece, so the words and the
// arrows never shift; "how it works" opens inside it. a laptop keeps one fixed size with everything showing.
// the url carries ?piece=<slug> while it's open, so a link opens it and back closes it.
// the live demo moves into the card and goes home on close, so nothing runs twice
import type { Piece } from './pieces';
import { enterTheatre, theatreOpen } from './theatre';
import { SLOW } from './slow';

type Ctx = {
  pieces: Piece[];
  demoOf: (slug: string) => HTMLElement | null;
  artOf: (slug: string) => HTMLElement;
  hush: (slug: string) => void;
  under: HTMLElement;
};
type Box = { left: number; top: number; width: number; height: number };

const IOS = 'cubic-bezier(.32, .72, 0, 1)';
const EASE = 'cubic-bezier(.23, 1, .32, 1)';
const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const wide = matchMedia('(min-width: 900px)');
const box = (el: Element): Box => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; };
const flip = (from: Box, to: Box) => `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms * SLOW));
const done = (a: Animation | undefined, ms: number) => Promise.race([a?.finished.catch(() => {}), sleep(ms)]);

export function mountQuick(root: HTMLElement, ctx: Ctx) {
  const qv = root.querySelector<HTMLElement>('.vqv')!;
  const scrim = qv.querySelector<HTMLElement>('.vqv-scrim')!;
  const panel = qv.querySelector<HTMLElement>('.vqv-panel')!;
  const media = qv.querySelector<HTMLElement>('.vqv-media')!;
  const slot = qv.querySelector<HTMLElement>('.vqv-slot')!;
  const body = qv.querySelector<HTMLElement>('.vqv-body')!;
  const $ = (s: string) => qv.querySelector<HTMLElement>(s)!;
  const byslug = new Map(ctx.pieces.map((p) => [p.slug, p]));

  let cur: string | null = null;
  let busy = false;
  let wantClose = false; // a close asked for mid-flight runs as soon as the flight lands
  let pushed = false;
  let snap: 'peek' | 'full' = 'peek'; // whether "how it works" is open
  let opener: HTMLElement | null = null;
  const outside = () => [ctx.under, ...document.querySelectorAll<HTMLElement>('body > :not(main, script, style, .vlt-th, [data-dev-dock])')];
  const baseTitle = document.title.replace(/^.* · (?=Vault · )/, ''); // a write-up's own page starts on its piece's title
  const urlFor = (slug: string | null) => {
    const u = new URL(location.href);
    if (slug) u.searchParams.set('piece', slug); else u.searchParams.delete('piece');
    return u.pathname + u.search + u.hash;
  };
  const titleFor = (slug: string | null) => { document.title = slug ? `${byslug.get(slug)!.title} · ${baseTitle}` : baseTitle; };

  function fill(p: Piece) {
    qv.dataset.tone = p.tone;
    qv.style.setProperty('--ar', String(p.r));
    $('.vqv-kind').textContent = `${p.kind.toLowerCase()} · ${p.partOf[0]}`;
    $('.vqv-rkind').textContent = `${p.kind.toLowerCase()} · ${p.partOf[0]}`;
    $('.vqv-t').textContent = p.title;
    $('.vqv-rt').textContent = p.title;
    $('.vqv-rbar-t').textContent = p.title;
    qv.dataset.piece = p.slug;
    $('.vqv-line').textContent = p.gist;
    $('.vqv-rlede').textContent = p.line;
    const i = ctx.pieces.indexOf(p);
    $('.vqv-count').textContent = `${i + 1} / ${ctx.pieces.length}`;
    $('.vqv-steps').replaceChildren(...p.steps.map(([h, t]) => {
      const li = document.createElement('li');
      li.append(Object.assign(document.createElement('b'), { textContent: h }), Object.assign(document.createElement('p'), { textContent: t }));
      return li;
    }));
    // a piece with a write-up offers it under its line; the card keeps the steps as the short version and the page
    // shows the write-up instead (vault.ts hears vqv:fill and resets the write-up's switches)
    let doc: HTMLElement | null = null;
    qv.querySelectorAll<HTMLElement>('.vqv-doc').forEach((d) => { const on = d.dataset.doc === p.slug; d.hidden = !on; if (on) doc = d; });
    qv.toggleAttribute('data-doc', !!doc);
    const min = (doc as HTMLElement | null)?.dataset.min;
    $('.vqv-min').textContent = min ? `${min} min` : '';
    $('.vqv-meta').textContent = min ? `${min} min read · ${p.madeWith}` : '';
    $('.vqv-rmeta').textContent = min ? `${min} min read` : '';
    const rext = $('.vqv-rext') as HTMLAnchorElement;
    if (p.links.length) {
      const [label, href] = p.links[0];
      const ext = href.startsWith('http');
      rext.href = href;
      rext.textContent = `${label} ${ext ? '↗' : '→'}`;
      if (ext) { rext.target = '_blank'; rext.rel = 'noopener'; } else { rext.removeAttribute('target'); rext.removeAttribute('rel'); }
    } else {
      rext.textContent = '';
    }
    const rfootLinks = $('.vqv-rfoot-links');
    rfootLinks.replaceChildren(...p.links.map(([label, href]) => {
      const a = Object.assign(document.createElement('a'), { href, textContent: `${label} ${href.startsWith('http') ? '↗' : '→'}` });
      if (href.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener'; }
      return a;
    }));
    qv.dispatchEvent(new CustomEvent('vqv:fill', { detail: p.slug }));
    $('.vqv-made').textContent = p.madeWith;
    const part = $('.vqv-part') as HTMLAnchorElement;
    part.textContent = p.partOf[0];
    part.href = p.partOf[1];
    const links = $('.vqv-links');
    links.replaceChildren(...p.links.map(([label, href]) => {
      const a = Object.assign(document.createElement('a'), { href, textContent: `${label} ` });
      const ext = href.startsWith('http');
      if (ext) { a.target = '_blank'; a.rel = 'noopener'; }
      a.append(Object.assign(document.createElement('span'), { textContent: ext ? '↗' : '→', ariaHidden: 'true' }));
      return a;
    }));
    // the dock has no element to make fullscreen
    $('[data-q="fs"]').hidden = !ctx.demoOf(p.slug);
    media.toggleAttribute('data-tapfull', !!ctx.demoOf(p.slug));
  }
  // the dock is an iframe, which reloads whenever it's moved, so the quick look keeps a dock of its own
  const qdock = qv.querySelector<HTMLElement>('[data-qdock]')!;
  const take = (slug: string) => {
    qdock.hidden = !!ctx.demoOf(slug);
    const d = ctx.demoOf(slug);
    if (d) slot.append(d);
  };
  const give = (slug: string) => {
    ctx.hush(slug);
    const d = slot.firstElementChild as HTMLElement | null;
    d?.querySelector('.vlt-sound')?.getAnimations().forEach((z) => z.cancel()); // the held size ends with the flight
    if (d) ctx.artOf(slug).prepend(d);
    qdock.hidden = true;
  };
  // fullscreen sits on the piece's bottom left on every layout and sound is the film's own button, bottom right, so
  // neither moves between the wall, the card and fullscreen. close sits on the piece's top right on a phone; a laptop
  // opens it like a lightbox: the arrows and close leave the card for the gutters beside it
  const closeB = $('[data-q="x"]'), prevB = $('[data-q="prev"]'), nextB = $('[data-q="next"]'), fsB = $('[data-q="fs"]');
  const homes = [prevB, nextB, closeB].map((el) => [el, el.parentElement!, el.nextSibling] as const);
  const out = $('.vqv-out');
  function arrange() {
    [...homes].reverse().forEach(([el, p, next]) => p.insertBefore(el, next?.parentNode === p ? next : null));
    if (!wide.matches) { media.append(closeB); return; }
    out.append(closeB, prevB, nextB);
  }
  arrange();
  wide.addEventListener('change', arrange);
  // the controls arrive with the card, not after it, and leave first
  const chrome = () => [...qv.querySelectorAll<HTMLElement>('.vqv-grab, .vqv-media > .vqv-ib, .vqv-out .vqv-ib')].filter((e) => !e.hidden);
  const chromeIn = () => chrome().forEach((e) => e.animate([{ opacity: 0, scale: '.9' }, { opacity: 1, scale: '1' }], { duration: 220, delay: 140, easing: EASE, fill: 'backwards' }));
  const chromeOut = () => chrome().forEach((e) => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, easing: 'ease-out', fill: 'forwards' }));
  // the film's sound button rides inside the flying demo, so it's held at its real size while the demo scales
  const sound = () => slot.querySelector<HTMLElement>('.vlt-sound');
  const keepSize = (s: number, back: boolean, ms: number) => {
    if (!isFinite(s) || s <= 0) return;
    const k = [{ transform: `scale(${1 / s})` }, { transform: 'none' }];
    sound()?.animate(back ? k.reverse() : k, { duration: ms, easing: IOS, fill: back ? 'forwards' : 'none' });
  };
  const lock = (on: boolean) => {
    if (on) { html.dataset.vqv = ''; outside().forEach((e) => { e.inert = true; }); }
    else { delete html.dataset.vqv; outside().forEach((e) => { e.inert = false; }); }
  };

  // the moving part: the live demo, or the quick look's own dock when the piece is the dock
  const mover = () => (cur && ctx.demoOf(cur) ? slot : qdock);
  // the panel opens out of the card's rect (a clip, so nothing inside stretches) while the demo flies from the card
  // to its place in the frame. the frame stays put and only the demo travels
  const hole = (cr: Box, pr: Box, round: string) =>
    `inset(${cr.top - pr.top}px ${pr.left + pr.width - cr.left - cr.width}px ${pr.top + pr.height - cr.top - cr.height}px ${cr.left - pr.left}px round ${round})`;
  const bg = qv.querySelector<HTMLElement>('.vqv-bg')!;
  const screen = (): Box => ({ left: 0, top: 0, width: innerWidth, height: innerHeight });
  const flyEnd = () => { delete qv.dataset.fly; };
  // a phone's card is as tall as what's in it, pinned to the bottom. when that changes its top edge glides there,
  // with the contents held to the bottom so nothing under the demo moves
  let glided = 0;
  const glides = () => !wide.matches && !reduced.matches;
  const glide = (h0: number) => {
    const h1 = panel.offsetHeight;
    if (Math.abs(h1 - h0) < 2) return;
    qv.dataset.glide = '';
    const a = panel.animate([{ height: `${h0}px` }, { height: `${h1}px` }], { duration: 420, easing: IOS });
    const n = ++glided;
    void done(a, 520).then(() => { if (n === glided) delete qv.dataset.glide; });
  };
  // the white layer's clip travels card → panel and the demo flies on top of it, unclipped, so a card anywhere
  // on the wall works
  async function grow(art: HTMLElement, cr: Box) {
    const pr = box(panel), m = mover(), mr = box(m);
    const r = getComputedStyle(panel).borderRadius;
    const rad = getComputedStyle(art).borderRadius || '20px';
    qv.dataset.fly = '';
    chromeIn();
    keepSize(cr.width / mr.width, false, 560);
    const a = bg.animate([{ clipPath: hole(cr, screen(), rad) }, { clipPath: hole(pr, screen(), r) }], { duration: 560, easing: IOS, fill: 'forwards' });
    m.animate([{ transform: flip(cr, mr) }, { transform: 'none' }], { duration: 560, easing: IOS });
    body.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: 180, easing: EASE, fill: 'backwards' });
    scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: 'ease-out' });
    await done(a, 700);
    flyEnd();
    a.cancel();
  }
  function shrink(cr: Box) {
    const pr = box(panel), m = mover(), mr = box(m);
    const r = getComputedStyle(panel).borderRadius;
    const rad = getComputedStyle(ctx.artOf(cur!)).borderRadius || '20px';
    qv.dataset.fly = '';
    chromeOut();
    keepSize(cr.width / mr.width, true, 440);
    const a = bg.animate([{ clipPath: hole(pr, screen(), r) }, { clipPath: hole(cr, screen(), rad) }], { duration: 440, easing: IOS, fill: 'forwards' });
    m.animate([{ transform: 'none' }, { transform: flip(cr, mr) }], { duration: 440, easing: IOS, fill: 'forwards' });
    body.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, easing: 'ease-out', fill: 'forwards' });
    return a;
  }

  async function open(slug: string, from: HTMLElement | null, o: { push?: boolean; land?: boolean } = {}) {
    if (busy || !byslug.has(slug)) return;
    if (cur === slug) return;
    if (cur) return swap(slug);
    busy = true; wantClose = false;
    try {
      cur = slug; snap = 'peek';
      opener = from;
      const p = byslug.get(slug)!;
      const art = ctx.artOf(slug);
      const cr = box(art);
      fill(p);
      qv.dataset.kind = 'float';
      qv.dataset.snap = snap;
      $('.vqv-more').setAttribute('aria-expanded', 'false');
      if (!reduced.matches && !o.land) qv.dataset.fly = ''; // before it shows, so nothing flashes
      qv.hidden = false;
      panel.scrollTop = 0; body.scrollTop = 0;
      take(slug);
      lock(true);
      if (o.push !== false) { history.pushState({ ...(history.state ?? {}), qv: slug }, '', urlFor(slug)); pushed = true; }
      titleFor(slug);
      panel.focus({ preventScroll: true });
      if (reduced.matches) { qv.dataset.on = ''; return; }
      // from a link there's no tapped card to grow out of: the card is simply there, faded in
      if (o.land) { qv.dataset.on = ''; qv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: EASE }); return; }
      void panel.offsetHeight;
      qv.dataset.on = '';
      await grow(art, cr);
    } finally { settle(); }
  }

  // shut without waiting for history (after the back button)
  async function shut(o: { instant?: boolean } = {}) {
    if (!cur) return;
    const slug = cur;
    busy = true;
    if (reading) { reading = false; readPushed = false; delete qv.dataset.read; qv.setAttribute('aria-labelledby', 'vqv-t'); delete panel.dataset.scrolled; delete panel.dataset.pastHead; panel.scrollTop = 0; }
    try {
      if (!o.instant && !reduced.matches) {
        const art = ctx.artOf(slug);
        let a: Animation | undefined;
        const cr = box(art);
        // the card it grew from takes it back when it's on screen; a swipe down, or a card scrolled away, drops it instead
        const seen = cr.width > 0 && cr.top + cr.height > 0 && cr.top < innerHeight;
        html.dataset.vqvEnd = ''; // the reading dock comes back as the card starts to go
        if (seen && !panel.style.transform) a = shrink(cr);
        else if (wide.matches) {
          a = panel.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(16px) scale(.97)' }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
        } else {
          a = panel.animate([{ transform: getComputedStyle(panel).transform }, { transform: 'translateY(calc(100% + 24px))' }], { duration: 380, easing: IOS, fill: 'forwards' });
        }
        scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease-out', fill: 'forwards' });
        await done(a, 560);
      }
      give(slug);
      if (new URLSearchParams(location.search).has('piece')) history.replaceState(history.state, '', urlFor(null));
      titleFor(null);
      qv.hidden = true;
      delete qv.dataset.on;
      qv.getAnimations({ subtree: true }).forEach((x) => x.cancel());
      flyEnd();
      panel.style.transform = ''; scrim.style.opacity = '';
      lock(false);
      delete html.dataset.vqvEnd;
      cur = null;
      // focus goes back to the card you ended on, which may not be the one you opened
      if (!o.instant) (ctx.artOf(slug).closest('.vlt-card')?.querySelector<HTMLElement>('a') ?? opener)?.focus({ preventScroll: true });
    } finally { busy = false; }
  }
  const settle = () => { busy = false; if (wantClose) { wantClose = false; close(); } };
  function close() {
    if (!cur || theatreOpen()) return;
    if (busy) { wantClose = true; return; }
    if (pushed) { pushed = false; history.back(); return; } // popstate does the rest
    void shut();
  }
  // back closes it; forward onto a piece opens it again
  addEventListener('popstate', (e) => {
    const st = e.state as { qv?: string; read?: boolean } | null;
    const want = st?.qv;
    if (cur && want === cur) {
      if (st?.read && !reading) { readPushed = true; void read(true, { push: false }); }
      else if (!st?.read && reading) { readPushed = false; void read(false, { push: false }); }
      return;
    }
    if (cur && !want) { pushed = false; void shut(); }
    else if (!cur && want && byslug.has(want)) {
      pushed = true;
      void open(want, null, { push: false }).then(() => { if (st?.read) { readPushed = true; void read(true, { push: false, instant: true }); } });
    }
  });

  // ---- the write-up as a page: the card grows to the whole screen and becomes it. a clip opens from the card's rect
  // (so nothing inside stretches) while the demo flies from its place in the card to the stage beside the words (above
  // them on a phone) and the words rise in behind. it has its own url, /vault/<slug>/, one history entry above the
  // card, so back, escape or the corner button fold it into the card again
  let reading = false;
  let readPushed = false;
  const hasDoc = (slug: string | null) => !!slug && !!qv.querySelector(`.vqv-doc[data-doc="${slug}"]`);
  const whole = 'inset(0px 0px 0px 0px round 0px)';
  const syncScroll = () => {
    if (!reading) { delete panel.dataset.scrolled; delete panel.dataset.pastHead; return; }
    panel.toggleAttribute('data-scrolled', panel.scrollTop > 20);
    panel.toggleAttribute('data-past-head', panel.scrollTop > 120);
  };
  panel.addEventListener('scroll', syncScroll, { passive: true });
  async function read(on: boolean, o: { push?: boolean; instant?: boolean } = {}) {
    if (busy || !cur || on === reading || (on && !hasDoc(cur))) return;
    busy = true;
    const slug = cur, m = mover();
    try {
      if (on) {
        const r0 = box(panel), m0 = box(m), rad = getComputedStyle(panel).borderRadius;
        reading = true;
        qv.dataset.read = '';
        qv.setAttribute('aria-labelledby', 'vqv-rt');
        panel.scrollTop = 0; body.scrollTop = 0;
        syncScroll();
        if (o.push !== false) { history.pushState({ ...(history.state ?? {}), qv: slug, read: true }, '', `/vault/${slug}/`); readPushed = true; }
        panel.focus({ preventScroll: true });
        const jumpHash = () => {
          const id = location.hash.slice(1);
          if (!id) return;
          const target = qv.querySelector<HTMLElement>(`.vqv-doc[data-doc="${slug}"] #${CSS.escape(id)}`);
          target?.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' });
        };
        if (o.instant || reduced.matches) { jumpHash(); return; }
        const r1 = box(panel), m1 = box(m);
        const a = panel.animate([{ clipPath: hole(r0, r1, rad) }, { clipPath: whole }], { duration: 600, easing: IOS });
        m.animate([{ transform: flip(m0, m1) }, { transform: 'none' }], { duration: 600, easing: IOS });
        $('.vqv-rhead').animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: 140, easing: EASE, fill: 'backwards' });
        body.animate([{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 200, easing: EASE, fill: 'backwards' });
        await done(a, 760);
        jumpHash();
        return;
      }
      if (panel.scrollTop > 0) {
        if (!o.instant && !reduced.matches) await done(body.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: 'ease-out', fill: 'forwards' }), 160);
        panel.scrollTop = 0;
      }
      const r1 = box(panel), m1 = box(m);
      delete qv.dataset.read;
      const r0 = box(panel), m0 = box(m), rad = getComputedStyle(panel).borderRadius;
      qv.dataset.read = '';
      if (!o.instant && !reduced.matches) {
        body.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: 'ease-out', fill: 'forwards' });
        $('.vqv-rbar').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, fill: 'forwards' });
        $('.vqv-rhead').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, fill: 'forwards' });
        const a = panel.animate([{ clipPath: whole }, { clipPath: hole(r0, r1, rad) }], { duration: 480, easing: IOS, fill: 'forwards' });
        m.animate([{ transform: 'none' }, { transform: flip(m0, m1) }], { duration: 480, easing: IOS, fill: 'forwards' });
        await done(a, 620);
      }
      reading = false;
      delete qv.dataset.read;
      qv.setAttribute('aria-labelledby', 'vqv-t');
      syncScroll();
      [panel, m, body, $('.vqv-rbar'), $('.vqv-rhead')].forEach((el) => el.getAnimations().forEach((x) => x.cancel()));
      panel.scrollTop = 0; body.scrollTop = 0;
      if (!reduced.matches && !o.instant) body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: EASE });
      panel.focus({ preventScroll: true });
      if (o.push !== false) {
        if (readPushed) { readPushed = false; history.back(); }
        else history.replaceState({ ...(history.state ?? {}), qv: slug, read: false }, '', `/vault/?piece=${slug}`);
      }
    } finally { settle(); }
  }

  // another piece in the same quick view: the text crossfades, the demos trade places
  async function swap(slug: string) {
    if (busy || !cur) return;
    busy = true;
    const old = cur;
    try {
      const h0 = panel.offsetHeight;
      const out = reduced.matches ? undefined : body.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' });
      const mo = reduced.matches ? undefined : slot.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' });
      await done(out ?? mo, 160);
      give(old);
      cur = slug;
      fill(byslug.get(slug)!);
      take(slug);
      panel.scrollTop = 0; body.scrollTop = 0;
      history.replaceState({ ...(history.state ?? {}), qv: slug }, '', urlFor(slug));
      titleFor(slug);
      out?.cancel(); mo?.cancel();
      if (glides()) glide(h0);
      if (!reduced.matches) {
        body.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: EASE });
        slot.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: EASE });
      }
    } finally { settle(); }
  }
  const step = (d: number) => {
    if (!cur || reading) return;
    const i = ctx.pieces.findIndex((p) => p.slug === cur);
    void swap(ctx.pieces[(i + d + ctx.pieces.length) % ctx.pieces.length].slug);
  };

  // "how it works" opens inside the card, which keeps its size and scrolls
  const setSnap = (s: 'peek' | 'full', from?: string) => {
    const h0 = panel.offsetHeight;
    snap = s; qv.dataset.snap = s;
    $('.vqv-more').setAttribute('aria-expanded', String(s === 'full'));
    if (glides() && !from) glide(h0);
    // a laptop scrolls the words beside the demo; a phone scrolls the whole card
    const sc = wide.matches ? body : panel;
    const behavior = reduced.matches ? 'instant' : 'smooth';
    if (s === 'peek') sc.scrollTo({ top: 0, behavior });
    else {
      if (!reduced.matches) $('.vqv-deep').animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: EASE });
      // bring the first lines of it into view, keeping the title in sight on a laptop
      sc.scrollTo({ top: wide.matches ? 0 : $('.vqv-more').offsetTop - 120, behavior });
    }
    if (from && !reduced.matches) panel.animate([{ transform: from }, { transform: 'none' }], { duration: 420, easing: IOS });
  };
  let drag: { y0: number; t0: number; dy: number; base: number; on: boolean; grab: boolean } | null = null;
  let dragged = 0; // a drag that ends on the demo isn't a tap on it
  const sheetish = () => !wide.matches;
  panel.addEventListener('touchstart', (e) => {
    if (!sheetish() || busy || reading || e.touches.length !== 1 || (e.target as Element).closest('button, a, .vlt-step')) return;
    const grab = !!(e.target as Element).closest('.vqv-grab, .vqv-media');
    if (!grab && panel.scrollTop > 0) return;
    const base = new DOMMatrix(getComputedStyle(panel).transform).m42;
    drag = { y0: e.touches[0].clientY, t0: performance.now(), dy: 0, base, on: false, grab };
  }, { passive: true });
  panel.addEventListener('touchmove', (e) => {
    if (!drag) return;
    const dy = e.touches[0].clientY - drag.y0;
    if (!drag.on) {
      // down closes; anything else is a scroll
      if (dy > 6) drag.on = true;
      else if (Math.abs(dy) > 6) { drag = null; return; } else return;
    }
    drag.dy = dy;
    const y = Math.max(0, drag.base + dy) + Math.min(0, drag.base + dy) * 0.8;
    panel.style.transition = 'none';
    panel.style.transform = `translateY(${y}px)`;
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  const dragEnd = () => {
    const d = drag; drag = null;
    if (!d || !d.on) return;
    dragged = performance.now();
    const v = d.dy / Math.max(1, performance.now() - d.t0);
    const from = panel.style.transform;
    panel.style.transform = ''; panel.style.transition = '';
    if (d.dy > 110 || v > 0.5) { panel.style.transform = from; close(); return; }
    else setSnap(snap, from);
  };
  panel.addEventListener('touchend', dragEnd);
  panel.addEventListener('touchcancel', dragEnd);

  // ---- wiring
  scrim.addEventListener('click', () => close());
  const full = (back: HTMLElement) => {
    const d = cur && ctx.demoOf(cur);
    const p = cur && byslug.get(cur);
    // fullscreen is for watching: a film opens with its sound on (inside the tap, so the browser allows it)
    if (p?.video) sound()?.dispatchEvent(new Event('vlt:listen')); // unmuted without restarting the film
    if (d && p) enterTheatre(d, { ar: p.r, tone: p.tone, label: p.title, from: $('[data-q="fs"]'), onClose: () => back.focus({ preventScroll: true }) });
  };
  qv.addEventListener('click', (e) => {
    const t = e.target as Element;
    // a tap on the demo, away from its own controls, opens it fullscreen too
    if (cur && !busy && !qv.dataset.fly && performance.now() - dragged > 300 && t.closest('.vqv-media[data-tapfull]')
      && !t.closest('button, a, input, select, [role="button"], .vlt-step, .vlt-seg')) { full($('[data-q="fs"]')); return; }
    const b = t.closest<HTMLElement>('[data-q]');
    if (!b || !cur) return;
    const a = b.dataset.q;
    if (a === 'x') close();
    else if (a === 'prev') step(-1);
    else if (a === 'next') step(1);
    else if (a === 'more') setSnap(snap === 'peek' ? 'full' : 'peek');
    else if (a === 'fs') full(b);
    else if (a === 'read') void read(true);
    else if (a === 'unread') void read(false);
  });
  addEventListener('keydown', (e) => {
    if (!cur || theatreOpen()) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); if (reading) void read(false); else close(); }
    else if (reading) return;
    else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.metaKey && !e.altKey && !(e.target as Element).closest?.('.vlt-seg, .vlt-step')) {
      e.preventDefault();
      step(e.key === 'ArrowRight' ? 1 : -1);
    }
  }, true);

  return { open, read, isOpen: () => !!cur };
}
