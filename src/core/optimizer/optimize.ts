import { insertUnassigned } from './insert-unassigned';
import { improveBetweenRoutes } from './inter-route';
import { buildInitialSolution } from './nearest-neighbor';
import {
  OptimizerInput,
  OptimizerResult,
  OptimizerRoute,
} from './optimizer.types';
import { routeDistanceOf, routeLoad, Solution } from './solution';
import { improveWith2Opt } from './two-opt';

// Ignores "improvements" that are only floating point noise.
const EPSILON = 1e-9;

/** Throws an Error with a clear message if the input cannot be solved. */
const validateInput = (input: OptimizerInput): void => {
  const { orders, vehicles, distances } = input;
  const size = distances.length;

  if (distances.some((row) => row.length !== size)) {
    throw new Error('The distance matrix must be square');
  }
  if (distances.some((row) => row.some((d) => !Number.isFinite(d) || d < 0))) {
    throw new Error('Distances must be finite numbers greater or equal to 0');
  }

  const isNode = (node: number) =>
    Number.isInteger(node) && node >= 0 && node < size;

  const orderIds = new Set<string>();
  for (const order of orders) {
    if (orderIds.has(order.id)) {
      throw new Error(`Duplicated order id: ${order.id}`);
    }
    orderIds.add(order.id);

    if (!Number.isFinite(order.demand) || order.demand <= 0) {
      throw new Error(`Order ${order.id} must have a demand greater than 0`);
    }
    if (!isNode(order.node)) {
      throw new Error(`Order ${order.id} points to a node outside the matrix`);
    }
  }

  for (const vehicle of vehicles) {
    if (!Number.isFinite(vehicle.capacity) || vehicle.capacity <= 0) {
      throw new Error(`Vehicle ${vehicle.id} must have a capacity above 0`);
    }
    if (!isNode(vehicle.departureNode) || !isNode(vehicle.arrivalNode)) {
      throw new Error(
        `Vehicle ${vehicle.id} points to a node outside the matrix`,
      );
    }
  }
};

const totalDistanceOf = (input: OptimizerInput, solution: Solution): number =>
  solution.routes.reduce(
    (sum, route, v) => sum + routeDistanceOf(input, v, route),
    0,
  );

/**
 * Better means: fewer unassigned orders, or the same number and a shorter
 * total distance. Placing an order can lengthen the routes, but serving more
 * orders always wins.
 */
const isBetter = (
  input: OptimizerInput,
  candidate: Solution,
  current: Solution,
): boolean => {
  if (candidate.unassigned.length !== current.unassigned.length) {
    return candidate.unassigned.length < current.unassigned.length;
  }
  return (
    totalDistanceOf(input, candidate) < totalDistanceOf(input, current) - EPSILON
  );
};

const toResult = (input: OptimizerInput, solution: Solution): OptimizerResult => {
  const routes: OptimizerRoute[] = [];

  solution.routes.forEach((route, v) => {
    // A vehicle without orders does not leave the warehouse.
    if (route.length === 0) return;

    routes.push({
      vehicleId: input.vehicles[v].id,
      orderIds: route.map((index) => input.orders[index].id),
      distance: routeDistanceOf(input, v, route),
      load: routeLoad(input, route),
    });
  });

  return {
    routes,
    unassignedOrderIds: solution.unassigned.map((index) => input.orders[index].id),
    totalDistance: routes.reduce((sum, route) => sum + route.distance, 0),
  };
};

/**
 * Plans the routes: which vehicle takes which order and in what order.
 *
 * 1. Nearest neighbor builds a first solution respecting capacity.
 * 2. Then it repeats until nothing improves: 2-opt (order inside each route),
 *    relocate and swap (between routes) and inserting the orders still
 *    unassigned where the vehicles have room.
 */
export const optimize = (input: OptimizerInput): OptimizerResult => {
  validateInput(input);

  let current = buildInitialSolution(input);

  for (;;) {
    const candidate = insertUnassigned(
      input,
      improveBetweenRoutes(input, improveWith2Opt(input, current)),
    );

    if (!isBetter(input, candidate, current)) break;
    current = candidate;
  }

  return toResult(input, current);
};
