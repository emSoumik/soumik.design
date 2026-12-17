const GLYPHS = ['Aa', '&', '§', '¶', '⌘', 'g', 'Q', 'fi'];

export function mountPlay(root: HTMLElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Hero app icon: tactile bounce + triggers Space on the Finder demo
  const iconBtn = root.querySelector<HTMLButtonElement>('[data-icon-play]');
  const spaceKey = root.querySelector<HTMLButtonElement>('[data-key="space"]');
  iconBtn?.addEventListener('click', () => {
    iconBtn.classList.remove('is-pop');
    void iconBtn.offsetWidth;
    iconBtn.classList.add('is-pop');
    spaceKey?.click();
  });

  // 2. Spacebar glyph burst: subtle floating type particles when Space is pressed
  if (!reduced && spaceKey) {
    let idx = 0;
    const burst = () => {
      const box = spaceKey.closest<HTMLElement>('.fp-keys');
      if (!box) return;
      for (let i = 0; i < 3; i++) {
        const g = document.createElement('span');
        g.className = 'fp-spark';
        g.setAttribute('aria-hidden', 'true');
        g.textContent = GLYPHS[(idx++) % GLYPHS.length];
        const dx = (i - 1) * 34 + (Math.random() * 14 - 7);
        const rot = (Math.random() * 24 - 12).toFixed(1);
        g.style.setProperty('--dx', `${dx}px`);
        g.style.setProperty('--rot', `${rot}deg`);
        spaceKey.append(g);
        g.addEventListener('animationend', () => g.remove(), { once: true });
      }
    };
    spaceKey.addEventListener('click', burst);
    root.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !e.repeat && document.activeElement?.closest('[data-desk]')) burst();
    });
  }

  // 3. Before/After blank doc: clicking the confused blank icon flips to "With Font Preview"
  const blankBtn = root.querySelector<HTMLButtonElement>('[data-cmp-blank]');
  const afterBtn = root.querySelector<HTMLButtonElement>('[data-cmp-to="after"]');
  blankBtn?.addEventListener('click', () => afterBtn?.click());

  // 4. Format shelf live type playground: type any word or click a tile to test all 7 formats
  const input = root.querySelector<HTMLInputElement>('[data-fmt-input]');
  const reset = root.querySelector<HTMLButtonElement>('[data-fmt-reset]');
  const exts = [...root.querySelectorAll<HTMLElement>('[data-fmt-ext]')];
  const syncText = (val: string) => {
    const clean = val.trim();
    exts.forEach((el) => {
      el.textContent = clean || el.dataset.fmtExt!;
      el.classList.toggle('is-custom', Boolean(clean));
    });
    if (reset) reset.hidden = !clean;
  };
  input?.addEventListener('input', () => syncText(input.value));
  reset?.addEventListener('click', () => {
    if (!input) return;
    input.value = '';
    syncText('');
    input.focus();
  });

  // Clicking a format card cycles a playful specimen sample or bounces it
  const SAMPLES = ['Hamburgefonstiv', 'Quick!', 'Bengaluru', 'Type 2026', 'Aa Bb'];
  let sampleIdx = 0;
  root.querySelectorAll<HTMLButtonElement>('[data-fmt-card]').forEach((card) => {
    card.addEventListener('click', () => {
      card.classList.remove('is-hop');
      void card.offsetWidth;
      card.classList.add('is-hop');
      const ext = card.querySelector<HTMLElement>('[data-fmt-ext]');
      if (!ext || (input && input.value.trim())) return;
      const showingSample = ext.dataset.sample === '1';
      if (showingSample) {
        ext.textContent = ext.dataset.fmtExt!;
        delete ext.dataset.sample;
      } else {
        ext.textContent = SAMPLES[(sampleIdx++) % SAMPLES.length];
        ext.dataset.sample = '1';
      }
    });
  });

  // 5. Small calls interactive mini-demos
  // 5a. weight: the slider and the three presets drive one value, and the big Aa follows live
  const wBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-call-w]')];
  const wPreview = root.querySelector<HTMLElement>('[data-call-w-out]');
  const wRange = root.querySelector<HTMLInputElement>('[data-call-w-range]');
  const wNum = root.querySelector<HTMLElement>('[data-call-w-num]');
  const setW = (w: number) => {
    if (wPreview) { wPreview.style.fontWeight = String(w); wPreview.dataset.w = String(w); }
    if (wRange) { wRange.value = String(w); wRange.style.setProperty('--p', String((w - 100) / 8)); }
    if (wNum) wNum.textContent = String(w);
    wBtns.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.callW) === w)));
  };
  wBtns.forEach((btn) => btn.addEventListener('click', () => setW(Number(btn.dataset.callW))));
  wRange?.addEventListener('input', () => setW(Number(wRange.value)));
  setW(400);

  // 5b. glyph inspector: the picked character is set big on the card; the missing one shows as a gap
  const gCells = [...root.querySelectorAll<HTMLButtonElement>('[data-call-g]')];
  const gNote = root.querySelector<HTMLElement>('[data-call-g-note]');
  const gBig = root.querySelector<HTMLElement>('[data-call-g-big]');
  const gCard = root.querySelector<HTMLElement>('[data-g-card]');
  gCells.forEach((cell) => {
    cell.addEventListener('click', () => {
      gCells.forEach((c) => c.setAttribute('aria-pressed', String(c === cell)));
      if (gNote) gNote.textContent = cell.dataset.callG!;
      const ch = cell.dataset.ch ?? '';
      if (gBig) gBig.textContent = ch;
      if (gCard) {
        gCard.dataset.have = ch ? '1' : '0';
        gCard.classList.remove('is-swap');
        void gCard.offsetWidth;
        gCard.classList.add('is-swap');
      }
    });
  });

  // 5c. Mini Light / Dark window toggle
  const themeBtn = root.querySelector<HTMLButtonElement>('[data-call-theme]');
  const themeWin = root.querySelector<HTMLElement>('[data-call-theme-win]');
  themeBtn?.addEventListener('click', () => {
    const dark = themeWin?.dataset.look !== 'dark';
    if (themeWin) themeWin.dataset.look = dark ? 'dark' : 'light';
    themeBtn.setAttribute('aria-pressed', String(dark));
  });

  // 5d. sandbox: every permission you ask for gets a stamp
  const stamp = root.querySelector<HTMLElement>('[data-stamp]');
  const words = ['No', 'Denied', 'Nope'];
  let n = 0;
  root.querySelectorAll<HTMLButtonElement>('[data-call-nope]').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.classList.remove('is-nope');
      void btn.offsetWidth;
      btn.classList.add('is-nope');
      if (!stamp) return;
      stamp.textContent = words[n++ % words.length];
      stamp.classList.remove('is-hit');
      void stamp.offsetWidth;
      stamp.classList.add('is-hit');
    });
  });

  // 6. the wallpaper: letters drift a little with the pointer (each at its own depth) and squish when you press one.
  // the pointer is read once per frame, and touch and reduced motion skip the drift
  const box = root.querySelector<HTMLElement>('.fp-box');
  const wall = root.querySelector<HTMLElement>('.fp-wall');
  if (box && wall) {
    wall.querySelectorAll<HTMLElement>('[data-gl]').forEach((g) => g.addEventListener('pointerdown', () => {
      g.classList.remove('is-squish');
      void g.offsetWidth;
      g.classList.add('is-squish');
    }));
    if (!reduced && matchMedia('(hover: hover) and (pointer: fine)').matches) {
      let raf = 0, nx = 0, ny = 0;
      const apply = () => { raf = 0; wall.style.setProperty('--px', nx.toFixed(3)); wall.style.setProperty('--py', ny.toFixed(3)); };
      box.addEventListener('pointermove', (e) => {
        const r = box.getBoundingClientRect();
        nx = (e.clientX - r.left) / r.width * 2 - 1;
        ny = (e.clientY - r.top) / r.height * 2 - 1;
        raf ||= requestAnimationFrame(apply);
      });
      box.addEventListener('pointerleave', () => { nx = ny = 0; raf ||= requestAnimationFrame(apply); });
    }
  }
}
