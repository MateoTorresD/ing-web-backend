/**
 * Normalizes a plate to uppercase `ABC-1234`. Accepts it with or without the
 * hyphen. Values that do not match the format are only trimmed and uppercased,
 * so the DTO validation rejects them.
 */
export const normalizePlate = (value: unknown): unknown => {
  if (typeof value !== 'string') return value;

  const match = /^([A-Z]{3})(\d{3,4})$/.exec(
    value.replace(/[\s-]/g, '').toUpperCase(),
  );

  return match ? `${match[1]}-${match[2]}` : value.trim().toUpperCase();
};
