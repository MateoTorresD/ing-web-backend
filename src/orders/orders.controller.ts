import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { Paginated } from '../common/interfaces/paginated.interface';
import { RoleName } from '../roles/enums/role-name.enum';
import { ChangeOrderStatusDto } from './dto/change-order-status.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { ListOrdersQueryDto } from './dto/list-orders-query.dto';
import { OrderResponse } from './interfaces/order-response.interface';
import { OrdersService } from './orders.service';

@Roles(RoleName.ADMIN, RoleName.PLANNER)
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  findAll(@Query() query: ListOrdersQueryDto): Promise<Paginated<OrderResponse>> {
    return this.ordersService.findAll(query);
  }

  @Get(':uuid')
  findOne(@Param('uuid', ParseUUIDPipe) uuid: string): Promise<OrderResponse> {
    return this.ordersService.findOne(uuid);
  }

  @Patch(':uuid')
  update(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() dto: UpdateOrderDto,
  ): Promise<OrderResponse> {
    return this.ordersService.update(uuid, dto);
  }

  @Patch(':uuid/status')
  changeStatus(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() dto: ChangeOrderStatusDto,
  ): Promise<OrderResponse> {
    return this.ordersService.changeStatus(uuid, dto.isActive);
  }
}
