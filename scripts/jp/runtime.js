// loaded only by /jp pages: translates what the scripts write after the page arrives (labels, states, the bee's lines,
// canvas names) and keeps links they add inside /jp. the dictionary and the route list are filled in at build time.
(() => {
  const D = __DICT__;
  const ROUTE = new RegExp(__ROUTES__);
  const norm = (s) => s.replace(/[ \t\r\n\u00a0]+/g, ' ').trim();
  const hour = (h, ap) => `${(+h % 12) + (ap === 'pm' ? 12 : 0)}時`;
  const DAY = { today: '今日', tomorrow: '明日', now: '今', Monday: '月曜', Tuesday: '火曜', Wednesday: '水曜', Thursday: '木曜', Friday: '金曜', Saturday: '土曜', Sunday: '日曜' };
  const H = '(\\d{1,2}) (am|pm)';
  const one = (s) => t(s) ?? s;
  const P = [
    [`^${H}$`, (h, a) => hour(h, a)],
    [`^${H} to ${H}$`, (h, a, i, b) => `${hour(h, a)}〜${hour(i, b)}`],
    [`^${H} to ${H} (today|tomorrow)$`, (h, a, i, b, d) => `${DAY[d]} ${hour(h, a)}〜${hour(i, b)}`],
    [`^${H} (today|tomorrow|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)$`, (h, a, d) => `${DAY[d]} ${hour(h, a)}`],
    [`^at ${H}$`, (h, a) => hour(h, a)],
    [`^right now$`, () => 'いま'],
    [`^Cleanest hours ahead in (.+)$`, (c) => `${one(c)}の、この先のきれいな時間帯`],
    [`^AQI (\\d+), still (.+)\\.$`, (n, b) => `AQI ${n}、まだ${one(cap(b))}。`],
    [`^AQI (\\d+), only a little better than the rest\\.$`, (n) => `AQI ${n}、ほかの時間帯より少し良い程度。`],
    [`^AQI (\\d+), against (\\d+) at its worst\\.$`, (n, w) => `AQI ${n}（最も悪い時間帯は${w}）。`],
    [`^(.+?) (?:person|people) found this page\\.$`, (n) => `${n}人がこのページを見つけました。`],
    [`^(.+?) (?:person|people) visited$`, (n) => `${n}人が訪れました`],
    [`^(\\S+) here right now$`, (n) => `いま${n}人がここにいます`],
    [`^(\\S+) of us are still reading\\.$`, (n) => `${n}人がまだ読んでいます。`],
    [`^Now it’s just you\\.$`, () => '今はあなただけです。'],
    [`^(\\S+) of them from (.+), like you\\.$`, (n, c) => `そのうち${n}人は、あなたと同じ${one(c)}からです。`],
    [`^(.+?) (?:person|people) came from (.+)\\.$`, (n, c) => `${n}人が${one(c)}から来ました。`],
    [`^Listen, (.+)$`, (v) => `聞く · ${v}`],
    [`^(\\d+:\\d\\d) left$`, (v) => `残り${v}`],
    [`^Reading speed, (.+)×$`, (v) => `読み上げ速度 ${v}×`],
    [`^(.+), screen (\\d+) of (\\d+)$`, (s, i, n) => `${one(s)}（${n}画面中${i}）`],
    [`^(Open|Show) (.+)$`, (v, x) => (t(x) !== null || /^(LinkedIn|GitHub|Instagram|X|Email)$/.test(x) ? `${one(x)}を${v === 'Open' ? '開く' : '表示'}` : null)],
    [`^Previewing (.+)$`, (x) => `${x}をプレビュー中`],
    [`^Preview (.+\\.\\w+)$`, (x) => `${x}をプレビュー`],
    [`^Quick Look, (.+)$`, (x) => `クイックルック：${x}`],
    [`^Files in (.+)$`, (x) => `${x}フォルダのファイル`],
    [`^(.+) moved to (.+)$`, (x, y) => `${x}を${one(y)}に移動しました`],
    [`^back to (.+)$`, (x) => `${one(x)}に戻る`],
    [`^copy link to (.+)$`, (x) => `「${one(x)}」へのリンクをコピー`],
    [`^Step (\\d+): (.+)$`, (i, x) => `手順${i}：${one(x)}`],
    [`^Moving (.+)$`, (x) => `${one(cap(x))}を移動中`],
    [`^You’ve got (.+)\\.$`, (x) => `${one(cap(x))}をつかみました。`],
    [`^(.+) stays at (.+)\\.$`, (x, y) => `${one(x)}は${y}のままです。`],
    [`^(\\S+) messages? from me$`, (n) => `私からのメッセージ：${one(n)}`],
    [`^(.+)\\. Next trains from Kengeri (.+) and (.+)$`, (s, a, b) => `${one(s)}。Kengeriからの次の電車：${a.replace(/, /g, '、')}、${b}`],
    [`^Play (.+)$`, (x) => `${x}を鳴らす`],
    [`^stopped at (.+) frames\\. it stays there until something moves$`, (n) => `${n}フレームで停止。何かが動くまでそのままです`],
    [`^(\\d+) milliseconds a stitch$`, (n) => `1針${n}ミリ秒`],
    [`^opened (.+)\\. press the home button to go back\\.$`, (x) => `${one(x)}を開きました。ホームボタンで戻ります。`],
    [`^(.+), (\\d+) forms\\. Show the next$`, (x, n) => `${one(x)}、${n}種類。次を表示`],
    [`^(click|tap) anywhere to grow a flower$`, (v) => `どこでも${v === 'tap' ? 'タップ' : 'クリック'}して花を咲かせよう`],
    [`^(click|tap) the flower to change it$`, (v) => `花を${v === 'tap' ? 'タップ' : 'クリック'}すると変わります`],
    [`^(click|tap) anywhere to plant light$`, (v) => `どこでも${v === 'tap' ? 'タップ' : 'クリック'}して光を植えよう`],
    [`^(click|tap) the flower to burst it$`, (v) => `花を${v === 'tap' ? 'タップ' : 'クリック'}すると弾けます`],
    [`^your basket’s full \\((\\d+)\\)\\. unpick one to make room$`, (n) => `かごがいっぱいです（${n}）。1つほどいて空きを作ってください`],
    [`^Copy failed\\. The address is (.+)$`, (e) => `コピーできませんでした。アドレス：${e}`],
    [`^(.+) is at (\\d{1,2}:\\d{2})\\.$`, (x, y) => `${one(x)}は${y}です。`],
    [`^(.+?) · (\\d+) faces? · (.+)$`, (f, n, by) => `${one(f)} · ${n}スタイル · ${by}`],
    [`^(.+)\\. macOS on its own shows only the icon\\.$`, (k) => `${one(k)}。macOS単体ではアイコンしか表示されません。`],
    [`^(\\d+) of (\\d+) selected$`, (i, n) => `${n}項目中${i}項目を選択`],
    [`^(\\d+) items?$`, (n) => `${n}項目`],
    [`^(.+\\.\\w+) selected$`, (x) => `${x}を選択中`],
    [`^(.+)\\. hold shift for a straight one$`, (x) => `${one(x)}。まっすぐ縫うにはShiftを押しながら`],
    [`^lovely\\. keys 1–6 switch stitches, (.+)z undoes$`, (k) => `いいね。1〜6キーでステッチを切り替え、${k}Zで元に戻せます`],
    [`^piece from (.+)$`, (d) => `${d}の作品`],
  ].map(([re, f]) => [new RegExp(re), f]);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  // canvas text and animated labels ask for the same words many times a second, so each answer is remembered
  const known = new Map();
  function find(k) {
    if (Object.hasOwn(D, k)) return D[k];
    for (const [re, f] of P) { const m = re.exec(k); if (m) return f(...m.slice(1)); }
    return null;
  }
  function t(s) {
    const k = norm(String(s));
    if (!k) return null;
    let j = known.get(k);
    if (j === undefined) {
      if (known.size > 2000) known.clear();
      known.set(k, (j = find(k)));
    }
    return j;
  }
  window.__jp = (s) => t(s) ?? s;

  const ATTRS = ['aria-label', 'aria-valuetext', 'alt', 'title', 'placeholder', 'data-say', 'data-label'];
  const skip = (el) => !el || el.closest('script,style,code,pre,[translate="no"],[contenteditable="true"]');
  const text = (n) => {
    if (skip(n.parentElement)) return;
    const raw = n.data, j = t(raw);
    if (j === null) return;
    const next = (/^\s/.test(raw) ? ' ' : '') + j + (/\s$/.test(raw) ? ' ' : '');
    if (next !== raw) n.data = next;
  };
  const attrs = (el) => {
    for (const a of ATTRS) { const v = el.getAttribute(a); if (v) { const j = t(v); if (j !== null && j !== v) el.setAttribute(a, j); } }
    if (el.localName === 'a') { const h = el.getAttribute('href'); if (h && ROUTE.test(h)) el.setAttribute('href', `/jp${h}`); }
  };
  const tree = (n) => {
    if (n.nodeType === 3) return text(n);
    if (n.nodeType !== 1 && n.nodeType !== 11) return;
    if (n.nodeType === 1) attrs(n);
    for (let c = n.firstChild; c; c = c.nextSibling) tree(c);
    if (n.shadowRoot) watch(n.shadowRoot);
  };
  const seen = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') text(m.target);
      else if (m.type === 'attributes') attrs(m.target);
      else m.addedNodes.forEach(tree);
    }
  });
  function watch(root) {
    seen.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS, 'href'] });
    tree(root);
  }
  watch(document.documentElement);
  document.addEventListener('DOMContentLoaded', () => tree(document.documentElement), { once: true });

  // names drawn on canvas (the footer's map, the dials)
  for (const P2 of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D]) {
    if (!P2) continue;
    for (const fn of ['fillText', 'strokeText', 'measureText']) {
      const was = P2.prototype[fn];
      P2.prototype[fn] = function (s, ...rest) { return was.call(this, typeof s === 'string' ? window.__jp(s) : s, ...rest); };
    }
  }
})();
