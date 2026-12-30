// tells a figure when it comes into view and when it leaves. the layout that isn't shown has no size, so it never starts
export function onView(el: Element, tell: (on: boolean) => void, share = .45) {
  let was = false;
  new IntersectionObserver(([e]) => { const on = e.isIntersecting && (e.intersectionRatio >= share || e.intersectionRect.height > innerHeight * .5) && !document.hidden; const off = !e.isIntersecting; if (on && !was) { was = true; tell(true); } else if (off && was) { was = false; tell(false); } }, { threshold: [0, share * .5, share, .8] }).observe(el);
}
