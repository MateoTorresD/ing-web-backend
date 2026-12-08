import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DistanceMatrixService } from './distance-matrix.service';
import { DISTANCE_PROVIDER } from './distance-matrix.types';
import { GoogleRoutesDistanceProvider } from './providers/google-routes-distance.provider';
import { HaversineDistanceProvider } from './providers/haversine-distance.provider';

@Module({
  providers: [
    HaversineDistanceProvider,
    GoogleRoutesDistanceProvider,
    {
      // DISTANCE_PROVIDER=haversine avoids Google costs (e.g. in development).
      provide: DISTANCE_PROVIDER,
      inject: [
        ConfigService,
        HaversineDistanceProvider,
        GoogleRoutesDistanceProvider,
      ],
      useFactory: (
        config: ConfigService,
        haversine: HaversineDistanceProvider,
        google: GoogleRoutesDistanceProvider,
      ) =>
        config.get<string>('DISTANCE_PROVIDER') === 'haversine'
          ? haversine
          : google,
    },
    DistanceMatrixService,
  ],
  exports: [DistanceMatrixService],
})
export class DistanceMatrixModule {}
