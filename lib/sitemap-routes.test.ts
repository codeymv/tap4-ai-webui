import { describe, expect, it } from 'vitest';

import { intentPages } from './intent-pages';
import { buildSitemapRoutes } from './sitemap-routes';

const SITE = 'https://getaitools.app';

function summary() {
  return {
    categories: [
      { name: 'image', tool_count: 500 },
      { name: 'chatbot', tool_count: 10 },
      { name: 'empty', tool_count: 0 },
    ],
    totalTools: 1000,
    latest: { overall: '2026-12-24T00:00:00Z', byCategory: { image: '2026-12-23T00:00:00Z' } },
  };
}

describe('sitemap route planning', () => {
  it('emits canonical English URLs including /category and all /best/* pages', () => {
    const routes = buildSitemapRoutes(summary(), []);
    const urls = routes.map((entry) => entry.url);

    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.every((url) => url.startsWith(SITE))).toBe(true);
    expect(urls.some((url) => /\/cn\//.test(url) || /\/de\//.test(url))).toBe(false);
    expect(urls).toContain(SITE);
    expect(urls).toContain(`${SITE}/category`);
    expect(urls).toContain(`${SITE}/editorial-methodology`);
    expect(urls).not.toContain(`${SITE}/category/empty`);
    intentPages.forEach(({ slug }) => expect(urls).toContain(`${SITE}/best/${slug}`));
    expect(routes.find((route) => route.url === `${SITE}/category/image`)?.lastModified).toEqual(
      new Date('2026-12-23T00:00:00Z'),
    );
  });

  it('caps deep pagination while keeping page/2 routes and all tool detail pages', () => {
    const routes = buildSitemapRoutes(summary(), [
      { name: 'adobe-com', collection_time: '2026-12-20T00:00:00Z' },
      { name: 'compressgif-net-274', collection_time: '2026-12-20T00:00:00Z' },
      { name: '1harshdixit-github-io-1448', collection_time: '2026-12-20T00:00:00Z' },
    ]);
    const urls = routes.map((entry) => entry.url);

    expect(urls.filter((url) => url.includes('/explore/page/'))).toEqual([
      `${SITE}/explore/page/2`,
      `${SITE}/explore/page/3`,
      `${SITE}/explore/page/4`,
      `${SITE}/explore/page/5`,
    ]);
    expect(urls).toContain(`${SITE}/category/image/page/2`);
    expect(urls).not.toContain(`${SITE}/category/image/page/3`);
    expect(urls).not.toContain(`${SITE}/category/chatbot/page/2`);
    expect(urls).toContain(`${SITE}/ai/adobe-com`);
    expect(urls).toContain(`${SITE}/ai/compressgif-net-274`);
    expect(urls).toContain(`${SITE}/ai/1harshdixit-github-io-1448`);
  });
});
