import { IsBoolean } from 'class-validator';

export class ChangeOrderStatusDto {
  @IsBoolean()
  isActive: boolean;
}
