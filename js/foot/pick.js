// PROTOTYPE, dev only: picks which footer take shows (capsule, contact, sheet). ?foot=<name> or the bar in the dev
// dock; remembered in this browser. delete with the losing takes once one is picked
import { devDock } from '../devdock.js';

const TAKES = ['capsule', 'contact', 'sheet'];
const KEY = 'foot-take';

export function pick(root) {
  const q = new URLSearchParams(location.search).get('foot');
  let cur = TAKES.includes(q) ? q : (localStorage.getItem(KEY) || 'capsule');
  if (!TAKES.includes(cur)) cur = 'capsule';
  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;gap:2px;padding:3px;border-radius:8px;background:rgba(12,12,16,.88)';
  const set = (t) => {
    cur = t;
    root.dataset.foot = t;
    localStorage.setItem(KEY, t);
    [...bar.children].forEach((b) => { b.style.background = b.dataset.t === t ? '#fff' : 'transparent'; b.style.color = b.dataset.t === t ? '#111' : '#eee'; });
  };
  TAKES.forEach((t) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: t });
    b.dataset.t = t;
    b.style.cssText = 'height:24px;padding:0 9px;border:0;border-radius:5px;font:11px/1 ui-monospace,monospace;cursor:pointer';
    b.addEventListener('click', () => set(t));
    bar.append(b);
  });
  set(cur);
  devDock(bar, 'footer');
}
