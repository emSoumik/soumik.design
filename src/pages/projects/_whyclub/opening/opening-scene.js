(function () {
  const open = document.querySelector('.open');
  const stage = open.querySelector('.stage');
  const hero = open.querySelector('.hero');
  const ghead = open.querySelector('.ghead');
  const grid = open.querySelector('.grid');
  const fills = [...open.querySelectorAll('.fill')];
  const words = [...open.querySelectorAll('.tile h3, .tile p')];
  const floats = open.querySelector('.floats');
  const caps = [...open.querySelectorAll('.caps .cap')];
  const dots = [...open.querySelectorAll('.dots i')];
  const dotrow = open.querySelector('.dots');
  const well = open.querySelector('.well');
  const phones = [...open.querySelectorAll('.phone[data-at]')].sort((a, b) => +a.dataset.at - +b.dataset.at);
  const homes = phones.map((p) => p.parentElement);
  const MAIN = 2, R = 392 / 848;
  const ORDER = [1, 2, 0, 3, 4];
  const SPOT = [1, 2, 0, -2, -1];

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const span = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t) });

  const pick = () => {
    if (matchMedia('(prefers-reduced-motion: reduce), (max-height: 479px)').matches) return null;
    return matchMedia('(min-width: 900px) and (min-height: 620px)').matches ? 'row' : 'reel';
  };

  let mode = null, W = 0, H = 0, raf = 0, base = [];
  let low = [], row = [], land = { x: 0, y: 0, w: 0, floor: 0 };
  let step = 0, capW = 0, capY = 0, heroOut = 0, wellTop = 0, wellH = 0, gap = 0, cyM = 0, mwM = 0, mhM = 0;
  let tiny = [], lowY = 0, vis = 0;
  const names = [...open.querySelectorAll('.names span')];
  const NM = 24;

  const place = (el, b, i, floor = H) => {
    const k = b.w / base[i], h = base[i] / R;
    el.style.transform = `translate(${b.x}px, ${b.y}px) scale(${k})`;
    const cut = (b.y + h * k - floor) / k;
    el.style.clipPath = `inset(-40px -40px ${cut > 0 ? cut : -40}px -40px)`;
  };
  const show = (el, o, dy = 0) => {
    el.style.opacity = String(o);
    el.style.transform = dy ? `translateY(${dy}px)` : '';
  };

  const measure = () => {
    const s = stage.getBoundingClientRect();
    W = s.width; H = s.height;
    top = Math.max(0, open.getBoundingClientRect().top + scrollY);
    span0 = open.offsetHeight - H;
    fills.forEach((f) => (f.style.transform = ''));
    ghead.style.transform = '';
    heroOut = hero.offsetTop + hero.offsetHeight;
    gap = clamp(H * .045, 28, 48);
    const dock = document.querySelector('.rdock');
    vis = Math.min(H, innerHeight, dock ? dock.getBoundingClientRect().top - 8 : innerHeight - 80) - top;

    if (mode === 'row') {
      const capH = 52;
      let mw = Math.min(H * .62, H - capH - 2 * Math.max(40, H * .09)) * R, sw = mw * .8, g = clamp(W * .024, 20, 40);
      let total = mw + 4 * sw + 4 * g;
      const k = Math.min(1, W * .9 / total);
      mw *= k; sw *= k; g *= k; total *= k;
      const floor = (H + mw / R - capH) / 2 + capH * .1;
      let x = (W - total) / 2;
      row = phones.map((_, i) => { const w = i === MAIN ? mw : sw; const b = { x, y: floor - w / R, w }; x += w + g; return b; });
      const col = Math.min(880, W - 2 * clamp(W * .04, 16, 48)) / 100;
      const nmH = NM + 18, room = vis - heroOut - gap - nmH - 20;
      const k0 = Math.min(1, room / (17.5 * col / R));
      const lw = 17.5 * col * k0, ls = 14.5 * col * k0, lg = 1.8 * col * k0;
      const ly = heroOut + gap + Math.max(0, room - lw / R) / 2 + lw / R / 2;
      let lx = (W - lw - 4 * ls - 4 * lg) / 2;
      low = phones.map((_, i) => { const w = i === MAIN ? lw : ls; const b = { x: lx, y: ly - w / R / 2, w }; lx += w + lg; return b; });
      capW = sw + g * .6;
      const slot = homes[MAIN].getBoundingClientRect(), fill = homes[MAIN].parentElement.getBoundingClientRect();
      land = { x: slot.left - s.left, y: slot.top - s.top, w: slot.width, floor: fill.bottom - s.top };
      wellTop = fill.top - s.top; wellH = H + 80 - wellTop;
      Object.assign(well.style, { left: `${fill.left - s.left}px`, width: `${fill.width}px`, height: `${wellH}px` });
      base = phones.map((_, i) => (i === MAIN ? land.w : row[i].w));
      caps.forEach((c, i) => { c.style.width = `${capW}px`; c.style.left = `${row[i].x + row[i].w / 2}px`; c.style.top = `${floor + NM}px`; });
    } else {
      const top = ghead.getBoundingClientRect().bottom - s.top + 20;
      const capH = 70;
      const mh = Math.min(H - top - capH - 72, W * .62 / R);
      const mw = mh * R;
      const cy = top + mh / 2;
      row = phones.map(() => ({ x: W / 2 - mw / 2, y: cy - mh / 2, w: mw }));
      base = phones.map(() => mw);
      cyM = cy; mwM = mw; mhM = mh;
      const g = 8, hw = (W - 32 - 4 * g) / (1 + 4 * .8), sw = hw * .8;
      tiny = phones.map((_, i) => ({ c: W / 2 + Math.sign(SPOT[i]) * ((hw + sw) / 2 + g + (Math.abs(SPOT[i]) - 1) * (sw + g)) * Math.min(1, Math.abs(SPOT[i])), w: i === MAIN ? hw : sw }));
      step = ((hw + sw) / 2 + g) * mw / hw;
      const g0 = clamp(vis - heroOut - hw / R - 19 - 12 - 12, 16, gap);
      const room = vis - heroOut - g0 - hw / R - 19 - 12 - 20;
      lowY = heroOut + g0 + Math.max(0, room) / 2 + hw / R / 2;
      capW = Math.min(W - 48, 320);
      capY = cy + mh / 2 + 16;
      caps.forEach((c) => { c.style.width = `${capW}px`; c.style.left = `${W / 2}px`; c.style.top = `${capY}px`; });
      dotrow.style.top = `${capY + 44}px`;
    }
    phones.forEach((p, i) => (p.style.width = `${base[i]}px`));
    const foot = mode === 'row' ? grid.offsetTop + grid.offsetHeight + 8 : capY + 56;
    open.parentElement.style.setProperty('--rest', `${Math.round(clamp(H - foot, 0, H * .42))}px`);
  };

  let top = 0, span0 = 1;
  const progress = () => clamp((scrollY - top) / span0);

  const frameRow = (p) => {
    const out = ease(span(p, 0, .14));
    show(hero, 1 - out, -out * 60);
    hero.inert = out > .95;
    const rise = ease(span(p, 0, .2));
    const head = ease(span(p, .55, .7));
    show(ghead, head, (1 - head) * 40);
    grid.inert = head < .05;
    fills.forEach((f, i) => { const t = ease(span(p, .54 + (i === 1 ? 0 : .03), .76)); show(f, t, (1 - t) * 60); });
    const text = ease(span(p, .74, .88));
    words.forEach((w) => show(w, text, (1 - text) * 10));
    const mid = ease(span(p, .54, .76)), shift = (1 - mid) * 60;
    const floor = lerp(H + 80, land.floor + shift, ease(span(p, .52, .76)));
    well.style.opacity = String(mid);
    well.style.transform = `translateY(${wellTop + shift}px)`;
    well.style.clipPath = `inset(0 0 ${Math.max(0, wellTop + shift + wellH - floor)}px 0 round clamp(12px, 1.6vw, 18px))`;

    const nmOut = span(p, .38, .44);
    phones.forEach((el, i) => {
      const at = mix(low[i], row[i], rise), d = Math.abs(i - MAIN);
      let b = at;
      if (i === MAIN) {
        b = mix(at, land, ease(span(p, .46, .78)));
        place(el, b, i, floor);
      } else {
        const e = ease(span(p, .42 + (d === 2 ? 0 : .04), .62 + (d === 2 ? 0 : .04)));
        b = { ...at, y: at.y - e * (at.y + at.w / R + 60) };
        place(el, b, i);
        el.style.opacity = String(1 - span(e, .55, 1));
        el.inert = e > .5;
      }
      names[i].style.opacity = String(1 - nmOut);
      names[i].style.transform = `translate(${b.x + b.w / 2}px, ${b.y + b.w / R + NM - nmOut * 8}px)`;
    });
    caps.forEach((c, i) => {
      const d = Math.abs(i - MAIN), t = ease(span(p, .13 + d * .015, .23 + d * .015)), o = span(p, .38, .44);
      c.style.opacity = String(t * (1 - o));
      c.style.transform = `translateY(${(1 - t) * 8 - o * 8}px)`;
    });
  };

  const put = (el, cx, cy, k, z = 0) => {
    el.style.transform = `translate(${cx - mwM / 2}px, ${cy - mhM / 2}px) scale(${k})`;
    el.style.zIndex = String(z);
  };
  const Q = .8;
  let pv = 0, pvv = 0, chasing = false, before = 0;
  let pos = 0, vel = 0, goal = 0, settling = false;
  let drag = null, swallow = false, wheeled = 0, wheelLock = false, gestures = null;
  const live = () => mode === 'reel' && pv >= Q && progress() >= Q;
  const dOf = (i) => (SPOT[i] - pos > -1.95 ? SPOT[i] - pos : ORDER[i] - pos);

  const spring = (x, v, w, dt) => { const c = v + w * x, e = Math.exp(-w * dt); return [(x + c * dt) * e, (v - w * c * dt) * e]; };
  const settle = (to, v = 0) => {
    goal = to;
    const x = pos - to;
    vel = v * x < 0 ? Math.sign(v) * Math.min(Math.abs(v), 18 * Math.abs(x)) : x ? 0 : v;
    settling = true;
    tick();
  };

  const advance = () => {
    const now = performance.now(), dt = before ? Math.min(.05, (now - before) / 1000) : 1 / 60;
    const p = progress();
    if (p < Q && (pos || settling || drag)) {
      drag = null;
      chasing = true;
      if (goal || !settling) settle(0, vel);
    }
    if (settling) {
      const [x, v] = spring(pos - goal, vel, 18, dt);
      pos = goal + x; vel = v;
      if (Math.abs(x) < .002 && Math.abs(v) < .02) { pos = goal; vel = 0; settling = false; }
    }
    if (chasing && (settling || pos)) { pv = Q; pvv = 0; }
    else if (chasing) {
      const [x, v] = spring(pv - p, pvv, 9, dt);
      pv = p + x; pvv = clamp(v, -1.2, 1.2);
      chasing = Math.abs(x) > .002 || Math.abs(v) > .02;
    }
    if (!chasing) { pv = p; pvv = 0; }
    before = settling || chasing ? now : 0;
  };

  const framePhone = () => {
    advance();
    const t = ease(span(pv, 0, .3));
    show(hero, 1 - t, -t * 40);
    hero.inert = t > .95;
    const head = ease(span(pv, .27, .48));
    show(ghead, head, (1 - head) * 24);
    grid.inert = head < .05;

    const rowY = lerp(lowY, cyM, t);
    const zin = ease(span(pv, .3, .78));
    const Z = lerp(1, mwM / tiny[MAIN].w, zin);
    const walking = zin >= 1;
    open.classList.toggle('near', zin > .6);
    const focus = phones.map((_, i) => (walking ? Math.max(0, 1 - Math.abs(dOf(i))) : +(i === MAIN)));

    phones.forEach((el, i) => {
      if (!walking) {
        put(el, W / 2 + (tiny[i].c - tiny[MAIN].c) * Z, rowY, tiny[i].w * Z / mwM, 10 - Math.abs(SPOT[i]));
        el.style.opacity = '1';
        return;
      }
      const d = dOf(i), ad = Math.abs(d);
      put(el, W / 2 + d * step, cyM, 1 - .2 * Math.min(1, ad), 10 - Math.round(ad));
      el.style.opacity = String(1 - span(ad, 1.3, 1.8));
    });

    const nm = 1 - ease(span(pv, .73, .77));
    names.forEach((n, i) => {
      n.style.opacity = String(nm);
      n.style.transform = `translate(${W / 2 + (tiny[i].c - tiny[MAIN].c) * Z}px, ${rowY + tiny[MAIN].w / R * Z / 2 + 19}px)`;
    });

    const capIn = ease(span(pv, .75, .8)), on = focus.indexOf(Math.max(...focus));
    caps.forEach((c, i) => { c.style.opacity = String(capIn * clamp(focus[i] * 2 - 1)); c.style.transform = ''; });
    dotrow.style.opacity = String(capIn);
    dots.forEach((d, k) => d.classList.toggle('on', k === ORDER[on]));
    if (phones.includes(document.activeElement) && document.activeElement !== phones[on]) {
      phones[on].inert = false;
      phones[on].focus({ preventScroll: true });
    }
    phones.forEach((el, i) => (el.inert = i !== on));
  };

  const band = (raw) => {
    const o = raw < 0 ? -raw : raw - 4;
    if (o <= 0) return raw;
    const b = 1 - 1 / (o * .55 + 1);
    return raw < 0 ? -b : 4 + b;
  };
  const unband = (at) => {
    const o = at < 0 ? -at : at - 4;
    if (o <= 0) return at;
    const r = (1 / (1 - o) - 1) / .55;
    return at < 0 ? -r : 4 + r;
  };
  const drop = () => {
    drag = null;
    if (pos !== goal) settle(goal);
  };

  const listen = () => {
    gestures = new AbortController();
    const on = (type, fn, opts) => stage.addEventListener(type, fn, { signal: gestures.signal, ...opts });
    on('pointerdown', (e) => {
      swallow = false;
      if (!e.isPrimary || e.button || !live()) return;
      if (settling) { swallow = Math.abs(pos - goal) > .05; settling = false; vel = 0; }
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: unband(pos), moving: false, trail: [[e.timeStamp, e.clientX]] };
    });
    on('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (e.pointerType === 'mouse' && !e.buttons) return drop();
      if (!drag.moving) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y, slop = e.pointerType === 'mouse' ? 4 : 10;
        if (Math.abs(dy) > slop && Math.abs(dy) >= Math.abs(dx)) return drop();
        if (Math.abs(dx) <= slop) return;
        drag.moving = true;
        drag.x += Math.sign(dx) * slop;
        stage.setPointerCapture(e.pointerId);
      }
      drag.trail.push([e.timeStamp, e.clientX]);
      while (drag.trail[0][0] < e.timeStamp - 100) drag.trail.shift();
      pos = band(drag.from - (e.clientX - drag.x) / step);
      tick();
    });
    on('pointerup', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moving) return drop();
      const trail = [...drag.trail, [e.timeStamp, e.clientX]].filter(([t]) => t >= e.timeStamp - 100);
      const [t0, x0] = trail[0], [t1, x1] = trail[trail.length - 1];
      const vx = t1 > t0 ? (x1 - x0) / (t1 - t0) : 0;
      const moved = (drag.x - e.clientX) / step, flick = Math.abs(vx) > .4;
      const dir = flick ? -Math.sign(vx) : Math.sign(moved);
      const off = pos - goal;
      const go = flick ? dir === Math.sign(moved) : Math.abs(off) > .25 && Math.sign(off) === dir;
      drag = null;
      swallow = true;
      settle(clamp(go ? goal + dir : goal, 0, 4), -vx * 1000 / step);
    });
    on('pointercancel', (e) => { if (drag && e.pointerId === drag.id) drop(); });
    on('click', (e) => {
      const eat = () => { e.stopPropagation(); e.preventDefault(); };
      if (swallow) { swallow = false; if (e.detail) return eat(); }
      if (!e.detail || !live()) return;
      const s = stage.getBoundingClientRect();
      const x = e.clientX - s.left - W / 2, y = e.clientY - s.top - cyM;
      if (Math.abs(x) <= mwM / 2 || Math.abs(y) > mhM * .4) return;
      const i = phones.findIndex((_, i) => Math.abs(dOf(i) - Math.sign(x)) < .5);
      if (i < 0) return;
      eat();
      settle(ORDER[i]);
    }, { capture: true });
    on('wheel', (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || !live()) return;
      e.preventDefault();
      clearTimeout(wheeled);
      wheeled = setTimeout(() => (wheelLock = false), 140);
      if (wheelLock || Math.abs(e.deltaX) < 4) return;
      wheelLock = true;
      settle(clamp(goal + Math.sign(e.deltaX), 0, 4));
    }, { passive: false });
    on('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d || e.metaKey || e.ctrlKey || e.altKey || !live()) return;
      e.preventDefault();
      settle(clamp(goal + d, 0, 4));
    });
    on('dragstart', (e) => e.preventDefault());
    on('selectstart', (e) => { if (drag) e.preventDefault(); });
  };
  const unlisten = () => {
    gestures?.abort();
    clearTimeout(wheeled);
    pos = vel = goal = pvv = before = 0;
    settling = chasing = swallow = wheelLock = false;
    drag = null;
  };

  const frame = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (!mode) return;
    if (mode === 'row') return frameRow(progress());
    framePhone();
    if (settling || chasing) tick();
  };
  const tick = () => { if (!raf) raf = requestAnimationFrame(frame); };

  let inView = true;
  const enter = (m) => {
    mode = m;
    open.classList.add('scene', m);
    open.classList.toggle('active', inView);
    phones.forEach((el) => { el.classList.add('flying'); floats.append(el); });
    measure();
    frame();
    if (m === 'reel') listen();
    if (inView) addEventListener('scroll', tick, { passive: true });
  };
  const leave = () => {
    open.classList.remove('scene', 'row', 'reel', 'active');
    mode = null;
    removeEventListener('scroll', tick);
    cancelAnimationFrame(raf);
    raf = 0;
    unlisten();
    phones.forEach((el, i) => { el.classList.remove('flying'); el.removeAttribute('style'); el.inert = false; if (homes[i].classList.contains('slot')) homes[i].append(el); });
    [hero, ghead, ...fills, ...words, ...caps, ...names, dotrow, well].forEach((el) => el.removeAttribute('style'));
    grid.inert = hero.inert = false;
  };

  const nav = performance.getEntriesByType('navigation')[0];
  if (!location.hash && nav?.type === 'reload') { history.scrollRestoration = 'manual'; scrollTo(0, 0); }
  const first = pick();
  if (first) enter(first);
  const startRise = () => {
    if (scrollY >= 40 || matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('pt-landed')) return;
    phones.forEach((el, i) => el.style.setProperty('--d', `${320 + Math.abs(i - MAIN) * 80}ms`));
    open.querySelectorAll('.still .phone').forEach((el, i) => el.style.setProperty('--d', `${320 + Math.abs(i - MAIN) * 80}ms`));
    open.classList.add('rise');
    setTimeout(() => open.classList.remove('rise'), 2200);
  };
  if (document.prerendering) document.addEventListener('prerenderingchange', startRise, { once: true });
  else startRise();

  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    open.classList.toggle('active', inView && !!mode);
    if (!mode) return;
    if (inView) { addEventListener('scroll', tick, { passive: true }); tick(); }
    else { removeEventListener('scroll', tick); frame(); }
  }).observe(open);

  window.__ptPrep = () => { if (mode) { measure(); frame(); } };

  let again = 0;
  const remeasure = (force = false) => {
    if (!force && document.documentElement.dataset.pt === 'lineup' && window.__pt) {
      window.__pt.then(() => remeasure(true));
      return;
    }
    if (again) return;
    again = requestAnimationFrame(() => { again = 0; if (mode) { measure(); frame(); } });
  };
  document.fonts.ready.then(() => remeasure());
  document.addEventListener('DOMContentLoaded', () => remeasure());
  let lastW = innerWidth, lastH = innerHeight;
  addEventListener('resize', () => {
    if (innerWidth === lastW && Math.abs(innerHeight - lastH) < 160 && matchMedia('(pointer: coarse)').matches) return;
    lastW = innerWidth; lastH = innerHeight;
    const m = pick();
    if (m !== mode) { if (mode) leave(); if (m) enter(m); return; }
    remeasure();
  });
})();
