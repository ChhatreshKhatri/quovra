/**
 * Tiny in-memory stale-while-revalidate cache for client route transitions.
 * Prevents skeleton flashes when navigating back to previously visited pages,
 * while background fetches keep the data fresh.
 */
interface CacheEntry<T> {
  value: T;
  updatedAt: number;
}

const cache = new Map<string, CacheEntry<unknown>>();

export function getCached<T>(key: string): T | undefined {
  const entry = cache.get(key);
  return entry ? (entry.value as T) : undefined;
}

export function setCached<T>(key: string, value: T): void {
  cache.set(key, { value, updatedAt: Date.now() });
}

export function invalidateCached(key: string): void {
  cache.delete(key);
}
