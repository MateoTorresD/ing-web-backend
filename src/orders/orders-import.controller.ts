import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Roles } from '../auth/decorators/roles.decorator';
import { RoleName } from '../roles/enums/role-name.enum';
import { ExcelPreviewResponse } from './interfaces/excel-preview-response.interface';
import { OrdersImportService } from './orders-import.service';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const XLSX_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

@Roles(RoleName.ADMIN, RoleName.PLANNER)
@Controller('orders/imports')
export class OrdersImportController {
  constructor(private readonly ordersImportService: OrdersImportService) {}

  @Post('preview')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_FILE_SIZE_BYTES },
      fileFilter: (_req, file, callback) => {
        const isXlsx =
          file.mimetype === XLSX_MIME_TYPE &&
          file.originalname.toLowerCase().endsWith('.xlsx');

        callback(
          isXlsx ? null : new BadRequestException('Only .xlsx files are allowed'),
          isXlsx,
        );
      },
    }),
  )
  preview(
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<ExcelPreviewResponse> {
    return this.ordersImportService.preview(file);
  }
}
