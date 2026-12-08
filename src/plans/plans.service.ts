import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, FindOptionsWhere, In, Repository } from 'typeorm';
import { Paginated } from '../common/interfaces/paginated.interface';
import { optimize } from '../core/optimizer';
import { DistanceMatrixService } from '../distance-matrix/distance-matrix.service';
import { Order } from '../orders/entities/order.entity';
import { Vehicle } from '../vehicles/entities/vehicle.entity';
import { Warehouse } from '../warehouses/entities/warehouse.entity';
import { CreatePlanDto } from './dto/create-plan.dto';
import { ListPlansQueryDto } from './dto/list-plans-query.dto';
import { PlanRoute } from './entities/plan-route.entity';
import { PlanStop } from './entities/plan-stop.entity';
import { PlanUnassignedOrder } from './entities/plan-unassigned-order.entity';
import { Plan } from './entities/plan.entity';
import { PlanStatus } from './enums/plan-status.enum';
import {
  MyRouteResponse,
  PlanDetailResponse,
  PlanSummaryResponse,
} from './interfaces/plan-response.interface';
import {
  toMyRouteResponse,
  toPlanDetailResponse,
  toPlanSummaryResponse,
} from './mappers/plan-response.mapper';
import {
  buildPlanningProblem,
  PlanningProblem,
} from './utils/build-planning-problem';
import { mapOptimizerResult } from './utils/map-optimizer-result';
import { PlanningError } from './utils/planning-error';
import { preparePlanningOrders } from './utils/prepare-planning-orders';

@Injectable()
export class PlansService implements OnModuleInit {
  private readonly logger = new Logger(PlansService.name);

