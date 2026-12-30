// the headline's last line, "see all of it.", set in one font after another: the space key presses itself, the letters
// roll out and come back in the next face, and a line under the headline names it. slow on purpose (long enough to
// read each one), only while it's on screen; pressing the key does it at once. reduced motion: only on a press
import { FORMATS } from './data';

// s evens out how big each face looks; the first is the page's own, so the resting headline needs no other font.
// the "fp " families are a few KB each, only this line's letters (FontPreview.astro), so a turn never waits for the demo's
const FACES = [
  { name: 'Allo', ext: 'woff2', family: '', style: 'normal', weight: '600', s: 1 },
  { name: 'Caprasimo', ext: 'dfont', family: 'fp Caprasimo', style: 'normal', weight: '400', s: .94 },
  { name: 'Instrument Serif', ext: 'ttc', family: 'fp Instrument Serif', style: 'italic', weight: '400', s: 1.16 },
  { name: 'Space Mono', ext: 'otc', family: 'fp Space Mono', style: 'normal', weight: '700', s: .84 },
  { name: 'Fraunces', ext: 'ttf', family: 'fp Fraunces', style: 'normal', weight: '600', s: 1 },
  { name: 'Bricolage Grotesque', ext: 'woff', family: 'fp Bricolage Grotesque', style: 'normal', weight: '800', s: .98 },
];
const FIRST = 2200, HOLD = 3400, AFTER_PRESS = 7000;

export function headline(root: HTMLElement) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  root.querySelectorAll<HTMLElement>('.fxd-hero, .fxp-hero').forEach((hero) => {
    const line = hero.querySelector<HTMLElement>('[data-type]'), key = hero.querySelector<HTMLElement>('[data-space]');
    const tag = hero.querySelector<HTMLElement>('[data-tag]');
    if (!line || !key || !tag) return;
    const text = line.textContent!.trim();

    // one span a letter, kept in words so a line never breaks inside one
    const sr = document.createElement('span'), run = document.createElement('span');
    sr.className = 'sr'; sr.textContent = text;
    run.className = 'fx-run'; run.setAttribute('aria-hidden', 'true');
    const letters: HTMLElement[] = [];
    text.split(' ').forEach((word, i) => {
      if (i) run.append(' ');
      const w = document.createElement('span'); w.className = 'fx-word';
      for (const c of word) { const l = document.createElement('i'); l.textContent = c; w.append(l); letters.push(l); }
      run.append(w);
    });
    line.replaceChildren(sr, run);

    const chip = tag.querySelector<HTMLElement>('[data-chip]')!, name = tag.querySelector<HTMLElement>('[data-name]')!;
    let at = 0, busy = false, seen = false, timer = 0;

    const set = (i: number) => {
      const f = FACES[i], c = FORMATS.find((x) => x.ext === f.ext)!;
      Object.assign(run.style, { fontFamily: f.family ? `"${f.family}"` : '', fontStyle: f.style, fontWeight: f.weight, fontSize: `${f.s}em` });
      chip.textContent = '.' + f.ext; chip.style.background = c.c; chip.style.color = c.t; name.textContent = f.name;
    };
    const roll = (frames: Keyframe[], duration: number, easing: string, step: number) =>
      Promise.all(letters.map((l, i) => l.animate(frames, { duration, easing, delay: i * step, fill: 'both' }).finished));

    async function next() {
      if (busy) return;
      busy = true;
      const i = (at + 1) % FACES.length, f = FACES[i];
      // the face has to be here before the letters come back, or they'd flash in the fallback first
      if (f.family) await document.fonts.load(`${f.style} ${f.weight} 40px "${f.family}"`, text).catch(() => {});
      if (still.matches) set(i);
      else {
        await roll([{ translate: '0 0', opacity: 1 }, { translate: '0 -70%', opacity: 0 }], 340, 'cubic-bezier(.55, 0, .85, .3)', 24);
        set(i);
        await roll([{ translate: '0 70%', opacity: 0 }, { translate: '0 0', opacity: 1 }], 700, 'cubic-bezier(.16, 1, .3, 1)', 34);
      }
      at = i; busy = false;
    }

    const wait = (ms: number) => {
      clearTimeout(timer);
      if (!seen || document.hidden || still.matches) return;
      timer = window.setTimeout(async () => {
        key!.classList.add('down');
        window.setTimeout(() => key!.classList.remove('down'), 220);
        await next();
        wait(HOLD);
      }, ms);
    };
    key.addEventListener('click', async () => { clearTimeout(timer); await next(); wait(AFTER_PRESS); });

    // start once the page has finished arriving, and only run while the headline is on screen
    const arrived = (window as Window & { __pt?: Promise<unknown> }).__pt ?? Promise.resolve();
    arrived.then(() => new IntersectionObserver(([e]) => { seen = e.isIntersecting; wait(FIRST); }, { threshold: .9 }).observe(line));
    document.addEventListener('visibilitychange', () => wait(FIRST));
    set(0);
  });
}
