import { IsBoolean } from 'class-validator';

export class ChangeWarehouseStatusDto {
  @IsBoolean()
  isActive: boolean;
}
