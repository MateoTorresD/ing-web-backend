import { Vehicle } from '../entities/vehicle.entity';
import { VehicleResponse } from '../interfaces/vehicle-response.interface';

/**
 * Maps a Vehicle to its API response. Requires the departureWarehouse,
 * arrivalWarehouse and driver (with person) relations.
 */
export const toVehicleResponse = (vehicle: Vehicle): VehicleResponse => ({
  uuid: vehicle.uuid,
  plate: vehicle.plate,
  name: vehicle.name,
  capacity: vehicle.capacity,
  isActive: vehicle.isActive,
  departureWarehouse: {
    uuid: vehicle.departureWarehouse.uuid,
    name: vehicle.departureWarehouse.name,
  },
  arrivalWarehouse: {
    uuid: vehicle.arrivalWarehouse.uuid,
    name: vehicle.arrivalWarehouse.name,
  },
  driver: vehicle.driver
    ? {
        uuid: vehicle.driver.uuid,
        username: vehicle.driver.username,
        person: {
          firstName: vehicle.driver.person.firstName,
          middleName: vehicle.driver.person.middleName,
          lastName: vehicle.driver.person.lastName,
        },
      }
    : null,
});
