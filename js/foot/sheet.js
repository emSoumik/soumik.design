// PROTOTYPE footer take "sheet" (src/components/foot/Sheet.astro): the pill opens a dialog. phones get a sheet that
// follows the finger down (a flick or a long pull closes it, otherwise it springs back); desktop gets a popover set
// over the pill that closes on a scroll. copying is the footer's own (data-sf-copy in js/foot/index.js)
export function mountSheet(dlg = document.querySelector('[data-sh]')) {
  if (!dlg) return;
  const wrap = dlg.closest('.sh');
  const pill = wrap.querySelector('[data-sh-open]');
  const panel = dlg.querySelector('[data-sh-panel]');
  const desk = matchMedia('(min-width: 561px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let shutTimer = 0;

  const place = () => {
    const r = pill.getBoundingClientRect();
    dlg.style.setProperty('--x', `${r.left + r.width / 2}px`);
    dlg.style.setProperty('--y', `${r.top}px`);
  };
  const drag = (px, fade = 0) => {
    dlg.style.setProperty('--drag', `${px}px`);
    dlg.style.setProperty('--fade', fade.toFixed(3));
  };

  const open = () => {
    clearTimeout(shutTimer);
    if (!dlg.open) {
      place();
      drag(0);
      dlg.showModal();
      dlg.querySelector('.sh-copy')?.focus({ preventScroll: true });
    }
    requestAnimationFrame(() => requestAnimationFrame(() => dlg.setAttribute('data-in', '')));
    wrap.dataset.open = '';
    pill.setAttribute('aria-expanded', 'true');
  };
  const close = () => {
    if (!dlg.open || !dlg.hasAttribute('data-in')) return;
    dlg.removeAttribute('data-in');
    dlg.removeAttribute('data-dragging');
    delete wrap.dataset.open;
    pill.setAttribute('aria-expanded', 'false');
    shutTimer = setTimeout(() => { dlg.close(); drag(0); pill.focus({ preventScroll: true }); }, reduced.matches ? 200 : 280);
  };

  pill.addEventListener('click', open);
  dlg.querySelector('[data-sh-close]').addEventListener('click', close);
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  addEventListener('scroll', () => { if (desk.matches && dlg.open) close(); }, { passive: true });
  addEventListener('resize', () => { if (dlg.open) place(); });

  // drag to dismiss (phones): 1:1 down, rubber-banded up; release closes on a flick or past a third of the height
  let y0 = 0, d = 0, h = 1, live = false, moved = false, track = [];
  const rubber = (x) => -(Math.abs(x) * 40) / (40 + Math.abs(x));
  panel.addEventListener('pointerdown', (e) => {
    if (desk.matches || e.button !== 0) return;
    y0 = e.clientY; d = 0; live = true; moved = false; h = dlg.offsetHeight; track = [[e.timeStamp, e.clientY]];
  });
  panel.addEventListener('pointermove', (e) => {
    if (!live) return;
    const dy = e.clientY - y0;
    if (!moved) {
      if (Math.abs(dy) < 6) return;
      moved = true;
      panel.setPointerCapture(e.pointerId);
      dlg.setAttribute('data-dragging', '');
    }
    d = dy > 0 ? dy : rubber(dy);
    drag(d, Math.max(0, d) / h);
    track.push([e.timeStamp, e.clientY]);
    if (track.length > 5) track.shift();
  });
  const release = (e) => {
    if (!live) return;
    live = false;
    if (!moved) return;
    const [t0, p0] = track[0];
    const v = (e.clientY - p0) / Math.max(1, e.timeStamp - t0);
    dlg.removeAttribute('data-dragging');
    if (d > h / 3 || v > 0.5) close();
    else drag(0);
  };
  panel.addEventListener('pointerup', release);
  panel.addEventListener('pointercancel', release);
  // a drag that started on a row must not also press it
  panel.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
}
