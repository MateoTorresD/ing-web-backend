import { improveBetweenRoutes } from './inter-route';
import { OptimizerInput } from './optimizer.types';
import { routeDistanceOf } from './solution';

const lineMatrix = (positions: number[]): number[][] =>
  positions.map((a) => positions.map((b) => Math.abs(a - b)));

const totalDistance = (input: OptimizerInput, routes: number[][]): number =>
  routes.reduce((sum, route, v) => sum + routeDistanceOf(input, v, route), 0);

// Warehouses: node 0 at position 0 and node 1 at position 100.
const warehouses = [0, 100];

describe('improveBetweenRoutes', () => {
  it('relocates an order to the vehicle that is closer to it', () => {
    // v1 leaves from 0, v2 from 100. Order c (at 99) is in the far route v1.
    const input: OptimizerInput = {
      orders: [
        { id: 'a', demand: 1, node: 2 }, // position 1
        { id: 'b', demand: 1, node: 3 }, // position 98
        { id: 'c', demand: 1, node: 4 }, // position 99
      ],
      vehicles: [
        { id: 'v1', capacity: 10, departureNode: 0, arrivalNode: 0 },
        { id: 'v2', capacity: 10, departureNode: 1, arrivalNode: 1 },
      ],
      distances: lineMatrix([...warehouses, 1, 98, 99]),
    };
    const routes = [[0, 2], [1]];
    const before = totalDistance(input, routes);

    const improved = improveBetweenRoutes(input, { routes, unassigned: [] });

    expect(totalDistance(input, improved.routes)).toBeLessThan(before);
    // c ends up in v2, next to b.
    expect(improved.routes[1]).toContain(2);
    expect(improved.routes[0]).toEqual([0]);
  });

  it('swaps two orders when the vehicles are full and relocate is not possible', () => {
    // Each vehicle only carries 1 unit and is full, so only a swap can fix it.
    const input: OptimizerInput = {
      orders: [
        { id: 'far', demand: 1, node: 2 }, // position 99, in v1 (departs from 0)
        { id: 'near', demand: 1, node: 3 }, // position 1, in v2 (departs from 100)
      ],
      vehicles: [
        { id: 'v1', capacity: 1, departureNode: 0, arrivalNode: 0 },
        { id: 'v2', capacity: 1, departureNode: 1, arrivalNode: 1 },
      ],
      distances: lineMatrix([...warehouses, 99, 1]),
    };

    const improved = improveBetweenRoutes(input, {
      routes: [[0], [1]],
      unassigned: [],
    });

    expect(improved.routes).toEqual([[1], [0]]);
  });

  it('never exceeds the vehicle capacity', () => {
    // Moving order c to v2 would be shorter, but v2 has no room for it.
    const input: OptimizerInput = {
      orders: [
        { id: 'b', demand: 5, node: 2 }, // position 98, in v2 (full)
        { id: 'c', demand: 5, node: 3 }, // position 99, in v1
      ],
      vehicles: [
        { id: 'v1', capacity: 5, departureNode: 0, arrivalNode: 0 },
        { id: 'v2', capacity: 5, departureNode: 1, arrivalNode: 1 },
      ],
      distances: lineMatrix([...warehouses, 98, 99]),
    };

    const improved = improveBetweenRoutes(input, {
      routes: [[1], [0]],
      unassigned: [],
    });

    // The only feasible improvement is to swap them (same demand), and it is.
    for (const [v, route] of improved.routes.entries()) {
      const load = route.reduce((s, o) => s + input.orders[o].demand, 0);
      expect(load).toBeLessThanOrEqual(input.vehicles[v].capacity);
    }
    expect(improved.routes).toEqual([[0], [1]]);
  });

  it('does not move anything when there is no capacity to improve', () => {
    // v2 is full and the demands differ, so neither relocate nor swap fit.
    const input: OptimizerInput = {
      orders: [
        { id: 'big', demand: 9, node: 2 }, // position 99, in v1
        { id: 'small', demand: 1, node: 3 }, // position 1, in v2
      ],
      vehicles: [
        { id: 'v1', capacity: 9, departureNode: 0, arrivalNode: 0 },
        { id: 'v2', capacity: 1, departureNode: 1, arrivalNode: 1 },
      ],
      distances: lineMatrix([...warehouses, 99, 1]),
    };
    const solution = { routes: [[0], [1]], unassigned: [] };

    expect(improveBetweenRoutes(input, solution).routes).toEqual([[0], [1]]);
  });

  it('keeps every order exactly once and the unassigned ones', () => {
    const input: OptimizerInput = {
      orders: [
        { id: 'a', demand: 1, node: 2 },
        { id: 'b', demand: 1, node: 3 },
        { id: 'c', demand: 1, node: 4 },
        { id: 'd', demand: 100, node: 5 },
      ],
      vehicles: [
        { id: 'v1', capacity: 10, departureNode: 0, arrivalNode: 0 },
        { id: 'v2', capacity: 10, departureNode: 1, arrivalNode: 1 },
      ],
      distances: lineMatrix([...warehouses, 1, 98, 99, 50]),
    };

    const improved = improveBetweenRoutes(input, {
      routes: [[0, 2], [1]],
      unassigned: [3],
    });

    expect(improved.routes.flat().sort()).toEqual([0, 1, 2]);
    expect(improved.unassigned).toEqual([3]);
  });

  it('does not modify the solution it receives', () => {
    const input: OptimizerInput = {
      orders: [
        { id: 'a', demand: 1, node: 2 },
        { id: 'b', demand: 1, node: 3 },
        { id: 'c', demand: 1, node: 4 },
      ],
      vehicles: [
        { id: 'v1', capacity: 10, departureNode: 0, arrivalNode: 0 },
        { id: 'v2', capacity: 10, departureNode: 1, arrivalNode: 1 },
      ],
      distances: lineMatrix([...warehouses, 1, 98, 99]),
    };
    const solution = { routes: [[0, 2], [1]], unassigned: [] };

    improveBetweenRoutes(input, solution);

    expect(solution.routes).toEqual([[0, 2], [1]]);
  });
});
