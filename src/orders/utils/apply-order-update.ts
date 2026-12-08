import { UpdateOrderDto } from '../dto/update-order.dto';
import { Order } from '../entities/order.entity';
import { GeocodingStatus } from '../enums/geocoding-status.enum';

/**
 * Applies the changes of an update to the order (it modifies `order`).
 * If the address or the city change, the saved coordinates no longer belong to
 * the order, so they are removed and it goes back to PENDING geocoding.
 */
export const applyOrderUpdate = (order: Order, dto: UpdateOrderDto): void => {
  const previousLocation = `${order.address}|${order.city}`;

  // Required fields: undefined leaves them unchanged.
  order.reference = dto.reference ?? order.reference;
  order.address = dto.address ?? order.address;
  order.weightKg = dto.weightKg ?? order.weightKg;

  // Optional fields: undefined leaves them, null or "" clears them.
  if (dto.city !== undefined) order.city = dto.city || null;
  if (dto.customerName !== undefined) {
    order.customerName = dto.customerName || null;
  }
  if (dto.phone !== undefined) order.phone = dto.phone || null;
  if (dto.notes !== undefined) order.notes = dto.notes || null;

  if (`${order.address}|${order.city}` !== previousLocation) {
    order.latitude = null;
    order.longitude = null;
    order.geocodingStatus = GeocodingStatus.PENDING;
  }
};
