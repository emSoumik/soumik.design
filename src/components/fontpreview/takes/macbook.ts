// a MacBook for takes 1, 3 and 4 on wide screens: the demo is its screen. mount() runs once on load for every take: it stays idle unless
// root.dataset.take is 1, 3 or 4 and the viewport is at least 1000px, and follows the dev bar's 'fp:take' event and viewport changes.
// the desktop (.fp-desk) is a fixed 1024x640 logical screen scaled to the glass with --mk, like take 2's Mac. everything here is drawn live.
export function mount(root: HTMLElement) {
  const wide = matchMedia('(min-width: 1000px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  let ac: AbortController | null = null;
  let mo: MutationObserver | null = null;
  let ro: ResizeObserver | null = null;
  let clock = 0;
  let built = false;
  let appName: HTMLElement | null = null;
  let timeEl: HTMLElement | null = null;
  let mbp: HTMLElement | null = null;
  let glass: HTMLElement | null = null;

  const el = (cls: string, html = '', tag = 'div') => {
    const e = document.createElement(tag);
    e.className = cls;
    if (html) e.innerHTML = html;
    return e;
  };
  const hide = (n: Element) => n.setAttribute('aria-hidden', 'true');

  const APPLE = 'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701';
  const ln = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
  const BATTERY = `<svg viewBox="0 0 28 16" aria-hidden="true" ${ln}><rect x="2" y="3" width="21" height="10" rx="3"/><path d="M26 6.5v3"/><rect x="4.5" y="5.5" width="14" height="5" rx="1" fill="currentColor" stroke="none"/></svg>`;
  const WIFI = `<svg viewBox="0 0 24 16" aria-hidden="true" ${ln}><path d="M3 6.5a13 13 0 0 1 18 0M6 10a8.5 8.5 0 0 1 12 0M9 13.2a4 4 0 0 1 6 0"/></svg>`;
  const TRASH = `<svg viewBox="0 0 24 24" aria-hidden="true" ${ln}><path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>`;
  const GEAR = `<svg viewBox="0 0 24 24" aria-hidden="true" ${ln}><path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 0 0-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 0 0-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 0 0-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 0 0-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 0 0 1.066-2.573c-.94-1.543.826-3.31 2.37-2.37 1 .608 2.296.07 2.572-1.065z"/><circle cx="12" cy="12" r="3"/></svg>`;
  // a Finder-like face: blue left half, white right half, two eyes and a smile
  const FINDER = '<svg viewBox="0 0 44 44" aria-hidden="true"><rect x=".5" y=".5" width="43" height="43" rx="10.5" fill="#fff" stroke="#d4d6dc"/><path d="M11 .5H22V43.5H11A10.5 10.5 0 0 1 .5 33V11A10.5 10.5 0 0 1 11 .5z" fill="#3b9cff"/><rect x="14" y="12" width="2.6" height="8" rx="1.3" fill="#10294a"/><rect x="27.4" y="12" width="2.6" height="8" rx="1.3" fill="#10294a"/><path d="M12 29c4 4.5 16 4.5 20 0" fill="none" stroke="#10294a" stroke-width="2.2" stroke-linecap="round"/><path d="M22 3v10" stroke="#10294a" stroke-width="1.4" stroke-linecap="round" fill="none" opacity="0"/></svg>';
  const DOCK: { name: string; html: string; cls: string; run?: boolean }[] = [
    { name: 'Finder', html: FINDER, cls: 'is-finder', run: true },
    { name: 'Font Preview', html: '<picture><source srcset="/assets/work/font-preview/icon-light.avif" type="image/avif" /><img src="/assets/work/font-preview/icon-light.webp" alt="" width="88" height="88" /></picture>', cls: 'is-app', run: true },
    { name: 'System Settings', html: GEAR, cls: 'is-gear' },
    { name: 'Trash', html: TRASH, cls: 'is-trash' },
  ];

  const build = () => {
    if (built) return;
    const box = root.querySelector<HTMLElement>('.fp-box');
    const desk = root.querySelector<HTMLElement>('.fp-desk');
    if (!box || !desk) return;
    built = true;
    mbp = el('mbp');
    const lid = el('mbp-lid');
    glass = el('mbp-glass');
    const base = el('mbp-base');
    hide(base);
    const notch = el('mbp-notch', '<i></i>');
    hide(notch);
    const ring = el('mbp-ring');
    hide(ring);
    lid.append(glass);
    mbp.append(lid, base);
    desk.before(mbp);
    glass.append(desk, notch, ring);

    // menu bar: Apple, the app that is in front, the menus; the status items sit right of the notch, the clock is the visitor's own
    const menu = el('mbp-menu', `<svg class="mbp-apple" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${APPLE}"/></svg><b class="mbp-app">Finder</b><span>File</span><span>Edit</span><span>View</span><span>Go</span><span>Window</span><span>Help</span><i class="mbp-st">${BATTERY}${WIFI}<time></time></i>`);
    hide(menu);
    appName = menu.querySelector('.mbp-app');
    timeEl = menu.querySelector('time');

    // dock: decorative; the icons swell a little under a fine pointer, with a label above the one you are on
    const dock = el('mbp-dock');
    hide(dock);
    const tip = el('mbp-tip');
    const items: HTMLElement[] = [];
    DOCK.forEach((d, i) => {
      if (i === 3) dock.append(el('mbp-sep'));
      const it = el('mbp-ic ' + d.cls, d.html);
      if (d.run) it.dataset.run = '';
      it.dataset.name = d.name;
      items.push(it);
      dock.append(it);
    });
    dock.append(tip);
    let raf = 0, px = 0, over = false;
    const frame = () => {
      raf = 0;
      const dr = dock.getBoundingClientRect();
      const k = dr.width / dock.offsetWidth || 1;
      let best: HTMLElement | null = null, bd = 1e9;
      items.forEach((it) => {
        const r = it.getBoundingClientRect();
        const d = Math.abs(px - (r.left + r.width / 2)) / k;
        if (d < bd) { bd = d; best = it; }
        it.style.setProperty('--s', over ? (1 + 0.32 * Math.exp(-(d * d) / (2 * 38 * 38))).toFixed(3) : '1');
      });
      if (over && best) {
        const b = best as HTMLElement;
        tip.textContent = b.dataset.name!;
        tip.style.setProperty('--tx', b.offsetLeft + b.offsetWidth / 2 + 'px');
        tip.dataset.on = '';
      } else delete tip.dataset.on;
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(frame); };
    if (fine.matches && !reduced.matches) {
      dock.addEventListener('pointermove', (e) => { px = e.clientX; over = true; ask(); });
      dock.addEventListener('pointerleave', () => { over = false; ask(); });
    } else {
      // no swell, but the label still names the icon
      dock.addEventListener('pointerover', (e) => {
        const it = (e.target as Element).closest<HTMLElement>('.mbp-ic');
        if (!it) return;
        tip.textContent = it.dataset.name!;
        tip.style.setProperty('--tx', it.offsetLeft + it.offsetWidth / 2 + 'px');
        tip.dataset.on = '';
      });
      dock.addEventListener('pointerleave', () => delete tip.dataset.on);
    }
    desk.prepend(menu);
    desk.append(dock);
  };

  const tick = () => {
    if (timeEl) timeEl.textContent = new Intl.DateTimeFormat('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date());
  };
  const front = () => {
    if (appName) appName.textContent = root.querySelector('.fp-stage')?.hasAttribute('data-open') ? 'Quick Look' : 'Finder';
  };

  const start = () => {
    if (ac) return;
    build();
    if (!mbp || !glass) return;
    root.dataset.mbp = '';
    ac = new AbortController();
    // --mk = glass width / logical width, kept by one observer
    const g = glass, m = mbp;
    const rescale = () => m.style.setProperty('--mk', String(g.clientWidth / 1024));
    rescale();
    ro = new ResizeObserver(rescale);
    ro.observe(g);
    tick();
    front();
    clock = window.setInterval(tick, 30000);
    const stage = root.querySelector<HTMLElement>('.fp-stage');
    if (stage) {
      mo = new MutationObserver(front);
      mo.observe(stage, { attributes: true, attributeFilter: ['data-open'] });
    }
  };
  const stop = () => {
    ac?.abort();
    ac = null;
    mo?.disconnect();
    mo = null;
    ro?.disconnect();
    ro = null;
    clearInterval(clock);
    delete root.dataset.mbp;
  };
  const sync = () => (['1', '3', '4'].includes(root.dataset.take ?? '') && wide.matches ? start() : stop());
  root.addEventListener('fp:take', sync);
  wide.addEventListener('change', sync);
  sync();
}
