import { describe, expect, it } from 'vitest';

import createCrawlerStore, { CrawlCandidate } from './store-factory';
import createTestDatabase from './test-d1';

const candidate = {
  attempt_count: 1,
  canonical_url: 'https://example.com/',
  category_name: 'writing',
  description: 'A complete description.',
  detail: '## Complete detail',
  domain: 'example.com',
  id: 1,
  image_url: null,
  source: 'github',
  source_item_id: null,
  status: 'processing',
  title: 'Example',
  url: 'https://example.com/',
} as CrawlCandidate;

const publication = {
  canonicalUrl: candidate.canonical_url,
  categoryName: 'writing',
  description: candidate.description!,
  detail: candidate.detail!,
  imageUrl: null,
  title: candidate.title!,
};

describe('D1 crawler store', () => {
  it('publishes a processed candidate through an atomic D1 batch', async () => {
    const { database, queries } = createTestDatabase((query) => {
      if (query.includes("status = 'processing'")) return [candidate];
      if (query.includes('SELECT name FROM navigation_category')) return [{ name: 'writing' }];
      return [];
    });
    await expect(createCrawlerStore(database).publishCandidate(1, publication)).resolves.toEqual({
      categoryName: 'writing',
      name: 'example-com-1',
      status: 'published',
    });
    expect(queries.some(({ query }) => query.includes('INSERT INTO web_navigation'))).toBe(true);
    expect(queries.some(({ query }) => query.includes("status = 'published'"))).toBe(true);
  });

  it('rejects an inactive category before publication', async () => {
    const { database, queries } = createTestDatabase((query) => {
      if (query.includes("status = 'processing'")) return [candidate];
      return [];
    });
    await expect(createCrawlerStore(database).publishCandidate(1, publication)).rejects.toThrow('invalid_category');
    expect(queries.some(({ query }) => query.includes('INSERT INTO web_navigation'))).toBe(false);
  });

  it('does not publish a candidate that is not in processing state', async () => {
    const { database } = createTestDatabase(() => []);
    await expect(createCrawlerStore(database).publishCandidate(1, publication)).rejects.toThrow(
      'candidate_not_publishable',
    );
  });
});
