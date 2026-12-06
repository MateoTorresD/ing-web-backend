import { OmitType, PartialType } from '@nestjs/mapped-types';
import { IsOptional, IsUUID } from 'class-validator';
import { CreateVehicleDto } from './create-vehicle.dto';

export class UpdateVehicleDto extends PartialType(
  OmitType(CreateVehicleDto, ['driverUuid'] as const),
) {
  // undefined leaves the driver unchanged, null removes it.
  @IsOptional()
  @IsUUID()
  driverUuid?: string | null;
}
