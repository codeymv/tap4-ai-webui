import { describe, expect, it } from 'vitest';

import {
  cacheTtlSeconds,
  edgeCacheKey,
  isCacheableRequest,
  isCacheableResponse,
  publicCacheHeaders,
  withCacheStatus,
} from './edge-html-cache';

describe('edge html cache policy', () => {
  it('accepts anonymous public document requests', () => {
    const url = 'https://getaitools.app/';
    expect(isCacheableRequest(new Request(url))).toBe(true);
    expect(isCacheableRequest(new Request(`${url}ai/chatgpt`, { headers: { Accept: 'text/html' } }))).toBe(true);
    expect(isCacheableRequest(new Request(`${url}category/image/page/2?sort=rating`))).toBe(true);
    expect(isCacheableRequest(new Request(`${url}llms-full.txt`))).toBe(true);
  });

  it('rejects private, authenticated, RSC, and non-public requests', () => {
    const url = 'https://getaitools.app/';
    expect(isCacheableRequest(new Request(url, { method: 'POST' }))).toBe(false);
    expect(isCacheableRequest(new Request(url, { headers: { Cookie: 'session=abc' } }))).toBe(false);
    expect(isCacheableRequest(new Request(url, { headers: { Authorization: 'Bearer token' } }))).toBe(false);
    expect(isCacheableRequest(new Request(url, { headers: { RSC: '1' } }))).toBe(false);
    expect(isCacheableRequest(new Request(`${url}api/auth/me`))).toBe(false);
    expect(isCacheableRequest(new Request(`${url}dashboard`))).toBe(false);
    expect(isCacheableRequest(new Request(`${url}submit`))).toBe(false);
  });

  it('keys cached documents by version and preserves query parameters', () => {
    const key = edgeCacheKey(new Request('https://getaitools.app/category/image?sort=rating'));
    expect(new URL(key.url).searchParams.get('sort')).toBe('rating');
    expect(new URL(key.url).searchParams.get('__edge_cache')).toBe('v1');
    expect(key.method).toBe('GET');
  });

  it('clamps shared cache TTL and rejects non-cacheable headers', () => {
    expect(cacheTtlSeconds('public, s-maxage=1800, stale-while-revalidate=3600')).toBe(1800);
    expect(cacheTtlSeconds('public, s-maxage=7200')).toBe(1800);
    expect(cacheTtlSeconds('public, max-age=300')).toBe(300);
    expect(cacheTtlSeconds('private, no-store')).toBe(0);
    expect(cacheTtlSeconds(null)).toBe(0);
  });

  it('caches public HTML and plain text responses only', () => {
    expect(
      isCacheableResponse(
        new Response('<html />', {
          headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, s-maxage=1800' },
        }),
      ),
    ).toBe(true);
    expect(
      isCacheableResponse(
        new Response('text', { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } }),
      ),
    ).toBe(true);
    expect(
      isCacheableResponse(
        new Response('<html />', { headers: { 'Content-Type': 'text/html', 'Set-Cookie': 'a=b' } }),
      ),
    ).toBe(false);
    expect(
      isCacheableResponse(new Response('<html />', { headers: { 'Content-Type': 'text/html', Vary: 'Cookie' } })),
    ).toBe(false);
    expect(
      isCacheableResponse(new Response('{}', { headers: { 'Content-Type': 'application/json' } })),
    ).toBe(false);
  });

  it('overrides Next.js no-store headers for anonymous public documents', () => {
    expect(publicCacheHeaders('private, no-cache, no-store, max-age=0, must-revalidate')).toEqual({
      ttl: 1800,
      value: 'public, max-age=300, s-maxage=1800',
    });
    expect(publicCacheHeaders('public, max-age=300')).toEqual({
      ttl: 300,
      value: 'public, max-age=300, s-maxage=300',
    });
  });

  it('returns HEAD responses without a body and marks cache status', () => {
    const html = new Response('<html>ok</html>', {
      headers: { 'Content-Type': 'text/html', 'Cache-Control': 'public, s-maxage=600' },
    });
    const miss = withCacheStatus(html, 'MISS', 'GET');
    expect(miss.headers.get('X-Edge-Cache')).toBe('MISS');
    expect(miss.headers.get('Cache-Control')).toBe('public, s-maxage=600');

    const head = withCacheStatus(html.clone(), 'HIT', 'HEAD');
    expect(head.body).toBeNull();
    expect(head.headers.get('X-Edge-Cache')).toBe('HIT');
  });
});
