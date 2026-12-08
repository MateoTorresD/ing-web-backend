import { Order } from '../entities/order.entity';
import { OrderResponse } from '../interfaces/order-response.interface';

export const toOrderResponse = (order: Order): OrderResponse => ({
  uuid: order.uuid,
  deliveryDate: order.deliveryDate,
  reference: order.reference,
  address: order.address,
  city: order.city,
  weightKg: order.weightKg,
  customerName: order.customerName,
  phone: order.phone,
  notes: order.notes,
  latitude: order.latitude,
  longitude: order.longitude,
  geocodingStatus: order.geocodingStatus,
  isActive: order.isActive,
});
