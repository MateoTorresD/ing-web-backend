import { insertUnassigned } from './insert-unassigned';
import { OptimizerInput } from './optimizer.types';

const lineMatrix = (positions: number[]): number[][] =>
  positions.map((a) => positions.map((b) => Math.abs(a - b)));

describe('insertUnassigned', () => {
  it('inserts an order in the cheapest position of a route with room', () => {
    // Warehouse at 0. Route visits 1 and 10. The order at 5 fits between them.
    const input: OptimizerInput = {
      orders: [
        { id: 'a', demand: 1, node: 1 },
        { id: 'b', demand: 1, node: 2 },
        { id: 'c', demand: 1, node: 3 },
      ],
      vehicles: [{ id: 'v1', capacity: 10, departureNode: 0, arrivalNode: 0 }],
      distances: lineMatrix([0, 1, 10, 5]),
    };

    const result = insertUnassigned(input, {
      routes: [[0, 1]],
      unassigned: [2],
    });

    expect(result.routes).toEqual([[0, 2, 1]]);
    expect(result.unassigned).toEqual([]);
  });

  it('keeps unassigned the orders that do not fit anywhere', () => {
    const input: OptimizerInput = {
      orders: [
        { id: 'a', demand: 9, node: 1 },
        { id: 'b', demand: 5, node: 2 },
      ],
      vehicles: [{ id: 'v1', capacity: 10, departureNode: 0, arrivalNode: 0 }],
      distances: lineMatrix([0, 1, 2]),
    };

    const result = insertUnassigned(input, {
      routes: [[0]],
      unassigned: [1],
    });

    expect(result.routes).toEqual([[0]]);
    expect(result.unassigned).toEqual([1]);
  });

  it('places the biggest order first when there is room for only one', () => {
    const input: OptimizerInput = {
      orders: [
        { id: 'small', demand: 2, node: 1 },
        { id: 'big', demand: 8, node: 2 },
      ],
      vehicles: [{ id: 'v1', capacity: 8, departureNode: 0, arrivalNode: 0 }],
      distances: lineMatrix([0, 1, 2]),
    };

    const result = insertUnassigned(input, {
      routes: [[]],
      unassigned: [0, 1],
    });

    expect(result.routes).toEqual([[1]]);
    expect(result.unassigned).toEqual([0]);
  });

  it('does not modify the solution it receives', () => {
    const input: OptimizerInput = {
      orders: [
        { id: 'a', demand: 1, node: 1 },
        { id: 'b', demand: 1, node: 2 },
      ],
      vehicles: [{ id: 'v1', capacity: 10, departureNode: 0, arrivalNode: 0 }],
      distances: lineMatrix([0, 1, 2]),
    };
    const solution = { routes: [[0]], unassigned: [1] };

    insertUnassigned(input, solution);

    expect(solution).toEqual({ routes: [[0]], unassigned: [1] });
  });
});
