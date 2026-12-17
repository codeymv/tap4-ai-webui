// Keep this outside OpenNext's per-build incremental cache so it survives a deploy.
const snapshotKey = 'sitemaps/en-v1.xml';
const refreshAfterMs = 60 * 60 * 1000;
const headers = { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' };

type Bucket = {
  get(key: string): Promise<{ uploaded: Date; body: ReadableStream } | null>;
  put(key: string, xml: string): Promise<unknown>;
};

export default async function serveSitemap(
  method: string,
  bucket: Bucket,
  ctx: Pick<ExecutionContext, 'waitUntil'>,
  generate: () => Promise<Response>,
) {
  const respond = (body: BodyInit, state: string) =>
    new Response(method === 'HEAD' ? null : body, { headers: { ...headers, 'X-Sitemap-Cache': state } });

  async function refresh() {
    const response = await generate();
    if (response.status !== 200 || !response.headers.get('content-type')?.includes('xml')) {
      throw new Error(`Sitemap generation returned HTTP ${response.status} or non-XML content`);
    }
    const xml = await response.text();
    if (!xml.includes('<urlset ') || !xml.includes('<loc>') || !xml.trimEnd().endsWith('</urlset>')) {
      throw new Error('Empty or incomplete sitemap');
    }
    await bucket.put(snapshotKey, xml).catch(() => console.error('Sitemap snapshot write failed'));
    return xml;
  }

  const cached = await bucket.get(snapshotKey).catch(() => {
    console.error('Sitemap snapshot read failed');
    return null;
  });
  if (cached) {
    // Serve first. A Worker resource-limit termination cannot be caught by try/catch.
    const stale = Date.now() - cached.uploaded.getTime() >= refreshAfterMs;
    if (stale) ctx.waitUntil(refresh().catch(() => console.error('Sitemap refresh failed, keeping previous snapshot')));
    return respond(cached.body, stale ? 'stale' : 'hit');
  }

  try {
    return respond(await refresh(), 'miss');
  } catch {
    console.error('Sitemap unavailable without a snapshot');
    return new Response(null, { status: 503, headers: { 'Retry-After': '60', 'Cache-Control': 'no-store' } });
  }
}
