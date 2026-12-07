/**
 * Optimizer input/output. Plain data only: this folder does not depend on
 * Nest or the database, so the algorithm can be tested and explained alone.
 *
 * Every place (a warehouse or an order) is a "node": a row/column index of the
 * distance matrix. The matrix can come from Haversine or from Google.
 */

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface OptimizerOrder {
  id: string;
  /** Same unit as the vehicle capacity (for example kg). */
  demand: number;
  /** Index of the order's location in the distance matrix. */
  node: number;
}

export interface OptimizerVehicle {
  id: string;
  capacity: number;
  /** Index of the warehouse where the route starts. */
  departureNode: number;
  /** Index of the warehouse where the route ends (can be the same one). */
  arrivalNode: number;
}

export interface OptimizerInput {
  orders: OptimizerOrder[];
  vehicles: OptimizerVehicle[];
  /** distances[i][j] is the distance from node i to node j. */
  distances: number[][];
}

export interface OptimizerRoute {
  vehicleId: string;
  /** Order ids in visiting order. */
  orderIds: string[];
  distance: number;
  load: number;
}

export interface OptimizerResult {
  routes: OptimizerRoute[];
  /** Orders that do not fit in any vehicle. */
  unassignedOrderIds: string[];
  totalDistance: number;
}
