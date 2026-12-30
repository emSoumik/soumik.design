/** the real thing is on screen: its bones (components/Loading.astro) fade and go */
export function leave(host: ParentNode) {
  const b = host.querySelector<HTMLElement>('.bones');
  if (!b) return;
  b.classList.add('is-off');
  setTimeout(() => b.remove(), 320);
}
