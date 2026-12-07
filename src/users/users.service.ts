import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Paginated } from '../common/interfaces/paginated.interface';
import { Person } from '../persons/entities/person.entity';
import { Role } from '../roles/entities/role.entity';
import { RoleName } from '../roles/enums/role-name.enum';
import { Vehicle } from '../vehicles/entities/vehicle.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './entities/user.entity';
import { UserResponse } from './interfaces/user-response.interface';
import { toUserResponse } from './mappers/user-response.mapper';

const PG_UNIQUE_VIOLATION = '23505';

const MAX_PAGE_SIZE = 100;

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(User) private readonly usersRepository: Repository<User>,
  ) {}

  async create(dto: CreateUserDto): Promise<UserResponse> {
    try {
      const passwordHash = await argon2.hash(dto.password);

      return await this.dataSource.transaction(async (manager) => {
        const role = await this.findRoleOrFail(manager, dto.roleUuid);

        const person = await manager.save(
          manager.create(Person, {
            firstName: dto.firstName.trim(),
            lastName: dto.lastName.trim(),
            middleName: dto.middleName && dto.middleName.trim(),
          }),
        );

        const user = await manager.save(
          manager.create(User, {
            person,
            role,
            username: dto.username.trim(),
            email: dto.email.trim().toLowerCase(),
            passwordHash,
          }),
        );

        return toUserResponse(user);
      });
    } catch (error) {
      throw this.toHttpException(error, 'creating user');
    }
  }

  async findAll(
    page: number,
    limit: number,
    isActive?: boolean,
  ): Promise<Paginated<UserResponse>> {
    try {
      const safePage = Math.max(page, 1);
      const safeLimit = Math.min(Math.max(limit, 1), MAX_PAGE_SIZE);

      const [users, total] = await this.usersRepository.findAndCount({
        where: isActive === undefined ? {} : { isActive },
        relations: { person: true, role: true },
        order: { createdAt: 'DESC' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      });

      return {
        data: users.map(toUserResponse),
        meta: {
          page: safePage,
          limit: safeLimit,
          total,
          totalPages: Math.ceil(total / safeLimit),
        },
      };
    } catch (error) {
      throw this.toHttpException(error, 'listing users');
    }
  }

  async findOne(uuid: string): Promise<UserResponse> {
    try {
      const user = await this.usersRepository.findOne({
        where: { uuid },
        relations: { person: true, role: true },
      });
      if (!user) {
        throw new NotFoundException('User not found');
      }
      return toUserResponse(user);
    } catch (error) {
      throw this.toHttpException(error, 'finding user');
    }
  }

  async update(
    uuid: string,
    dto: UpdateUserDto,
    actorUuid: string,
  ): Promise<UserResponse> {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const user = await manager.findOne(User, {
          where: { uuid },
          relations: { person: true, role: true },
        });
        if (!user) {
          throw new NotFoundException('User not found');
        }

        if (dto.firstName !== undefined) {
          user.person.firstName = dto.firstName.trim();
        }

        if (dto.middleName !== undefined) {
          user.person.middleName = dto.middleName.trim();
        }

        if (dto.lastName !== undefined) {
          user.person.lastName = dto.lastName.trim();
        }
        if (dto.username !== undefined) {
          user.username = dto.username.trim();
        }
        if (dto.email !== undefined) {
          user.email = dto.email.trim().toLowerCase();
        }
        if (dto.roleUuid !== undefined) {
          const role = await this.findRoleOrFail(manager, dto.roleUuid);

          // Prevents the system from being left without an administrator.
          const removesOwnAdminRole =
            uuid === actorUuid &&
            user.role.name === RoleName.ADMIN &&
            role.name !== RoleName.ADMIN;
          if (removesOwnAdminRole) {
            throw new BadRequestException(
              'You cannot remove your own administrator role',
            );
          }

          // A driver with a vehicle must be removed from it before changing role.
          if (
            user.role.name === RoleName.DRIVER &&
            role.name !== RoleName.DRIVER
          ) {
            await this.assertNotAssignedToVehicle(
              manager,
              uuid,
              'change the role of',
            );
          }

          user.role = role;
          user.roleUuid = role.uuid;
        }

        await manager.save(user.person);
        await manager.save(user);

        return toUserResponse(user);
      });
    } catch (error) {
      throw this.toHttpException(error, 'updating user');
    }
  }

  /** Activates or deactivates a user. Idempotent: no write if unchanged. */
  async changeStatus(
    uuid: string,
    isActive: boolean,
    userUuid: string,
  ): Promise<UserResponse> {
    try {
      if (!isActive && uuid === userUuid) {
        throw new BadRequestException('You cannot deactivate your own account');
      }

      const user = await this.usersRepository.findOne({
        where: { uuid },
        relations: { person: true, role: true },
      });
      if (!user) {
        throw new NotFoundException('User not found');
      }

      if (user.isActive !== isActive) {
        if (!isActive) {
          await this.assertNotAssignedToVehicle(
            this.dataSource.manager,
            uuid,
            'deactivate',
          );
        }

        user.isActive = isActive;
        await this.usersRepository.save(user);
      }

      return toUserResponse(user);
    } catch (error) {
      throw this.toHttpException(error, 'changing user status');
    }
  }

  /** A driver assigned to a vehicle cannot be deactivated or change role. */
  private async assertNotAssignedToVehicle(
    manager: EntityManager,
    userUuid: string,
    action: 'deactivate' | 'change the role of',
  ): Promise<void> {
    const vehicle = await manager.findOneBy(Vehicle, { driverUuid: userUuid });
    if (vehicle) {
      throw new ConflictException(
        `Cannot ${action} a driver assigned to vehicle ${vehicle.plate}. Remove the driver from the vehicle first`,
      );
    }
  }

  /** The role comes from the request body, so a missing role is a 400. */
  private async findRoleOrFail(
    manager: EntityManager,
    roleUuid: string,
  ): Promise<Role> {
    const role = await manager.findOneBy(Role, { uuid: roleUuid });
    if (!role) {
      throw new BadRequestException('Role not found');
    }
    return role;
  }

  private toHttpException(error: unknown, context: string): HttpException {
    if (error instanceof HttpException) {
      return error;
    }

    const { code } = error as {
      code?: string;
    };
    if (code === PG_UNIQUE_VIOLATION) {
      return new ConflictException('Username or email already in use');
    }

    this.logger.error(
      `Unexpected error while ${context}`,
      error instanceof Error ? error.stack : String(error),
    );
    return new InternalServerErrorException();
  }
}
