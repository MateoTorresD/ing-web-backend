import { Matches } from 'class-validator';

export class MyRouteQueryDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'deliveryDate must be a date with the format YYYY-MM-DD',
  })
  deliveryDate: string;
}
