import { BadRequestException } from '@nestjs/common';
import { ColumnMappingDto } from '../dto/column-mapping.dto';
import { assertValidMapping, mapOrderRows } from './map-order-rows';

// Columns: 0 = reference, 1 = address, 2 = weight, 3 = city.
const mapping: ColumnMappingDto = {
  reference: 0,
  address: 1,
  weightKg: 2,
  city: 3,
};

describe('mapOrderRows', () => {
  it('turns valid rows into orders', () => {
    const { valid, errors } = mapOrderRows(
      [['A-1', ' Av. Amazonas 123 ', '12.5', 'Quito']],
      mapping,
    );

    expect(errors).toEqual([]);
    expect(valid).toEqual([
      {
        row: 2,
        reference: 'A-1',
        address: 'Av. Amazonas 123',
        city: 'Quito',
        weightKg: 12.5,
        customerName: null,
        phone: null,
        notes: null,
      },
    ]);
  });

  it('accepts a comma as the decimal separator and rounds to 2 decimals', () => {
    const { valid } = mapOrderRows(
      [
        ['A-1', 'x', '12,5', ''],
        ['A-2', 'x', '3.14159', ''],
      ],
      mapping,
    );

    expect(valid.map((o) => o.weightKg)).toEqual([12.5, 3.14]);
  });

  it('uses the Excel row number as reference when there is no reference column', () => {
    const { valid } = mapOrderRows([['x', '5']], { address: 0, weightKg: 1 });

    expect(valid[0].reference).toBe('R2');
  });

  it('reports every error with its row number and keeps going', () => {
    const { valid, errors } = mapOrderRows(
      [
        ['A-1', '', '5', ''], // row 2: no address
        ['A-2', 'Calle 1', 'abc', ''], // row 3: weight is not a number
        ['A-3', 'Calle 2', '0', ''], // row 4: weight is 0
        ['A-4', 'Calle 3', '8', ''], // row 5: valid
      ],
      mapping,
    );

    expect(valid.map((o) => o.reference)).toEqual(['A-4']);
    expect(errors.map((e) => [e.row, e.field])).toEqual([
      [2, 'address'],
      [3, 'weightKg'],
      [4, 'weightKg'],
    ]);
  });

  it('rejects a weight above the maximum and negative weights', () => {
    const { errors } = mapOrderRows(
      [
        ['A-1', 'x', '100001', ''],
        ['A-2', 'x', '-5', ''],
      ],
      mapping,
    );

    expect(errors.map((e) => e.row)).toEqual([2, 3]);
  });

  it('rejects a duplicated reference inside the file', () => {
    const { valid, errors } = mapOrderRows(
      [
        ['A-1', 'Calle 1', '5', ''],
        ['A-1', 'Calle 2', '6', ''],
      ],
      mapping,
    );

    expect(valid).toHaveLength(1);
    expect(errors).toEqual([
      expect.objectContaining({ row: 3, field: 'reference' }),
    ]);
    expect(errors[0].message).toContain('row 2');
  });

  it('rejects an empty reference when the column is mapped', () => {
    const { errors } = mapOrderRows([['', 'Calle 1', '5', '']], mapping);

    expect(errors).toEqual([
      expect.objectContaining({ row: 2, field: 'reference' }),
    ]);
  });

  it('rejects values that are too long', () => {
    const { errors } = mapOrderRows(
      [['A-1', 'x'.repeat(256), '5', 'y'.repeat(101)]],
      mapping,
    );

    expect(errors.map((e) => e.field).sort()).toEqual(['address', 'city']);
  });
});

describe('assertValidMapping', () => {
  it('accepts a mapping with different existing columns', () => {
    expect(() => assertValidMapping(mapping, 4)).not.toThrow();
  });

  it('rejects a column that does not exist in the file', () => {
    expect(() => assertValidMapping(mapping, 3)).toThrow(BadRequestException);
  });

  it('rejects two fields mapped to the same column', () => {
    expect(() =>
      assertValidMapping({ address: 1, weightKg: 1 }, 4),
    ).toThrow('only be mapped to one field');
  });
});
