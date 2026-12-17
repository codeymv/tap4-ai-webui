// eslint-disable-next-line import/extensions -- OpenNext generates this exact module at build time.
import openNextWorker from './.open-next/worker.js';
import serveSitemap from './lib/sitemap-snapshot';

const fetchHandler = openNextWorker.fetch!;
type WorkerRequest = Parameters<typeof fetchHandler>[0];

export { DOQueueHandler, DOShardedTagCache } from './.open-next/worker.js';

export default {
  async fetch(request: WorkerRequest, env: CloudflareEnv, ctx: ExecutionContext) {
    const bucket = env.NEXT_INC_CACHE_R2_BUCKET;
    if (
      bucket &&
      (request.method === 'GET' || request.method === 'HEAD') &&
      new URL(request.url).pathname === '/sitemap.xml'
    ) {
      // Discard cookies, conditional headers and query strings before generating shared XML.
      const url = new URL('/sitemap.xml', request.url);
      return serveSitemap(request.method, bucket, ctx, async () =>
        fetchHandler(new Request(url) as WorkerRequest, env, ctx),
      );
    }
    return fetchHandler(request, env, ctx);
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
