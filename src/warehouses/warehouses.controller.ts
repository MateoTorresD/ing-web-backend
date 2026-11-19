import { Body, Controller, Post } from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { RoleName } from '../roles/enums/role-name.enum';
import { CreateWarehouseDto } from './dto/create-warehouse.dto';
import { WarehouseResponse } from './interfaces/warehouse-response.interface';
import { WarehousesService } from './warehouses.service';

@Roles(RoleName.ADMIN)
@Controller('warehouses')
export class WarehousesController {
  constructor(private readonly warehousesService: WarehousesService) {}

  @Post()
  create(@Body() dto: CreateWarehouseDto): Promise<WarehouseResponse> {
    return this.warehousesService.create(dto);
  }
}
