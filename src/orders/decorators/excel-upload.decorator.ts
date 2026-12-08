import { BadRequestException, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const XLSX_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Accepts one .xlsx file (max 5 MB) in the multipart field `file`. */
export const ExcelUpload = () =>
  UseInterceptors(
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
  );
