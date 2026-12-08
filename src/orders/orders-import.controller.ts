import {
  Body,
  Controller,
  Post,
  UploadedFile,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { RoleName } from '../roles/enums/role-name.enum';
import { ExcelUpload } from './decorators/excel-upload.decorator';
import { ImportOrdersDto } from './dto/import-orders.dto';
import { ExcelPreviewResponse } from './interfaces/excel-preview-response.interface';
import { ImportOrdersResponse } from './interfaces/import-orders-response.interface';
import { OrdersImportService } from './orders-import.service';

@Roles(RoleName.ADMIN, RoleName.PLANNER)
@Controller('orders/imports')
export class OrdersImportController {
  constructor(private readonly ordersImportService: OrdersImportService) {}

  @Post('preview')
  @ExcelUpload()
  preview(
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<ExcelPreviewResponse> {
    return this.ordersImportService.preview(file);
  }

  @Post()
  @ExcelUpload()
  import(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: ImportOrdersDto,
  ): Promise<ImportOrdersResponse> {
    return this.ordersImportService.import(file, dto);
  }
}
