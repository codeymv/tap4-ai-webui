import { afterEach, describe, expect, it, vi } from 'vitest';

import serveSitemap from './sitemap-snapshot';

const xml =
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://getaitools.app</loc></url></urlset>';
const generated = () => new Response(xml, { headers: { 'Content-Type': 'application/xml' } });

function fixture(age?: number) {
  const saved = age === undefined ? null : { uploaded: new Date(Date.now() - age), body: generated().body! };
  const bucket = { get: vi.fn().mockResolvedValue(saved), put: vi.fn().mockResolvedValue(undefined) };
  const ctx = { waitUntil: vi.fn() };
  const generate = vi.fn(async () => generated());
  const serve = (method = 'GET') => serveSitemap(method, bucket, ctx, generate);
  return { serve, bucket, ctx, generate };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('sitemap snapshots', () => {
  it('saves a valid XML response on a cold request', async () => {
    const { serve, bucket } = fixture();
    const response = await serve();
    expect(await response.text()).toBe(xml);
    expect(bucket.put).toHaveBeenCalledWith('sitemaps/en-v1.xml', xml);
  });

  it.each(['GET', 'HEAD'])('serves a fresh snapshot without invoking Next for %s', async (method) => {
    const { serve, generate, ctx } = fixture(1000);
    const response = await serve(method);
    expect(response.headers.get('content-type')).toContain('application/xml');
    expect(await response.text()).toBe(method === 'HEAD' ? '' : xml);
    expect(generate).not.toHaveBeenCalled();
    expect(ctx.waitUntil).not.toHaveBeenCalled();
  });

  it('refreshes stale XML in the background', async () => {
    const { serve, ctx, bucket } = fixture(3600001);
    expect((await serve()).headers.get('x-sitemap-cache')).toBe('stale');
    await ctx.waitUntil.mock.calls[0][0];
    expect(bucket.put).toHaveBeenCalledOnce();
  });

  it.each([
    new Response('worker unavailable', { status: 503 }),
    new Response('<html>Error</html>'),
    new Response('<urlset xmlns="x"><url><loc>partial', { headers: { 'Content-Type': 'application/xml' } }),
  ])('keeps the last good snapshot on a failed or truncated refresh', async (result) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { serve, generate, bucket, ctx } = fixture(3600001);
    generate.mockResolvedValue(result);
    expect(await (await serve()).text()).toEqual(xml);
    await ctx.waitUntil.mock.calls[0][0];
    expect(bucket.put).not.toHaveBeenCalled();
  });

  it('returns a retryable error on cold generation failure', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { serve, generate, bucket } = fixture();
    generate.mockRejectedValue(new Error('D1 unavailable'));
    const response = await serve();
    expect(response.status).toBe(503);
    expect(response.headers.get('retry-after')).toBe('60');
    expect(bucket.put).not.toHaveBeenCalled();
  });

  it('can serve generated XML when storage is unavailable', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { serve, bucket } = fixture();
    bucket.get.mockRejectedValue(new Error('R2 unavailable'));
    bucket.put.mockRejectedValue(new Error('R2 unavailable'));
    expect(await (await serve()).text()).toBe(xml);
  });
});
