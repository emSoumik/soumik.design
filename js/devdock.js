// dev only: a small bar. [page] [options] [×]. both buttons open one plain list where a click does the thing; every
// option bar on the site docks into the second. × or ` hides it to a dot. ← → flip the last picked option, shift ← →
// walk the pages
const OFF = 'dev-bars-off', LAST = 'dev-dock-tab';
const LABEL = { 'night flowers': 'Night flowers', 'night wait': 'Night wait', vault: 'Vault' };
const PAGES = [
  ['Site', [['Home', '/'], ['Projects', '/projects/'], ['Font Preview', '/projects/font-preview/'], ['Vayu', '/projects/vayu/'], ['WhyClub', '/projects/whyclub/'], ['Vault', '/vault/'], ['Blog', '/blog/'], ['About', '/about/'], ['404', '/404']]],
  ['About takes', [4, 5, 6].map((n) => [`About take ${n}`, `/lab/about/${n}/`])],
  ['Blog drafts', [['The part you can\'t screenshot', '/blog/the-part-you-cant-screenshot/'], ['Why a garden', '/blog/why-my-portfolio-is-a-garden/']]],
  ['Home options', [['Footer', '/?pick=Footer'], ['Night wait', '/?pick=night%20wait'], ['Night flowers', '/?pick=night%20flowers']]],
];
const ls = (k, v) => {
  try {
    if (v === undefined) return localStorage.getItem(k);
    if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
  } catch {}
  return null;
};

const CSS = `
[data-dev-dock]{position:fixed;left:12px;bottom:12px;z-index:2147483000;display:flex;flex-direction:column;align-items:flex-start;gap:8px;color:#1d1d1f;font:500 13px/1.2 -apple-system,system-ui,sans-serif;letter-spacing:0;text-transform:none}
[data-dev-dock] [hidden]{display:none!important}
[data-dev-dock] *{box-sizing:border-box}
[data-dev-dock] :is(button,select){font:inherit!important;letter-spacing:0!important;text-transform:none!important;border:0;margin:0;cursor:pointer;color:#1d1d1f}
[data-dev-dock] :is(button,a,select,input):focus-visible{outline:2px solid #0a66ff;outline-offset:-2px}
.dd-bar,.dd-menu,.dd-dot{background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.09),0 8px 24px -8px rgba(0,0,0,.2)}
.dd-bar{display:flex;gap:2px;padding:4px;border-radius:12px}
.dd-bar button{height:36px;padding:0 12px;border-radius:8px!important;background:none;white-space:nowrap}
.dd-bar button[aria-expanded=true]{background:#1d1d1f;color:#fff}
.dd-bar .dd-hide{width:36px;padding:0;font-size:17px!important;color:#77777f}
.dd-dot{width:36px;height:36px;border-radius:18px!important;font-size:11px!important}
.dd-menu{width:312px;max-width:calc(100vw - 24px);max-height:min(60vh,520px);overflow:auto;overscroll-behavior:contain;padding:8px;border-radius:12px}
.dd-menu h4{margin:12px 4px 4px;font:600 12px/1.3 -apple-system,system-ui,sans-serif;letter-spacing:0;text-transform:none;color:#77777f}
.dd-menu h4:first-child,.dd-menu section:first-child h4{margin-top:4px}
.dd-grid,.dd-pop section>div>*:not(.fb){display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px!important}
.dd-pop section>div>*{position:static!important;max-width:100%!important;background:none!important;padding:0!important;border-radius:0!important}
.dd-menu a,.dd-pop button{display:flex!important;align-items:center;justify-content:center;height:auto!important;min-height:34px!important;min-width:0;padding:4px 6px!important;border-radius:8px!important;background:#f3f3f5!important;color:#1d1d1f!important;text-align:center;text-decoration:none;font-size:13px!important}
.dd-menu a::first-letter,.dd-pop button::first-letter{text-transform:uppercase}
.dd-menu a[aria-current=page],.dd-pop button[aria-pressed=true]{background:#1d1d1f!important;color:#fff!important}
.dd-pop .fb{display:grid;grid-template-columns:52px 1fr 40px;gap:8px;align-items:center}
.dd-pop .fb>span,.dd-pop .fb output{color:#77777f}
.dd-pop .fb input{width:100%;accent-color:#1d1d1f}
.dd-pop .fb select{grid-column:2/-1;width:100%;height:32px;border-radius:8px;background:#f3f3f5}
.dd-pop .fb-seg,.dd-pop .fb-act{display:flex;gap:4px}
.dd-pop .fb-seg{grid-column:2/-1}.dd-pop .fb-act{grid-column:1/-1}
.dd-pop .fb-seg button,.dd-pop .fb-act button{flex:1}
@media (hover:hover){.dd-bar button:not([aria-expanded=true]):hover{background:#f0f0f2}.dd-menu a:not([aria-current]):hover,.dd-pop button:not([aria-pressed=true]):hover{background:#e9e9ec!important}}
@media (max-width:640px){[data-dev-dock]{bottom:76px}}`;

