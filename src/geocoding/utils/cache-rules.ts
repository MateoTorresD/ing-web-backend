// Google allows caching coordinates up to 30 days: we keep a safety margin.
export const GEOCODE_CACHE_DAYS = 29;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Same address written with different case/spaces uses the same cache row. */
export function normalizeQuery(query: string): string {
  return query.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function cacheExpiresAt(now: Date): Date {
  return new Date(now.getTime() + GEOCODE_CACHE_DAYS * DAY_MS);
}
