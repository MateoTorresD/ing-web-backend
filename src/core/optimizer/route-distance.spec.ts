import { routeDistance } from './route-distance';
import { OptimizerVehicle } from './optimizer.types';

// Nodes: 0 = departure warehouse, 1 and 2 = orders, 3 = arrival warehouse.
const distances = [
  [0, 10, 20, 5],
  [10, 0, 7, 12],
  [20, 7, 0, 9],
  [5, 12, 9, 0],
];

const vehicle: OptimizerVehicle = {
  id: 'v1',
  capacity: 100,
  departureNode: 0,
  arrivalNode: 3,
};

describe('routeDistance', () => {
  it('is 0 for a vehicle without orders', () => {
    expect(routeDistance(vehicle, [], distances)).toBe(0);
  });

  it('adds departure -> orders -> arrival', () => {
    // 0 -> 1 (10) + 1 -> 2 (7) + 2 -> 3 (9)
    expect(routeDistance(vehicle, [1, 2], distances)).toBe(26);
  });

  it('depends on the visiting order', () => {
    // 0 -> 2 (20) + 2 -> 1 (7) + 1 -> 3 (12)
    expect(routeDistance(vehicle, [2, 1], distances)).toBe(39);
  });
});
