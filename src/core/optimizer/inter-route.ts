import { OptimizerInput } from './optimizer.types';
import { routeDistanceOf, routeLoad, Solution } from './solution';

// Ignores "improvements" that are only floating point noise.
const EPSILON = 1e-9;

const fits = (input: OptimizerInput, vehicleIndex: number, load: number) =>
  load <= input.vehicles[vehicleIndex].capacity;

/**
 * Relocate: moves one order from a route to another route, in the best
 * position, if the total distance decreases and the vehicle has room.
 * Applies the first improving move found and returns true; false if none.
 */
const tryRelocate = (input: OptimizerInput, routes: number[][]): boolean => {
  for (let a = 0; a < routes.length; a++) {
    for (let i = 0; i < routes[a].length; i++) {
      const orderIndex = routes[a][i];
      const demand = input.orders[orderIndex].demand;

      const routeA = routes[a];
      const routeAWithout = routeA.filter((_, position) => position !== i);
      // Distance saved by taking the order out of route a.
      const saved =
        routeDistanceOf(input, a, routeA) -
        routeDistanceOf(input, a, routeAWithout);

      for (let b = 0; b < routes.length; b++) {
        if (b === a) continue;
        if (!fits(input, b, routeLoad(input, routes[b]) + demand)) continue;

        const routeB = routes[b];
        const distanceB = routeDistanceOf(input, b, routeB);

        for (let p = 0; p <= routeB.length; p++) {
          const routeBWith = [
            ...routeB.slice(0, p),
            orderIndex,
            ...routeB.slice(p),
          ];
          // Distance added by putting the order into route b.
          const added = routeDistanceOf(input, b, routeBWith) - distanceB;

          if (added - saved < -EPSILON) {
            routes[a] = routeAWithout;
            routes[b] = routeBWith;
            return true;
          }
        }
      }
    }
  }

  return false;
};

/**
 * Swap: exchanges one order of a route with one order of another route if the
 * total distance decreases and both vehicles still have room.
 * Applies the first improving swap found and returns true; false if none.
 */
const trySwap = (input: OptimizerInput, routes: number[][]): boolean => {
  for (let a = 0; a < routes.length; a++) {
    for (let b = a + 1; b < routes.length; b++) {
      const loadA = routeLoad(input, routes[a]);
      const loadB = routeLoad(input, routes[b]);
      const currentDistance =
        routeDistanceOf(input, a, routes[a]) +
        routeDistanceOf(input, b, routes[b]);

      for (let i = 0; i < routes[a].length; i++) {
        for (let j = 0; j < routes[b].length; j++) {
          const demandA = input.orders[routes[a][i]].demand;
          const demandB = input.orders[routes[b][j]].demand;

          if (!fits(input, a, loadA - demandA + demandB)) continue;
          if (!fits(input, b, loadB - demandB + demandA)) continue;

          const newA = routes[a].map((o, p) => (p === i ? routes[b][j] : o));
          const newB = routes[b].map((o, p) => (p === j ? routes[a][i] : o));
          const newDistance =
            routeDistanceOf(input, a, newA) + routeDistanceOf(input, b, newB);

          if (newDistance < currentDistance - EPSILON) {
            routes[a] = newA;
            routes[b] = newB;
            return true;
          }
        }
      }
    }
  }

  return false;
};

/**
 * Improves a solution by moving or exchanging orders between routes (relocate
 * and swap) until no move reduces the total distance. Capacity is always
 * respected. Returns a new solution (the input is not modified).
 */
export const improveBetweenRoutes = (
  input: OptimizerInput,
  solution: Solution,
): Solution => {
  const routes = solution.routes.map((route) => [...route]);

  // Each applied move strictly lowers the distance, so this always ends.
  while (tryRelocate(input, routes) || trySwap(input, routes)) {
    // keep improving
  }

  return { routes, unassigned: [...solution.unassigned] };
};
