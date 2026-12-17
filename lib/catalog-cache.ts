import { revalidatePath, revalidateTag } from 'next/cache';

import toolPath from './tool-path';

// Every cached catalog read (`db/queries.ts`, `lib/llms.ts`) is stored under this tag.
export const CATALOG_CACHE_TAG = 'catalog';

type CatalogRevalidation = {
  categoryName?: string | null;
  toolName?: string | null;
};

/**
 * Invalidate the cached catalog data and the affected routes after a write.
 * `revalidatePath` alone cannot clear `unstable_cache` entries, so the tag
 * invalidation is what keeps the public pages from serving stale tool counts
 * and lists for the rest of their TTL.
 */
export function revalidateCatalog({ categoryName, toolName }: CatalogRevalidation = {}) {
  revalidateTag(CATALOG_CACHE_TAG);
  revalidatePath('/');
  revalidatePath('/explore');
  if (categoryName) revalidatePath(`/category/${categoryName}`);
  if (toolName) revalidatePath(toolPath(toolName));
}
