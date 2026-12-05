// dev only: every option bar (footer take, visit counter, night mix) stacks in one dock, bottom left, so they never
// pile on each other. each bar has a × that folds it to a small tab; ` (backquote) hides or shows the whole dock, and
// ?bars=0 / ?bars=1 does the same on load. all of it is remembered in this browser
const ALL = 'dev-bars-off';
const ls = (k, v) => {
  try {
    if (v === undefined) return localStorage.getItem(k);
    if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
  } catch {}
  return null;
};

const PILL = 'height:24px;padding:0 8px;border:0;border-radius:6px;background:rgba(12,12,16,.88);color:#eee;font:11px/1 ui-monospace,monospace;cursor:pointer';
let dock = null, keyed = false;

function ensureDock() {
  if (dock) return dock;
  dock = document.createElement('div');
  dock.dataset.devDock = '';
  dock.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:2147483000;display:flex;flex-direction:column;align-items:flex-start;gap:6px;pointer-events:none';
  const q = new URLSearchParams(location.search).get('bars');
  if (q === '0') ls(ALL, '1');
  if (q === '1') ls(ALL, null);
  dock.style.visibility = ls(ALL) === '1' ? 'hidden' : '';
  document.body.append(dock);
  if (!keyed) {
    keyed = true;
    addEventListener('keydown', (e) => {
      if (e.key !== '`' || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, select, textarea, [contenteditable]')) return;
      if (!dock) return;
      const off = dock.style.visibility !== 'hidden';
      dock.style.visibility = off ? 'hidden' : '';
      ls(ALL, off ? '1' : null);
    });
  }
  return dock;
}

// docks a bar the caller built; returns its removal
export function devDock(bar, name) {
  const d = ensureDock();
  const slot = document.createElement('div');
  slot.style.cssText = 'display:flex;align-items:flex-end;gap:4px;pointer-events:auto';
  // the dock places it now, so the bar's own fixed position goes
  Object.assign(bar.style, { position: 'relative', left: '', right: '', top: '', bottom: '', zIndex: '' });
  const shown = bar.style.display;
  const fold = Object.assign(document.createElement('button'), { type: 'button', textContent: '×', title: `hide ${name} (\` hides every bar)` });
  fold.setAttribute('aria-label', `hide ${name} bar`);
  fold.style.cssText = PILL + ';width:24px;padding:0;font-size:14px';
  const tab = Object.assign(document.createElement('button'), { type: 'button', textContent: `${name} ▸` });
  tab.setAttribute('aria-label', `show ${name} bar`);
  tab.style.cssText = PILL + ';opacity:.55';
  const key = `dev-bar-${name}`;
  const set = (hide) => {
    bar.style.display = hide ? 'none' : shown;
    fold.style.display = hide ? 'none' : '';
    tab.style.display = hide ? '' : 'none';
    ls(key, hide ? '1' : null);
  };
  fold.addEventListener('click', () => set(true));
  tab.addEventListener('click', () => set(false));
  set(ls(key) === '1');
  slot.append(bar, fold, tab);
  d.append(slot);
  return () => {
    slot.remove();
    if (dock && !dock.childElementCount) { dock.remove(); dock = null; }
  };
}
