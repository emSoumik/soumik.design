// range worker: static assets answer Range with a full 200, which Safari won't play.
// only the media paths in wrangler.jsonc (run_worker_first) come through here, plus /api/visits and /api/visits/places,
// and / and /about/ for their link previews (preview.ts).

import { preview } from './preview';
import { MEDIA_SIZES } from './media-sizes';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  POSTHOG_KEY?: string;
  POSTHOG_PROJECT_ID?: string;
}

interface Ctx {
  waitUntil(promise: Promise<unknown>): void;
}

declare class FixedLengthStream extends TransformStream<Uint8Array, Uint8Array> {
  constructor(length: number);
}

const IMMUTABLE = 'public, max-age=31536000, immutable';
const REVALIDATE = 'public, max-age=86400, stale-while-revalidate=604800';
const VERSIONED_MEDIA = /(?:[.-])v\d+\.(mp4|webm|m4a)$/;
const NOINDEX_HOST = /(?:^preview\.soumik\.design$|\.workers\.dev$)/;

const TYPES: Record<string, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  m4a: 'audio/mp4',
};

type Span = { start: number; end: number } | 'unsatisfiable' | null;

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
        if (sent) return;
      }
    },
    cancel: (reason) => reader.cancel(reason),
  });
}

// home page visits from posthog, for the footer's sentence and map: totals + countries with >= FLOOR visitors
const HOME = "event = '$pageview' AND properties.$pathname = '/'";
const VISIT = 'count(DISTINCT properties.$session_id)';
const VISITS_SQL =
  'SELECT ' + VISIT + ' AS views, count(DISTINCT distinct_id) AS visitors, toString(min(timestamp)) AS since, ' +
  'count(DISTINCT properties.$geoip_country_code) AS countries FROM events WHERE ' + HOME;
const FLOOR = 5;
const PLACES_SQL =
  "SELECT properties.$geoip_country_code AS c, count(DISTINCT distinct_id) AS n FROM events WHERE " + HOME +
  " AND notEmpty(ifNull(properties.$geoip_country_code, '')) GROUP BY c HAVING n >= " + FLOOR + ' ORDER BY n DESC LIMIT 120';
const FRESH = 10 * 60 * 1000;
const BROWSER_CACHE = 'public, max-age=300, stale-while-revalidate=600';

const inflight = new Map<string, Promise<string>>();

function json(body: string, status: number, cache: string, request: Request, extra: Record<string, string> = {}) {
  const headers = new Headers({
    'Content-Type': 'application/json',
    'Cache-Control': cache,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Strict-Transport-Security': 'max-age=63072000',
    ...extra,
  });
  if (NOINDEX_HOST.test(new URL(request.url).hostname)) headers.set('X-Robots-Tag', 'noindex');
  return new Response(request.method === 'HEAD' ? null : body, { status, headers });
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

async function queryBundle(env: Env): Promise<string> {
  const [main, geo] = await Promise.allSettled([
    hogql(env, VISITS_SQL, 'home visits', 9000),
    hogql(env, PLACES_SQL, 'home visits by country', 5000),
  ]);
  if (main.status !== 'fulfilled') throw main.reason;
  const [views, visitors, since, countries] = main.value[0] ?? [];
  const v = Number(views), u = Number(visitors);
  if (!Number.isFinite(v) || !Number.isFinite(u) || v < 0 || u < 0) throw new Error('bad rows');
  const out: Record<string, unknown> = {
    views: v,
    visitors: u,
    since: typeof since === 'string' ? since.slice(0, 10) : null,
  };
  if (Number(countries) > 0) out.countries = Number(countries);
  if (geo.status === 'fulfilled') {
    const places = geo.value
      .map(([c, n]) => [String(c ?? '').toUpperCase(), Number(n) || 0] as const)
      .filter(([c, n]) => /^[A-Z]{2}$/.test(c) && n >= FLOOR);
    if (places.length) out.places = places;
  }
  return JSON.stringify(out);
}

function refreshBundle(cache: Cache, key: string, env: Env): Promise<string> {
  const existing = inflight.get(key);
  if (existing) return existing;
  const job = queryBundle(env)
    .then(async (body) => {
      const stored = new Response(body, {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=86400',
          'X-Fetched-At': String(Date.now()),
        },
      });
      await cache.put(key, stored).catch(() => {});
      return body;
    })
    .finally(() => {
      inflight.delete(key);
    });
  inflight.set(key, job);
  return job;
}

function placesOnly(bundleJson: string): string {
  try {
    const parsed = JSON.parse(bundleJson) as { places?: unknown[] };
    return JSON.stringify({ places: Array.isArray(parsed.places) ? parsed.places : [] });
  } catch {
    return '{"places":[]}';
  }
}

