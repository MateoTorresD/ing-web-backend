import { DistanceProviderError } from '../distance-matrix.types';

export interface RouteMatrixElement {
  originIndex?: number;
  destinationIndex?: number;
  distanceMeters?: number;
  condition?: string;
}

/**
 * Copies the elements of one Google block response into the full matrix (km).
 * originOffset/destinationOffset are the position of the block in the matrix.
 * Throws if any pair of the block is missing or has no route.
 */
export function fillRouteMatrix(
  matrix: number[][],
  elements: RouteMatrixElement[],
  originOffset: number,
  destinationOffset: number,
  originCount: number,
  destinationCount: number,
): void {
  let filled = 0;

  for (const element of elements) {
    const { originIndex, destinationIndex, distanceMeters, condition } =
      element;

    if (
      typeof originIndex !== 'number' ||
      typeof destinationIndex !== 'number' ||
      originIndex < 0 ||
      originIndex >= originCount ||
      destinationIndex < 0 ||
      destinationIndex >= destinationCount
    ) {
      throw new DistanceProviderError('Invalid element in route matrix');
    }

    if (condition !== 'ROUTE_EXISTS' || typeof distanceMeters !== 'number') {
      throw new DistanceProviderError(
        `No route between points ${originOffset + originIndex} and ${destinationOffset + destinationIndex}`,
      );
    }

    matrix[originOffset + originIndex][destinationOffset + destinationIndex] =
      distanceMeters / 1000;
    filled++;
  }

  if (filled !== originCount * destinationCount) {
    throw new DistanceProviderError('Incomplete route matrix response');
  }
}
