// runs the live screens on a page: each gets 'beat' when its stage is mostly in view and 'rest' when it leaves.
// a switch sends its screen 'set', and flips an attribute on it if it names one
const stages = [...document.querySelectorAll<HTMLElement>('.wcs .stage')].filter((s) => s.querySelector('.lay')), live = new Set<HTMLElement>();
const lay = (s: HTMLElement) => s.querySelector<HTMLElement>('.lay')!;
const val = (s: HTMLElement) => s.querySelector<HTMLElement>('.sw [aria-checked="true"]')?.dataset.v;
const send = (s: HTMLElement, type: string, detail?: string) => lay(s).dispatchEvent(new CustomEvent(type, { detail }));
stages.forEach((s) => {
  const l = lay(s), sw = s.querySelector<HTMLElement>('.sw'), b = [...s.querySelectorAll<HTMLButtonElement>('.sw button')], attr = sw?.dataset.set;
  l.classList.add('on');
  if (attr) l.dataset[attr] = val(s);
  const mark = (i: number) => { b.forEach((x, j) => { x.setAttribute('aria-checked', String(i === j)); x.tabIndex = i === j ? 0 : -1; }); };
  const pick = (i: number) => { mark(i); if (attr) l.dataset[attr] = b[i].dataset.v; send(s, 'set', b[i].dataset.v); };
  b.forEach((x, i) => {
    x.addEventListener('click', () => pick(i));
    x.addEventListener('keydown', (e) => { const d = { ArrowLeft: b.length - 1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); const n = (i + d) % b.length; pick(n); b[n].focus(); } });
  });
  // a screen that moves on by itself says so, and the switch follows
  l.addEventListener('moved', (e) => mark(b.findIndex((x) => x.dataset.v === (e as CustomEvent).detail)));
});
// module scripts run in order, so the screens have their listeners by the time the first callback lands
const io = new IntersectionObserver((es) => es.forEach((e) => {
  const s = e.target as HTMLElement, on = e.intersectionRatio >= .5;
  if (on && !live.has(s)) { live.add(s); s.classList.add('seen'); send(s, 'beat', val(s)); } else if (!e.isIntersecting && live.has(s)) { live.delete(s); send(s, 'rest'); }
}), { threshold: [0, .5] });
stages.forEach((s) => io.observe(s));
