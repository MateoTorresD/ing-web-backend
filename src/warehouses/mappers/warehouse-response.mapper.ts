import { Warehouse } from '../entities/warehouse.entity';
import { WarehouseResponse } from '../interfaces/warehouse-response.interface';

export const toWarehouseResponse = (
  warehouse: Warehouse,
): WarehouseResponse => ({
  uuid: warehouse.uuid,
  name: warehouse.name,
  addressLine1: warehouse.addressLine1,
  addressLine2: warehouse.addressLine2,
  city: warehouse.city,
  state: warehouse.state,
  zipCode: warehouse.zipCode,
  latitude: warehouse.latitude,
  longitude: warehouse.longitude,
  isActive: warehouse.isActive,
});
