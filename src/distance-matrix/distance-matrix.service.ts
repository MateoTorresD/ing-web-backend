import { Inject, Injectable, Logger } from '@nestjs/common';
import { Coordinates } from '../core/optimizer';
import {
  DISTANCE_PROVIDER,
  DistanceProviderError,
} from './distance-matrix.types';
import type {
  DistanceMatrixResult,
  DistanceProvider,
} from './distance-matrix.types';
import { HaversineDistanceProvider } from './providers/haversine-distance.provider';

@Injectable()
export class DistanceMatrixService {
  private readonly logger = new Logger(DistanceMatrixService.name);

  constructor(
    @Inject(DISTANCE_PROVIDER) private readonly primary: DistanceProvider,
    private readonly haversine: HaversineDistanceProvider,
  ) {}

  /** Uses the configured provider; if it fails, falls back to Haversine. */
  async build(points: Coordinates[]): Promise<DistanceMatrixResult> {
    if (this.primary === this.haversine) {
      return {
        matrix: await this.haversine.buildMatrix(points),
        source: 'HAVERSINE',
      };
    }

    try {
      return {
        matrix: await this.primary.buildMatrix(points),
        source: 'GOOGLE',
      };
    } catch (error) {
      if (!(error instanceof DistanceProviderError)) throw error;
      this.logger.warn(`${error.message}. Falling back to Haversine`);
      return {
        matrix: await this.haversine.buildMatrix(points),
        source: 'HAVERSINE',
      };
    }
  }
}
