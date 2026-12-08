import { Module } from '@nestjs/common';
import { GEOCODING_PROVIDER } from './geocoding.types';
import { GoogleGeocodingProvider } from './providers/google-geocoding.provider';

@Module({
  providers: [
    { provide: GEOCODING_PROVIDER, useClass: GoogleGeocodingProvider },
  ],
  exports: [GEOCODING_PROVIDER],
})
export class GeocodingModule {}
