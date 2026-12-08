import { buildHaversineMatrix, optimize } from '../../core/optimizer';
import { buildPlanningProblem } from './build-planning-problem';
import { mapOptimizerResult } from './map-optimizer-result';

describe('mapOptimizerResult', () => {
  it('numbers the stops from 1 and rounds the distances', () => {
    const result = mapOptimizerResult({
      routes: [
        {
          vehicleId: 'v1',
          orderIds: ['o2', 'o1'],
          distance: 12.3456,
          load: 30,
        },
      ],
      unassignedOrderIds: ['o3'],
      totalDistance: 12.3456,
    });

    expect(result).toEqual({
      routes: [
        {
          vehicleUuid: 'v1',
          distanceKm: 12.35,
          loadKg: 30,
          stops: [
            { orderUuid: 'o2', position: 1 },
            { orderUuid: 'o1', position: 2 },
          ],
        },
      ],
      unassignedOrderUuids: ['o3'],
      totalDistanceKm: 12.35,
    });
  });

  it('works end to end with the optimizer', () => {
    const problem = buildPlanningProblem(
      [
        { uuid: 'o1', weightKg: 60, latitude: -0.2, longitude: -78.5 },
        { uuid: 'o2', weightKg: 60, latitude: -0.22, longitude: -78.51 },
        { uuid: 'o3', weightKg: 500, latitude: -0.23, longitude: -78.52 },
      ],
      [
        {
          uuid: 'v1',
          name: 'Truck',
          capacity: 120,
          departureWarehouseUuid: 'w1',
          arrivalWarehouseUuid: 'w1',
        },
      ],
      [{ uuid: 'w1', name: 'Main', latitude: -0.18, longitude: -78.48 }],
    );

    const planned = mapOptimizerResult(
      optimize({
        orders: problem.orders,
        vehicles: problem.vehicles,
        distances: buildHaversineMatrix(problem.points),
      }),
    );

    expect(planned.routes).toHaveLength(1);
    expect(planned.routes[0].stops.map((s) => s.orderUuid).sort()).toEqual([
      'o1',
      'o2',
    ]);
    expect(planned.unassignedOrderUuids).toEqual(['o3']);
  });
});
