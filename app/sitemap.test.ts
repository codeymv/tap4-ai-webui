import { describe, expect, it, vi } from 'vitest';

import { siteUrlFor } from '../lib/seo';
import sitemap from './sitemap';

vi.mock('@/db/queries', () => ({
  countTools: async () => 13,
  getLatestCollectionTimes: async () => ({ overall: null, byCategory: {} }),
  listCategoriesWithCounts: async () => [
    { name: 'writing', tool_count: 13 },
    { name: 'empty', tool_count: 0 },
  ],
  listSitemapTools: async () => [{ name: 'example.ai #1', collection_time: '2026-01-01' }],
}));
vi.mock('@/lib/constants', () => import('../lib/constants'));
vi.mock('@/lib/intent-pages', () => import('../lib/intent-pages'));
vi.mock('@/lib/seo', () => import('../lib/seo'));
vi.mock('@/lib/tool-path', () => import('../lib/tool-path'));

describe('sitemap', () => {
  it('publishes each canonical English path once, including valid pagination', async () => {
    const entries = await sitemap();
    const urls = entries.map((entry) => entry.url);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).toContain(siteUrlFor('/ai/example.ai%20%231'));
    expect(urls).toContain(siteUrlFor('/explore/page/2'));
    expect(urls).toContain(siteUrlFor('/category/writing/page/2'));
    expect(urls).not.toContain(siteUrlFor('/category/empty'));
    urls.forEach((url) => {
      expect(new URL(url).pathname).not.toMatch(/^\/(en|jp|cn|tw|de|es|pt|fr|ru|admin|query)(\/|$)/);
    });
  });
});
