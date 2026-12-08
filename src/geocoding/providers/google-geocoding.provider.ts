import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  GeocodeResult,
  GeocodingProvider,
  GeocodingProviderError,
} from '../geocoding.types';
import { parseGoogleGeocode } from '../utils/parse-google-geocode';

const GEOCODE_URL = 'https://maps.googleapis.com/maps/api/geocode/json';
const REQUEST_TIMEOUT_MS = 10_000;

@Injectable()
export class GoogleGeocodingProvider implements GeocodingProvider {
  private readonly apiKey: string;

  constructor(config: ConfigService) {
    this.apiKey = config.getOrThrow<string>('GOOGLE_MAPS_API_KEY');
  }

  async geocode(query: string): Promise<GeocodeResult | null> {
    // The URL contains the API key: never log it or include it in errors.
    const params = new URLSearchParams({
      address: query,
      components: 'country:EC',
      region: 'ec',
      language: 'es',
      key: this.apiKey,
    });

    let response: Response;
    try {
      response = await fetch(`${GEOCODE_URL}?${params.toString()}`, {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      throw new GeocodingProviderError('Google Geocoding request failed');
    }

    if (!response.ok) {
      throw new GeocodingProviderError(
        `Google Geocoding HTTP ${response.status}`,
      );
    }

    return parseGoogleGeocode(await response.json());
  }
}
