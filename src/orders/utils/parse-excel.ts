import { BadRequestException } from '@nestjs/common';
import * as ExcelJS from 'exceljs';

export const MAX_EXCEL_ROWS = 5000;
export const MAX_EXCEL_COLUMNS = 50;

export interface ParsedExcel {
  sheetName: string;
  /** Header names, one per column. A blank header gets a generic name. */
  headers: string[];
  /** Data rows (without the header). Every cell is text; blank rows are skipped. */
  rows: string[][];
}

// An .xlsx file is a zip archive, and every zip starts with these two bytes.
const hasZipSignature = (buffer: Buffer): boolean =>
  buffer.length > 2 && buffer[0] === 0x50 && buffer[1] === 0x4b;

/**
 * Reads the first sheet of an .xlsx file. The first row holds the headers.
 * Throws a 400 if the file is not a valid .xlsx or is empty or too big.
 */
export const parseExcel = async (buffer: Buffer): Promise<ParsedExcel> => {
  if (!hasZipSignature(buffer)) {
    throw new BadRequestException('The file is not a valid .xlsx');
  }

  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);
  } catch {
    throw new BadRequestException('The file is not a valid .xlsx');
  }

  const sheet = workbook.worksheets[0];
  if (!sheet || sheet.actualRowCount === 0) {
    throw new BadRequestException('The file has no data');
  }
  if (sheet.actualRowCount - 1 > MAX_EXCEL_ROWS) {
    throw new BadRequestException(
      `The file has too many rows (maximum ${MAX_EXCEL_ROWS})`,
    );
  }
  if (sheet.actualColumnCount > MAX_EXCEL_COLUMNS) {
    throw new BadRequestException(
      `The file has too many columns (maximum ${MAX_EXCEL_COLUMNS})`,
    );
  }

  const columnCount = sheet.actualColumnCount;
  const readRow = (row: ExcelJS.Row): string[] =>
    Array.from({ length: columnCount }, (_, i) =>
      row.getCell(i + 1).text.trim(),
    );

  const headerRow = readRow(sheet.getRow(1));
  if (headerRow.every((cell) => cell === '')) {
    throw new BadRequestException('The first row must contain the headers');
  }
  const headers = headerRow.map((name, i) => name || `Column ${i + 1}`);

  const rows: string[][] = [];
  for (let r = 2; r <= sheet.rowCount; r++) {
    const row = readRow(sheet.getRow(r));
    if (row.some((cell) => cell !== '')) rows.push(row);
  }

  return { sheetName: sheet.name, headers, rows };
};
