export interface GeocodeResult {
  latitude: number;
  longitude: number;
  formattedAddress: string;
  /** Google found only part of the address (less reliable). */
  partialMatch: boolean;
}

export interface GeocodingProvider {
  /**
   * Returns the location for an address, or null when the address cannot be
   * found. Throws GeocodingProviderError for temporary or configuration
   * problems (quota, invalid key, network), which are NOT the address' fault.
   */
  geocode(query: string): Promise<GeocodeResult | null>;
}

export const GEOCODING_PROVIDER = Symbol('GEOCODING_PROVIDER');

export class GeocodingProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GeocodingProviderError';
  }
}
