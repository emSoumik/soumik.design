// the home page's own wordmark as a drawing: "Sou" still outlines with their points showing, "mik" finished
// the outline's own points, on the curve and off it
function outline(d) {
  const on = [], off = []; let x = 0, y = 0, c = '', k = 0;
  const t = d.match(/[MQLHVZ]|-?\d*\.?\d+/g) || [], n = () => +t[k++];
  while (k < t.length) {
    if (/[A-Z]/.test(t[k])) c = t[k++];
    if (c === 'Z') continue;
    if (c === 'Q') { off.push([n(), n()]); x = n(); y = n(); } else if (c === 'H') x = n(); else if (c === 'V') y = n(); else { x = n(); y = n(); }
    on.push([x, y]);
  }
  return { on, off };
}
// the whole word, drawn-over "Sou" and finished "mik", kept to the top of the well so the photo never sits on it.
// without the home page's wordmark the picture stays
export function draft(host, w, tall) {
  const wm = document.querySelector('.mark .wm:not(.nt5-halo)'), ds = wm ? [...wm.querySelectorAll('.wm-l path')].map((p) => p.getAttribute('d')) : [];
  if (ds.length < 5) return;
  const s = Math.min((w - 46) / 2770, (tall * .56) / 734), x = (w - 2770 * s) / 2, b = 13 + 734 * s, f = (v) => v.toFixed(1), P1 = ([px, py]) => [x + px * s, b + py * s];
  const line = (y, a) => `<path d="M0 ${f(y)}H${w}" stroke="rgba(var(--line),${a})" stroke-width=".7" fill="none"/>`;
  const rects = [...wm.querySelectorAll('.wm-f rect')].map((r) => `<rect x="${r.getAttribute('x')}" y="${r.getAttribute('y')}" width="64" height="64" fill="${r.getAttribute('fill')}"/>`).join('');
  const kept = [], dots = [];
  ds.slice(0, 3).forEach((d) => {
    const o = outline(d);
    o.on.map(P1).forEach((p) => { if (!kept.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 9)) kept.push(p); });
    o.off.map(P1).forEach((p) => { if (!dots.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 12)) dots.push(p); });
  });
  const pick = P1(outline(ds[1]).on.reduce((a, p) => (p[1] < a[1] ? p : a))), arm = 19;
  const bx = x + 2033 * s - 3.5, by = b - 660 * s - 3.5, bw = 311 * s + 7, bh = 683 * s + 7;
  host.innerHTML = `<svg width="${w}" height="${tall}" viewBox="0 0 ${w} ${tall}" aria-hidden="true"><defs><linearGradient id="rl-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgb(var(--fill))" stop-opacity=".08"/><stop offset="1" stop-color="rgb(var(--fill))" stop-opacity=".36"/></linearGradient></defs>
${line(b - 730 * s, .26)}${line(b - 516 * s, .2)}${line(b, .4)}
<g transform="translate(${f(x)} ${f(b)}) scale(${s.toFixed(4)})"><g fill="url(#rl-fill)" stroke="var(--ol)" stroke-width="1">${ds.slice(0, 3).map((d) => `<path d="${d}" vector-effect="non-scaling-stroke"/>`).join('')}</g><g fill="var(--solid)">${ds.slice(3).map((d) => `<path d="${d}"/>`).join('')}<g shape-rendering="crispEdges">${rects}</g></g></g>
<g fill="var(--ol)">${dots.map(([px, py]) => `<circle cx="${f(px)}" cy="${f(py)}" r="1"/>`).join('')}</g>
<g fill="var(--pt)" stroke="var(--ol)" stroke-width=".9">${kept.map(([px, py]) => `<rect x="${f(px - 1.7)}" y="${f(py - 1.7)}" width="3.4" height="3.4" rx=".5"/>`).join('')}
<path d="M${f(pick[0] - arm)} ${f(pick[1])}h${arm * 2}" fill="none"/><circle cx="${f(pick[0] - arm)}" cy="${f(pick[1])}" r="2.2"/><circle cx="${f(pick[0] + arm)}" cy="${f(pick[1])}" r="2.2"/></g>
<path transform="translate(${f(pick[0] + 1)} ${f(pick[1] + 1.5)}) scale(.62)" d="M0 0l0 22 5.6-5.2 3.6 8.4 4.2-1.8-3.6-8.2 7.8-.4z" fill="#14161c" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>
<rect x="${f(bx)}" y="${f(by)}" width="${f(bw)}" height="${f(bh)}" fill="none" stroke="var(--ol)" stroke-width=".9" stroke-dasharray="3 2.5"/>
<g fill="var(--pt)" stroke="var(--ol)" stroke-width=".9">${[[bx, by], [bx + bw, by], [bx, by + bh], [bx + bw, by + bh]].map(([px, py]) => `<rect x="${f(px - 2.2)}" y="${f(py - 2.2)}" width="4.4" height="4.4"/>`).join('')}</g></svg>`;
}
