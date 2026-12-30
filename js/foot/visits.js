// home page visits for the footer's counter, from /api/visits (a worker asking posthog), or null when it can't say:
// { views, visitors, since, countries?, days? (daily views, oldest first), day? (the last day) }.
// fetched once per page load; in dev it's mock numbers, overridable with ?visits=views,visitors

const MOCK = { views: 12431, visitors: 4208, since: '2026-11-14', countries: 24 };

// dev: a believable month (a launch spike, quieter weekends) that adds up to the views, ending today
function mockDays(views, since) {
  const end = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00Z');
  const start = new Date(since + 'T00:00:00Z');
  const n = Math.max(2, Math.min(28, Math.round((end - start) / 864e5) + 1));
  const w = Array.from({ length: n }, (_, i) => {
    const dow = new Date(end - (n - 1 - i) * 864e5).getUTCDay();
    const weekend = dow === 0 || dow === 6 ? .62 : 1;
    const spike = 1 + 1.3 * Math.exp(-((i - 2) ** 2) / 2.5) + .6 * Math.exp(-((i - 13) ** 2) / 1.6) + i * .012;
    return weekend * spike * (1 + .18 * Math.sin(i * 1.7));
  });
  const sum = w.reduce((a, b) => a + b, 0);
  const days = w.map((x) => Math.round((x / sum) * views));
  days[days.length - 1] += views - days.reduce((a, b) => a + b, 0);
  return { days: Array(28 - n).fill(0).concat(days), day: end.toISOString().slice(0, 10) };
}
const STORE = 'sf:visits:v1';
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

// numbers only, uniques never above views, and nothing at all rather than a zero
function clean(d) {
  const views = Math.round(Number(d?.views)), visitors = Math.round(Number(d?.visitors));
  if (!Number.isFinite(views) || !Number.isFinite(visitors) || views < 1 || visitors < 1) return null;
  const since = typeof d.since === 'string' && /^\d{4}-\d\d-\d\d/.test(d.since) ? d.since.slice(0, 10) : null;
  const out = { views, visitors: Math.min(visitors, views), since };
  const countries = Math.round(Number(d.countries));
  if (countries >= 1) out.countries = countries;
  if (Array.isArray(d.days) && d.days.length >= 2 && d.days.length <= 60 && typeof d.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(d.day)) {
    const days = d.days.map((n) => Math.max(0, Math.round(Number(n)) || 0));
    if (days.some((n) => n > 0)) { out.days = days; out.day = d.day; }
  }
  return out;
}

async function load() {
  if ((import.meta.env.DEV || import.meta.env.PUBLIC_PREVIEW)) {
    const q = new URLSearchParams(location.search).get('visits');
    if (!q) return clean({ ...MOCK, ...mockDays(MOCK.views, MOCK.since) });
    const [views, visitors] = q.split(',').map(Number);
    const few = views < 40;
    return clean({ ...MOCK, views, visitors: visitors || Math.round(views / 3), countries: few ? Math.min(3, MOCK.countries) : MOCK.countries, ...mockDays(views, MOCK.since) });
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
