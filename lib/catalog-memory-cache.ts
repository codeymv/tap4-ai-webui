type MemoryEntry = {
  value: unknown;
  expiresAt: number;
};

const MAX_ENTRIES = 256;
const entries = new Map<string, MemoryEntry>();

export async function withCatalogMemoryCache<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = entries.get(key);
  if (hit && hit.expiresAt > now) return hit.value as T;
  if (hit) entries.delete(key);

  const value = await load();
  if (entries.size >= MAX_ENTRIES) {
    const oldest = entries.keys().next().value;
    if (oldest !== undefined) entries.delete(oldest);
  }
  entries.set(key, { value, expiresAt: now + ttlMs });
  return value;
}

export function invalidateCatalogMemoryCache() {
  entries.clear();
}
