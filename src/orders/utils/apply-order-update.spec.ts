import { Order } from '../entities/order.entity';
import { GeocodingStatus } from '../enums/geocoding-status.enum';
import { applyOrderUpdate } from './apply-order-update';

const buildOrder = (): Order =>
  ({
    uuid: 'o1',
    deliveryDate: '2026-12-08',
    reference: 'A-1',
    address: 'Av. Amazonas 123',
    city: 'Quito',
    weightKg: 10,
    customerName: 'Ana',
    phone: null,
    notes: null,
    latitude: -0.18,
    longitude: -78.47,
    geocodingStatus: GeocodingStatus.OK,
    isActive: true,
  }) as Order;

describe('applyOrderUpdate', () => {
  it('changes only the fields that are sent', () => {
    const order = buildOrder();

    applyOrderUpdate(order, { weightKg: 20, notes: 'Frágil' });

    expect(order.weightKg).toBe(20);
    expect(order.notes).toBe('Frágil');
    expect(order.address).toBe('Av. Amazonas 123');
    expect(order.reference).toBe('A-1');
  });

  it('keeps the coordinates when the location does not change', () => {
    const order = buildOrder();

    applyOrderUpdate(order, { weightKg: 20 });

    expect(order.latitude).toBe(-0.18);
    expect(order.geocodingStatus).toBe(GeocodingStatus.OK);
  });

  it('resets the geocoding when the address changes', () => {
    const order = buildOrder();

    applyOrderUpdate(order, { address: 'Calle Nueva 5' });

    expect(order.latitude).toBeNull();
    expect(order.longitude).toBeNull();
    expect(order.geocodingStatus).toBe(GeocodingStatus.PENDING);
  });

  it('resets the geocoding when the city changes', () => {
    const order = buildOrder();

    applyOrderUpdate(order, { city: 'Cuenca' });

    expect(order.geocodingStatus).toBe(GeocodingStatus.PENDING);
  });

  it('resets a FAILED order too, so it is tried again after fixing the address', () => {
    const order = buildOrder();
    order.geocodingStatus = GeocodingStatus.FAILED;
    order.latitude = null;
    order.longitude = null;

    applyOrderUpdate(order, { address: 'Dirección corregida 1' });

    expect(order.geocodingStatus).toBe(GeocodingStatus.PENDING);
  });

  it('does not reset the geocoding when the same address is sent again', () => {
    const order = buildOrder();

    applyOrderUpdate(order, { address: 'Av. Amazonas 123', city: 'Quito' });

    expect(order.geocodingStatus).toBe(GeocodingStatus.OK);
    expect(order.latitude).toBe(-0.18);
  });

  it('clears the optional fields with null or empty text', () => {
    const order = buildOrder();

    applyOrderUpdate(order, { customerName: '', city: null });

    expect(order.customerName).toBeNull();
    expect(order.city).toBeNull();
  });

  it('ignores null in the required fields', () => {
    const order = buildOrder();

    applyOrderUpdate(order, { address: null as unknown as string });

    expect(order.address).toBe('Av. Amazonas 123');
  });
});
