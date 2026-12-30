// where the visitors are, for the card's map: [code, people] for every country with at least FLOOR people, biggest
// first, from /api/visits/places. fetched only when someone reaches for the line, once per page; null when it can't
// say (and then the next reach asks again). in dev it's mock numbers spread over the same people the line counts
import { getVisits } from '../visits.js';

const FLOOR = 5;
const STORE = 'sf:places:v1';
const TTL = 5 * 60 * 1000;
let memo;

function readCache() {
  try {
    const raw = JSON.parse(sessionStorage.getItem(STORE) || 'null');
    if (raw && Date.now() - raw.t < TTL) return clean({ places: raw.p });
  } catch {}
  return null;
}
function writeCache(places) {
  try { sessionStorage.setItem(STORE, JSON.stringify({ t: Date.now(), p: places })); } catch {}
}

function clean(d) {
  if (!Array.isArray(d?.places)) return null;
  const places = d.places
    .filter((p) => Array.isArray(p) && /^[A-Z]{2}$/.test(p[0]) && Number(p[1]) >= FLOOR)
    .map(([c, n]) => [c, Math.round(Number(n))])
    .sort((a, b) => b[1] - a[1]);
  return places.length ? places : null;
}

// dev: a believable spread, as many countries as the line says, never more people than it counts
const SHARE = [['IN', .34], ['US', .2], ['DE', .07], ['GB', .06], ['NL', .04], ['CA', .035], ['SG', .03], ['JP', .025], ['FR', .02], ['AU', .02],
  ['BR', .015], ['ES', .012], ['SE', .01], ['AE', .01], ['ID', .008], ['PL', .008], ['IT', .007], ['KR', .006], ['MX', .006], ['ZA', .005],
  ['NG', .004], ['PT', .004], ['IE', .004], ['NZ', .003], ['AR', .003], ['TR', .003], ['VN', .002], ['KE', .002], ['FI', .002], ['CH', .002]];
function mock(v) {
  if (!v) return null;
  const n = Math.min(SHARE.length, v.countries || SHARE.length);
  return clean({ places: SHARE.slice(0, n).map(([c, x]) => [c, Math.round(x * v.visitors)]) });
}

async function load() {
  if (import.meta.env.DEV || import.meta.env.PUBLIC_PREVIEW) {
    await new Promise((r) => setTimeout(r, 260)); // a little latency, so the loading state gets seen in dev
    return mock(await getVisits());
  }
  const hit = readCache();
  if (hit) return hit;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch('/api/visits/places', { signal: ctrl.signal });
    const out = res.ok ? clean(await res.json()) : null;
    if (out) writeCache(out);
    return out;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export const getPlaces = () => (memo ||= load().then((d) => { if (!d) memo = null; return d; }));
