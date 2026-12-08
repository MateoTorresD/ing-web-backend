import { IsOptional, Matches } from 'class-validator';

/** Body of POST /orders/geocoding. Without deliveryDate, all dates are used. */
export class GeocodeOrdersDto {
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'deliveryDate must be a date with the format YYYY-MM-DD',
  })
  deliveryDate?: string;
}
