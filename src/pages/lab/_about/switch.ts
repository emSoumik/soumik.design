// PROTOTYPE (about lab): the take switcher, in the dev dock. ‹ 2 · Stretch › and the ← → keys (not while typing or
// while a control that uses arrows has focus). each take is its own page, so switching is a real navigation
import { devDock } from '../../../../js/dev/devdock.js';
import { TAKES } from './takes';

const PILL = 'height:28px;min-width:28px;padding:0 10px;border:0;border-radius:8px;background:rgba(12,12,16,.88);color:#eee;font:12px/1 ui-monospace,monospace;cursor:pointer';

export function mountSwitch() {
  const here = document.querySelector<HTMLElement>('[data-take]')?.dataset.take || '1';
  try { localStorage.setItem('about-lab-v', here); } catch {}
  const i = TAKES.findIndex((t) => t.n === here);
  const go = (d: number) => {
    const t = TAKES[(i + d + TAKES.length) % TAKES.length];
    location.href = `/lab/about/${t.n}/${location.search}`;
  };
  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;gap:4px;align-items:center';
  const btn = (txt: string, label: string, fn: () => void) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: txt });
    b.setAttribute('aria-label', label);
    b.style.cssText = PILL;
    b.addEventListener('click', fn);
    return b;
  };
  const name = document.createElement('span');
  name.textContent = `${TAKES[i].n} · ${TAKES[i].name}`;
  name.style.cssText = PILL.replace('cursor:pointer', '') + ';display:inline-flex;align-items:center';
  bar.append(btn('‹', 'previous take', () => go(-1)), name, btn('›', 'next take', () => go(1)));
  devDock(bar, 'about');
  addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
    const t = e.target as HTMLElement | null;
    if (t && t !== document.body && t.closest('input, textarea, select, [contenteditable], [role=slider], [role=tablist], [role=tab], [data-keys]')) return;
    go(e.key === 'ArrowLeft' ? -1 : 1);
  });
}
