/**
 * Builds the text sent to the geocoder. The city is appended only when the
 * address does not already mention it.
 */
export function buildAddressQuery(
  address: string,
  city: string | null,
): string {
  const cleanAddress = address.trim().replace(/\s+/g, ' ');
  const cleanCity = city?.trim().replace(/\s+/g, ' ') ?? '';

  if (!cleanCity) return cleanAddress;
  if (cleanAddress.toLowerCase().includes(cleanCity.toLowerCase())) {
    return cleanAddress;
  }
  return `${cleanAddress}, ${cleanCity}`;
}
