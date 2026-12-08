import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Matches, Max, Min } from 'class-validator';
import { PlanStatus } from '../enums/plan-status.enum';

export const MAX_PLANS_PAGE_SIZE = 100;

export class ListPlansQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PLANS_PAGE_SIZE)
  limit: number = 20;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'deliveryDate must be a date with the format YYYY-MM-DD',
  })
  deliveryDate?: string;

  @IsOptional()
  @IsEnum(PlanStatus)
  status?: PlanStatus;
}
