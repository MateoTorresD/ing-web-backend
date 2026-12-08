import {
  buildPlanningProblem,
  PlanningOrder,
  PlanningVehicle,
  PlanningWarehouse,
} from './build-planning-problem';
import { PlanningError } from './planning-error';

const warehouses: PlanningWarehouse[] = [
  { uuid: 'w1', name: 'Main', latitude: -0.18, longitude: -78.48 },
  { uuid: 'w2', name: 'South', latitude: -0.3, longitude: -78.55 },
  { uuid: 'w3', name: 'No coords', latitude: null, longitude: null },
];

const vehicle = (
  uuid: string,
  departure: string,
  arrival: string,
): PlanningVehicle => ({
  uuid,
  name: uuid,
  capacity: 100,
  departureWarehouseUuid: departure,
  arrivalWarehouseUuid: arrival,
});

const orders: PlanningOrder[] = [
  { uuid: 'o1', weightKg: 10, latitude: -0.2, longitude: -78.5 },
  { uuid: 'o2', weightKg: 20, latitude: -0.25, longitude: -78.52 },
];

describe('buildPlanningProblem', () => {
  it('puts warehouses first and then one node per order', () => {
    const problem = buildPlanningProblem(
      orders,
      [vehicle('v1', 'w1', 'w1')],
      warehouses,
    );

    expect(problem.points).toHaveLength(3);
    expect(problem.points[0]).toEqual({ latitude: -0.18, longitude: -78.48 });
    expect(problem.orders).toEqual([
      { id: 'o1', demand: 10, node: 1 },
      { id: 'o2', demand: 20, node: 2 },
    ]);
    expect(problem.vehicles).toEqual([
      { id: 'v1', capacity: 100, departureNode: 0, arrivalNode: 0 },
    ]);
  });

  it('shares the node of a warehouse used by several vehicles', () => {
    const problem = buildPlanningProblem(
      orders,
      [vehicle('v1', 'w1', 'w2'), vehicle('v2', 'w2', 'w1')],
      warehouses,
    );

    expect(problem.points).toHaveLength(4); // 2 warehouses + 2 orders
    expect(problem.vehicles[0]).toMatchObject({
      departureNode: 0,
      arrivalNode: 1,
    });
    expect(problem.vehicles[1]).toMatchObject({
      departureNode: 1,
      arrivalNode: 0,
    });
  });

  it('fails when a warehouse has no coordinates', () => {
    expect(() =>
      buildPlanningProblem(orders, [vehicle('v1', 'w3', 'w1')], warehouses),
    ).toThrow('Warehouse "No coords" has no coordinates');
  });

  it('fails when there are no orders or no vehicles', () => {
    expect(() =>
      buildPlanningProblem([], [vehicle('v1', 'w1', 'w1')], warehouses),
    ).toThrow(PlanningError);
    expect(() => buildPlanningProblem(orders, [], warehouses)).toThrow(
      PlanningError,
    );
  });
});
