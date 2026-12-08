// PROTOTYPE (about lab) take 2 · Annotated: places the notes beside their pins and draws the leader lines, pairs a
// pin with its note on hover, focus or tap, the first-view entrance, the rail's scroll-spy, the focus tags, and the
// brief (a margin note on wide screens, a quote that unfolds under its paragraph otherwise)
import { mountPeeks } from '../../../components/about/peek';
import { mountTags } from '../../../components/about/tags';

const DESK = 1100;
const NOTE = 220; // the margin note's width (v2.css)
const OFF = 48; // from the story column to that margin (v2.css)
const APART = 56; // least distance between two notes on one side
const NEAR = 10; // where a leader stops short of its note

const still = matchMedia('(prefers-reduced-motion: reduce)');
const wide = matchMedia(`(min-width: ${DESK}px)`);
const NS = 'http://www.w3.org/2000/svg';

export function mountAnnotated() {
  const root = document.querySelector<HTMLElement>('.t2');
  if (!root) return;
  mountPeeks(root);
  const story = root.querySelector<HTMLElement>('.t2-story');
  if (story) mountTags(root, story, { offset: 80 });
  figure(root);
  rail(root);
  brief(root);
}

function go(id: string) {
  const sec = document.getElementById(id);
  if (!sec) return;
  sec.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
  history.replaceState(null, '', `#${id}`);
  sec.removeAttribute('data-tint');
  void sec.offsetWidth;
  sec.setAttribute('data-tint', '');
  setTimeout(() => sec.removeAttribute('data-tint'), 1400);
}

function figure(root: HTMLElement) {
  const fig = root.querySelector<HTMLElement>('[data-fig]');
  if (!fig) return;
  const pins = [...fig.querySelectorAll<HTMLElement>('[data-pin]')];
  const notes = [...fig.querySelectorAll<HTMLElement>('[data-note]')];
  const lines = [...fig.querySelectorAll<SVGPathElement>('[data-line]')];
  const svg = fig.querySelector<SVGSVGElement>('.t2-lines');

  // pairing: hover or focus is passing, a tap on a phone sticks
  let sticky = -1;
  let hover = -1;
  const paint = () => {
    const on = hover >= 0 ? hover : sticky;
    if (on >= 0) fig.dataset.hl = ''; else delete fig.dataset.hl;
    pins.forEach((p, i) => p.classList.toggle('is-hl', i === on));
    notes.forEach((n, i) => n.classList.toggle('is-hl', i === on));
    lines.forEach((l, i) => l.classList.toggle('is-hl', i === on));
  };
  const peer = (el: HTMLElement, i: number) => {
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hover = i; paint(); } });
    el.addEventListener('pointerleave', () => { hover = -1; paint(); });
    el.addEventListener('focusin', () => { hover = i; paint(); });
    el.addEventListener('focusout', () => { hover = -1; paint(); });
  };
  pins.forEach((p, i) => {
    peer(p, i);
    p.addEventListener('click', () => {
      if (wide.matches) { go(`t2-${notes[i].querySelector<HTMLAnchorElement>('a')!.dataset.to}`); return; }
      sticky = sticky === i ? -1 : i;
      paint();
      if (sticky === i) notes[i].scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'nearest' });
    });
  });
  notes.forEach((n, i) => {
    peer(n, i);
    const a = n.querySelector<HTMLAnchorElement>('a')!;
    a.addEventListener('click', (e) => {
      e.preventDefault();
      sticky = i;
      paint();
      go(`t2-${a.dataset.to}`);
    });
  });
  // a tap anywhere else lets go of a phone selection
  document.addEventListener('pointerdown', (e) => {
    if (sticky >= 0 && !(e.target as Element).closest('.t2-pin, .t2-note')) { sticky = -1; paint(); }
  });

  // desktop: each note level with its pin (nudged apart), a leader from the pin to the note's near edge
  const lay = () => {
    const on = wide.matches;
    pins.forEach((p) => p.setAttribute('tabindex', on ? '-1' : '0'));
    notes.forEach((n) => n.style.removeProperty('top'));
    if (!on || !svg) return;
    const box = fig.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    const centre = pins.map((p) => {
      const r = p.getBoundingClientRect();
      return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
    });
    for (const side of ['l', 'r']) {
      const mine = notes.map((n, i) => i).filter((i) => notes[i].dataset.side === side).sort((a, b) => centre[a].y - centre[b].y);
      let floor = -Infinity;
      for (const i of mine) {
        const top = Math.max(centre[i].y - 11, floor);
        notes[i].style.top = `${Math.round(top)}px`;
        floor = top + Math.max(APART, notes[i].offsetHeight + 12);
      }
    }
    notes.forEach((n, i) => {
      const ex = n.dataset.side === 'l' ? n.offsetLeft + n.offsetWidth + NEAR : n.offsetLeft - NEAR;
      const ey = n.offsetTop + 11;
      lines[i].setAttribute('d', `M${centre[i].x.toFixed(1)} ${centre[i].y.toFixed(1)}L${ex} ${ey}`);
    });
  };
  lay();
  document.fonts?.ready.then(lay);
  new ResizeObserver(lay).observe(fig);
  wide.addEventListener('change', lay);

  // first view: pins pop, lines draw, text rises (all in css, keyed off data-in)
  if (still.matches) { fig.dataset.in = ''; return; }
  root.dataset.js = '';
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    fig.dataset.in = '';
    io.disconnect();
  }, { threshold: 0.25 });
  io.observe(fig);
}

