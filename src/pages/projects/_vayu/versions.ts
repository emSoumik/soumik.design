// the switch over the three versions: on a laptop it turns every phone from home to routes, on a phone it picks the version
export function versions(root: HTMLElement) {
  const sw = root.querySelector<HTMLElement>('[data-view].sw, [data-era].sw')!, key = 'era' in sw.dataset ? 'show' : 'view', all = [...sw.querySelectorAll<HTMLElement>('button')];
  const go = (v: string) => { root.dataset[key] = v; all.forEach((x) => { const on = x.dataset.v === v; x.setAttribute('aria-checked', String(on)); x.tabIndex = on ? 0 : -1; }); };
  all.forEach((x, i) => { x.addEventListener('click', () => go(x.dataset.v!)); x.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = all[(i + d + all.length) % all.length]; n.focus(); n.click(); }); });
}
