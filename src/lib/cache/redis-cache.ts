// Selective in-memory caching layer with TTL expiration and user-scoping
const cacheStore = new Map<string, { value: unknown; expiresAt: number }>();

export interface CacheOptions {
  ttlSeconds: number;
}

/**
 * Executes get-or-compute caching logic for user-scoped, non-realtime queries.
 *
 * @param key Unique, user-scoped cache key (e.g. `telemetry:cost:usr_123:run_456`)
 * @param fn Async factory function to compute fresh data on cache miss
 * @param options Cache TTL configuration
 */
export async function getOrComputeCache<T>(
  key: string,
  fn: () => Promise<T>,
  options: CacheOptions = { ttlSeconds: 60 },
): Promise<{ data: T; isCached: boolean }> {
  const now = Date.now();
  const entry = cacheStore.get(key);

  if (entry && now < entry.expiresAt) {
    return { data: entry.value as T, isCached: true };
  }

  const freshData = await fn();
  cacheStore.set(key, {
    value: freshData,
    expiresAt: now + options.ttlSeconds * 1000,
  });

  return { data: freshData, isCached: false };
}

/**
 * Manually invalidates a specific cache key upon data mutations.
 */
export function invalidateCacheKey(key: string): void {
  cacheStore.delete(key);
}
