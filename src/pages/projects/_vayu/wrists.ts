// one tap, passed along: apple's watch knocks, it runs down the line, ours knocks back. once by itself, then whenever you press
import { onView } from './view';
export function wrists(root: HTMLElement) {
  const ours = root.querySelector('.watch')!; let a = 0, z = 0, seen = false;
  const play = () => { clearTimeout(a); clearTimeout(z); root.classList.remove('go'); ours.classList.remove('knock-2'); void root.offsetWidth; root.classList.add('go'); a = window.setTimeout(() => ours.classList.add('knock-2'), 1150); z = window.setTimeout(() => { root.classList.remove('go'); ours.classList.remove('knock-2'); }, 1900); };
  root.addEventListener('click', play); onView(root, (on) => { if (on && !seen) { seen = true; a = window.setTimeout(play, 700); } }, .6);
}