async function visits(request: Request, env: Env, ctx: Ctx, places = false): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json('{"error":"method not allowed"}', 405, 'no-store', request, { Allow: 'GET, HEAD' });
  }
  if (!env.POSTHOG_KEY || !env.POSTHOG_PROJECT_ID) {
    return json('{"error":"not configured"}', 503, 'no-store', request);
  }

  const cache = (caches as unknown as { default: Cache }).default;
  const key = new URL('/api/visits/__cache-v2', request.url).toString();
  let cached: Response | undefined;
  try { cached = await cache.match(key); } catch {}
  const at = Number(cached?.headers.get('X-Fetched-At')) || 0;
  const fresh = !!cached && Date.now() - at < FRESH;

  if (cached) {
    if (!fresh) ctx.waitUntil(refreshBundle(cache, key, env).catch(() => {}));
    const body = await cached.text();
    return json(places ? placesOnly(body) : body, 200, BROWSER_CACHE, request);
  }

  try {
    const body = await refreshBundle(cache, key, env);
    return json(places ? placesOnly(body) : body, 200, BROWSER_CACHE, request);
  } catch {
    return json('{"error":"unavailable"}', 502, 'no-store', request);
  }
}

function buildMediaHeaders(upstreamHeaders: Headers, type: string, pathname: string, size: number): Headers {
  const headers = new Headers(upstreamHeaders);
  headers.set('Content-Type', type);
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Cache-Control', VERSIONED_MEDIA.test(pathname) ? IMMUTABLE : REVALIDATE);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.delete('Content-Encoding');
  headers.delete('Content-Range');
  if (size > 0) headers.set('Content-Length', String(size));
  return headers;
}

function resolveSpan(rangeHeader: string | null, ifRange: string | null, etag: string | null, size: number): Span {
  if (!rangeHeader || size <= 0) return null;
  if (ifRange !== null && ifRange !== etag) return null;
  return parseRange(rangeHeader, size);
}

function respondStream(
  method: string,
  body: ReadableStream<Uint8Array> | null,
  headers: Headers,
  span: Span,
  size: number,
  ctx: Ctx,
): Response {
  if (span === 'unsatisfiable') {
    headers.set('Content-Range', `bytes */${size}`);
    headers.delete('Content-Length');
    if (body) ctx.waitUntil(body.cancel().catch(() => {}));
    return new Response(null, { status: 416, headers });
  }
  if (span) {
    const len = span.end - span.start + 1;
    headers.set('Content-Range', `bytes ${span.start}-${span.end}/${size}`);
    headers.set('Content-Length', String(len));
    if (method === 'HEAD' || !body) {
      if (body) ctx.waitUntil(body.cancel().catch(() => {}));
      return new Response(null, { status: 206, headers });
    }
    const { readable, writable } = new FixedLengthStream(len);
    ctx.waitUntil(slice(body, span.start, span.end).pipeTo(writable).catch(() => {}));
    return new Response(readable, { status: 206, headers });
  }
  headers.set('Content-Length', String(size));
  if (method === 'HEAD' || !body) {
    if (body) ctx.waitUntil(body.cancel().catch(() => {}));
    return new Response(null, { status: 200, headers });
  }
  const { readable, writable } = new FixedLengthStream(size);
  ctx.waitUntil(body.pipeTo(writable).catch(() => {}));
  return new Response(readable, { status: 200, headers });
}

function respondBuffer(method: string, buf: Uint8Array, headers: Headers, span: Span): Response {
  const size = buf.byteLength;
  if (span === 'unsatisfiable') {
    headers.set('Content-Range', `bytes */${size}`);
    headers.delete('Content-Length');
    return new Response(null, { status: 416, headers });
  }
  if (span) {
    const part = buf.subarray(span.start, span.end + 1);
    headers.set('Content-Range', `bytes ${span.start}-${span.end}/${size}`);
    headers.set('Content-Length', String(part.byteLength));
    return new Response(method === 'HEAD' ? null : part, { status: 206, headers });
  }
  headers.set('Content-Length', String(size));
  return new Response(method === 'HEAD' ? null : buf, { status: 200, headers });
}

