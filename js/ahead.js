// while they play in the garden, the rest of the page gets ready behind it: one step at a time, nearest first, each in an
// idle moment and only while the page is still, so it never takes a frame from a flower. safari has no
// requestIdleCallback, so there a step waits out a short pause instead.
// steps: functions, each may return a promise (its files landing), which the next one waits for.
// still(): true when nothing is moving under a finger or on the canvas
const idle = 'requestIdleCallback' in window ? f => requestIdleCallback(f, { timeout: 1500 }) : f => setTimeout(f, 120);

export function ahead(steps, { still = () => true, gap = 60 } = {}) {
  let dead = false, tries = 0;
  const next = async () => {
    if (dead || !steps.length) return;
    // wait for a quiet moment, but not for ever: someone who never stops planting still gets the page (3 s a step)
    if (!still() && tries++ < 12) { setTimeout(() => idle(next), 250); return; }
    tries = 0;
    try { await steps.shift()(); } catch {}
    setTimeout(() => idle(next), gap);
  };
  idle(next);
  return () => { dead = true; };
}

// a lazy picture fetched now, quietly, and decoded, so it's simply there when it's scrolled to
export const warmImage = img => new Promise(res => {
  if (!img || img.complete) return res();
  const done = () => (img.decode ? img.decode().then(res, res) : res());
  img.addEventListener('load', done, { once: true });
  img.addEventListener('error', res, { once: true });
  img.fetchPriority = 'low';
  img.loading = 'eager';
});
