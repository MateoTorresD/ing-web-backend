import { BadRequestException } from '@nestjs/common';
import { ColumnMappingDto } from '../dto/column-mapping.dto';
import { OrderRowError } from '../interfaces/order-row-error.interface';

export const MAX_ORDER_WEIGHT_KG = 100000;

export interface ValidOrderRow {
  row: number;
  reference: string;
  address: string;
  city: string | null;
  weightKg: number;
  customerName: string | null;
  phone: string | null;
  notes: string | null;
}

/** The mapping must point to existing columns and use each column only once. */
export const assertValidMapping = (
  mapping: ColumnMappingDto,
  columnCount: number,
): void => {
  const columns = Object.values(mapping).filter(
    (column): column is number => column !== undefined,
  );

  if (columns.some((column) => column >= columnCount)) {
    throw new BadRequestException(
      `The mapping uses a column that does not exist (the file has ${columnCount})`,
    );
  }
  if (new Set(columns).size !== columns.length) {
    throw new BadRequestException(
      'Each Excel column can only be mapped to one field',
    );
  }
};

/** "12,5" and "12.5" are accepted. Returns null if it is not a number. */
const parseWeight = (raw: string): number | null => {
  const normalized = raw.replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  return Math.round(Number(normalized) * 100) / 100;
};

/**
 * Validates every row and turns it into an order. Does not stop at the first
 * error: it returns all the valid rows and all the errors, so the user can fix
 * the whole file at once.
 */
export const mapOrderRows = (
  rows: string[][],
  mapping: ColumnMappingDto,
): { valid: ValidOrderRow[]; errors: OrderRowError[] } => {
  const valid: ValidOrderRow[] = [];
  const errors: OrderRowError[] = [];
  const firstRowOfReference = new Map<string, number>();

  const cell = (row: string[], column?: number): string =>
    column === undefined ? '' : (row[column] ?? '').trim();

  rows.forEach((row, i) => {
    const rowNumber = i + 2; // row 1 is the header
    const rowErrors: OrderRowError[] = [];
    const fail = (field: string, message: string) =>
      rowErrors.push({ row: rowNumber, field, message });

    const address = cell(row, mapping.address);
    if (!address) fail('address', 'The address is required');
    else if (address.length > 255) fail('address', 'Maximum 255 characters');

    const weightText = cell(row, mapping.weightKg);
    const weightKg = parseWeight(weightText);
    if (weightKg === null) {
      fail('weightKg', 'The weight must be a number, for example 12.5');
    } else if (weightKg <= 0 || weightKg > MAX_ORDER_WEIGHT_KG) {
      fail(
        'weightKg',
        `The weight must be greater than 0 and at most ${MAX_ORDER_WEIGHT_KG} kg`,
      );
    }

    // Without a reference column, the Excel row number is used.
    let reference = `R${rowNumber}`;
    if (mapping.reference !== undefined) {
      reference = cell(row, mapping.reference);
      if (!reference) fail('reference', 'The reference is required');
      else if (reference.length > 100) fail('reference', 'Maximum 100 characters');
    }
    const firstRow = firstRowOfReference.get(reference);
    if (firstRow !== undefined) {
      fail('reference', `Duplicated reference (also in row ${firstRow})`);
    } else if (reference) {
      firstRowOfReference.set(reference, rowNumber);
    }

    const optional = (field: string, column: number | undefined, max: number) => {
      const value = cell(row, column);
      if (value.length > max) fail(field, `Maximum ${max} characters`);
      return value || null;
    };
    const city = optional('city', mapping.city, 100);
    const customerName = optional('customerName', mapping.customerName, 150);
    const phone = optional('phone', mapping.phone, 50);
    const notes = optional('notes', mapping.notes, 1000);

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      return;
    }

    valid.push({
      row: rowNumber,
      reference,
      address,
      city,
      weightKg: weightKg as number,
      customerName,
      phone,
      notes,
    });
  });

  return { valid, errors };
};
