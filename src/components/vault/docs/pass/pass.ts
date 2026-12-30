// the store's pass in a frame, and the one-of-many control. it answers { stage } and { replay }, and says how tall it is
import { leave } from '../../../../lib/bones';
export function pass(host: HTMLElement, title: string, pad: number, tall?: (h: number) => void) {
  const f = document.createElement('iframe');
  f.title = title; f.src = `/assets/work/whyclub/pass/index.html?stage=confirmed&pad=${pad}`;
  let ready = false; const wait: object[] = [];
  const post = (m: object) => f.contentWindow?.postMessage({ wc: 'pass', ...m }, location.origin);
  addEventListener('message', (e) => {
    if (e.source !== f.contentWindow || e.data?.wc !== 'pass') return;
    if (e.data.ready) { ready = true; leave(host); wait.splice(0).forEach(post); }
    if (e.data.height) tall?.(e.data.height);
  });
  // it never scrolls inside: a wheel over it moves this page
  f.addEventListener('load', () => { f.contentDocument?.head.insertAdjacentHTML('beforeend', '<style>html,body{overflow:hidden!important;overscroll-behavior:auto!important;background:none!important}</style>'); });
  host.append(f);
  return { frame: f, send: (m: object) => { if (ready) post(m); else wait.push(m); } };
}
export function choose(sw: HTMLElement, on: (v: string) => void) {
  const keys = [...sw.querySelectorAll<HTMLButtonElement>('button')];
  const pick = (k: HTMLButtonElement) => { keys.forEach((b) => { b.setAttribute('aria-checked', String(b === k)); b.tabIndex = b === k ? 0 : -1; }); on(k.dataset.v!); };
  keys.forEach((k, i) => {
    k.addEventListener('click', () => pick(k));
    k.addEventListener('keydown', (e) => { const by = ({ ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 } as Record<string, number>)[e.key]; if (!by) return; e.preventDefault(); const to = keys[(i + by + keys.length) % keys.length]; to.focus(); pick(to); });
  });
}
