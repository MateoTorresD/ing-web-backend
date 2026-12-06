import {
  IsLatitude,
  IsLongitude,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { Trim } from '../../common/decorators/trim.decorator';

/** Latitude and longitude are optional, but must be sent together. */
export const hasCoordinates = (dto: {
  latitude?: unknown;
  longitude?: unknown;
}): boolean => dto.latitude !== undefined || dto.longitude !== undefined;

export class CreateWarehouseDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  addressLine1: string;

  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  addressLine2?: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  city: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  state: string;

  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  zipCode?: string;

  @ValidateIf(hasCoordinates)
  @IsNumber({}, { message: 'latitude must be a number and requires longitude' })
  @IsLatitude()
  latitude?: number;

  @ValidateIf(hasCoordinates)
  @IsNumber({}, { message: 'longitude must be a number and requires latitude' })
  @IsLongitude()
  longitude?: number;
}
