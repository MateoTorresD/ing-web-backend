import { OptimizerInput } from './optimizer.types';
import { routeDistance } from './route-distance';
import { improveWith2Opt } from './two-opt';

const lineMatrix = (positions: number[]): number[][] =>
  positions.map((a) => positions.map((b) => Math.abs(a - b)));

const planeMatrix = (points: [number, number][]): number[][] =>
  points.map(([x1, y1]) =>
    points.map(([x2, y2]) => Math.hypot(x2 - x1, y2 - y1)),
  );

const distanceOfRoute = (input: OptimizerInput, route: number[]): number =>
  routeDistance(
    input.vehicles[0],
    route.map((index) => input.orders[index].node),
    input.distances,
  );

describe('improveWith2Opt', () => {
  it('reorders a route on a line to the shortest order', () => {
    // Warehouse at 0 (node 0). Orders at 3, 1 and 2, visited as 3 -> 1 -> 2.
    const input: OptimizerInput = {
      orders: [
        { id: 'a', demand: 1, node: 1 },
        { id: 'b', demand: 1, node: 2 },
        { id: 'c', demand: 1, node: 3 },
      ],
      vehicles: [{ id: 'v1', capacity: 10, departureNode: 0, arrivalNode: 0 }],
      distances: lineMatrix([0, 3, 1, 2]),
    };
    const solution = { routes: [[0, 1, 2]], unassigned: [] };

    expect(distanceOfRoute(input, solution.routes[0])).toBe(8);

    const improved = improveWith2Opt(input, solution);

    // 0 -> 1 -> 2 -> 3 -> 0 = 6
    expect(distanceOfRoute(input, improved.routes[0])).toBe(6);
  });

  it('removes a crossing in a plane', () => {
    // Warehouse at (0,0). Orders A(1,0), B(1,1), C(0,1) visited as A -> C -> B.
    const input: OptimizerInput = {
      orders: [
        { id: 'a', demand: 1, node: 1 },
        { id: 'b', demand: 1, node: 2 },
        { id: 'c', demand: 1, node: 3 },
      ],
      vehicles: [{ id: 'v1', capacity: 10, departureNode: 0, arrivalNode: 0 }],
      distances: planeMatrix([
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]),
    };

    const improved = improveWith2Opt(input, {
      routes: [[0, 2, 1]],
      unassigned: [],
    });

    // A -> B -> C goes around the square: 1 + 1 + 1 + 1 = 4.
    expect(distanceOfRoute(input, improved.routes[0])).toBeCloseTo(4);
  });

  it('keeps the same orders in the route', () => {
    const input: OptimizerInput = {
      orders: [
        { id: 'a', demand: 1, node: 1 },
        { id: 'b', demand: 1, node: 2 },
        { id: 'c', demand: 1, node: 3 },
      ],
      vehicles: [{ id: 'v1', capacity: 10, departureNode: 0, arrivalNode: 0 }],
      distances: lineMatrix([0, 3, 1, 2]),
    };

    const improved = improveWith2Opt(input, {
      routes: [[0, 1, 2]],
      unassigned: [],
    });

    expect([...improved.routes[0]].sort()).toEqual([0, 1, 2]);
  });

  it('does not change a route that is already the shortest', () => {
    const input: OptimizerInput = {
      orders: [
        { id: 'a', demand: 1, node: 1 },
        { id: 'b', demand: 1, node: 2 },
        { id: 'c', demand: 1, node: 3 },
      ],
      vehicles: [{ id: 'v1', capacity: 10, departureNode: 0, arrivalNode: 0 }],
      distances: lineMatrix([0, 1, 2, 3]),
    };

    const improved = improveWith2Opt(input, {
      routes: [[0, 1, 2]],
      unassigned: [],
    });

    expect(improved.routes).toEqual([[0, 1, 2]]);
  });

  it('handles empty and single-order routes and keeps unassigned orders', () => {
    const input: OptimizerInput = {
      orders: [
        { id: 'a', demand: 1, node: 1 },
        { id: 'b', demand: 1, node: 2 },
      ],
      vehicles: [
        { id: 'v1', capacity: 10, departureNode: 0, arrivalNode: 0 },
        { id: 'v2', capacity: 10, departureNode: 0, arrivalNode: 0 },
      ],
      distances: lineMatrix([0, 1, 2]),
    };
    const solution = { routes: [[0], []], unassigned: [1] };

    const improved = improveWith2Opt(input, solution);

    expect(improved).toEqual(solution);
  });

  it('does not modify the solution it receives', () => {
    const input: OptimizerInput = {
      orders: [
        { id: 'a', demand: 1, node: 1 },
        { id: 'b', demand: 1, node: 2 },
        { id: 'c', demand: 1, node: 3 },
      ],
      vehicles: [{ id: 'v1', capacity: 10, departureNode: 0, arrivalNode: 0 }],
      distances: lineMatrix([0, 3, 1, 2]),
    };
    const solution = { routes: [[0, 1, 2]], unassigned: [] };

    improveWith2Opt(input, solution);

    expect(solution.routes).toEqual([[0, 1, 2]]);
  });
});
