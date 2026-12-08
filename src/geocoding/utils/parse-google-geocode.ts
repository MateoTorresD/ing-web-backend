import { GeocodeResult, GeocodingProviderError } from '../geocoding.types';

interface GoogleGeocodeResponse {
  status?: string;
  error_message?: string;
  results?: Array<{
    formatted_address?: string;
    partial_match?: boolean;
    geometry?: { location?: { lat?: number; lng?: number } };
  }>;
}

// Statuses that mean "this address has no usable result".
const NOT_FOUND_STATUSES = new Set(['ZERO_RESULTS', 'INVALID_REQUEST']);

/**
 * Converts the raw Google Geocoding response into a GeocodeResult.
 * - null: the address was not found (the order should be marked FAILED).
 * - throws: quota, key or server problem (the order must stay PENDING).
 */
export function parseGoogleGeocode(
  body: GoogleGeocodeResponse,
): GeocodeResult | null {
  const status = body.status ?? 'UNKNOWN';

  if (NOT_FOUND_STATUSES.has(status)) return null;

  if (status !== 'OK') {
    // Only the status is reported: the raw message could echo request data.
    throw new GeocodingProviderError(`Google Geocoding failed: ${status}`);
  }

  const first = body.results?.[0];
  const lat = first?.geometry?.location?.lat;
  const lng = first?.geometry?.location?.lng;

  if (
    typeof lat !== 'number' ||
    typeof lng !== 'number' ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng)
  ) {
    return null;
  }

  return {
    latitude: lat,
    longitude: lng,
    formattedAddress: first?.formatted_address ?? '',
    partialMatch: first?.partial_match === true,
  };
}
