import { Body, Controller, Post } from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { RoleName } from '../roles/enums/role-name.enum';
import { GeocodeOrdersDto } from './dto/geocode-orders.dto';
import { GeocodeOrdersResponse } from './interfaces/geocode-orders-response.interface';
import { OrdersGeocodingService } from './orders-geocoding.service';

@Roles(RoleName.ADMIN, RoleName.PLANNER)
@Controller('orders/geocoding')
export class OrdersGeocodingController {
  constructor(
    private readonly ordersGeocodingService: OrdersGeocodingService,
  ) {}

  /** Geocodes up to one batch of PENDING orders. Call again while remaining > 0. */
  @Post()
  geocodePending(
    @Body() dto: GeocodeOrdersDto,
  ): Promise<GeocodeOrdersResponse> {
    return this.ordersGeocodingService.geocodePending(dto);
  }
}
