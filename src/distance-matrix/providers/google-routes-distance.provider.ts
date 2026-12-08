import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Coordinates } from '../../core/optimizer';
import {
  DistanceProvider,
  DistanceProviderError,
} from '../distance-matrix.types';
import {
  fillRouteMatrix,
  RouteMatrixElement,
} from '../utils/fill-route-matrix';
import { splitIntoBlocks } from '../utils/split-blocks';

const ROUTES_URL =
  'https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix';
const REQUEST_TIMEOUT_MS = 30_000;
// 25 x 25 = 625 elements: the maximum of one request (and 50 waypoints).
const BLOCK_SIZE = 25;
// Google allows 3,000 elements/min: we stay below it.
const MAX_ELEMENTS_PER_MINUTE = 2_500;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const toWaypoint = (point: Coordinates) => ({
  waypoint: {
    location: {
      latLng: { latitude: point.latitude, longitude: point.longitude },
    },
  },
});

@Injectable()
export class GoogleRoutesDistanceProvider implements DistanceProvider {
  private readonly apiKey: string;

  constructor(config: ConfigService) {
    this.apiKey = config.getOrThrow<string>('GOOGLE_MAPS_API_KEY');
  }

  async buildMatrix(points: Coordinates[]): Promise<number[][]> {
    const matrix = points.map(() => new Array<number>(points.length).fill(0));
    const blocks = splitIntoBlocks(points.length, BLOCK_SIZE);

    // Every (origin block, destination block) pair is one request.
    const pairs = blocks.flatMap((origins) =>
      blocks.map((destinations) => ({ origins, destinations })),
    );

    for (let i = 0; i < pairs.length; i++) {
      const { origins, destinations } = pairs[i];
      const originPoints = points.slice(origins.start, origins.end);
      const destinationPoints = points.slice(
        destinations.start,
        destinations.end,
      );

      const elements = await this.computeBlock(originPoints, destinationPoints);
      fillRouteMatrix(
        matrix,
        elements,
        origins.start,
        destinations.start,
        originPoints.length,
        destinationPoints.length,
      );

      // Respect the per-minute quota before the next request.
      if (i < pairs.length - 1) {
        const count = originPoints.length * destinationPoints.length;
        await sleep(Math.ceil((count * 60_000) / MAX_ELEMENTS_PER_MINUTE));
      }
    }

    return matrix;
  }

  private async computeBlock(
    origins: Coordinates[],
    destinations: Coordinates[],
  ): Promise<RouteMatrixElement[]> {
    let response: Response;
    try {
      response = await fetch(ROUTES_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // The key travels in a header: it is never logged or put in errors.
          'X-Goog-Api-Key': this.apiKey,
          'X-Goog-FieldMask':
            'originIndex,destinationIndex,distanceMeters,condition',
        },
        body: JSON.stringify({
          origins: origins.map(toWaypoint),
          destinations: destinations.map(toWaypoint),
          travelMode: 'DRIVE',
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      throw new DistanceProviderError('Google Routes request failed');
    }

    if (!response.ok) {
      throw new DistanceProviderError(`Google Routes HTTP ${response.status}`);
    }

    const body: unknown = await response.json();
    if (!Array.isArray(body)) {
      throw new DistanceProviderError('Unexpected Google Routes response');
    }
    return body as RouteMatrixElement[];
  }
}
