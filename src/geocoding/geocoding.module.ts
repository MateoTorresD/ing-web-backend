import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GeocodeCache } from './entities/geocode-cache.entity';
import { GeocodingService } from './geocoding.service';
import { GEOCODING_PROVIDER } from './geocoding.types';
import { GoogleGeocodingProvider } from './providers/google-geocoding.provider';

@Module({
  imports: [TypeOrmModule.forFeature([GeocodeCache])],
  providers: [
    { provide: GEOCODING_PROVIDER, useClass: GoogleGeocodingProvider },
    GeocodingService,
  ],
  exports: [GeocodingService],
})
export class GeocodingModule {}
