import { Order } from '../../orders/entities/order.entity';
import { PlanRoute } from '../entities/plan-route.entity';
import { PlanStop } from '../entities/plan-stop.entity';
import { PlanUnassignedOrder } from '../entities/plan-unassigned-order.entity';
import { Plan } from '../entities/plan.entity';
import {
  MyRouteResponse,
  PlanDetailResponse,
  PlanOrderResponse,
  PlanSummaryResponse,
} from '../interfaces/plan-response.interface';

export const toPlanSummaryResponse = (plan: Plan): PlanSummaryResponse => ({
  uuid: plan.uuid,
  deliveryDate: plan.deliveryDate,
  status: plan.status,
  distanceSource: plan.distanceSource,
  totalDistanceKm: plan.totalDistanceKm,
  errorMessage: plan.errorMessage,
  createdAt: plan.createdAt,
});

export const toPlanOrderResponse = (order: Order): PlanOrderResponse => ({
  uuid: order.uuid,
  reference: order.reference,
  address: order.address,
  city: order.city,
  weightKg: order.weightKg,
  customerName: order.customerName,
  phone: order.phone,
  notes: order.notes,
  latitude: order.latitude,
  longitude: order.longitude,
});

/** Stops must come with their order loaded; routes with their vehicle. */
export const toPlanDetailResponse = (
  plan: Plan,
  routes: PlanRoute[],
  stops: PlanStop[],
  unassigned: PlanUnassignedOrder[],
): PlanDetailResponse => ({
  ...toPlanSummaryResponse(plan),
  routes: routes.map((route) => ({
    uuid: route.uuid,
    distanceKm: route.distanceKm,
    loadKg: route.loadKg,
    vehicle: {
      uuid: route.vehicle.uuid,
      plate: route.vehicle.plate,
      name: route.vehicle.name,
      capacity: route.vehicle.capacity,
      driverUuid: route.vehicle.driverUuid,
    },
    stops: stops
      .filter((stop) => stop.routeUuid === route.uuid)
      .sort((a, b) => a.position - b.position)
      .map((stop) => ({
        position: stop.position,
        order: toPlanOrderResponse(stop.order),
      })),
  })),
  unassignedOrders: unassigned.map((item) => toPlanOrderResponse(item.order)),
});

/** The route must come with its vehicle and the stops with their order. */
export const toMyRouteResponse = (
  plan: Plan,
  route: PlanRoute,
  stops: PlanStop[],
): MyRouteResponse => ({
  planUuid: plan.uuid,
  deliveryDate: plan.deliveryDate,
  distanceKm: route.distanceKm,
  loadKg: route.loadKg,
  vehicle: {
    uuid: route.vehicle.uuid,
    plate: route.vehicle.plate,
    name: route.vehicle.name,
    capacity: route.vehicle.capacity,
  },
  stops: [...stops]
    .sort((a, b) => a.position - b.position)
    .map((stop) => ({
      position: stop.position,
      order: toPlanOrderResponse(stop.order),
    })),
});
