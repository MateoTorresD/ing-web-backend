import { OptimizerInput } from './optimizer.types';
import { routeDistanceOf, routeLoad, Solution } from './solution';

// Ignores "improvements" that are only floating point noise.
const EPSILON = 1e-9;

/**
 * Tries to place the unassigned orders in the routes that have room left.
 * Biggest orders go first (they are the hardest to fit), and each one goes to
 * the position that adds the least distance. Orders that still do not fit stay
 * unassigned. Returns a new solution (the input is not modified).
 */
export const insertUnassigned = (
  input: OptimizerInput,
  solution: Solution,
): Solution => {
  const routes = solution.routes.map((route) => [...route]);
  const stillUnassigned: number[] = [];

  const biggestFirst = [...solution.unassigned].sort(
    (a, b) => input.orders[b].demand - input.orders[a].demand || a - b,
  );

  for (const orderIndex of biggestFirst) {
    const demand = input.orders[orderIndex].demand;
    let best: { vehicle: number; position: number; cost: number } | null =
      null;

    for (let v = 0; v < routes.length; v++) {
      if (routeLoad(input, routes[v]) + demand > input.vehicles[v].capacity) {
        continue;
      }

      const currentDistance = routeDistanceOf(input, v, routes[v]);

      for (let p = 0; p <= routes[v].length; p++) {
        const candidate = [
          ...routes[v].slice(0, p),
          orderIndex,
          ...routes[v].slice(p),
        ];
        const cost = routeDistanceOf(input, v, candidate) - currentDistance;

        if (best === null || cost < best.cost - EPSILON) {
          best = { vehicle: v, position: p, cost };
        }
      }
    }

    if (best === null) {
      stillUnassigned.push(orderIndex);
    } else {
      routes[best.vehicle].splice(best.position, 0, orderIndex);
    }
  }

  return { routes, unassigned: stillUnassigned.sort((a, b) => a - b) };
};
