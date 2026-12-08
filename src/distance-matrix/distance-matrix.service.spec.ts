import { DistanceMatrixService } from './distance-matrix.service';
import {
  DistanceProvider,
  DistanceProviderError,
} from './distance-matrix.types';
import { HaversineDistanceProvider } from './providers/haversine-distance.provider';

const points = [
  { latitude: -0.18, longitude: -78.48 },
  { latitude: -0.2, longitude: -78.5 },
];

describe('DistanceMatrixService', () => {
  const haversine = new HaversineDistanceProvider();

  it('uses the primary provider when it works', async () => {
    const google: DistanceProvider = {
      buildMatrix: () =>
        Promise.resolve([
          [0, 9],
          [9, 0],
        ]),
    };
    const result = await new DistanceMatrixService(google, haversine).build(
      points,
    );
    expect(result).toEqual({
      matrix: [
        [0, 9],
        [9, 0],
      ],
      source: 'GOOGLE',
    });
  });

  it('falls back to Haversine on provider errors', async () => {
    const google: DistanceProvider = {
      buildMatrix: () => Promise.reject(new DistanceProviderError('quota')),
    };
    const result = await new DistanceMatrixService(google, haversine).build(
      points,
    );
    expect(result.source).toBe('HAVERSINE');
    expect(result.matrix[0][1]).toBeGreaterThan(0);
  });

  it('does not hide unexpected errors', async () => {
    const google: DistanceProvider = {
      buildMatrix: () => Promise.reject(new Error('bug')),
    };
    await expect(
      new DistanceMatrixService(google, haversine).build(points),
    ).rejects.toThrow('bug');
  });

  it('reports HAVERSINE when it is the configured provider', async () => {
    const result = await new DistanceMatrixService(haversine, haversine).build(
      points,
    );
    expect(result.source).toBe('HAVERSINE');
  });
});
