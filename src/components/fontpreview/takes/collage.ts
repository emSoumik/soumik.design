// take 3: type collage. mount() runs once on load; return early unless root.dataset.take === '3' (the dev bar can switch takes live,
// so also listen for the 'fp:take' event on root and start or stop). keep motion to transform and opacity, and give it a reduced-motion path.
export function mount(root: HTMLElement) {
  const on = () => root.dataset.take === '3';
  void on;
}
