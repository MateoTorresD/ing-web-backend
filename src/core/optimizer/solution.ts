import { OptimizerInput } from './optimizer.types';
import { routeDistance } from './route-distance';

/**
 * Working representation used by the algorithms. Orders are referenced by
 * their index in `input.orders`, which is faster and simpler than ids.
 */
export interface Solution {
  /** routes[v] are the order indexes visited by `input.vehicles[v]`, in order. */
  routes: number[][];
  /** Order indexes that are not in any route. */
  unassigned: number[];
}

/** Sum of the demand of the given orders. */
export const routeLoad = (
  input: OptimizerInput,
  orderIndexes: number[],
): number =>
  orderIndexes.reduce((total, index) => total + input.orders[index].demand, 0);

/** Distance of the route of `input.vehicles[vehicleIndex]` with those orders. */
export const routeDistanceOf = (
  input: OptimizerInput,
  vehicleIndex: number,
  orderIndexes: number[],
): number =>
  routeDistance(
    input.vehicles[vehicleIndex],
    orderIndexes.map((index) => input.orders[index].node),
    input.distances,
  );
