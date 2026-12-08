import { PlanStatus } from '../enums/plan-status.enum';

export interface PlanSummaryResponse {
  uuid: string;
  deliveryDate: string;
  status: PlanStatus;
  distanceSource: string | null;
  totalDistanceKm: number | null;
  errorMessage: string | null;
  createdAt: Date;
}

export interface PlanOrderResponse {
  uuid: string;
  reference: string;
  address: string;
  city: string | null;
  weightKg: number;
  customerName: string | null;
  phone: string | null;
  notes: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface PlanStopResponse {
  position: number;
  order: PlanOrderResponse;
}

export interface PlanRouteResponse {
  uuid: string;
  distanceKm: number;
  loadKg: number;
  vehicle: {
    uuid: string;
    plate: string;
    name: string;
    capacity: number;
    driverUuid: string | null;
  };
  stops: PlanStopResponse[];
}

export interface PlanDetailResponse extends PlanSummaryResponse {
  routes: PlanRouteResponse[];
  unassignedOrders: PlanOrderResponse[];
}

/** The route of the logged-in driver for one delivery date. */
export interface MyRouteResponse {
  planUuid: string;
  deliveryDate: string;
  distanceKm: number;
  loadKg: number;
  vehicle: {
    uuid: string;
    plate: string;
    name: string;
    capacity: number;
  };
  stops: PlanStopResponse[];
}
