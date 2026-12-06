import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsRelations, Repository } from 'typeorm';
import { Paginated } from '../common/interfaces/paginated.interface';
import { RoleName } from '../roles/enums/role-name.enum';
import { User } from '../users/entities/user.entity';
import { Warehouse } from '../warehouses/entities/warehouse.entity';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { Vehicle } from './entities/vehicle.entity';
import { AvailableDriverResponse } from './interfaces/available-driver-response.interface';
import { VehicleResponse } from './interfaces/vehicle-response.interface';
import { toVehicleResponse } from './mappers/vehicle-response.mapper';

const PG_UNIQUE_VIOLATION = '23505';

const MAX_PAGE_SIZE = 100;

const RESPONSE_RELATIONS: FindOptionsRelations<Vehicle> = {
  departureWarehouse: true,
  arrivalWarehouse: true,
  driver: { person: true },
};

@Injectable()
export class VehiclesService {
  private readonly logger = new Logger(VehiclesService.name);

  constructor(
    @InjectRepository(Vehicle)
    private readonly vehiclesRepository: Repository<Vehicle>,
    @InjectRepository(Warehouse)
    private readonly warehousesRepository: Repository<Warehouse>,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async create(dto: CreateVehicleDto): Promise<VehicleResponse> {
    try {
      await this.assertWarehouseIsActive(
        dto.departureWarehouseUuid,
        'Departure',
      );
      await this.assertWarehouseIsActive(dto.arrivalWarehouseUuid, 'Arrival');

      const driverUuid = dto.driverUuid ?? null;
      if (driverUuid) {
        await this.assertDriverIsAvailable(driverUuid);
      }

      const vehicle = await this.vehiclesRepository.save(
        this.vehiclesRepository.create({
          name: dto.name,
          plate: dto.plate,
          capacity: dto.capacity,
          departureWarehouseUuid: dto.departureWarehouseUuid,
          arrivalWarehouseUuid: dto.arrivalWarehouseUuid,
          driverUuid,
        }),
      );

      return await this.findWithRelations(vehicle.uuid);
    } catch (error) {
      throw this.toHttpException(error, 'creating vehicle');
    }
  }

  async findAll(
    page: number,
    limit: number,
    isActive?: boolean,
  ): Promise<Paginated<VehicleResponse>> {
    try {
      const safePage = Math.max(page, 1);
      const safeLimit = Math.min(Math.max(limit, 1), MAX_PAGE_SIZE);

      const [vehicles, total] = await this.vehiclesRepository.findAndCount({
        where: isActive === undefined ? {} : { isActive },
        relations: RESPONSE_RELATIONS,
        order: { plate: 'ASC' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      });

      return {
        data: vehicles.map(toVehicleResponse),
        meta: {
          page: safePage,
          limit: safeLimit,
          total,
          totalPages: Math.ceil(total / safeLimit),
        },
      };
    } catch (error) {
      throw this.toHttpException(error, 'listing vehicles');
    }
  }

  /**
   * Active drivers without a vehicle, for the driver dropdown. When editing a
   * vehicle, pass its uuid so its current driver stays in the list.
   */
  async findAvailableDrivers(
    includeVehicleUuid?: string,
  ): Promise<AvailableDriverResponse[]> {
    try {
      const query = this.usersRepository
        .createQueryBuilder('user')
        .innerJoinAndSelect('user.person', 'person')
        .innerJoin('user.role', 'role')
        .leftJoin(Vehicle, 'vehicle', 'vehicle.driverUuid = user.uuid')
        .where('role.name = :role', { role: RoleName.DRIVER })
        .andWhere('user.isActive = true');

      if (includeVehicleUuid) {
        query.andWhere(
          '(vehicle.uuid IS NULL OR vehicle.uuid = :includeVehicleUuid)',
          { includeVehicleUuid },
        );
      } else {
        query.andWhere('vehicle.uuid IS NULL');
      }

      const drivers = await query
        .orderBy('person.firstName', 'ASC')
        .addOrderBy('person.lastName', 'ASC')
        .getMany();

      return drivers.map((driver) => ({
        uuid: driver.uuid,
        username: driver.username,
        person: {
          firstName: driver.person.firstName,
          middleName: driver.person.middleName,
          lastName: driver.person.lastName,
        },
      }));
    } catch (error) {
      throw this.toHttpException(error, 'listing available drivers');
    }
  }

  async findOne(uuid: string): Promise<VehicleResponse> {
    try {
      const vehicle = await this.vehiclesRepository.findOne({
        where: { uuid },
        relations: RESPONSE_RELATIONS,
      });
      if (!vehicle) {
        throw new NotFoundException('Vehicle not found');
      }
      return toVehicleResponse(vehicle);
    } catch (error) {
      throw this.toHttpException(error, 'finding vehicle');
    }
  }

  async update(uuid: string, dto: UpdateVehicleDto): Promise<VehicleResponse> {
    try {
      const vehicle = await this.vehiclesRepository.findOneBy({ uuid });
      if (!vehicle) {
        throw new NotFoundException('Vehicle not found');
      }

      // PartialType lets null through, so required fields ignore it (no change).
      vehicle.name = dto.name ?? vehicle.name;
      vehicle.plate = dto.plate ?? vehicle.plate;
      vehicle.capacity = dto.capacity ?? vehicle.capacity;

      // Warehouses are only checked when they change, so a vehicle can still be
      // edited if its current warehouse was deactivated later.
      if (
        dto.departureWarehouseUuid &&
        dto.departureWarehouseUuid !== vehicle.departureWarehouseUuid
      ) {
        await this.assertWarehouseIsActive(
          dto.departureWarehouseUuid,
          'Departure',
        );
        vehicle.departureWarehouseUuid = dto.departureWarehouseUuid;
      }
      if (
        dto.arrivalWarehouseUuid &&
        dto.arrivalWarehouseUuid !== vehicle.arrivalWarehouseUuid
      ) {
        await this.assertWarehouseIsActive(dto.arrivalWarehouseUuid, 'Arrival');
        vehicle.arrivalWarehouseUuid = dto.arrivalWarehouseUuid;
      }

      if (dto.driverUuid === null) {
        vehicle.driverUuid = null;
      } else if (dto.driverUuid && dto.driverUuid !== vehicle.driverUuid) {
        if (!vehicle.isActive) {
          throw new BadRequestException(
            'An inactive vehicle cannot have a driver',
          );
        }
        await this.assertDriverIsAvailable(dto.driverUuid, vehicle.uuid);
        vehicle.driverUuid = dto.driverUuid;
      }

      await this.vehiclesRepository.save(vehicle);

      return await this.findWithRelations(vehicle.uuid);
    } catch (error) {
      throw this.toHttpException(error, 'updating vehicle');
    }
  }

  /**
   * Activates or deactivates a vehicle. Idempotent: no write if unchanged.
   * Deactivating releases the driver; activating requires active warehouses.
   */
  async changeStatus(
    uuid: string,
    isActive: boolean,
  ): Promise<VehicleResponse> {
    try {
      const vehicle = await this.vehiclesRepository.findOneBy({ uuid });
      if (!vehicle) {
        throw new NotFoundException('Vehicle not found');
      }

      if (vehicle.isActive !== isActive) {
        if (isActive) {
          await this.assertWarehouseIsActive(
            vehicle.departureWarehouseUuid,
            'Departure',
          );
          await this.assertWarehouseIsActive(
            vehicle.arrivalWarehouseUuid,
            'Arrival',
          );
        } else {
          vehicle.driverUuid = null;
        }

        vehicle.isActive = isActive;
        await this.vehiclesRepository.save(vehicle);
      }

      return await this.findWithRelations(vehicle.uuid);
    } catch (error) {
      throw this.toHttpException(error, 'changing vehicle status');
    }
  }

  /** The warehouse must exist and be active (400 otherwise, like a bad role). */
  private async assertWarehouseIsActive(
    uuid: string,
    label: 'Departure' | 'Arrival',
  ): Promise<void> {
    const warehouse = await this.warehousesRepository.findOneBy({ uuid });
    if (!warehouse || !warehouse.isActive) {
      throw new BadRequestException(
        `${label} warehouse not found or inactive`,
      );
    }
  }

  /**
   * The driver must exist, be active, have the DRIVER role and not have another
   * vehicle. `excludeVehicleUuid` skips the vehicle being edited.
   */
  private async assertDriverIsAvailable(
    driverUuid: string,
    excludeVehicleUuid?: string,
  ): Promise<void> {
    const driver = await this.usersRepository.findOne({
      where: { uuid: driverUuid },
      relations: { role: true },
    });
    if (!driver || !driver.isActive || driver.role.name !== RoleName.DRIVER) {
      throw new BadRequestException(
        'Driver not found, inactive or without the driver role',
      );
    }

    const assigned = await this.vehiclesRepository.findOneBy({ driverUuid });
    if (assigned && assigned.uuid !== excludeVehicleUuid) {
      throw new ConflictException(
        `This driver is already assigned to vehicle ${assigned.plate}`,
      );
    }
  }

  private async findWithRelations(uuid: string): Promise<VehicleResponse> {
    const vehicle = await this.vehiclesRepository.findOneOrFail({
      where: { uuid },
      relations: RESPONSE_RELATIONS,
    });
    return toVehicleResponse(vehicle);
  }

  private toHttpException(error: unknown, context: string): HttpException {
    if (error instanceof HttpException) {
      return error;
    }

    // Final guarantee: the UNIQUE constraints catch two concurrent requests.
    const { code, constraint } = error as { code?: string; constraint?: string };
    if (code === PG_UNIQUE_VIOLATION) {
      return new ConflictException(
        constraint === 'uq_vehicles_driver'
          ? 'This driver is already assigned to another vehicle'
          : 'Vehicle plate already in use',
      );
    }

    this.logger.error(
      `Unexpected error while ${context}`,
      error instanceof Error ? error.stack : String(error),
    );
    return new InternalServerErrorException();
  }
}
