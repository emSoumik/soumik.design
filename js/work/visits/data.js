// home page visits: { views, visitors, since } from /api/visits (a worker asking posthog), or null when it can't say.
// fetched once per page load; in dev it's mock numbers, overridable with ?visits=views,visitors

const MOCK = { views: 12431, visitors: 4208, since: '2026-11-14' };
let memo;

// numbers only, uniques never above views, and nothing at all rather than a zero
function clean(d) {
  const views = Math.round(Number(d?.views)), visitors = Math.round(Number(d?.visitors));
  if (!Number.isFinite(views) || !Number.isFinite(visitors) || views < 1 || visitors < 1) return null;
  const since = typeof d.since === 'string' && /^\d{4}-\d\d-\d\d/.test(d.since) ? d.since.slice(0, 10) : null;
  return { views, visitors: Math.min(visitors, views), since };
}

async function load() {
  if (import.meta.env.DEV) {
    const q = new URLSearchParams(location.search).get('visits');
    if (!q) return MOCK;
    const [views, visitors] = q.split(',').map(Number);
    return clean({ views, visitors: visitors || Math.round(views / 3), since: MOCK.since });
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4000);
  try {
    const res = await fetch('/api/visits', { signal: ctrl.signal });
    return res.ok ? clean(await res.json()) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export const getVisits = () => (memo ||= load());
