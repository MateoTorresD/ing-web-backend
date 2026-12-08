import { OptimizerInput } from './optimizer.types';
import { routeDistance } from './route-distance';
import { Solution } from './solution';

// Ignores "improvements" that are only floating point noise.
const EPSILON = 1e-9;

/** Distance of a route given as order indexes. */
const distanceOf = (
  input: OptimizerInput,
  vehicleIndex: number,
  route: number[],
): number =>
  routeDistance(
    input.vehicles[vehicleIndex],
    route.map((index) => input.orders[index].node),
    input.distances,
  );

/**
 * 2-opt on one route: reverse a segment of consecutive stops and keep the
 * change if the route gets shorter. Repeats until no reversal improves it.
 * It removes the "crossings" that nearest neighbor leaves.
 */
const improveRoute = (
  input: OptimizerInput,
  vehicleIndex: number,
  route: number[],
): number[] => {
  let best = [...route];
  let bestDistance = distanceOf(input, vehicleIndex, best);
  let improved = true;

  while (improved) {
    improved = false;

    for (let i = 0; i < best.length - 1; i++) {
      for (let j = i + 1; j < best.length; j++) {
        // Same route, with the stops from i to j in reverse order.
        const candidate = [
          ...best.slice(0, i),
          ...best.slice(i, j + 1).reverse(),
          ...best.slice(j + 1),
        ];
        const candidateDistance = distanceOf(input, vehicleIndex, candidate);

        if (candidateDistance < bestDistance - EPSILON) {
          best = candidate;
          bestDistance = candidateDistance;
          improved = true;
        }
      }
    }
  }

  return best;
};

/**
 * Applies 2-opt to every route. Each route keeps exactly the same orders: only
 * their visiting order changes. Returns a new solution (the input is not
 * modified).
 */
export const improveWith2Opt = (
  input: OptimizerInput,
  solution: Solution,
): Solution => ({
  routes: solution.routes.map((route, vehicleIndex) =>
    improveRoute(input, vehicleIndex, route),
  ),
  unassigned: [...solution.unassigned],
});
