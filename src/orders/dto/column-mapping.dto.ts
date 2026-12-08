import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { MAX_EXCEL_COLUMNS } from '../utils/parse-excel';

const LAST_COLUMN = MAX_EXCEL_COLUMNS - 1;

/**
 * Which Excel column (position, starting at 0) holds each order field.
 * Address and weight are required; the rest are optional.
 */
export class ColumnMappingDto {
  @IsInt()
  @Min(0)
  @Max(LAST_COLUMN)
  address: number;

  @IsInt()
  @Min(0)
  @Max(LAST_COLUMN)
  weightKg: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(LAST_COLUMN)
  reference?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(LAST_COLUMN)
  city?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(LAST_COLUMN)
  customerName?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(LAST_COLUMN)
  phone?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(LAST_COLUMN)
  notes?: number;
}
