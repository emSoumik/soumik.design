// dev only: one small "Dev" button, bottom left, and one panel over it. every option bar on the page is a tab in that
// panel, one shown at a time. ` (backquote) hides or shows the lot, and ?bars=0 / ?bars=1 does the same on load. what's
// open, and which tab, is remembered in this browser
const ALL = 'dev-bars-off', OPEN = 'dev-dock-open', TAB = 'dev-dock-tab';
const LABEL = { 'night flowers': 'Flowers', 'night wait': 'Loader', socials: 'Socials', vault: 'Vault', about: 'About' };
const ls = (k, v) => {
  try {
    if (v === undefined) return localStorage.getItem(k);
    if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
  } catch {}
  return null;
};

// one look for whatever a bar brings: it wins over the bars' own inline type and sizes
const CSS = `
[data-dev-dock]{position:fixed;left:12px;bottom:12px;z-index:2147483000;display:flex;flex-direction:column;align-items:flex-start;gap:8px;color:#f2f2f4;font:500 13px/1.2 var(--allo,system-ui),system-ui,sans-serif;pointer-events:none}
[data-dev-dock][hidden],[data-dev-dock] [hidden]{display:none!important}
[data-dev-dock] button,[data-dev-dock] select{height:28px!important;min-width:28px;padding:0 10px!important;border:0;border-radius:7px!important;font:inherit!important;cursor:pointer}
[data-dev-dock] :is(button,select,input):focus-visible{outline:2px solid #8fb4ff;outline-offset:1px}
.dd-toggle,.dd-panel{pointer-events:auto;background:#17171b;box-shadow:0 0 0 1px rgba(255,255,255,.09),0 8px 24px rgba(0,0,0,.28)}
.dd-toggle{color:#f2f2f4;height:32px!important;border-radius:9px!important}
.dd-toggle[aria-expanded=true]{background:#f2f2f4;color:#17171b}
.dd-panel{box-sizing:border-box;width:288px;max-width:calc(100vw - 24px);padding:12px;border-radius:14px}
.dd-tabs{display:flex;gap:2px;margin:-4px -4px 12px}
.dd-tabs button{flex:1;background:none;color:#9b9ba3}
.dd-tabs button[aria-selected=true]{color:#f2f2f4;background:rgba(255,255,255,.09)}
.dd-body>*{position:static!important;max-width:100%!important}`;

let dock = null, panel, tabs, body, toggle, keyed = false;
const bars = new Map();

function paint() {
  const open = ls(OPEN) === '1', names = [...bars.keys()].sort((a, b) => (b === 'night flowers') - (a === 'night flowers')), now = bars.has(ls(TAB)) ? ls(TAB) : names[0];
  panel.hidden = !open; toggle.setAttribute('aria-expanded', String(open));
  tabs.hidden = names.length < 2;
  tabs.replaceChildren(...names.map((n) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: LABEL[n] || n });
    b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(n === now));
    b.addEventListener('click', () => { ls(TAB, n); paint(); tabs.querySelector('[aria-selected=true]')?.focus(); });
    return b;
  }));
  for (const [n, slot] of bars) slot.hidden = n !== now;
}

function ensureDock() {
  if (dock) return;
  dock = document.createElement('div'); dock.dataset.devDock = '';
  dock.innerHTML = `<style>${CSS}</style><div class="dd-panel" id="dd-panel"><div class="dd-tabs" role="tablist" aria-label="Dev options"></div><div class="dd-body"></div></div><button type="button" class="dd-toggle" aria-controls="dd-panel" title="Press \` to hide">Dev</button>`;
  panel = dock.querySelector('.dd-panel'); tabs = dock.querySelector('.dd-tabs'); body = dock.querySelector('.dd-body'); toggle = dock.querySelector('.dd-toggle');
  toggle.addEventListener('click', () => { ls(OPEN, ls(OPEN) === '1' ? null : '1'); paint(); });
  const q = new URLSearchParams(location.search).get('bars');
  if (q === '0') ls(ALL, '1');
  if (q === '1') ls(ALL, null);
  dock.hidden = ls(ALL) === '1';
  document.body.append(dock);
  if (keyed) return;
  keyed = true;
  addEventListener('keydown', (e) => {
    if (!dock || e.key !== '`' || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input:not([type=range]), textarea, [contenteditable]')) return;
    dock.hidden = !dock.hidden;
    ls(ALL, dock.hidden ? '1' : null);
  });
}

// docks a bar the caller built; returns its removal
export function devDock(bar, name) {
  ensureDock();
  const slot = document.createElement('div');
  slot.append(bar); body.append(slot); bars.set(name, slot);
  paint();
  return () => {
    slot.remove(); bars.delete(name);
    if (bars.size) paint(); else { dock.remove(); dock = null; }
  };
}
