// it answers itself, one marked part at a time, then waits for you
import { onView } from './view';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function cut(root: HTMLElement) {
  const marks = [...root.querySelectorAll<HTMLElement>('[data-mark]')], says = [...root.querySelectorAll<HTMLElement>('[data-answer]')]; let next = 0, seen = false;
  const pick = (i: number) => { marks.forEach((m) => m.setAttribute('aria-pressed', String(+m.dataset.mark! === i))); says.forEach((s, k) => s.classList.toggle('on', k === i)); };
  // the marks are a line of text tall, so a tap that lands just off one still counts for the nearest
  const near = (e: MouseEvent) => { let hit: HTMLElement | null = null, best = 18; for (const m of marks) for (const r of m.getClientRects()) { const d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)); if (d < best) { best = d; hit = m; } } return hit; };
  root.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-mark]') ?? near(e); if (b) { seen = true; clearTimeout(next); pick(+b.dataset.mark!); } });
  root.addEventListener('keydown', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-mark]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); b.click(); } });
  onView(root, (on) => { clearTimeout(next); if (!on || seen || reduced) return; const play = (i: number) => { pick(i); if (i < 2) next = window.setTimeout(() => play(i + 1), 4200); else seen = true; }; next = window.setTimeout(() => play(1), 4600); }, .6);
}
