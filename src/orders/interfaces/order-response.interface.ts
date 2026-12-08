import { GeocodingStatus } from '../enums/geocoding-status.enum';

export interface OrderResponse {
  uuid: string;
  /** Format YYYY-MM-DD. */
  deliveryDate: string;
  reference: string;
  address: string;
  city: string | null;
  weightKg: number;
  customerName: string | null;
  phone: string | null;
  notes: string | null;
  latitude: number | null;
  longitude: number | null;
  geocodingStatus: GeocodingStatus;
  isActive: boolean;
}
