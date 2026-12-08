import { optimize } from './optimize';
import { buildInitialSolution } from './nearest-neighbor';
import { OptimizerInput } from './optimizer.types';
import { routeDistanceOf } from './solution';

const planeMatrix = (points: [number, number][]): number[][] =>
  points.map(([x1, y1]) =>
    points.map(([x2, y2]) => Math.hypot(x2 - x1, y2 - y1)),
  );

/** Small deterministic generator, so the random test always gives the same data. */
const seededRandom = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

describe('optimize', () => {
  it('plans two vehicles that leave from different warehouses', () => {
    // Warehouses at x=0 and x=100. Orders near each one.
    const input: OptimizerInput = {
      orders: [
        { id: 'w1-a', demand: 1, node: 2 },
        { id: 'w2-a', demand: 1, node: 3 },
        { id: 'w1-b', demand: 1, node: 4 },
        { id: 'w2-b', demand: 1, node: 5 },
      ],
      vehicles: [
        { id: 'v1', capacity: 2, departureNode: 0, arrivalNode: 0 },
        { id: 'v2', capacity: 2, departureNode: 1, arrivalNode: 1 },
      ],
      distances: planeMatrix([
        [0, 0],
        [100, 0],
        [1, 0],
        [99, 0],
        [2, 0],
        [98, 0],
      ]),
    };

    const result = optimize(input);

    const byVehicle = Object.fromEntries(
      result.routes.map((r) => [r.vehicleId, r.orderIds]),
    );
    expect(byVehicle.v1).toEqual(['w1-a', 'w1-b']);
    // The two visiting orders of v2 have the same distance (a tie), so only
    // the orders it carries are checked.
    expect([...byVehicle.v2].sort()).toEqual(['w2-a', 'w2-b']);
    expect(result.unassignedOrderIds).toEqual([]);
    // Each route goes out to the farthest order and back: 4 + 4.
    expect(result.totalDistance).toBeCloseTo(8);
  });

  it('reports the orders that do not fit in any vehicle', () => {
    const input: OptimizerInput = {
      orders: [
        { id: 'ok', demand: 5, node: 1 },
        { id: 'huge', demand: 500, node: 2 },
      ],
      vehicles: [{ id: 'v1', capacity: 10, departureNode: 0, arrivalNode: 0 }],
      distances: planeMatrix([
        [0, 0],
        [1, 0],
        [2, 0],
      ]),
    };

    const result = optimize(input);

    expect(result.routes).toHaveLength(1);
    expect(result.routes[0].orderIds).toEqual(['ok']);
    expect(result.unassignedOrderIds).toEqual(['huge']);
  });

  it('omits vehicles that have no orders and returns nothing without orders', () => {
    const input: OptimizerInput = {
      orders: [],
      vehicles: [{ id: 'v1', capacity: 10, departureNode: 0, arrivalNode: 0 }],
      distances: [[0]],
    };

    expect(optimize(input)).toEqual({
      routes: [],
      unassignedOrderIds: [],
      totalDistance: 0,
    });
  });

  it('leaves every order unassigned when there are no vehicles', () => {
    const input: OptimizerInput = {
      orders: [{ id: 'a', demand: 1, node: 1 }],
      vehicles: [],
      distances: planeMatrix([
        [0, 0],
        [1, 0],
      ]),
    };

    expect(optimize(input).unassignedOrderIds).toEqual(['a']);
  });

  it('keeps the invariants and never does worse than the first solution on random data', () => {
    const random = seededRandom(42);
    const points: [number, number][] = [
      [50, 50], // warehouse A
      [10, 10], // warehouse B
    ];
    const ORDERS = 40;
    for (let i = 0; i < ORDERS; i++) {
      points.push([random() * 100, random() * 100]);
    }

    const input: OptimizerInput = {
      orders: Array.from({ length: ORDERS }, (_, i) => ({
        id: `o${i}`,
        demand: 1 + Math.floor(random() * 9),
        node: i + 2,
      })),
      vehicles: [
        { id: 'v1', capacity: 60, departureNode: 0, arrivalNode: 0 },
        { id: 'v2', capacity: 60, departureNode: 1, arrivalNode: 1 },
        { id: 'v3', capacity: 60, departureNode: 0, arrivalNode: 1 },
      ],
      distances: planeMatrix(points),
    };

    const result = optimize(input);

    // Every order appears exactly once, in a route or unassigned.
    const placed = [
      ...result.routes.flatMap((r) => r.orderIds),
      ...result.unassignedOrderIds,
    ];
    expect([...placed].sort()).toEqual(input.orders.map((o) => o.id).sort());

    // Capacity is respected and the totals are consistent.
    for (const route of result.routes) {
      const capacity = input.vehicles.find((v) => v.id === route.vehicleId)!
        .capacity;
      expect(route.load).toBeLessThanOrEqual(capacity);
    }
    expect(result.totalDistance).toBeCloseTo(
      result.routes.reduce((sum, r) => sum + r.distance, 0),
    );

    // It is not worse than the nearest neighbor solution alone.
    const initial = buildInitialSolution(input);
    const initialDistance = initial.routes.reduce(
      (sum, route, v) => sum + routeDistanceOf(input, v, route),
      0,
    );
    expect(result.unassignedOrderIds.length).toBeLessThanOrEqual(
      initial.unassigned.length,
    );
    if (result.unassignedOrderIds.length === initial.unassigned.length) {
      expect(result.totalDistance).toBeLessThanOrEqual(initialDistance + 1e-6);
    }
  });

  describe('input validation', () => {
    const valid = (): OptimizerInput => ({
      orders: [{ id: 'a', demand: 1, node: 1 }],
      vehicles: [{ id: 'v1', capacity: 10, departureNode: 0, arrivalNode: 0 }],
      distances: planeMatrix([
        [0, 0],
        [1, 0],
      ]),
    });

    it('rejects a demand that is not positive', () => {
      const input = valid();
      input.orders[0].demand = 0;
      expect(() => optimize(input)).toThrow('demand greater than 0');
    });

    it('rejects a vehicle capacity that is not positive', () => {
      const input = valid();
      input.vehicles[0].capacity = -1;
      expect(() => optimize(input)).toThrow('capacity above 0');
    });

    it('rejects nodes outside the matrix', () => {
      const input = valid();
      input.orders[0].node = 7;
      expect(() => optimize(input)).toThrow('outside the matrix');
    });

    it('rejects duplicated order ids', () => {
      const input = valid();
      input.orders.push({ id: 'a', demand: 1, node: 1 });
      expect(() => optimize(input)).toThrow('Duplicated order id');
    });

    it('rejects a matrix that is not square', () => {
      const input = valid();
      input.distances = [[0, 1], [1]];
      expect(() => optimize(input)).toThrow('must be square');
    });

    it('rejects negative or non-finite distances', () => {
      const input = valid();
      input.distances[0][1] = NaN;
      expect(() => optimize(input)).toThrow('finite numbers');
    });
  });
});
