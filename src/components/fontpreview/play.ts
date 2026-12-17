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
  // 5a. Weight toggle (Thin 100 -> Regular 400 -> Bold 700)
  const wBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-call-w]')];
  const wPreview = root.querySelector<HTMLElement>('[data-call-w-out]');
  wBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const w = btn.dataset.callW!;
      wBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      if (wPreview) {
        wPreview.style.fontWeight = w;
        wPreview.dataset.w = w;
      }
    });
  });

  // 5b. Mini glyph inspector (click any cell to inspect present vs missing)
  const gCells = [...root.querySelectorAll<HTMLButtonElement>('[data-call-g]')];
  const gNote = root.querySelector<HTMLElement>('[data-call-g-note]');
  gCells.forEach((cell) => {
    cell.addEventListener('click', () => {
      gCells.forEach((c) => c.setAttribute('aria-pressed', String(c === cell)));
      if (gNote) gNote.textContent = cell.dataset.callG!;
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

  // 5d. Sandbox permission pills: playful "nope" shake on click
  root.querySelectorAll<HTMLButtonElement>('[data-call-nope]').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.classList.remove('is-nope');
      void btn.offsetWidth;
      btn.classList.add('is-nope');
    });
  });
}
