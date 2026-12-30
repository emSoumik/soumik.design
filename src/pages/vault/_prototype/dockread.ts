// the dock's write-up draws on the live dock itself, the way the dock lab's columns and spec sheet takes did: notes hung
// either side with a hairline to the part they name (rows above and below on a phone), or, under sizes, dimension
// lines on the parts. every number is measured from the running dock. drawn only while the write-up is open
import { mobNotes, mobRect, mobRow, mobLi, notesFor, viewOf, MOB, type liveDock, type Note, type Rect, type Report } from '../../projects/_prototype-whyclub/dock';

type Dock = ReturnType<typeof liveDock>;
const SVG = 'http://www.w3.org/2000/svg';
// a laptop: which column each part's note sits in, and the point on the part its leader lands on (fractions of the part)
const PLACE: Record<string, { side: 'l' | 'r'; at: [number, number] }> = {
  pill: { side: 'r', at: [1, .5] },
  edge: { side: 'l', at: [0, .5] },
  cell: { side: 'l', at: [0, .5] },
  shell: { side: 'r', at: [1, .5] },
  header: { side: 'l', at: [0, .5] },
  tile: { side: 'l', at: [0, .5] },
  icon: { side: 'l', at: [0, .5] },
  panel: { side: 'r', at: [1, .36] },
  row: { side: 'r', at: [1, .5] },
};
// the dimensions drawn for each shape: a width above a part, or a height beside it. tier is how far out the line sits
type Dim = { part: string; axis: 'w' | 'h'; side?: 'l' | 'r'; tier: number };
const DIMS: Record<string, Dim[]> = {
  pill: [{ part: 'pill', axis: 'w', tier: 1 }, { part: 'pill', axis: 'h', side: 'r', tier: 1 }],
  bar: [{ part: 'cell', axis: 'w', tier: 1 }, { part: 'shell', axis: 'w', tier: 2 }, { part: 'shell', axis: 'h', side: 'r', tier: 1 }],
  panel: [{ part: 'panel', axis: 'w', tier: 1 }, { part: 'header', axis: 'h', side: 'r', tier: 1 }, { part: 'tile', axis: 'h', side: 'l', tier: 1 },
    { part: 'row', axis: 'h', side: 'r', tier: 1 }, { part: 'panel', axis: 'h', side: 'r', tier: 2 }],
};
const T = 14; // px between tiers
const TICK = 4;
// hairlines sit on the pixel grid, so a 1px rule is one pixel and not two half-grey ones
const px = (v: number) => Math.round(v) + .5;
/** a phone's row above the dock: the notes for the room above it and for the panel's top, in one row */
export const topRow = (notes: Note[], parts: Report['parts']) => [...mobRow(notes, parts, 'a'), ...mobRow(notes, parts, 't')];

