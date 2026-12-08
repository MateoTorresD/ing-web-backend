import { BadRequestException, Injectable } from '@nestjs/common';
import { ExcelPreviewResponse } from './interfaces/excel-preview-response.interface';
import { parseExcel } from './utils/parse-excel';

const PREVIEW_ROWS = 5;

@Injectable()
export class OrdersImportService {
  /** Reads the file and returns its headers and first rows. Saves nothing. */
  async preview(file?: Express.Multer.File): Promise<ExcelPreviewResponse> {
    if (!file) {
      throw new BadRequestException('A file is required');
    }

    const { sheetName, headers, rows } = await parseExcel(file.buffer);

    return {
      sheetName,
      headers: headers.map((name, index) => ({ index, name })),
      rows: rows.slice(0, PREVIEW_ROWS),
      totalRows: rows.length,
    };
  }
}
