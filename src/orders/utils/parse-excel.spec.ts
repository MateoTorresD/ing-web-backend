import { BadRequestException } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { MAX_EXCEL_ROWS, parseExcel } from './parse-excel';

const buildXlsx = async (
  rows: (string | number | null)[][],
): Promise<Buffer> => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Pedidos');
  rows.forEach((row) => sheet.addRow(row));
  return Buffer.from(await workbook.xlsx.writeBuffer());
};

describe('parseExcel', () => {
  it('reads the headers and the rows as text', async () => {
    const buffer = await buildXlsx([
      ['Pedido', 'Dirección', 'Kg'],
      ['A-1', 'Av. Amazonas 123', 12.5],
      ['A-2', 'Calle 10 y Calle 5', 30],
    ]);

    const result = await parseExcel(buffer);

    expect(result.sheetName).toBe('Pedidos');
    expect(result.headers).toEqual(['Pedido', 'Dirección', 'Kg']);
    expect(result.rows).toEqual([
      ['A-1', 'Av. Amazonas 123', '12.5'],
      ['A-2', 'Calle 10 y Calle 5', '30'],
    ]);
  });

  it('gives a generic name to blank headers', async () => {
    const buffer = await buildXlsx([
      ['Pedido', null, 'Kg'],
      ['A-1', 'x', 5],
    ]);

    const { headers } = await parseExcel(buffer);

    expect(headers).toEqual(['Pedido', 'Column 2', 'Kg']);
  });

  it('skips blank rows', async () => {
    const buffer = await buildXlsx([
      ['Pedido', 'Kg'],
      ['A-1', 5],
      [null, null],
      ['A-3', 7],
    ]);

    const { rows } = await parseExcel(buffer);

    expect(rows).toEqual([
      ['A-1', '5'],
      ['A-3', '7'],
    ]);
  });

  it('rejects a file that is not an .xlsx', async () => {
    await expect(parseExcel(Buffer.from('pedido,kg\nA-1,5'))).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rejects a zip that is not an Excel workbook', async () => {
    const fakeZip = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0]);

    await expect(parseExcel(fakeZip)).rejects.toThrow('not a valid .xlsx');
  });

  it('rejects a sheet without data', async () => {
    const workbook = new ExcelJS.Workbook();
    workbook.addWorksheet('Vacía');
    const buffer = Buffer.from(await workbook.xlsx.writeBuffer());

    await expect(parseExcel(buffer)).rejects.toThrow('no data');
  });

  it('rejects a file whose first row is blank', async () => {
    const buffer = await buildXlsx([
      [null, null],
      ['A-1', 5],
    ]);

    await expect(parseExcel(buffer)).rejects.toThrow('must contain the headers');
  });

  it('rejects a file with too many rows', async () => {
    const rows: (string | number)[][] = [['Pedido', 'Kg']];
    for (let i = 0; i < MAX_EXCEL_ROWS + 1; i++) rows.push([`A-${i}`, 1]);

    await expect(parseExcel(await buildXlsx(rows))).rejects.toThrow(
      'too many rows',
    );
  });
});
