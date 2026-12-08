import { GeocodingStatus } from '../../orders/enums/geocoding-status.enum';
import { OrderToPlan, preparePlanningOrders } from './prepare-planning-orders';

const order = (
  uuid: string,
  geocodingStatus: GeocodingStatus,
  withCoords = true,
): OrderToPlan => ({
  uuid,
  weightKg: 10,
  latitude: withCoords ? -0.2 : null,
  longitude: withCoords ? -78.5 : null,
  geocodingStatus,
});

describe('preparePlanningOrders', () => {
  it('converts geocoded orders', () => {
    expect(preparePlanningOrders([order('o1', GeocodingStatus.OK)])).toEqual([
      { uuid: 'o1', weightKg: 10, latitude: -0.2, longitude: -78.5 },
    ]);
  });

  it('rejects an empty list', () => {
    expect(() => preparePlanningOrders([])).toThrow(
      'There are no active orders for this delivery date',
    );
  });

  it('rejects pending and failed orders reporting both counts', () => {
    expect(() =>
      preparePlanningOrders([
        order('o1', GeocodingStatus.OK),
        order('o2', GeocodingStatus.PENDING, false),
        order('o3', GeocodingStatus.PENDING, false),
        order('o4', GeocodingStatus.FAILED, false),
      ]),
    ).toThrow(
      '2 order(s) are not geocoded yet and 1 order(s) have an address that could not be located. Geocode, fix or cancel them before planning',
    );
  });

  it('rejects OK orders without coordinates', () => {
    expect(() =>
      preparePlanningOrders([order('o1', GeocodingStatus.OK, false)]),
    ).toThrow('has no coordinates');
  });
});
