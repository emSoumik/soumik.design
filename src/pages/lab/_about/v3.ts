// PROTOTYPE (about lab), take 3 · letter: the quick read highlighter, the rail's scroll-spy, the focus tags, and the
// brief (a right margin note beside its paragraph on desktop, a footnote that unfolds otherwise)
import { mountPeeks } from '../../../components/about/peek';
import { mountTags } from '../../../components/about/tags';

const DESK = 1100;
const NOTE = 240; // the margin note's width (v3.css)
const OFF = 64; // from the column to the margin (v3.css)
const CLEAR = 32; // between the photo's foot and the note when they share the margin

const STAGGER = 70; // ms between phrases as the marker sweeps

const still = matchMedia('(prefers-reduced-motion: reduce)');

export function mountLetter() {
  const root = document.querySelector<HTMLElement>('.t3');
  if (!root) return;
  mountPeeks(root);
  const letter = root.querySelector<HTMLElement>('.t3-letter');
  if (letter) mountTags(root, letter);
  mode(root);
  rail(root);
  brief(root);
}

// the same text either way, so the reader's place never moves. the marker sweeps the phrases on screen in reading
// order and erases them in reverse; phrases off screen just switch, so nothing waits on text you can't see
function mode(root: HTMLElement) {
  const tog = root.querySelector<HTMLButtonElement>('[data-quick]');
  const phrases = [...root.querySelectorAll<HTMLElement>('.sk')];
  if (!tog) return;
  tog.addEventListener('click', () => {
    const on = tog.getAttribute('aria-pressed') !== 'true';
    const seen = phrases.filter((p) => {
      const r = p.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight;
    });
    for (const p of phrases) p.style.removeProperty('--d');
    if (!still.matches) {
      const order = on ? seen : [...seen].reverse();
      order.forEach((p, i) => p.style.setProperty('--d', `${i * STAGGER}ms`));
    }
    root.dataset.mode = on ? 'quick' : 'whole';
    tog.setAttribute('aria-pressed', String(on));
  });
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
  // a section is current once its top crosses a line just under the top third; the short last one lights when the
  // page bottoms out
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
      const t = document.getElementById(a.hash.slice(1));
      if (!t) return;
      e.preventDefault();
      t.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
      history.replaceState(null, '', a.hash);
      set(a.dataset.spyLink!);
    });
  }
}

function brief(root: HTMLElement) {
  const note = root.querySelector<HTMLElement>('.t3-brief');
  const fn = root.querySelector<HTMLButtonElement>('[data-fn]');
  const col = root.querySelector<HTMLElement>('.t3-col');
  const photo = root.querySelector<HTMLElement>('.t3-photo');
  if (!note || !fn || !col) return;
  const para = note.previousElementSibling as HTMLElement | null;

  const fold = (open: boolean) => {
    if (open) note.dataset.open = ''; else delete note.dataset.open;
    fn.setAttribute('aria-expanded', String(open));
  };
  fn.addEventListener('click', () => fold(!('open' in note.dataset)));
  note.addEventListener('click', () => {
    if (root.dataset.brief === 'fn' && 'open' in note.dataset) { fold(false); fn.focus(); }
  });

  // side when the right margin fits the note. the brief rides beside its paragraph to the end of its section. on a
  // tall enough screen the photo stays pinned until the building section, the brief riding under it; otherwise the
  // photo's track ends just above the brief. measured, so a late font can't misplace them
  const pin = photo?.parentElement;
  const sec = note.closest('section');
  const lay = () => {
    let side = false;
    root.style.removeProperty('--bs');
    if (innerWidth >= DESK && para && sec) {
      const c = col.getBoundingClientRect();
      if (root.getBoundingClientRect().right - c.right - OFF >= NOTE) {
        side = true;
        const s = sec.getBoundingClientRect();
        let top = para.getBoundingClientRect().top;
        if (photo && pin) {
          const css = getComputedStyle(root);
          const p0 = c.top + (parseFloat(css.getPropertyValue('--cap')) || 0);
          const stick = parseFloat(css.getPropertyValue('--pin')) || 104;
          const ph = photo.getBoundingClientRect().height;
          const bh = (note.firstElementChild as HTMLElement).getBoundingClientRect().height;
          top = Math.max(top, p0 + ph + CLEAR);
          const under = stick + ph + CLEAR;
          // both leave together as the section ends: the photo's foot stays CLEAR above the brief
          if (under + bh + 24 <= innerHeight) {
            root.style.setProperty('--ph', `${Math.round(s.bottom - bh - CLEAR - p0)}px`);
            root.style.setProperty('--bs', `${Math.round(under)}px`);
          } else {
            root.style.setProperty('--ph', `${Math.round(top - CLEAR - p0)}px`);
          }
        }
        root.style.setProperty('--bt', `${Math.round(top - s.top)}px`);
      }
    }
    const was = root.dataset.brief;
    root.dataset.brief = side ? 'side' : 'fn';
    if (side && was !== 'side') fold(false);
  };
  lay();
  document.fonts?.ready.then(lay);
  new ResizeObserver(lay).observe(col);
  addEventListener('resize', lay, { passive: true });
}
