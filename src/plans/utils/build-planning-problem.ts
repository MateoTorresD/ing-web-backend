import {
  Coordinates,
  OptimizerOrder,
  OptimizerVehicle,
} from '../../core/optimizer';
import { PlanningError } from './planning-error';

export interface PlanningOrder {
  uuid: string;
  weightKg: number;
  latitude: number;
  longitude: number;
}

export interface PlanningVehicle {
  uuid: string;
  name: string;
  capacity: number;
  departureWarehouseUuid: string;
  arrivalWarehouseUuid: string;
}

export interface PlanningWarehouse {
  uuid: string;
  name: string;
  latitude: number | null;
  longitude: number | null;
}

/** Everything the optimizer needs except the distance matrix. */
export interface PlanningProblem {
  /** Point i of this list is node i of the distance matrix. */
  points: Coordinates[];
  orders: OptimizerOrder[];
  vehicles: OptimizerVehicle[];
}

/**
 * Converts orders, vehicles and warehouses into optimizer nodes.
 * Nodes: first the warehouses used by the vehicles, then one per order.
 */
export function buildPlanningProblem(
  orders: PlanningOrder[],
  vehicles: PlanningVehicle[],
  warehouses: PlanningWarehouse[],
): PlanningProblem {
  if (orders.length === 0) {
    throw new PlanningError('There are no orders to plan');
  }
  if (vehicles.length === 0) {
    throw new PlanningError('There are no active vehicles to plan');
  }

  const warehouseByUuid = new Map(warehouses.map((w) => [w.uuid, w]));
  const points: Coordinates[] = [];
  const warehouseNode = new Map<string, number>();

  const nodeOfWarehouse = (uuid: string): number => {
    const existing = warehouseNode.get(uuid);
    if (existing !== undefined) return existing;

    const warehouse = warehouseByUuid.get(uuid);
    if (
      !warehouse ||
      warehouse.latitude === null ||
      warehouse.longitude === null
    ) {
      throw new PlanningError(
        `Warehouse "${warehouse?.name ?? uuid}" has no coordinates`,
      );
    }

    const node =
      points.push({
        latitude: warehouse.latitude,
        longitude: warehouse.longitude,
      }) - 1;
    warehouseNode.set(uuid, node);
    return node;
  };

  const optimizerVehicles: OptimizerVehicle[] = vehicles.map((vehicle) => ({
    id: vehicle.uuid,
    capacity: vehicle.capacity,
    departureNode: nodeOfWarehouse(vehicle.departureWarehouseUuid),
    arrivalNode: nodeOfWarehouse(vehicle.arrivalWarehouseUuid),
  }));

  const optimizerOrders: OptimizerOrder[] = orders.map((order) => ({
    id: order.uuid,
    demand: order.weightKg,
    node:
      points.push({
        latitude: order.latitude,
        longitude: order.longitude,
      }) - 1,
  }));

  return { points, orders: optimizerOrders, vehicles: optimizerVehicles };
}
