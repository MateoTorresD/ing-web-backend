import { OptimizerInput } from './optimizer.types';
import { Solution } from './solution';

/**
 * Builds a first solution with the nearest neighbor heuristic.
 *
 * Vehicles are filled one at a time. From the vehicle's departure warehouse it
 * repeatedly goes to the closest pending order that still fits in the vehicle,
 * until none fits. Orders left over after all vehicles are `unassigned`.
 *
 * It is fast but not optimal: later steps (2-opt, relocate, swap) improve it.
 */
export const buildInitialSolution = (input: OptimizerInput): Solution => {
  const { orders, vehicles, distances } = input;

  const pending = new Set(orders.map((_, index) => index));
  const routes: number[][] = [];

  for (const vehicle of vehicles) {
    const route: number[] = [];
    let currentNode = vehicle.departureNode;
    let remainingCapacity = vehicle.capacity;

    for (;;) {
      let nearest = -1;
      let nearestDistance = Infinity;

      for (const index of pending) {
        const order = orders[index];
        if (order.demand > remainingCapacity) continue;

        const distance = distances[currentNode][order.node];
        // Strictly lower: on a tie the first order (lowest index) is kept.
        if (distance < nearestDistance) {
          nearest = index;
          nearestDistance = distance;
        }
      }

      if (nearest === -1) break;

      route.push(nearest);
      pending.delete(nearest);
      currentNode = orders[nearest].node;
      remainingCapacity -= orders[nearest].demand;
    }

    routes.push(route);
  }

  return { routes, unassigned: [...pending] };
};
