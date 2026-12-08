import { DistanceProviderError } from '../distance-matrix.types';
import { fillRouteMatrix } from './fill-route-matrix';

const el = (o: number, d: number, meters: number) => ({
  originIndex: o,
  destinationIndex: d,
  distanceMeters: meters,
  condition: 'ROUTE_EXISTS',
});

describe('fillRouteMatrix', () => {
  it('writes km at the block offset', () => {
    const matrix = [0, 1, 2].map(() => [0, 0, 0]);
    // block: origins 1..2, destinations 0..1
    fillRouteMatrix(
      matrix,
      [el(0, 0, 1000), el(0, 1, 2500), el(1, 0, 3000), el(1, 1, 4000)],
      1,
      0,
      2,
      2,
    );
    expect(matrix[1]).toEqual([1, 2.5, 0]);
    expect(matrix[2]).toEqual([3, 4, 0]);
  });

  it('throws when a pair has no route', () => {
    const matrix = [[0]];
    expect(() =>
      fillRouteMatrix(
        matrix,
        [{ originIndex: 0, destinationIndex: 0, condition: 'ROUTE_NOT_FOUND' }],
        0,
        0,
        1,
        1,
      ),
    ).toThrow(DistanceProviderError);
  });

  it('throws when the response is incomplete', () => {
    const matrix = [[0, 0]];
    expect(() => fillRouteMatrix(matrix, [el(0, 0, 100)], 0, 0, 1, 2)).toThrow(
      'Incomplete route matrix response',
    );
  });

  it('throws on out-of-range indexes', () => {
    const matrix = [[0]];
    expect(() => fillRouteMatrix(matrix, [el(5, 0, 100)], 0, 0, 1, 1)).toThrow(
      DistanceProviderError,
    );
  });
});
