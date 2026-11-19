import {
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateWarehouseDto } from './dto/create-warehouse.dto';
import { Warehouse } from './entities/warehouse.entity';
import { WarehouseResponse } from './interfaces/warehouse-response.interface';
import { toWarehouseResponse } from './mappers/warehouse-response.mapper';

const PG_UNIQUE_VIOLATION = '23505';

@Injectable()
export class WarehousesService {
  private readonly logger = new Logger(WarehousesService.name);

  constructor(
    @InjectRepository(Warehouse)
    private readonly warehousesRepository: Repository<Warehouse>,
  ) {}

  async create(dto: CreateWarehouseDto): Promise<WarehouseResponse> {
    try {
      const warehouse = await this.warehousesRepository.save(
        this.warehousesRepository.create({
          name: dto.name,
          addressLine1: dto.addressLine1,
          addressLine2: dto.addressLine2 ?? null,
          city: dto.city,
          state: dto.state,
          zipCode: dto.zipCode ?? null,
          latitude: dto.latitude ?? null,
          longitude: dto.longitude ?? null,
        }),
      );

      return toWarehouseResponse(warehouse);
    } catch (error) {
      throw this.toHttpException(error, 'creating warehouse');
    }
  }

  private toHttpException(error: unknown, context: string): HttpException {
    if (error instanceof HttpException) {
      return error;
    }

    const { code } = error as { code?: string };
    if (code === PG_UNIQUE_VIOLATION) {
      return new ConflictException('Warehouse name already in use');
    }

    this.logger.error(
      `Unexpected error while ${context}`,
      error instanceof Error ? error.stack : String(error),
    );
    return new InternalServerErrorException();
  }
}
