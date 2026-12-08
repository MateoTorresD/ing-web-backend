import { OptimizerResult } from '../../core/optimizer';

export interface PlannedStop {
  orderUuid: string;
  /** 1 = first stop of the route. */
  position: number;
}

export interface PlannedRoute {
  vehicleUuid: string;
  distanceKm: number;
  loadKg: number;
  stops: PlannedStop[];
}

export interface PlannedResult {
  routes: PlannedRoute[];
  unassignedOrderUuids: string[];
  totalDistanceKm: number;
}

const round2 = (value: number): number => Math.round(value * 100) / 100;

/** Converts the optimizer result into the data that is saved in the plan. */
export function mapOptimizerResult(result: OptimizerResult): PlannedResult {
  return {
    routes: result.routes.map((route) => ({
      vehicleUuid: route.vehicleId,
      distanceKm: round2(route.distance),
      loadKg: round2(route.load),
      stops: route.orderIds.map((orderUuid, index) => ({
        orderUuid,
        position: index + 1,
      })),
    })),
    unassignedOrderUuids: result.unassignedOrderIds,
    totalDistanceKm: round2(result.totalDistance),
  };
}