export function dockOverlay(board: HTMLElement) {
  const ink = board.querySelector<SVGSVGElement>('.vqd-ink')!;
  const cols = { l: board.querySelector<HTMLElement>('.vqd-side.l')!, r: board.querySelector<HTMLElement>('.vqd-side.r')! };
  let d: Dock | null = null;
  let shown: Report | null = null;
  const wide = () => getComputedStyle(cols.l).display !== 'none';
  const on = () => !!board.closest('.vqv[data-read]') && !board.hidden;

  function draw(r: Report) {
    shown = r;
    ink.replaceChildren(); cols.l.replaceChildren(); cols.r.replaceChildren();
    board.dataset.pane = viewOf(r);
    if (!d || !r.shape || !on()) return;
    if (board.dataset.ink === 'sizes') drawDims(r);
    else if (wide()) drawCols(mobNotes(r), r);
    else drawRows(mobNotes(r), r);
  }
  let raf = 0;
  const redraw = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => { if (shown && board.dataset.moving !== 'true') draw(shown); });
  };
  new ResizeObserver(redraw).observe(board);

  const add = (tag: string, a: Record<string, string | number>, text?: string) => {
    const e = document.createElementNS(SVG, tag);
    for (const k in a) e.setAttribute(k, String(a[k]));
    if (text) e.textContent = text;
    ink.append(e);
  };
  function lead(path: string, x: number, y: number) {
    add('path', { class: 'halo', d: path });
    add('path', { class: 'ln', d: path });
    add('circle', { cx: x, cy: y, r: 2.25 });
  }

  // a laptop: each note sits level with the point it names, stacked so none overlap and kept inside the board, with a
  // hairline from the note's first line to that point: straight across, or with one step where the stack pushed it
  function drawCols(notes: Note[], r: Report) {
    const B = board.getBoundingClientRect();
    const LH = 20;
    (['l', 'r'] as const).forEach((side) => {
      const col = cols[side];
      const cr = col.getBoundingClientRect();
      const items = notes.filter((nt) => PLACE[nt.part]?.side === side).map((nt) => {
        // on a panel of plain rows the panel's own note lands lower, clear of the first row's
        const [fx, fy] = nt.part === 'panel' && !r.parts.tile ? [1, .72] : PLACE[nt.part].at;
        const rect = (nt.part === 'edge' ? r.parts.pill : r.parts[nt.part]) as Rect;
        const pt = d!.at(rect, fx, fy, board);
        const el = document.createElement('div');
        el.className = 'note';
        el.innerHTML = `<span><b>${nt.title}</b>${nt.size ? `<em>${nt.size}</em>` : ''}</span><span>${nt.text}</span>`;
        col.append(el);
        return { el, pt, h: el.offsetHeight };
      }).sort((a, b) => a.pt.y - b.pt.y);
      const GAP = 16;
      let floor = 0;
      const tops = items.map((it) => { const t = Math.round(Math.max(it.pt.y - LH / 2 - (cr.top - B.top), floor)); floor = t + it.h + GAP; return t; });
      // ran past the bottom of the board: push the stack back up, from the last note
      const BOTTOM_PAD = 12;
      let over = floor - GAP - (cr.height - BOTTOM_PAD);
      for (let i = items.length - 1; i >= 0 && over > 0; i--) {
        const room = tops[i] - (i ? tops[i - 1] + items[i - 1].h + GAP : 0);
        const take = Math.min(over, room);
        tops[i] -= take; over -= take;
        for (let j = i - 1; j >= 0 && tops[j] + items[j].h + GAP > tops[j + 1]; j--) tops[j] = tops[j + 1] - items[j].h - GAP;
      }
      // write every top first, then read: one layout for all the notes, not one each
      items.forEach((it, i) => { it.el.style.top = `${tops[i]}px`; });
      const rects = items.map((it) => it.el.getBoundingClientRect());
      items.forEach((it, i) => {
        const nr = rects[i];
        const sx = Math.round((side === 'l' ? nr.right + 12 : nr.left - 12) - B.left);
        const sy = px(nr.top - B.top + LH / 2);
        const { x, y } = it.pt;
        const ty = px(y);
        const mx = px(sx + (x - sx) / 3);
        lead(Math.abs(ty - sy) < 1.5 ? `M${sx} ${sy} H${x}` : `M${sx} ${sy} H${mx} V${ty} H${x}`, x, Math.abs(ty - sy) < 1.5 ? sy : ty);
      });
    });
  }

  // a phone: the measured notes replace the build's in the rows above and below the dock (same words, so the rows keep
  // their height). a leader leaves each note towards the dock, turns in the gap if it has to, and lands on its part; a
  // part whose leader would cross the dock's words is reached from outside the dock instead
  function drawRows(notes: Note[], r: Report) {
    const B = board.getBoundingClientRect();
    (['t', 'a', 'b'] as const).forEach((row) => {
      const ol = board.querySelector<HTMLElement>(`.vqd-mrow.${row} .mk[data-for='${viewOf(r)}']`);
      if (!ol) return;
      const items = mobRow(notes, r.parts, row);
      ol.innerHTML = mobLi(items);
      const rects = [...ol.children].map((c) => c.getBoundingClientRect());
      items.forEach((nt, i) => {
        const m = MOB[nt.part];
        const rect = mobRect(nt, r.parts)!;
        const end = d!.at(rect, m.at[0], m.at[1], board);
        // the dock's outline on the side the note is on
        const outer = (row === 'a' ? r.parts.shell ?? r.parts.pill : r.parts.panel ?? r.parts.shell ?? r.parts.pill) ?? rect;
        const nr = rects[i];
        let x = px(end.x);
        if (m.around) x = px(d!.at(outer, m.around === 'l' ? 0 : 1, 0, board).x + (m.around === 'l' ? -8 : 8));
        const lo = nr.left - B.left + 4, hi = nr.right - B.left - 4;
        const sx = px(Math.min(hi, Math.max(lo, x)));
        const down = row !== 'b';
        const sy = Math.round(down ? nr.bottom - B.top + 6 : nr.top - B.top - 6);
        // where a leader turns: part of the way to the dock's edge, staggered so two never share a run
        const edge = d!.at(outer, 0, down ? 0 : 1, board).y;
        const gy = px(sy + (edge - sy) * (i + 1) / (items.length + 2));
        let path = `M${sx} ${sy}`;
        if (sx !== x) path += ` V${gy} H${x}`;
        path += m.around ? ` V${px(end.y)} H${end.x}` : ` V${end.y}`;
        lead(path, m.around ? end.x : x, end.y);
      });
    });
  }

  // sizes: dimension lines on the parts, like a drawing. widths above, heights beside, the number breaking the line
  function drawDims(r: Report) {
    const box = (p: Rect) => { const a = d!.at(p, 0, 0, board), b = d!.at(p, 1, 1, board); return { l: a.x, t: a.y, r: b.x, b: b.y }; };
    const sh = r.parts.shell ? box(r.parts.shell) : null;
    for (const dm of DIMS[r.shape!] ?? []) {
      const p = r.parts[dm.part];
      if (!p) continue;
      const b = box(p);
      if (dm.axis === 'w') {
        const top = Math.min(b.t, sh?.t ?? b.t);
        const y = px(top - T * dm.tier);
        add('path', { class: 'ext', d: `M${px(b.l)} ${b.t - 2} V${y - 3} M${px(b.r)} ${b.t - 2} V${y - 3}` });
        add('path', { class: 'dl', d: `M${b.l} ${y} H${b.r} M${px(b.l)} ${y - TICK} v${TICK * 2} M${px(b.r)} ${y - TICK} v${TICK * 2}` });
        add('text', { x: (b.l + b.r) / 2, y: y - 5, 'text-anchor': 'middle' }, String(Math.round(p.w)));
      } else {
        const right = dm.side === 'r';
        const edge = right ? Math.max(b.r, sh?.r ?? b.r) : Math.min(b.l, sh?.l ?? b.l);
        const x = px(edge + (right ? T : -T) * dm.tier);
        add('path', { class: 'ext', d: `M${right ? b.r + 2 : b.l - 2} ${px(b.t)} H${x + (right ? 3 : -3)} M${right ? b.r + 2 : b.l - 2} ${px(b.b)} H${x + (right ? 3 : -3)}` });
        add('path', { class: 'dl', d: `M${x} ${b.t} V${b.b} M${x - TICK} ${px(b.t)} h${TICK * 2} M${x - TICK} ${px(b.b)} h${TICK * 2}` });
        const my = (b.t + b.b) / 2;
        add('text', { x, y: my + 4, 'text-anchor': 'middle', transform: `rotate(-90 ${x} ${my})` }, String(Math.round(p.h)));
      }
    }
  }

  return { attach: (x: Dock) => { d = x; }, draw, redraw };
}