let dock = null, ui, keyed = false;
const bars = new Map(), el = (tag, props) => Object.assign(document.createElement(tag), props);

// the bar names the page you're on: its path
function where() {
  const want = location.pathname.replace(/\/?$/, '/');
  let name = 'Pages';
  for (const a of ui.pages.querySelectorAll('a')) {
    const href = a.getAttribute('href'), on = href === want || href + '/' === want;
    if (on) { a.setAttribute('aria-current', 'page'); name = a.dataset.name; } else a.removeAttribute('aria-current');
  }
  ui.page.textContent = name;
}
// one list open at a time: the pages, the options, or neither
function open(which) {
  if (!ui) return;
  for (const [btn, menu] of [[ui.page, ui.pages], [ui.options, ui.pop]]) {
    menu.hidden = menu !== which;
    btn.setAttribute('aria-expanded', String(menu === which));
  }
}
function hide(off) {
  ls(OFF, off ? '1' : null);
  open(null);
  ui.bar.hidden = off; ui.dot.hidden = !off;
}
function turnPage(d) {
  const all = [...ui.pages.querySelectorAll('a')].filter((a) => a.origin === location.origin);
  const i = all.findIndex((a) => a.hasAttribute('aria-current'));
  location.href = all[(i + d + all.length) % all.length].href;
}
function flip(d) {
  const slot = bars.get(ls(LAST)) || [...bars.values()][0];
  const picks = [...(slot?.querySelectorAll('button[aria-pressed]') || [])];
  if (!picks.length || slot.querySelector('input')) return false;
  const i = picks.findIndex((b) => b.getAttribute('aria-pressed') === 'true');
  picks[(i + d + picks.length) % picks.length].click();
  return true;
}

function ensureDock() {
  if (dock) return;
  const picked = new URLSearchParams(location.search).get('pick');
  if (picked) ls(LAST, picked);
  dock = el('div'); dock.dataset.devDock = '';
  dock.innerHTML = `<style>${CSS}</style><div class="dd-menu dd-pages" hidden></div><div class="dd-menu dd-pop" hidden></div>
    <div class="dd-bar" role="toolbar" aria-label="Dev"><button type="button" class="dd-page" aria-expanded="false"></button><button type="button" class="dd-options" aria-expanded="false" hidden>Options</button><button type="button" class="dd-hide" aria-label="Hide the dev bar" title="Hide (\`)">×</button></div>
    <button type="button" class="dd-dot" aria-label="Show the dev bar" title="Show (\`)" hidden>Dev</button>`;
  const q = (s) => dock.querySelector(s);
  ui = { pages: q('.dd-pages'), pop: q('.dd-pop'), bar: q('.dd-bar'), page: q('.dd-page'), options: q('.dd-options'), dot: q('.dd-dot') };
  for (const [title, links] of PAGES) {
    const grid = el('div', { className: 'dd-grid' });
    grid.append(...links.map(([t, href]) => {
      // the other preview servers live on this same machine: a phone reaches them by its address, not localhost
      const a = el('a', { href: href.replace('//localhost:', `//${location.hostname}:`), textContent: t.replace(/^(About take|Loader:) /, '') });
      a.dataset.name = t;
      return a;
    }));
    ui.pages.append(el('h4', { textContent: title }), grid);
  }
  where();
  addEventListener('pageshow', where);
  ui.page.addEventListener('click', () => open(ui.pages.hidden ? ui.pages : null));
  ui.options.addEventListener('click', () => open(ui.pop.hidden ? ui.pop : null));
  q('.dd-hide').addEventListener('click', () => hide(true));
  ui.dot.addEventListener('click', () => hide(false));
  addEventListener('pointerdown', (e) => { if (!dock.contains(e.target)) open(null); });
  const flag = new URLSearchParams(location.search).get('bars');
  if (flag) ls(OFF, flag === '0' ? '1' : null);
  document.body.append(dock);
  hide(ls(OFF) === '1');
  if (keyed) return;
  keyed = true;
  // capture, and stop it there: a bar with its own arrow keys must not move twice
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, select, textarea, [contenteditable]')) return;
    if (e.key === '`') return hide(!ui.bar.hidden);
    if (e.key === 'Escape') return open(null);
    if (ui.bar.hidden || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    const d = e.key === 'ArrowRight' ? 1 : -1;
    if (e.shiftKey) turnPage(d); else if (!flip(d)) return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
}

// the bar with just the page list, for pages that bring no options of their own
export const devBar = ensureDock;

// docks a bar the caller built; returns its removal
export function devDock(bar, name) {
  ensureDock();
  const slot = el('section'), inner = el('div');
  inner.append(bar);
  slot.append(el('h4', { textContent: LABEL[name] || name }), inner);
  slot.addEventListener('click', () => ls(LAST, name), true);
  ui.pop.append(slot); bars.set(name, slot);
  ui.options.hidden = false;
  return () => { slot.remove(); bars.delete(name); if (!bars.size) { ui.options.hidden = true; open(null); } };
}
