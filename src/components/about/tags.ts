// PROTOTYPE (about lab): focus tags. wraps each FOCUS_PROOF phrase found inside `scope` in <mark class="fp"> once (only
// inside a single text node, so links and tags stay whole), then a tag press sets data-focus on `root` and brings
// the first lit phrase on screen into view if none is visible. call again after new text appears (it skips marked text)
import { FOCUS_PROOF } from './copy';

const still = matchMedia('(prefers-reduced-motion: reduce)');

function wrap(scope: HTMLElement) {
  const walk = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest('mark.fp, button, script, style') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const nodes: Text[] = [];
  for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) nodes.push(n);
  const pairs: [string, string][] = [];
  for (const [key, phrases] of Object.entries(FOCUS_PROOF)) for (const ph of phrases) pairs.push([key, ph]);
  for (const start of nodes) {
    let cur: Text | null = start;
    for (const [key, ph] of pairs) {
      if (!cur) break;
      const i = cur.data.indexOf(ph);
      if (i < 0) continue;
      const mid = cur.splitText(i);
      const after = mid.splitText(ph.length);
      const m = document.createElement('mark');
      m.className = 'fp';
      m.dataset.fp = key;
      mid.replaceWith(m);
      m.append(mid);
      cur = after;
    }
  }
}

export function mountTags(root: HTMLElement, scope: HTMLElement = root, opts: { offset?: number } = {}) {
  wrap(scope);
  const tags = [...root.querySelectorAll<HTMLButtonElement>('[data-tag]')];
  const visible = (el: Element) => (el as HTMLElement).offsetParent !== null;
  tags.forEach((t) => t.addEventListener('click', () => {
    const key = t.dataset.tag!;
    const on = root.dataset.focus !== key;
    tags.forEach((b) => b.setAttribute('aria-pressed', String(on && b.dataset.tag === key)));
    if (on) root.dataset.focus = key; else delete root.dataset.focus;
    if (!on) return;
    const marks = [...scope.querySelectorAll<HTMLElement>(`mark.fp[data-fp="${key}"]`)].filter(visible);
    const inView = marks.some((m) => { const r = m.getBoundingClientRect(); return r.top > (opts.offset ?? 80) && r.bottom < innerHeight - 110; });
    if (marks[0] && !inView) {
      const y = marks[0].getBoundingClientRect().top + scrollY - innerHeight * .35;
      scrollTo({ top: y, behavior: still.matches ? 'instant' : 'smooth' });
    }
  }));
  return { rewrap: () => wrap(scope) };
}
