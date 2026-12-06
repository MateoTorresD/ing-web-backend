import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
} from 'class-validator';
import { Trim } from '../../common/decorators/trim.decorator';
import { normalizePlate } from '../utils/normalize-plate';

export const MAX_VEHICLE_CAPACITY = 100000;

export class CreateVehicleDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @Transform(({ value }) => normalizePlate(value))
  @Matches(/^[A-Z]{3}-\d{3,4}$/, {
    message: 'plate must be 3 letters followed by 3 or 4 digits (ABC-1234)',
  })
  plate: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(MAX_VEHICLE_CAPACITY)
  capacity: number;

  @IsUUID()
  departureWarehouseUuid: string;

  @IsUUID()
  arrivalWarehouseUuid: string;

  @IsOptional()
  @IsUUID()
  driverUuid?: string;
}
