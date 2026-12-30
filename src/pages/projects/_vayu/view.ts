// tells a figure when it comes into view and when it leaves. the layout that isn't shown has no size, so it never starts
export function onView(el: Element, tell: (on: boolean) => void, share = .45) {
  let inView = false, was = false;
  const sync = () => {
    const on = inView && !document.hidden;
    if (on !== was) { was = on; tell(on); }
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && (e.intersectionRatio >= share || e.intersectionRect.height > innerHeight * .5)) inView = true;
    else if (!e.isIntersecting) inView = false;
    sync();
  }, { threshold: [0, share * .5, share, .8] }).observe(el);
  document.addEventListener('visibilitychange', sync);
}
