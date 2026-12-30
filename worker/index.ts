// range worker: static assets answer Range with a full 200, which Safari won't play.
// only the video paths in wrangler.jsonc (run_worker_first) come through here, plus /api/visits and /api/visits/places,
// and / and /about/ for their link previews (preview.ts).

import { preview } from './preview';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  // posthog personal api key (query read) and project id, both secrets
  POSTHOG_KEY?: string;
  POSTHOG_PROJECT_ID?: string;
}

interface Ctx {
  waitUntil(promise: Promise<unknown>): void;
}

// workerd global (not in lib.dom)
declare class FixedLengthStream extends TransformStream<Uint8Array, Uint8Array> {
  constructor(length: number);
}

const IMMUTABLE = 'public, max-age=31536000, immutable';
const REVALIDATE = 'public, max-age=86400, stale-while-revalidate=604800';

const TYPES: Record<string, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
};

type Span = { start: number; end: number } | 'unsatisfiable' | null;

// null = no usable range (serve the whole file); one range only
function parseRange(header: string, size: number): Span {
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (m[1] === '' && m[2] === '')) return null;
  if (m[1] === '') {
    const n = Number(m[2]);
    if (n === 0 || size === 0) return 'unsatisfiable';
    return { start: Math.max(0, size - n), end: size - 1 };
  }
  const start = Number(m[1]);
  if (m[2] !== '' && Number(m[2]) < start) return null;
  if (start >= size) return 'unsatisfiable';
  const end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  return { start, end };
}

// stream bytes [start, end] of body without buffering, and stop reading upstream after end
function slice(body: ReadableStream<Uint8Array>, start: number, end: number) {
  const reader = body.getReader();
  let pos = 0;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) return controller.close();
        const next = pos + value.byteLength;
        let sent = false;
        if (next > start) {
          const from = Math.max(0, start - pos);
          const to = Math.min(value.byteLength, end + 1 - pos);
          controller.enqueue(value.subarray(from, to));
          sent = true;
        }
        pos = next;
        if (pos > end) {
          controller.close();
          await reader.cancel();
          return;
        }
        // one chunk per pull keeps backpressure; skipped chunks keep looping
        if (sent) return;
      }
    },
    cancel: (reason) => reader.cancel(reason),
  });
}

// the assets binding sends no Content-Length, so count bytes once per file version and remember it
const sizes = new Map<string, number>();

async function countBytes(res: Response): Promise<number> {
  if (!res.body) return 0;
  const reader = res.body.getReader();
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return n;
    n += value.byteLength;
  }
}

// home page visits from posthog, for the counter at the bottom of the garden: the totals, a day-by-day count for
// the last four weeks, and the three countries most visitors came from (country only, nothing finer)
const HOME = "event = '$pageview' AND properties.$pathname = '/'";
// a visit is a posthog session (it ends after 30 min of nothing), so refreshes don't count but coming back later does
const VISIT = 'count(DISTINCT properties.$session_id)';
const VISITS_SQL =
  "SELECT " + VISIT + " AS views, count(DISTINCT distinct_id) AS visitors, toString(min(timestamp)) AS since, " +
  "count(DISTINCT properties.$geoip_country_code) AS countries FROM events WHERE " + HOME;
const DAYS_SQL =
  "SELECT toString(toDate(timestamp)) AS d, " + VISIT + " AS n FROM events WHERE " + HOME +
  " AND timestamp >= toStartOfDay(now()) - INTERVAL 27 DAY GROUP BY d ORDER BY d";
const WINDOW = 28;
const FRESH = 10 * 60 * 1000;

function json(body: string, status: number, cache: string, method: string, extra: Record<string, string> = {}) {
  const headers = new Headers({ 'Content-Type': 'application/json', 'Cache-Control': cache, ...extra });
  return new Response(method === 'HEAD' ? null : body, { status, headers });
}

async function hogql(env: Env, query: string, name: string, ms = 9000): Promise<unknown[][]> {
  const res = await fetch(`https://us.posthog.com/api/projects/${encodeURIComponent(env.POSTHOG_PROJECT_ID!)}/query/`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.POSTHOG_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: { kind: 'HogQLQuery', query }, name }),
    signal: AbortSignal.timeout(ms),
  });
  if (!res.ok) throw new Error(`posthog ${res.status}`);
  const data = (await res.json()) as { results?: unknown[][] };
  return data.results ?? [];
}

