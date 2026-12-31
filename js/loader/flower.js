// flower: the i's sunflower alone in the middle, a pale pattern first, and each landed byte colours a stitch,
// from the ground up. then it glides to its place in the name, and the letters settle in around it, nearest first
window.__boot.take({ mount({ svg, B }) {
  const { clamp, reduced: R, el, put } = B, ease = k => k * k * (3 - 2 * k), CX = 2188, CY = -350;
  const letters = B.glyphs.map((g, i) => ({ e: el('path', svg, { d: g.d, fill: 'currentColor', opacity: 0 }), side: i === 4 ? 1 : -1, wait: i === 4 ? 0 : 3 - i }));
  const f = el('g', svg, { 'stroke-width': 0 });
  // the order it's stitched in: up the stem, the leaves as it passes them, then the head round and out from its middle
  const rank = c => { const col = Math.round((c.x - 2157) / 62), row = Math.round((-40.3 - c.y) / 62); return !col && row < 7 ? row : row < 4 ? row + 1.2 + Math.abs(col) * .3 : 10 + Math.hypot(col, row - 9) * 4 + (Math.atan2(col, row - 9) / Math.PI + 1) * .9; };
  const cells = B.cells.map(c => ({ ...c, r: rank(c) })).sort((a, b) => a.r - b.r).map(c => {
    const a = { x: c.x, y: c.y, width: 62.8, height: 62.8 };
    return { bg: el('rect', f, { ...a, fill: '#f1f1f1' }), a, c };
  });
  for (const k of cells) k.e = el('rect', f, { ...k.a, fill: k.c.fill, stroke: k.c.fill, opacity: 0 });
  const N = cells.length;
  let box, Z = 1, dx = 0, dy = 0, last = 0, air = 0, c = -1, set = false;
  // c: a clock that starts when the flower is whole. hold still, glide, the letters once it's nearly home, then the page
  const HOLD = R ? 0 : 160, GLIDE = 820, NAME = R ? 0 : HOLD + 540, PAGE = R ? 200 : HOLD + 700;
  const glide = k => 1 - (1 - k ** 2.2) ** 4.5;                      // slow off, most of the way by the middle, and a real stop
  return {
    resize(b) { box = b;                                           // big, in the middle of the screen
      Z = clamp(b.H * .34 / (781 * b.u), 1.5, 3.2); dx = (b.W / 2 - b.x) / b.u - 4 - CX; dy = (b.H * .47 - b.y) / b.u - 751 - CY; },
    open: () => c >= PAGE && [box.x + (CX + 4) * box.u, box.y + (751 - 567) * box.u],
    still: () => set,
    render(s) {
      const dt = clamp(s.t - last, 0, 64); last = s.t;
      if (c >= 0) c += dt * (s.fast ? 3 : 1); else if (s.v >= 1) c = 0;
      // nothing landing: the next stitch breathes, in and out by degrees, so it's never caught half way
      air += ((s.stalled > 600 ? 1 : 0) - air) * (1 - Math.exp(-dt / 260));
      const at = s.v * (N + 1.4), breath = R ? .35 * air : air * (.4 - .3 * Math.cos(s.t / 290));
      cells.forEach((k, i) => {
        const o = ease(clamp((at - i) / 1.4));
        put(k.e, 'opacity', +(o + (1 - o) * breath * clamp(at - i + 1)).toFixed(3)); put(k.bg, 'opacity', o >= 1 ? 0 : 1);
      });
      const q = c < 0 ? 0 : R ? 1 : glide(clamp((c - HOLD) / GLIDE)), k = 1 - q, fly = q > 0 && q < 1;
      put(f, 'transform', q === 1 ? null : `translate(${(CX + dx * k).toFixed(2)} ${(CY + dy * k).toFixed(2)}) scale(${(Z ** k).toFixed(4)}) translate(${-CX} ${-CY})`);   // its size falls evenly to the eye, so it never seems to lurch
      put(f, 'shape-rendering', fly ? 'geometricPrecision' : 'crispEdges'); put(f, 'stroke-width', fly ? 1.6 : 0);   // off the pixel grid the cells lap over each other, or white shows between
      set = q === 1;
      for (const l of letters) {
        const a = c < 0 ? 0 : clamp((c - NAME - l.wait * 35) / 480), o = 1 - (1 - a) ** 3;
        put(l.e, 'opacity', +ease(a).toFixed(3)); put(l.e, 'transform', a === 1 || R ? null : `translate(${(-l.side * 64 * (1 - o)).toFixed(1)} 0)`);
        if (a < 1) set = false;
      }
    },
  };
} });
