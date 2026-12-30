// one spring for the whole essay. it keeps its speed when it's caught and aimed again, and stops by itself
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface Spring { x: number; v: number; to(target: number, v?: number): void; set(x: number): void }

export function spring(draw: (x: number) => void, k = 320, c = 27, eps = .1): Spring {
  let raf = 0, last = 0, goal = 0;
  const s: Spring = {
    x: 0, v: 0,
    set(x) { cancelAnimationFrame(raf); raf = 0; s.x = x; s.v = 0; draw(x); },
    to(target, v) {
      goal = target;
      if (v !== undefined) s.v = v;
      if (still()) return s.set(target);
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
    },
  };
  function step(now: number) {
    let dt = Math.min(.04, (now - last) / 1000);
    last = now;
    for (; dt > 0; dt -= .004) {
      const h = Math.min(dt, .004);
      s.v += (-k * (s.x - goal) - c * s.v) * h;
      s.x += s.v * h;
    }
    if (Math.abs(s.x - goal) < eps && Math.abs(s.v) < eps * 20) { raf = 0; s.x = goal; s.v = 0; draw(goal); return; }
    draw(s.x);
    raf = requestAnimationFrame(step);
  }
  return s;
}

// how far something gives when it's pulled past its end: easy at first, then less and less
export const give = (over: number, room: number) => Math.sign(over) * (1 - 1 / (Math.abs(over) * .55 / room + 1)) * room;

// the speed of a finger, from its last moments, in px per second
export function speed() {
  let p: [number, number][] = [];
  return {
    add(x: number, t: number) { p.push([x, t]); if (p.length > 8) p.shift(); },
    get(now: number) {
      const q = p.filter(([, t]) => now - t < 90);
      if (q.length < 2) return 0;
      const [a, b] = [q[0], q[q.length - 1]];
      return b[1] > a[1] ? (b[0] - a[0]) / (b[1] - a[1]) * 1000 : 0;
    },
    clear() { p = []; },
  };
}

// run something while an element is on screen, and stop it when it isn't
export function onScreen(el: Element, fn: (on: boolean) => void, threshold = .35) {
  let inView = false, was = false;
  const sync = () => { const on = inView && !document.hidden; if (on !== was) { was = on; fn(on); } };
  new IntersectionObserver((es) => { inView = es[es.length - 1].isIntersecting; sync(); }, { threshold }).observe(el);
  document.addEventListener('visibilitychange', sync);
}
