// a fetch that failed is tried again after 2, 8 and 30 s, or as soon as the connection is back
export const retry = (get, waits = [2000, 8000, 30000]) => get().catch((e) => {
  if (!waits.length) throw e;
  return new Promise((done) => {
    const go = () => { clearTimeout(t); removeEventListener('online', go); done(); };
    const t = setTimeout(go, waits[0]);
    addEventListener('online', go);
  }).then(() => retry(get, waits.slice(1)));
});
