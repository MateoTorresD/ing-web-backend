import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GeocodingService } from '../geocoding/geocoding.service';
import { GeocodingProviderError } from '../geocoding/geocoding.types';
import { buildAddressQuery } from '../geocoding/utils/build-address-query';
import { GeocodeOrdersDto } from './dto/geocode-orders.dto';
import { Order } from './entities/order.entity';
import { GeocodingStatus } from './enums/geocoding-status.enum';
import { GeocodeOrdersResponse } from './interfaces/geocode-orders-response.interface';

const BATCH_SIZE = 200;
const CONCURRENCY = 5;

@Injectable()
export class OrdersGeocodingService {
  private readonly logger = new Logger(OrdersGeocodingService.name);

  constructor(
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
    private readonly geocodingService: GeocodingService,
  ) {}

  async geocodePending(dto: GeocodeOrdersDto): Promise<GeocodeOrdersResponse> {
    const where = {
      isActive: true,
      geocodingStatus: GeocodingStatus.PENDING,
      ...(dto.deliveryDate && { deliveryDate: dto.deliveryDate }),
    };

    await this.geocodingService.purgeExpired();

    const orders = await this.ordersRepository.find({
      where,
      order: { createdAt: 'ASC' },
      take: BATCH_SIZE,
    });

    let ok = 0;
    let failed = 0;
    let processed = 0;
    let stoppedByProviderError = false;

    for (
      let i = 0;
      i < orders.length && !stoppedByProviderError;
      i += CONCURRENCY
    ) {
      const chunk = orders.slice(i, i + CONCURRENCY);
      const results = await Promise.allSettled(
        chunk.map((order) => this.geocodeOrder(order)),
      );

      for (const result of results) {
        if (result.status === 'fulfilled') {
          processed++;
          if (result.value) ok++;
          else failed++;
        } else if (result.reason instanceof GeocodingProviderError) {
          // Temporary problem: the order stays PENDING to retry later.
          stoppedByProviderError = true;
          this.logger.warn(result.reason.message);
        } else {
          throw result.reason;
        }
      }
    }

    const remaining = await this.ordersRepository.count({ where });
    return { processed, ok, failed, remaining, stoppedByProviderError };
  }

  /** Returns true when the order was located, false when it was not found. */
  private async geocodeOrder(order: Order): Promise<boolean> {
    const result = await this.geocodingService.geocode(
      buildAddressQuery(order.address, order.city),
    );

    if (!result) {
      await this.ordersRepository.update(order.uuid, {
        latitude: null,
        longitude: null,
        geocodingStatus: GeocodingStatus.FAILED,
      });
      return false;
    }

    await this.ordersRepository.update(order.uuid, {
      latitude: result.latitude,
      longitude: result.longitude,
      geocodingStatus: GeocodingStatus.OK,
    });
    return true;
  }
}
