import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { Trim } from '../../common/decorators/trim.decorator';
import { MAX_ORDER_WEIGHT_KG } from '../utils/map-order-rows';

/**
 * Every field is optional: only the ones that are sent change.
 * Required fields (reference, address, weight) cannot be null.
 * Optional fields (city, customer, phone, notes) can be cleared with null or "".
 */
export class UpdateOrderDto {
  @ValidateIf((_, value) => value !== undefined)
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  reference?: string;

  @ValidateIf((_, value) => value !== undefined)
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  address?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  city?: string | null;

  @ValidateIf((_, value) => value !== undefined)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(MAX_ORDER_WEIGHT_KG)
  weightKg?: number;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(150)
  customerName?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(50)
  phone?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;
}
