import { revalidatePath, revalidateTag } from 'next/cache';

import { invalidateCatalogMemoryCache } from './catalog-memory-cache';
import toolPath from './tool-path';

// Every cached catalog read (`db/queries.ts`, `lib/llms.ts`) is stored under this tag.
export const CATALOG_CACHE_TAG = 'catalog';

export type CatalogRevalidation = {
  categoryName?: string | null;
  toolName?: string | null;
};

/**
 * Invalidate the cached catalog data and the affected routes after one or more writes.
 * `revalidatePath` alone cannot clear `unstable_cache` entries, so the tag
 * invalidation is what keeps the public pages from serving stale tool counts
 * and lists for the rest of their TTL.
 */
export function revalidateCatalogBatch(changes: CatalogRevalidation[]) {
  invalidateCatalogMemoryCache();
  revalidateTag(CATALOG_CACHE_TAG);
  revalidatePath('/');
  revalidatePath('/explore');

  const categories = new Set<string>();
  const tools = new Set<string>();
  changes.forEach(({ categoryName, toolName }) => {
    if (categoryName) categories.add(categoryName);
    if (toolName) tools.add(toolName);
  });
  categories.forEach((name) => revalidatePath(`/category/${name}`));
  tools.forEach((name) => revalidatePath(toolPath(name)));
}

export function revalidateCatalog(change: CatalogRevalidation = {}) {
  revalidateCatalogBatch([change]);
}
