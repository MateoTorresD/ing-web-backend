import {
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { Paginated } from '../common/interfaces/paginated.interface';
import { UpdateOrderDto } from './dto/update-order.dto';
import { ListOrdersQueryDto } from './dto/list-orders-query.dto';
import { Order } from './entities/order.entity';
import { OrderResponse } from './interfaces/order-response.interface';
import { toOrderResponse } from './mappers/order-response.mapper';
import { applyOrderUpdate } from './utils/apply-order-update';

const PG_UNIQUE_VIOLATION = '23505';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
  ) {}

  async findAll(query: ListOrdersQueryDto): Promise<Paginated<OrderResponse>> {
    try {
      const { page, limit, deliveryDate, isActive, geocodingStatus } = query;

      // Only the filters that were sent are applied.
      const where: FindOptionsWhere<Order> = {};
      if (deliveryDate !== undefined) where.deliveryDate = deliveryDate;
      if (isActive !== undefined) where.isActive = isActive;
      if (geocodingStatus !== undefined) where.geocodingStatus = geocodingStatus;

      const [orders, total] = await this.ordersRepository.findAndCount({
        where,
        order: { deliveryDate: 'DESC', reference: 'ASC' },
        skip: (page - 1) * limit,
        take: limit,
      });

      return {
        data: orders.map(toOrderResponse),
        meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
      };
    } catch (error) {
      throw this.toHttpException(error, 'listing orders');
    }
  }

  async findOne(uuid: string): Promise<OrderResponse> {
    try {
      return toOrderResponse(await this.findOrFail(uuid));
    } catch (error) {
      throw this.toHttpException(error, 'finding order');
    }
  }

  async update(uuid: string, dto: UpdateOrderDto): Promise<OrderResponse> {
    try {
      const order = await this.findOrFail(uuid);
      applyOrderUpdate(order, dto);

      await this.ordersRepository.save(order);

      return toOrderResponse(order);
    } catch (error) {
      throw this.toHttpException(error, 'updating order');
    }
  }

  /** Cancels or reactivates an order. Idempotent: no write if unchanged. */
  async changeStatus(uuid: string, isActive: boolean): Promise<OrderResponse> {
    try {
      const order = await this.findOrFail(uuid);

      if (order.isActive !== isActive) {
        order.isActive = isActive;
        await this.ordersRepository.save(order);
      }

      return toOrderResponse(order);
    } catch (error) {
      throw this.toHttpException(error, 'changing order status');
    }
  }

  private async findOrFail(uuid: string): Promise<Order> {
    const order = await this.ordersRepository.findOneBy({ uuid });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    return order;
  }

  private toHttpException(error: unknown, context: string): HttpException {
    if (error instanceof HttpException) {
      return error;
    }

    const { code } = error as { code?: string };
    if (code === PG_UNIQUE_VIOLATION) {
      return new ConflictException(
        'Reference already in use for this delivery date',
      );
    }

    this.logger.error(
      `Unexpected error while ${context}`,
      error instanceof Error ? error.stack : String(error),
    );
    return new InternalServerErrorException();
  }
}
