import { Coordinates } from './optimizer.types';

const EARTH_RADIUS_KM = 6371;

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

/** Straight-line distance in km between two points on the Earth. */
export const haversineKm = (a: Coordinates, b: Coordinates): number => {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.latitude)) *
      Math.cos(toRadians(b.latitude)) *
      Math.sin(dLon / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
};

/** Builds the distance matrix for a list of points (index = node). */
export const buildHaversineMatrix = (points: Coordinates[]): number[][] =>
  points.map((from) => points.map((to) => haversineKm(from, to)));