  constructor(
    @InjectRepository(Plan)
    private readonly plansRepository: Repository<Plan>,
    @InjectRepository(PlanRoute)
    private readonly routesRepository: Repository<PlanRoute>,
    @InjectRepository(PlanStop)
    private readonly stopsRepository: Repository<PlanStop>,
    @InjectRepository(PlanUnassignedOrder)
    private readonly unassignedRepository: Repository<PlanUnassignedOrder>,
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
    @InjectRepository(Vehicle)
    private readonly vehiclesRepository: Repository<Vehicle>,
    @InjectRepository(Warehouse)
    private readonly warehousesRepository: Repository<Warehouse>,
    private readonly distanceMatrixService: DistanceMatrixService,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Plans are calculated inside this process. If the server stopped in the
   * middle, those plans can never finish: mark them as failed.
   */
  async onModuleInit(): Promise<void> {
    await this.plansRepository.update(
      { status: In([PlanStatus.PENDING, PlanStatus.RUNNING]) },
      {
        status: PlanStatus.FAILED,
        errorMessage: 'Interrupted by a server restart. Create the plan again',
      },
    );
  }

  /**
   * Validates the data, creates the plan as PENDING and returns it. The
   * calculation continues in the background (Google can take minutes).
   */
  async create(
    dto: CreatePlanDto,
    createdByUuid: string,
  ): Promise<PlanSummaryResponse> {
    try {
      const problem = await this.loadProblem(dto.deliveryDate);

      const plan = await this.plansRepository.save(
        this.plansRepository.create({
          deliveryDate: dto.deliveryDate,
          status: PlanStatus.PENDING,
          createdByUuid,
        }),
      );

      void this.run(plan.uuid, problem);

      return toPlanSummaryResponse(plan);
    } catch (error) {
      throw this.toHttpException(error, 'creating plan');
    }
  }

  async findAll(
    query: ListPlansQueryDto,
  ): Promise<Paginated<PlanSummaryResponse>> {
    try {
      const { page, limit, deliveryDate, status } = query;

      const where: FindOptionsWhere<Plan> = {};
      if (deliveryDate !== undefined) where.deliveryDate = deliveryDate;
      if (status !== undefined) where.status = status;

      const [plans, total] = await this.plansRepository.findAndCount({
        where,
        order: { createdAt: 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      });

      return {
        data: plans.map(toPlanSummaryResponse),
        meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
      };
    } catch (error) {
      throw this.toHttpException(error, 'listing plans');
    }
  }

  async findOne(uuid: string): Promise<PlanDetailResponse> {
    try {
      const plan = await this.plansRepository.findOneBy({ uuid });
      if (!plan) {
        throw new NotFoundException('Plan not found');
      }

      const routes = await this.routesRepository.find({
        where: { planUuid: uuid },
        relations: { vehicle: true },
        order: { vehicle: { plate: 'ASC' } },
      });
      const stops = routes.length
        ? await this.stopsRepository.find({
            where: { routeUuid: In(routes.map((r) => r.uuid)) },
            relations: { order: true },
          })
        : [];
      const unassigned = await this.unassignedRepository.find({
        where: { planUuid: uuid },
        relations: { order: true },
      });

      return toPlanDetailResponse(plan, routes, stops, unassigned);
    } catch (error) {
      throw this.toHttpException(error, 'finding plan');
    }
  }

  /**
   * Route of the logged-in driver: the one of his vehicle in the latest
   * finished plan of the date.
   */
  async findMyRoute(
    driverUuid: string,
    deliveryDate: string,
  ): Promise<MyRouteResponse> {
    try {
      const vehicle = await this.vehiclesRepository.findOneBy({
        driverUuid,
        isActive: true,
      });
      if (!vehicle) {
        throw new NotFoundException('You have no vehicle assigned');
      }

      const plan = await this.plansRepository.findOne({
        where: { deliveryDate, status: PlanStatus.DONE },
        order: { createdAt: 'DESC' },
      });
      if (!plan) {
        throw new NotFoundException('There is no plan for this date');
      }

      const route = await this.routesRepository.findOne({
        where: { planUuid: plan.uuid, vehicleUuid: vehicle.uuid },
        relations: { vehicle: true },
      });
      if (!route) {
        throw new NotFoundException('Your vehicle has no route in this plan');
      }

      const stops = await this.stopsRepository.find({
        where: { routeUuid: route.uuid },
        relations: { order: true },
      });

      return toMyRouteResponse(plan, route, stops);
    } catch (error) {
      throw this.toHttpException(error, 'finding driver route');
    }
  }

  /** Loads the data of the day and converts it for the optimizer. */
  private async loadProblem(deliveryDate: string): Promise<PlanningProblem> {
    const orders = await this.ordersRepository.find({
      where: { deliveryDate, isActive: true },
    });
    const vehicles = await this.vehiclesRepository.find({
      where: { isActive: true },
    });

    const warehouseUuids = [
      ...new Set(
        vehicles.flatMap((v) => [
          v.departureWarehouseUuid,
          v.arrivalWarehouseUuid,
        ]),
      ),
    ];
    const warehouses = warehouseUuids.length
      ? await this.warehousesRepository.findBy({ uuid: In(warehouseUuids) })
      : [];

    return buildPlanningProblem(
      preparePlanningOrders(orders),
      vehicles,
      warehouses,
    );
  }

  /** Background calculation. It never throws: failures are saved in the plan. */
  private async run(planUuid: string, problem: PlanningProblem): Promise<void> {
    try {
      await this.plansRepository.update(planUuid, {
        status: PlanStatus.RUNNING,
      });

      const { matrix, source } = await this.distanceMatrixService.build(
        problem.points,
      );
      const planned = mapOptimizerResult(
        optimize({
          orders: problem.orders,
          vehicles: problem.vehicles,
          distances: matrix,
        }),
      );

      await this.dataSource.transaction(async (manager) => {
        for (const route of planned.routes) {
          const savedRoute = await manager.save(
            PlanRoute,
            manager.create(PlanRoute, {
              planUuid,
              vehicleUuid: route.vehicleUuid,
              distanceKm: route.distanceKm,
              loadKg: route.loadKg,
            }),
          );
          if (route.stops.length > 0) {
            await manager.insert(
              PlanStop,
              route.stops.map((stop) => ({
                routeUuid: savedRoute.uuid,
                orderUuid: stop.orderUuid,
                position: stop.position,
              })),
            );
          }
        }

        if (planned.unassignedOrderUuids.length > 0) {
          await manager.insert(
            PlanUnassignedOrder,
            planned.unassignedOrderUuids.map((orderUuid) => ({
              planUuid,
              orderUuid,
            })),
          );
        }

        await manager.update(Plan, planUuid, {
          status: PlanStatus.DONE,
          distanceSource: source,
          totalDistanceKm: planned.totalDistanceKm,
          errorMessage: null,
        });
      });
    } catch (error) {
      this.logger.error(
        `Plan ${planUuid} failed`,
        error instanceof Error ? error.stack : String(error),
      );
      await this.plansRepository
        .update(planUuid, {
          status: PlanStatus.FAILED,
          errorMessage:
            error instanceof PlanningError
              ? error.message
              : 'The plan could not be calculated',
        })
        .catch(() => undefined);
    }
  }

  private toHttpException(error: unknown, context: string): HttpException {
    if (error instanceof HttpException) {
      return error;
    }
    if (error instanceof PlanningError) {
      return new BadRequestException(error.message);
    }

    this.logger.error(
      `Unexpected error while ${context}`,
      error instanceof Error ? error.stack : String(error),
    );
    return new InternalServerErrorException();
  }
}
