import { OptimizerVehicle } from './optimizer.types';

/**
 * Distance of one route: departure warehouse -> orders in order -> arrival
 * warehouse. A vehicle without orders does not leave, so its distance is 0.
 */
export const routeDistance = (
  vehicle: OptimizerVehicle,
  orderNodes: number[],
  distances: number[][],
): number => {
  if (orderNodes.length === 0) return 0;

  const path = [vehicle.departureNode, ...orderNodes, vehicle.arrivalNode];

  let total = 0;
  for (let i = 0; i < path.length - 1; i++) {
    total += distances[path[i]][path[i + 1]];
  }
  return total;
};
