import { buildInitialSolution } from './nearest-neighbor';
import { OptimizerInput } from './optimizer.types';

/** Builds a matrix for points on a line: distance = |position difference|. */
const lineMatrix = (positions: number[]): number[][] =>
  positions.map((a) => positions.map((b) => Math.abs(a - b)));

describe('buildInitialSolution (nearest neighbor)', () => {
  it('visits the closest order first and then the next closest', () => {
    // Node 0 is the warehouse at position 0. Orders at positions 1, 5 and 2.
    const input: OptimizerInput = {
      orders: [
        { id: 'a', demand: 1, node: 1 },
        { id: 'b', demand: 1, node: 2 },
        { id: 'c', demand: 1, node: 3 },
      ],
      vehicles: [{ id: 'v1', capacity: 10, departureNode: 0, arrivalNode: 0 }],
      distances: lineMatrix([0, 1, 5, 2]),
    };

    const solution = buildInitialSolution(input);

    // positions: a=1, c=2, b=5
    expect(solution.routes).toEqual([[0, 2, 1]]);
    expect(solution.unassigned).toEqual([]);
  });

  it('respects the vehicle capacity and uses the next vehicle', () => {
    const input: OptimizerInput = {
      orders: [
        { id: 'a', demand: 6, node: 1 },
        { id: 'b', demand: 6, node: 2 },
        { id: 'c', demand: 4, node: 3 },
      ],
      vehicles: [
        { id: 'v1', capacity: 10, departureNode: 0, arrivalNode: 0 },
        { id: 'v2', capacity: 10, departureNode: 0, arrivalNode: 0 },
      ],
      distances: lineMatrix([0, 1, 2, 3]),
    };

    const solution = buildInitialSolution(input);

    // v1: a (6) then c (4) = 10. b (6) does not fit, so it goes to v2.
    expect(solution.routes).toEqual([[0, 2], [1]]);
    expect(solution.unassigned).toEqual([]);
  });

  it('leaves unassigned the orders that do not fit in any vehicle', () => {
    const input: OptimizerInput = {
      orders: [
        { id: 'small', demand: 5, node: 1 },
        { id: 'huge', demand: 500, node: 2 },
      ],
      vehicles: [{ id: 'v1', capacity: 10, departureNode: 0, arrivalNode: 0 }],
      distances: lineMatrix([0, 1, 2]),
    };

    const solution = buildInitialSolution(input);

    expect(solution.routes).toEqual([[0]]);
    expect(solution.unassigned).toEqual([1]);
  });

  it('leaves unassigned the orders left when there is not enough total capacity', () => {
    const input: OptimizerInput = {
      orders: [
        { id: 'a', demand: 8, node: 1 },
        { id: 'b', demand: 8, node: 2 },
      ],
      vehicles: [{ id: 'v1', capacity: 10, departureNode: 0, arrivalNode: 0 }],
      distances: lineMatrix([0, 1, 2]),
    };

    const solution = buildInitialSolution(input);

    expect(solution.routes).toEqual([[0]]);
    expect(solution.unassigned).toEqual([1]);
  });

  it('starts each vehicle from its own departure warehouse', () => {
    // Warehouses: node 0 at position 0 and node 1 at position 100.
    // Orders: a at 1 (near warehouse 0), b at 99 (near warehouse 1).
    const input: OptimizerInput = {
      orders: [
        { id: 'a', demand: 1, node: 2 },
        { id: 'b', demand: 1, node: 3 },
      ],
      vehicles: [
        { id: 'v1', capacity: 1, departureNode: 1, arrivalNode: 1 },
        { id: 'v2', capacity: 1, departureNode: 0, arrivalNode: 0 },
      ],
      distances: lineMatrix([0, 100, 1, 99]),
    };

    const solution = buildInitialSolution(input);

    // v1 leaves from 100 and takes b; v2 leaves from 0 and takes a.
    expect(solution.routes).toEqual([[1], [0]]);
  });

  it('returns empty routes when there are no orders', () => {
    const input: OptimizerInput = {
      orders: [],
      vehicles: [{ id: 'v1', capacity: 10, departureNode: 0, arrivalNode: 0 }],
      distances: [[0]],
    };

    expect(buildInitialSolution(input)).toEqual({
      routes: [[]],
      unassigned: [],
    });
  });
});
