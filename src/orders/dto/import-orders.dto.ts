import { plainToInstance, Transform } from 'class-transformer';
import { IsObject, Matches, ValidateNested } from 'class-validator';
import { ColumnMappingDto } from './column-mapping.dto';

/** Multipart form fields that go along with the Excel file. */
export class ImportOrdersDto {
  /** Day the orders have to be delivered, as YYYY-MM-DD. */
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'deliveryDate must be a date with the format YYYY-MM-DD',
  })
  deliveryDate: string;

  /**
   * JSON text in the form field. It is converted to a ColumnMappingDto so the
   * nested validation runs. If it is not valid JSON it stays a string and
   * fails @IsObject.
   */
  @Transform(({ value }: { value: unknown }) => {
    if (typeof value !== 'string') return value;
    try {
      return plainToInstance(ColumnMappingDto, JSON.parse(value) as object);
    } catch {
      return value;
    }
  })
  @IsObject()
  @ValidateNested()
  mapping: ColumnMappingDto;
}
