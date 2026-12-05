// dev only: ?slow=4 plays every animation made with element.animate at a quarter speed, and stretches the timers that
// cap them, so a flight can be watched frame by frame
export const SLOW = import.meta.env.DEV ? Math.max(1, Number(new URLSearchParams(location.search).get('slow')) || 1) : 1;
if (SLOW > 1) {
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (this: Element, ...a: Parameters<Element['animate']>) {
    const x = animate.apply(this, a);
    x.updatePlaybackRate(1 / SLOW);
    return x;
  };
}
