import { Coordinates } from '../core/optimizer';

export interface DistanceProvider {
  /**
   * Returns a square matrix in km: matrix[i][j] is the driving (or straight
   * line) distance from points[i] to points[j]. Throws DistanceProviderError
   * when the matrix cannot be built.
   */
  buildMatrix(points: Coordinates[]): Promise<number[][]>;
}

export const DISTANCE_PROVIDER = Symbol('DISTANCE_PROVIDER');

export type DistanceSource = 'GOOGLE' | 'HAVERSINE';

export interface DistanceMatrixResult {
  matrix: number[][];
  /** Where the distances came from (HAVERSINE also when Google failed). */
  source: DistanceSource;
}

export class DistanceProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DistanceProviderError';
  }
}