function rail(root: HTMLElement) {
  const links = [...root.querySelectorAll<HTMLAnchorElement>('[data-spy-link]')];
  const secs = [...root.querySelectorAll<HTMLElement>('[data-spy]')];
  if (!links.length || !secs.length) return;
  const set = (key: string) => {
    for (const a of links) {
      if (a.dataset.spyLink === key) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
  };
  const last = links[links.length - 1].dataset.spyLink!;
  const bottom = () => innerHeight + scrollY >= document.documentElement.scrollHeight - 8;
  // a section is current once its top crosses a line just under the top third; the short last one lights at the end
  const pick = () => {
    if (bottom()) return set(last);
    let key = secs[0].dataset.spy!;
    for (const s of secs) if (s.getBoundingClientRect().top < innerHeight * 0.4) key = s.dataset.spy!;
    set(key);
  };
  const io = new IntersectionObserver(pick, { rootMargin: '0px 0px -60% 0px' });
  secs.forEach((s) => io.observe(s));
  addEventListener('scroll', () => { if (bottom()) set(last); }, { passive: true });
  for (const a of links) {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      go(a.hash.slice(1));
      set(a.dataset.spyLink!);
    });
  }
}

function brief(root: HTMLElement) {
  const note = root.querySelector<HTMLElement>('.t2-brief');
  const btn = root.querySelector<HTMLButtonElement>('[data-ph]');
  const story = root.querySelector<HTMLElement>('.t2-story');
  if (!note || !btn || !story) return;
  const para = btn.closest('p');

  let pinned = false; // a press keeps the margin note lit; hover lights it for a moment
  let hovered = false;
  const side = () => root.dataset.brief === 'side';
  const sync = () => {
    if (side()) {
      const lit = pinned || hovered;
      if (lit) note.dataset.lit = ''; else delete note.dataset.lit;
      btn.setAttribute('aria-expanded', String(lit));
    } else {
      const open = 'open' in note.dataset;
      btn.setAttribute('aria-expanded', String(open));
    }
  };
  btn.addEventListener('click', () => {
    if (side()) pinned = !pinned;
    else if ('open' in note.dataset) delete note.dataset.open;
    else note.dataset.open = '';
    sync();
  });
  btn.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovered = true; sync(); } });
  btn.addEventListener('pointerleave', () => { hovered = false; sync(); });

  // side when the right margin fits the note: level with its paragraph. measured, so a late font can't misplace it
  const lay = () => {
    let on = false;
    if (innerWidth >= DESK && para) {
      const c = story.getBoundingClientRect();
      if (root.getBoundingClientRect().right - c.right - OFF >= NOTE) {
        on = true;
        root.style.setProperty('--bt', `${Math.round(para.getBoundingClientRect().top - c.top)}px`);
      }
    }
    const mode = on ? 'side' : 'fold';
    if (root.dataset.brief !== mode) { root.dataset.brief = mode; delete note.dataset.open; pinned = false; }
    sync();
  };
  lay();
  document.fonts?.ready.then(lay);
  new ResizeObserver(lay).observe(story);
  addEventListener('resize', lay, { passive: true });
}