async function serveMedia(request: Request, url: URL, type: string, env: Env, ctx: Ctx): Promise<Response> {
  const rawRange = request.headers.get('Range');
  const knownSize = MEDIA_SIZES[url.pathname] || 0;
  // RFC 9110: ignore syntactically invalid or multi-part Range headers (serve 200 full)
  const rangeHeader = rawRange && parseRange(rawRange, knownSize || Number.MAX_SAFE_INTEGER) !== null ? rawRange : null;
  const ifRange = request.headers.get('If-Range');
  const cache = (caches as unknown as { default: Cache }).default;
  const cacheKey = new Request(url.origin + url.pathname, { method: 'GET' });

  // on Cloudflare edge, caches.default.match(request) slices cached 200+Content-Length responses in C++ (O(1))
  const matchReq = rangeHeader && request.method === 'GET' ? request : cacheKey;
  let cached: Response | undefined;
  try {
    cached = await cache.match(matchReq);
  } catch {}

  if (cached) {
    // guard If-Range mismatch (Miniflare's Cache API ignores If-Range on cached Range matches)
    if (rangeHeader && ifRange !== null && cached.headers.get('ETag') !== ifRange) {
      if (cached.status !== 200) {
        if (cached.body) ctx.waitUntil(cached.body.cancel().catch(() => {}));
        const full = await cache.match(cacheKey).catch(() => undefined);
        if (full) {
          if (request.method === 'HEAD') {
            if (full.body) ctx.waitUntil(full.body.cancel().catch(() => {}));
            return new Response(null, { status: 200, headers: full.headers });
          }
          return full;
        }
        cached = undefined;
      }
    }
  }

  if (cached) {
    if (!rangeHeader) {
      if (request.method === 'HEAD') {
        if (cached.body) ctx.waitUntil(cached.body.cancel().catch(() => {}));
        return new Response(null, { status: 200, headers: cached.headers });
      }
      return cached;
    }
    if (cached.status === 206 || cached.status === 416) {
      if (request.method === 'HEAD') {
        if (cached.body) ctx.waitUntil(cached.body.cancel().catch(() => {}));
        return new Response(null, { status: cached.status, headers: cached.headers });
      }
      return cached;
    }
    if (cached.status === 200) {
      const cSize = Number(cached.headers.get('Content-Length')) || knownSize;
      if (cSize > 0) {
        const cHeaders = new Headers(cached.headers);
        const span = resolveSpan(rangeHeader, ifRange, cHeaders.get('ETag'), cSize);
        return respondStream(request.method, cached.body, cHeaders, span, cSize, ctx);
      }
    }
    if (cached.body) ctx.waitUntil(cached.body.cancel().catch(() => {}));
  }

  const upstreamHeaders = new Headers(request.headers);
  upstreamHeaders.delete('Range');
  upstreamHeaders.delete('If-Range');
  const upstreamMethod = request.method === 'HEAD' && knownSize > 0 ? 'HEAD' : 'GET';
  const upstream = await env.ASSETS.fetch(new Request(request.url, { method: upstreamMethod, headers: upstreamHeaders }));

  if (upstream.status !== 200) return upstream;

  const size = Number(upstream.headers.get('Content-Length')) || knownSize;
  const headers = buildMediaHeaders(upstream.headers, type, url.pathname, size);
  const etag = headers.get('ETag');

  // unmanifested fallback: read once rather than fetching ASSETS twice
  if (!size) {
    const buf = new Uint8Array(await upstream.arrayBuffer());
    headers.set('Content-Length', String(buf.byteLength));
    ctx.waitUntil(cache.put(cacheKey, new Response(buf, { status: 200, headers: new Headers(headers) })).catch(() => {}));
    const span = resolveSpan(rangeHeader, ifRange, etag, buf.byteLength);
    return respondBuffer(request.method, buf, headers, span);
  }

  const span = resolveSpan(rangeHeader, ifRange, etag, size);
  if (request.method === 'HEAD' || !upstream.body) {
    return respondStream('HEAD', upstream.body, headers, span, size, ctx);
  }

  const [toCache, toClient] = upstream.body.tee();
  const cachePipe = new FixedLengthStream(size);
  ctx.waitUntil(toCache.pipeTo(cachePipe.writable).catch(() => {}));
  ctx.waitUntil(
    cache.put(cacheKey, new Response(cachePipe.readable, { status: 200, headers: new Headers(headers) })).catch(() => {}),
  );

  return respondStream('GET', toClient, headers, span, size, ctx);
}

export default {
  async fetch(request: Request, env: Env, ctx: Ctx): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/visits') return visits(request, env, ctx);
    if (url.pathname === '/api/visits/places') return visits(request, env, ctx, true);
    if (request.method !== 'GET' && request.method !== 'HEAD') return env.ASSETS.fetch(request);

    const ext = url.pathname.split('.').pop() ?? '';
    const type = TYPES[ext];
    if (!type) return preview(request, env.ASSETS);

    return serveMedia(request, url, type, env, ctx);
  },
};
