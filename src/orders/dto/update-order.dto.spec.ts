import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { UpdateOrderDto } from './update-order.dto';

// Same options as the global ValidationPipe in main.ts.
const errorsOf = (plain: object): string[] =>
  validateSync(plainToInstance(UpdateOrderDto, plain), {
    whitelist: true,
    forbidNonWhitelisted: true,
  }).map((error) => error.property);

describe('UpdateOrderDto', () => {
  it('accepts an empty body (nothing changes)', () => {
    expect(errorsOf({})).toEqual([]);
  });

  it('accepts valid changes', () => {
    expect(
      errorsOf({ address: ' Calle 1 ', weightKg: 12.5, city: 'Quito' }),
    ).toEqual([]);
  });

  it('does not allow clearing the required fields', () => {
    expect(errorsOf({ address: null, reference: null, weightKg: null })).toEqual(
      expect.arrayContaining(['address', 'reference', 'weightKg']),
    );
  });

  it('rejects blank required fields', () => {
    expect(errorsOf({ address: '   ', reference: '' })).toEqual(
      expect.arrayContaining(['address', 'reference']),
    );
  });

  it('allows clearing the optional fields with null or empty text', () => {
    expect(
      errorsOf({ city: null, customerName: '', phone: null, notes: null }),
    ).toEqual([]);
  });

  it('rejects a weight that is not valid', () => {
    expect(errorsOf({ weightKg: 0 })).toEqual(['weightKg']);
    expect(errorsOf({ weightKg: -3 })).toEqual(['weightKg']);
    expect(errorsOf({ weightKg: 100001 })).toEqual(['weightKg']);
    expect(errorsOf({ weightKg: 1.234 })).toEqual(['weightKg']);
    expect(errorsOf({ weightKg: '5' })).toEqual(['weightKg']);
  });

  it('rejects values that are too long', () => {
    expect(
      errorsOf({ address: 'x'.repeat(256), city: 'y'.repeat(101) }),
    ).toEqual(expect.arrayContaining(['address', 'city']));
  });

  it('rejects fields that cannot be edited', () => {
    expect(errorsOf({ deliveryDate: '2026-12-09', latitude: 1 })).toEqual(
      expect.arrayContaining(['deliveryDate', 'latitude']),
    );
  });
});
