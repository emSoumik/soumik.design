// shared bits for the 404: a loop that sleeps when idle, and small random picks

// call step(now) every frame until it returns false; wake() starts it again. hidden tabs don't tick
export function loop(step) {
  let raf = 0;
  const tick = (t) => { raf = 0; if (step(t)) raf = requestAnimationFrame(tick); };
  return { wake() { if (!raf) raf = requestAnimationFrame(tick); }, stop() { cancelAnimationFrame(raf); raf = 0; } };
}

export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const rnd = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
