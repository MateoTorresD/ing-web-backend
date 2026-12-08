import { GeocodingProviderError } from '../geocoding.types';
import { parseGoogleGeocode } from './parse-google-geocode';

const okBody = {
  status: 'OK',
  results: [
    {
      formatted_address: 'Av. Amazonas, Quito, Ecuador',
      geometry: { location: { lat: -0.18, lng: -78.48 } },
    },
  ],
};

describe('parseGoogleGeocode', () => {
  it('maps an OK response', () => {
    expect(parseGoogleGeocode(okBody)).toEqual({
      latitude: -0.18,
      longitude: -78.48,
      formattedAddress: 'Av. Amazonas, Quito, Ecuador',
      partialMatch: false,
    });
  });

  it('flags partial matches', () => {
    const body = {
      status: 'OK',
      results: [{ ...okBody.results[0], partial_match: true }],
    };
    expect(parseGoogleGeocode(body)?.partialMatch).toBe(true);
  });

  it.each(['ZERO_RESULTS', 'INVALID_REQUEST'])(
    'returns null for %s',
    (status) => {
      expect(parseGoogleGeocode({ status, results: [] })).toBeNull();
    },
  );

  it.each([
    'OVER_QUERY_LIMIT',
    'OVER_DAILY_LIMIT',
    'REQUEST_DENIED',
    'UNKNOWN_ERROR',
  ])('throws a provider error for %s', (status) => {
    expect(() => parseGoogleGeocode({ status })).toThrow(
      GeocodingProviderError,
    );
  });

  it('does not leak error_message', () => {
    expect(() =>
      parseGoogleGeocode({
        status: 'REQUEST_DENIED',
        error_message: 'key=XYZ',
      }),
    ).toThrow('Google Geocoding failed: REQUEST_DENIED');
  });

  it('returns null when OK has no usable coordinates', () => {
    expect(parseGoogleGeocode({ status: 'OK', results: [{}] })).toBeNull();
  });
});
