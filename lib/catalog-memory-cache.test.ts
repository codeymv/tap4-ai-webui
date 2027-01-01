import { describe, expect, it } from 'vitest';

import { invalidateCatalogMemoryCache, withCatalogMemoryCache } from './catalog-memory-cache';

describe('catalog memory cache', () => {
  it('reuses in-isolate values within TTL and reloads after invalidation', async () => {
    invalidateCatalogMemoryCache();
    let loads = 0;
    const load = async () => {
      loads += 1;
      return { total: loads };
    };

    const first = await withCatalogMemoryCache('summary', 60_000, load);
    const second = await withCatalogMemoryCache('summary', 60_000, load);
    expect(first.total).toBe(1);
    expect(second.total).toBe(1);
    expect(loads).toBe(1);

    invalidateCatalogMemoryCache();
    const third = await withCatalogMemoryCache('summary', 60_000, load);
    expect(third.total).toBe(2);
    expect(loads).toBe(2);
  });

  it('reloads expired entries', async () => {
    invalidateCatalogMemoryCache();
    let loads = 0;
    const load = async () => {
      loads += 1;
      return loads;
    };

    expect(await withCatalogMemoryCache('tags', -1, load)).toBe(1);
    expect(await withCatalogMemoryCache('tags', -1, load)).toBe(2);
  });
});
