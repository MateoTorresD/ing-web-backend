import { Injectable } from '@nestjs/common';
import { buildHaversineMatrix, Coordinates } from '../../core/optimizer';
import { DistanceProvider } from '../distance-matrix.types';

/** Straight-line distances. Free and instant, but ignores the roads. */
@Injectable()
export class HaversineDistanceProvider implements DistanceProvider {
  buildMatrix(points: Coordinates[]): Promise<number[][]> {
    return Promise.resolve(buildHaversineMatrix(points));
  }
}
