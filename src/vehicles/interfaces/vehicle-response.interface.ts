export interface VehicleResponse {
  uuid: string;
  plate: string;
  name: string;
  capacity: number;
  isActive: boolean;
  departureWarehouse: { uuid: string; name: string };
  arrivalWarehouse: { uuid: string; name: string };
  driver: {
    uuid: string;
    username: string;
    person: {
      firstName: string;
      middleName: string | null;
      lastName: string;
    };
  } | null;
}
