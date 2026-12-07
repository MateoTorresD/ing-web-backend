import {
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vehicle } from '../vehicles/entities/vehicle.entity';
import { Paginated } from '../common/interfaces/paginated.interface';
import { CreateWarehouseDto } from './dto/create-warehouse.dto';
import { UpdateWarehouseDto } from './dto/update-warehouse.dto';
import { Warehouse } from './entities/warehouse.entity';
import { WarehouseResponse } from './interfaces/warehouse-response.interface';
import { toWarehouseResponse } from './mappers/warehouse-response.mapper';

const PG_UNIQUE_VIOLATION = '23505';

const MAX_PAGE_SIZE = 100;

@Injectable()
export class WarehousesService {
  private readonly logger = new Logger(WarehousesService.name);

  constructor(
    @InjectRepository(Warehouse)
    private readonly warehousesRepository: Repository<Warehouse>,
    @InjectRepository(Vehicle)
    private readonly vehiclesRepository: Repository<Vehicle>,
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

  async findAll(
    page: number,
    limit: number,
    isActive?: boolean,
  ): Promise<Paginated<WarehouseResponse>> {
    try {
      const safePage = Math.max(page, 1);
      const safeLimit = Math.min(Math.max(limit, 1), MAX_PAGE_SIZE);

      const [warehouses, total] = await this.warehousesRepository.findAndCount({
        where: isActive === undefined ? {} : { isActive },
        order: { name: 'ASC' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      });

      return {
        data: warehouses.map(toWarehouseResponse),
        meta: {
          page: safePage,
          limit: safeLimit,
          total,
          totalPages: Math.ceil(total / safeLimit),
        },
      };
    } catch (error) {
      throw this.toHttpException(error, 'listing warehouses');
    }
  }

  async findOne(uuid: string): Promise<WarehouseResponse> {
    try {
      const warehouse = await this.warehousesRepository.findOneBy({ uuid });
      if (!warehouse) {
        throw new NotFoundException('Warehouse not found');
      }
      return toWarehouseResponse(warehouse);
    } catch (error) {
      throw this.toHttpException(error, 'finding warehouse');
    }
  }

  async update(
    uuid: string,
    dto: UpdateWarehouseDto,
  ): Promise<WarehouseResponse> {
    try {
      const warehouse = await this.warehousesRepository.findOneBy({ uuid });
      if (!warehouse) {
        throw new NotFoundException('Warehouse not found');
      }

      // PartialType lets null through, so required fields ignore it (no change).
      warehouse.name = dto.name ?? warehouse.name;
      warehouse.addressLine1 = dto.addressLine1 ?? warehouse.addressLine1;
      warehouse.city = dto.city ?? warehouse.city;
      warehouse.state = dto.state ?? warehouse.state;

      // Optional fields: null clears them, undefined leaves them unchanged.
      if (dto.addressLine2 !== undefined) {
        warehouse.addressLine2 = dto.addressLine2 ?? null;
      }
      if (dto.zipCode !== undefined) warehouse.zipCode = dto.zipCode ?? null;

      // The DTO guarantees both coordinates arrive together (numbers or null).
      if (dto.latitude !== undefined && dto.longitude !== undefined) {
        warehouse.latitude = dto.latitude;
        warehouse.longitude = dto.longitude;
      }

      await this.warehousesRepository.save(warehouse);

      return toWarehouseResponse(warehouse);
    } catch (error) {
      throw this.toHttpException(error, 'updating warehouse');
    }
  }

  /** Activates or deactivates a warehouse. Idempotent: no write if unchanged. */
  async changeStatus(
    uuid: string,
    isActive: boolean,
  ): Promise<WarehouseResponse> {
    try {
      const warehouse = await this.warehousesRepository.findOneBy({ uuid });
      if (!warehouse) {
        throw new NotFoundException('Warehouse not found');
      }

      if (warehouse.isActive !== isActive) {
        if (!isActive) {
          await this.assertHasNoActiveVehicles(uuid);
        }

        warehouse.isActive = isActive;
        await this.warehousesRepository.save(warehouse);
      }

      return toWarehouseResponse(warehouse);
    } catch (error) {
      throw this.toHttpException(error, 'changing warehouse status');
    }
  }

  /** A warehouse used as departure or arrival by an active vehicle stays active. */
  private async assertHasNoActiveVehicles(uuid: string): Promise<void> {
    const activeVehicles = await this.vehiclesRepository.count({
      where: [
        { departureWarehouseUuid: uuid, isActive: true },
        { arrivalWarehouseUuid: uuid, isActive: true },
      ],
    });

    if (activeVehicles > 0) {
      throw new ConflictException(
        `Cannot deactivate a warehouse with ${activeVehicles} active vehicle(s). Deactivate or reassign them first`,
      );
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