// the last WINDOW days, oldest first, ending today (or the latest day posthog has, if its clock runs ahead of utc)
function dayRow(rows: unknown[][]): { days: number[]; day: string } | null {
  const byDay = new Map<string, number>();
  for (const [d, n] of rows) if (typeof d === 'string' && Number.isFinite(Number(n))) byDay.set(d.slice(0, 10), Number(n));
  if (!byDay.size) return null;
  const today = new Date().toISOString().slice(0, 10);
  const last = [...byDay.keys()].sort().pop()!;
  const end = new Date((last > today ? last : today) + 'T00:00:00Z');
  const days: number[] = [];
  for (let i = WINDOW - 1; i >= 0; i--) {
    const key = new Date(end.getTime() - i * 86400000).toISOString().slice(0, 10);
    days.push(byDay.get(key) ?? 0);
  }
  return { days, day: end.toISOString().slice(0, 10) };
}

async function queryVisits(env: Env): Promise<string> {
  const [main, daily] = await Promise.allSettled([
    hogql(env, VISITS_SQL, 'home visits'),
    // the extras get less time: the count matters more than its decorations
    hogql(env, DAYS_SQL, 'home visits by day', 3500),
  ]);
  if (main.status !== 'fulfilled') throw main.reason;
  const [views, visitors, since, countries] = main.value[0] ?? [];
  const v = Number(views), u = Number(visitors);
  if (!Number.isFinite(v) || !Number.isFinite(u) || v < 0 || u < 0) throw new Error('bad rows');
  const out: Record<string, unknown> = { views: v, visitors: u, since: typeof since === 'string' ? since.slice(0, 10) : null };
  if (Number(countries) > 0) out.countries = Number(countries);
  if (daily.status === 'fulfilled') Object.assign(out, dayRow(daily.value));
  return JSON.stringify(out);
}

// where visitors are, fetched only when someone opens the counter's card: every country with at least FLOOR
// people since the start (the same span as the line), biggest first. country only, never finer, and nothing under
// the floor, so no single visitor can be picked out
const FLOOR = 5;
const PLACES_SQL =
  "SELECT properties.$geoip_country_code AS c, count(DISTINCT distinct_id) AS n FROM events WHERE " + HOME +
  " AND notEmpty(ifNull(properties.$geoip_country_code, '')) GROUP BY c HAVING n >= " + FLOOR + " ORDER BY n DESC LIMIT 120";

async function queryPlaces(env: Env): Promise<string> {
  // under the 6 s the page waits, so a slow posthog fails here and the stale copy can answer
  const rows = await hogql(env, PLACES_SQL, 'home visits by country', 5000);
  const places = rows
    .map(([c, n]) => [String(c ?? '').toUpperCase(), Number(n) || 0] as const)
    .filter(([c, n]) => /^[A-Z]{2}$/.test(c) && n >= FLOOR);
  return JSON.stringify({ places });
}

// the cache drops entries once their own max-age runs out, so store for a day and judge the 10 minutes here;
// stale entries answer immediately while refreshing in the background (SWR), and /api/visits also warms /places
const BROWSER_CACHE = 'public, max-age=300, stale-while-revalidate=600';

async function refreshVisitsCache(cache: Cache, key: string, env: Env, places: boolean): Promise<string> {
  const body = await (places ? queryPlaces(env) : queryVisits(env));
  const stored = new Response(body, {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=86400', 'X-Fetched-At': String(Date.now()) },
  });
  await cache.put(key, stored).catch(() => {});
  return body;
}

async function warmPlacesCache(cache: Cache, requestUrl: string, env: Env) {
  const pKey = new URL('/api/visits/__cache-places', requestUrl).toString();
  let pCached: Response | undefined;
  try { pCached = await cache.match(pKey); } catch {}
  const pAt = Number(pCached?.headers.get('X-Fetched-At')) || 0;
  if (pCached && Date.now() - pAt < FRESH) return;
  await refreshVisitsCache(cache, pKey, env, true).catch(() => {});
}

