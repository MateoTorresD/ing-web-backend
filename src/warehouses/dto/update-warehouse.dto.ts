import { OmitType, PartialType } from '@nestjs/mapped-types';
import { IsLatitude, IsLongitude, IsNumber, ValidateIf } from 'class-validator';
import { CreateWarehouseDto, hasCoordinates } from './create-warehouse.dto';

/** Sending both coordinates as null clears them; otherwise they are validated. */
const validatesCoordinates = (dto: UpdateWarehouseDto): boolean =>
  hasCoordinates(dto) && !(dto.latitude === null && dto.longitude === null);

export class UpdateWarehouseDto extends PartialType(
  OmitType(CreateWarehouseDto, ['latitude', 'longitude'] as const),
) {
  @ValidateIf(validatesCoordinates)
  @IsNumber({}, { message: 'latitude must be a number and requires longitude' })
  @IsLatitude()
  latitude?: number | null;

  @ValidateIf(validatesCoordinates)
  @IsNumber({}, { message: 'longitude must be a number and requires latitude' })
  @IsLongitude()
  longitude?: number | null;
}
