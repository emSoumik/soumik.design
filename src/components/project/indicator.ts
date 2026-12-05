// one indicator shared by a row of options: a copy of the row in its chosen style, clipped to the chosen one.
// moving the clip slides it across, and the label's colour changes exactly under it. the slide lives in css
// (`.<cls>.go { transition: clip-path … }`), so each page sets its own timing and its own reduced-motion path
export function indicator(row: HTMLElement, btns: HTMLElement[], cls = 'vy-ind') {
  const ind = document.createElement('span');
  ind.className = cls;
  ind.setAttribute('aria-hidden', 'true');
  btns.forEach((b) => { const s = document.createElement('span'); s.innerHTML = b.innerHTML; ind.append(s); });
  row.append(ind);
  let cur = 0;
  const draw = () => {
    const b = btns[cur], W = row.offsetWidth, H = row.offsetHeight, r = Math.min(b.offsetHeight / 2, 99);
    ind.style.clipPath = `inset(${b.offsetTop}px ${W - b.offsetLeft - b.offsetWidth}px ${H - b.offsetTop - b.offsetHeight}px ${b.offsetLeft}px round ${r}px)`;
  };
  // the first placement, and any after a resize, lands without sliding
  new ResizeObserver(() => {
    ind.classList.remove('go');
    draw();
    requestAnimationFrame(() => requestAnimationFrame(() => ind.classList.add('go')));
  }).observe(row);
  return (k: number) => { cur = k; draw(); };
}
