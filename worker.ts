// eslint-disable-next-line import/extensions -- OpenNext generates this exact module at build time.
import openNextWorker from './.open-next/worker.js';
import {
  cacheTtlSeconds,
  edgeCacheKey,
  isCacheableRequest,
  isCacheableResponse,
  publicCacheHeaders,
  withCacheStatus,
} from './lib/edge-html-cache';
import serveSitemap from './lib/sitemap-snapshot';

const fetchHandler = openNextWorker.fetch!;
type WorkerRequest = Parameters<typeof fetchHandler>[0];

export { DOQueueHandler } from './.open-next/worker.js';

export default {
  async fetch(request: WorkerRequest, env: CloudflareEnv, ctx: ExecutionContext) {
    const edgeCache = typeof caches !== 'undefined' ? (caches as unknown as { default?: Cache }).default : undefined;
    const cacheKey = edgeCache && isCacheableRequest(request) ? edgeCacheKey(request) : null;

    if (edgeCache && cacheKey) {
      const cached = await edgeCache.match(cacheKey);
      if (cached && cacheTtlSeconds(cached.headers.get('cache-control')) > 0) {
        return withCacheStatus(cached, 'HIT', request.method);
      }
    }

    const bucket = env.NEXT_INC_CACHE_R2_BUCKET;
    if (
      bucket &&
      (request.method === 'GET' || request.method === 'HEAD') &&
      new URL(request.url).pathname === '/sitemap.xml'
    ) {
      // Discard cookies, conditional headers and query strings before generating shared XML.
      const url = new URL('/sitemap.xml', request.url);
      const response = await serveSitemap(request.method, bucket, ctx, async () =>
        fetchHandler(new Request(url) as WorkerRequest, env, ctx),
      );
      return request.method === 'GET' && cacheKey && edgeCache && isCacheableResponse(response)
        ? storeEdgeResponse(edgeCache, cacheKey, response, ctx)
        : response;
    }

    const response = await fetchHandler(request, env, ctx);
    return request.method === 'GET' && cacheKey && edgeCache && isCacheableResponse(response)
      ? storeEdgeResponse(edgeCache, cacheKey, response, ctx)
      : response;
  },
  async scheduled(_controller: ScheduledController, env: CloudflareEnv, ctx: ExecutionContext) {
    if (!env.NEXT_PUBLIC_SITE_URL || !env.CRON_SECRET) {
      console.error('Scheduled discovery requires NEXT_PUBLIC_SITE_URL and CRON_SECRET');
      return;
    }
    const request = new Request(new URL('/api/cron/discover', env.NEXT_PUBLIC_SITE_URL), {
      headers: { Authorization: `Bearer ${env.CRON_SECRET}` },
    });
    ctx.waitUntil(
      Promise.resolve(fetchHandler(request as WorkerRequest, env, ctx)).then((response) => {
        if (!response.ok) throw new Error(`Scheduled discovery returned HTTP ${response.status}`);
      }),
    );
  },
};

function storeEdgeResponse(
  edgeCache: Cache,
  cacheKey: Request,
  response: Response,
  ctx: ExecutionContext,
): Response {
  const { value } = publicCacheHeaders(response.headers.get('cache-control'));
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', value);
  const toStore = new Response(response.clone().body, { status: 200, headers });
  ctx.waitUntil(edgeCache.put(cacheKey, toStore).catch(() => undefined));
  return withCacheStatus(new Response(response.body, { status: response.status, headers }), 'MISS', 'GET');
}
