// home page visits for the footer's counter, from /api/visits (a worker asking posthog), or null when it can't say:
// { views, visitors, since, countries?, places? }. fetched once per page load; in dev it's mock numbers,
// overridable with ?visits=views,visitors

const MOCK = { views: 12431, visitors: 4208, since: '2026-11-14', countries: 24 };
const FLOOR = 5;
const STORE = 'sf:visits:v2';
const TTL = 5 * 60 * 1000;
let memo;

function readCache() {
  try {
    const raw = JSON.parse(sessionStorage.getItem(STORE) || 'null');
    if (raw && Date.now() - raw.t < TTL) return clean(raw.d);
  } catch {}
  return null;
}
function writeCache(d) {
  try { sessionStorage.setItem(STORE, JSON.stringify({ t: Date.now(), d })); } catch {}
}

function cleanPlaces(list) {
  if (!Array.isArray(list)) return null;
  const places = list
    .filter((p) => Array.isArray(p) && /^[A-Z]{2}$/.test(p[0]) && Number(p[1]) >= FLOOR)
    .map(([c, n]) => [c, Math.round(Number(n))])
    .sort((a, b) => b[1] - a[1]);
  return places.length ? places : null;
}

// numbers only, uniques never above views, and nothing at all rather than a zero
function clean(d) {
  const views = Math.round(Number(d?.views)), visitors = Math.round(Number(d?.visitors));
  if (!Number.isFinite(views) || !Number.isFinite(visitors) || views < 1 || visitors < 1) return null;
  const since = typeof d.since === 'string' && /^\d{4}-\d\d-\d\d/.test(d.since) ? d.since.slice(0, 10) : null;
  const out = { views, visitors: Math.min(visitors, views), since };
  const countries = Math.round(Number(d.countries));
  if (countries >= 1) out.countries = countries;
  const places = cleanPlaces(d.places);
  if (places) out.places = places;
  return out;
}

async function load() {
  if (import.meta.env.DEV || import.meta.env.PUBLIC_PREVIEW) {
    const q = new URLSearchParams(location.search).get('visits');
    if (!q) return clean(MOCK);
    const [views, visitors] = q.split(',').map(Number);
    const few = views < 40;
    return clean({ ...MOCK, views, visitors: visitors || Math.round(views / 3), countries: few ? Math.min(3, MOCK.countries) : MOCK.countries });
  }
  const hit = readCache();
  if (hit) return hit;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch('/api/visits', { signal: ctrl.signal });
    const out = res.ok ? clean(await res.json()) : null;
    if (out) writeCache(out);
    return out;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export const getVisits = () => (memo ||= load().then((d) => { if (!d) memo = null; return d; }));

// cloudflare's line about this request, which names the visitor's country ('' where there's none to ask)
let line;
export const getTrace = () => (line ||= fetch('/cdn-cgi/trace', { signal: AbortSignal.timeout(2500) }).then((r) => r.text()).catch(() => ''));
