import { GeocodingStatus } from '../../orders/enums/geocoding-status.enum';
import { PlanningOrder } from './build-planning-problem';
import { PlanningError } from './planning-error';

export interface OrderToPlan {
  uuid: string;
  weightKg: number;
  latitude: number | null;
  longitude: number | null;
  geocodingStatus: GeocodingStatus;
}

/**
 * Checks that every order has coordinates and converts them for the planner.
 * A plan never skips orders silently: if some are not ready, it is rejected.
 */
export function preparePlanningOrders(orders: OrderToPlan[]): PlanningOrder[] {
  if (orders.length === 0) {
    throw new PlanningError(
      'There are no active orders for this delivery date',
    );
  }

  const pending = orders.filter(
    (o) => o.geocodingStatus === GeocodingStatus.PENDING,
  ).length;
  const failed = orders.filter(
    (o) => o.geocodingStatus === GeocodingStatus.FAILED,
  ).length;

  const problems: string[] = [];
  if (pending > 0) {
    problems.push(`${pending} order(s) are not geocoded yet`);
  }
  if (failed > 0) {
    problems.push(
      `${failed} order(s) have an address that could not be located`,
    );
  }
  if (problems.length > 0) {
    throw new PlanningError(
      `${problems.join(' and ')}. Geocode, fix or cancel them before planning`,
    );
  }

  return orders.map((order) => {
    if (order.latitude === null || order.longitude === null) {
      // OK status without coordinates should not happen: fail instead of guess.
      throw new PlanningError('An order marked as geocoded has no coordinates');
    }
    return {
      uuid: order.uuid,
      weightKg: order.weightKg,
      latitude: order.latitude,
      longitude: order.longitude,
    };
  });
}