async function visits(request: Request, env: Env, ctx: Ctx, places = false): Promise<Response> {
  const method = request.method;
  if (method !== 'GET' && method !== 'HEAD') {
    return json('{"error":"method not allowed"}', 405, 'no-store', method, { Allow: 'GET, HEAD' });
  }
  if (!env.POSTHOG_KEY || !env.POSTHOG_PROJECT_ID) return json('{"error":"not configured"}', 503, 'no-store', method);

  const cache = (caches as unknown as { default: Cache }).default;
  const key = new URL(places ? '/api/visits/__cache-places' : '/api/visits/__cache', request.url).toString();
  let cached: Response | undefined;
  try { cached = await cache.match(key); } catch {}
  const at = Number(cached?.headers.get('X-Fetched-At')) || 0;
  const fresh = !!cached && Date.now() - at < FRESH;

  if (!places) ctx.waitUntil(warmPlacesCache(cache, request.url, env));

  if (cached) {
    if (!fresh) ctx.waitUntil(refreshVisitsCache(cache, key, env, places).catch(() => {}));
    return json(await cached.text(), 200, BROWSER_CACHE, method);
  }

  try {
    const body = await refreshVisitsCache(cache, key, env, places);
    return json(body, 200, BROWSER_CACHE, method);
  } catch {
    return json('{"error":"unavailable"}', 502, 'no-store', method);
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: Ctx): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (path === '/api/visits') return visits(request, env, ctx);
    if (path === '/api/visits/places') return visits(request, env, ctx, true);
    if (request.method !== 'GET' && request.method !== 'HEAD') return env.ASSETS.fetch(request);

    const url = new URL(request.url);
    const ext = url.pathname.split('.').pop() ?? '';
    const type = TYPES[ext];
    // of the rest, only the pages with a link preview that moves come through
    if (!type) return preview(request, env.ASSETS);

    const rangeHeader = request.headers.get('Range');
    const ifRange = request.headers.get('If-Range');

    // always ask the assets binding for the whole file, never a range
    const upstreamHeaders = new Headers(request.headers);
    upstreamHeaders.delete('Range');
    upstreamHeaders.delete('If-Range');
    const fetchFull = (method: string) =>
      env.ASSETS.fetch(new Request(request.url, { method, headers: upstreamHeaders }));
    const upstream = await fetchFull(request.method);

    // 304, 404 and friends pass through
    if (upstream.status !== 200) return upstream;

    const etag = upstream.headers.get('ETag');
    const immutable = /\.v\d+\.(mp4|webm)$/.test(url.pathname);

    const headers = new Headers();
    headers.set('Content-Type', type);
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Cache-Control', immutable ? IMMUTABLE : REVALIDATE);
    if (etag) headers.set('ETag', etag);
    headers.set('X-Content-Type-Options', 'nosniff');

    // a plain GET streams straight through; ranges and HEAD need the size
    if (!rangeHeader && request.method === 'GET') return new Response(upstream.body, { status: 200, headers });

    const key = `${url.pathname}:${etag}`;
    let size = Number(upstream.headers.get('Content-Length')) || sizes.get(key) || 0;
    if (!size) {
      size = await countBytes(await fetchFull('GET'));
      sizes.set(key, size);
      if (sizes.size > 500) sizes.delete(sizes.keys().next().value as string);
    }

    let span: Span = null;
    if (rangeHeader && size > 0) {
      // if-range: only honour the range when the validator still matches
      const stale = ifRange !== null && ifRange !== etag;
      if (!stale) span = parseRange(rangeHeader, size);
    }

    if (span === 'unsatisfiable') {
      headers.set('Content-Range', `bytes */${size}`);
      await upstream.body?.cancel();
      return new Response(null, { status: 416, headers });
    }

    if (span) {
      headers.set('Content-Range', `bytes ${span.start}-${span.end}/${size}`);
      headers.set('Content-Length', String(span.end - span.start + 1));
      if (request.method === 'HEAD' || !upstream.body) {
        await upstream.body?.cancel();
        return new Response(null, { status: 206, headers });
      }
      // fixed length so the client gets a real Content-Length instead of chunked encoding
      const { readable, writable } = new FixedLengthStream(span.end - span.start + 1);
      slice(upstream.body, span.start, span.end).pipeTo(writable).catch(() => {});
      return new Response(readable, { status: 206, headers });
    }

    // no usable range: full response
    headers.set('Content-Length', String(size));
    if (request.method === 'HEAD') {
      await upstream.body?.cancel();
      return new Response(null, { status: 200, headers });
    }
    return new Response(upstream.body, { status: 200, headers });
  },
};
