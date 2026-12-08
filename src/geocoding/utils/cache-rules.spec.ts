import { cacheExpiresAt, normalizeQuery } from './cache-rules';

describe('cache rules', () => {
  it('normalizes case and spaces', () => {
    expect(normalizeQuery('  Av.  Amazonas,   QUITO ')).toBe(
      'av. amazonas, quito',
    );
  });

  it('expires in less than 30 days', () => {
    const now = new Date('2026-01-01T00:00:00Z');
    const diffDays =
      (cacheExpiresAt(now).getTime() - now.getTime()) / (24 * 60 * 60 * 1000);
    expect(diffDays).toBeGreaterThan(0);
    expect(diffDays).toBeLessThan(30);
  });
});
