const PUBLIC_PATH =
  /^\/(?:$|ai\/[^/]+|best\/[^/]+|category(?:\/[^/]+(?:\/page\/\d+)?)?|explore(?:\/page\/\d+)?|query\/[^/]+|llms(?:-full)?\.txt|sitemap\.xml)$/;

const CACHE_VERSION = 'v1';
const MAX_TTL_SECONDS = 1800;
const DEFAULT_TTL_SECONDS = 1800;
const BROWSER_TTL_SECONDS = 300;

export function isCacheableRequest(request: Request): boolean {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false;
  if (request.headers.has('cookie') || request.headers.has('authorization') || request.headers.has('rsc')) return false;

  const url = new URL(request.url);
  if (!PUBLIC_PATH.test(url.pathname)) return false;

  const accept = request.headers.get('accept') || '';
  return !accept || accept.includes('text/html') || accept.includes('*/*');
}

export function edgeCacheKey(request: Request): Request {
  const url = new URL(request.url);
  url.searchParams.set('__edge_cache', CACHE_VERSION);
  return new Request(url.toString(), {
    method: 'GET',
    headers: { Accept: request.headers.get('accept') || 'text/html' },
  });
}

export function cacheTtlSeconds(cacheControl: string | null): number {
  if (!cacheControl) return 0;
  const lower = cacheControl.toLowerCase();
  if (lower.includes('no-store') || lower.includes('private') || lower.includes('no-cache')) return 0;
  const shared = lower.match(/s-maxage=(\d+)/);
  const general = lower.match(/max-age=(\d+)/);
  const raw = Number(shared?.[1] ?? general?.[1] ?? 0);
  return Math.min(MAX_TTL_SECONDS, Math.max(0, raw));
}

export function publicCacheHeaders(cacheControl: string | null): { ttl: number; value: string } {
  const ttl = cacheTtlSeconds(cacheControl) || DEFAULT_TTL_SECONDS;
  return { ttl, value: `public, max-age=${BROWSER_TTL_SECONDS}, s-maxage=${ttl}` };
}

export function isCacheableResponse(response: Response): boolean {
  if (response.status !== 200) return false;
  if (response.headers.has('set-cookie')) return false;
  if ((response.headers.get('vary') || '').toLowerCase().includes('cookie')) return false;
  const contentType = response.headers.get('content-type') || '';
  return (
    contentType.includes('text/html') ||
    contentType.includes('text/plain') ||
    contentType.includes('application/xml')
  );
}

export function withCacheStatus(response: Response, status: 'HIT' | 'MISS', method: string): Response {
  const headers = new Headers(response.headers);
  headers.set('X-Edge-Cache', status);
  return new Response(method === 'HEAD' ? null : response.body, { status: response.status, headers });
}
