// the dock's one highlight, shared by the home dock (.nav) and the reading pages' (.rdock): a layer under the words,
// clipped to the stop you're pointing at, focusing or pressing, so it slides from stop to stop on clip-path alone.
// it lands where it's needed when it was hidden, and only glides while it's already showing
export function dockGlide(dock, stops, me) {
  const hl = document.createElement('i');
  hl.className = 'dk-hl';
  hl.setAttribute('aria-hidden', 'true');
  dock.prepend(hl);
  let at = null;
  function show(el, glide) {
    if (el === at) return;
    const t = el.offsetTop, l = el.offsetLeft;
    const clip = `inset(${t}px ${dock.clientWidth - l - el.offsetWidth}px ${dock.clientHeight - t - el.offsetHeight}px ${l}px round 99px)`;
    const jump = !at || !glide;
    if (jump) hl.style.transitionProperty = 'opacity';
    hl.style.clipPath = clip;
    if (jump) requestAnimationFrame(() => { hl.style.transitionProperty = ''; });
    at?.classList.remove('lit');
    at = el;
    el.classList.add('lit'); // the hairlines beside it step back
    hl.classList.add('on');
  }
  function hide() {
    at?.classList.remove('lit');
    at = null;
    hl.classList.remove('on', 'down');
  }
  const stop = (e) => e.target.closest?.(stops);
  dock.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch') return;
    const el = stop(e);
    if (el) show(el, true);
    else if (e.target.closest(me)) hide(); // about me has its own yellow
  });
  dock.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hide(); });
  dock.addEventListener('pointerdown', (e) => {
    const el = stop(e);
    if (!el) return;
    show(el, e.pointerType !== 'touch');
    hl.classList.add('down');
  });
  const up = (e) => { hl.classList.remove('down'); if (e.pointerType === 'touch') hide(); };
  dock.addEventListener('pointerup', up);
  dock.addEventListener('pointercancel', up);
  // the keyboard moves it at once, without a glide
  dock.addEventListener('focusin', (e) => {
    if (!e.target.matches(':focus-visible')) return;
    const el = stop(e);
    if (el) show(el, false); else hide();
  });
  dock.addEventListener('focusout', (e) => { if (!dock.contains(e.relatedTarget)) hide(); });
}
