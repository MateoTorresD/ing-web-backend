import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { ImportOrdersDto } from './dto/import-orders.dto';
import { Order } from './entities/order.entity';
import { ImportOrdersResponse } from './interfaces/import-orders-response.interface';
import { OrderRowError } from './interfaces/order-row-error.interface';
import { ExcelPreviewResponse } from './interfaces/excel-preview-response.interface';
import { assertValidMapping, mapOrderRows } from './utils/map-order-rows';
import { parseExcel } from './utils/parse-excel';

const PREVIEW_ROWS = 5;
const INSERT_CHUNK_SIZE = 500;
const MAX_REPORTED_ERRORS = 100;
const PG_UNIQUE_VIOLATION = '23505';

/** Accepts only real calendar dates (not 2026-02-31). */
const isValidDate = (value: string): boolean => {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

@Injectable()
export class OrdersImportService {
  private readonly logger = new Logger(OrdersImportService.name);

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
  ) {}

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

  /**
   * Imports the orders of the file. All or nothing: if any row has an error,
   * nothing is saved and the errors of all the rows are returned, so the user
   * can fix the file and upload it again.
   */
  async import(
    file: Express.Multer.File | undefined,
    dto: ImportOrdersDto,
  ): Promise<ImportOrdersResponse> {
    try {
      if (!file) {
        throw new BadRequestException('A file is required');
      }
      if (!isValidDate(dto.deliveryDate)) {
        throw new BadRequestException('deliveryDate is not a valid date');
      }

      const { headers, rows } = await parseExcel(file.buffer);
      assertValidMapping(dto.mapping, headers.length);

      const { valid, errors } = mapOrderRows(rows, dto.mapping);
      errors.push(...(await this.findExistingReferences(valid, dto.deliveryDate)));

      if (errors.length > 0) {
        errors.sort((a, b) => a.row - b.row);
        throw new UnprocessableEntityException({
          message: `The file has ${errors.length} error(s). No orders were imported`,
          errors: errors.slice(0, MAX_REPORTED_ERRORS),
          totalErrors: errors.length,
        });
      }
      if (valid.length === 0) {
        throw new BadRequestException('The file has no orders');
      }

      await this.dataSource.transaction(async (manager) => {
        for (let i = 0; i < valid.length; i += INSERT_CHUNK_SIZE) {
          await manager.insert(
            Order,
            valid.slice(i, i + INSERT_CHUNK_SIZE).map(({ row: _row, ...order }) => ({
              ...order,
              deliveryDate: dto.deliveryDate,
            })),
          );
        }
      });

      return { imported: valid.length };
    } catch (error) {
      throw this.toHttpException(error, 'importing orders');
    }
  }

  /** Rows whose reference was already loaded for that delivery date. */
  private async findExistingReferences(
    valid: { row: number; reference: string }[],
    deliveryDate: string,
  ): Promise<OrderRowError[]> {
    if (valid.length === 0) return [];

    const existing = await this.ordersRepository.find({
      select: { reference: true },
      where: { deliveryDate, reference: In(valid.map((o) => o.reference)) },
    });
    const taken = new Set(existing.map((o) => o.reference));

    return valid
      .filter((o) => taken.has(o.reference))
      .map((o) => ({
        row: o.row,
        field: 'reference',
        message: `The reference ${o.reference} already exists for ${deliveryDate}`,
      }));
  }

  private toHttpException(error: unknown, context: string): HttpException {
    if (error instanceof HttpException) {
      return error;
    }

    // Two imports at the same time: the UNIQUE index is the final guarantee.
    const { code } = error as { code?: string };
    if (code === PG_UNIQUE_VIOLATION) {
      return new ConflictException(
        'Some references were loaded by another import. Try again',
      );
    }

    this.logger.error(
      `Unexpected error while ${context}`,
      error instanceof Error ? error.stack : String(error),
    );
    return new InternalServerErrorException();
  }
}
