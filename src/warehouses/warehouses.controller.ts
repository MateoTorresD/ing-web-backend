import {
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  Param,
  ParseBoolPipe,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { Paginated } from '../common/interfaces/paginated.interface';
import { RoleName } from '../roles/enums/role-name.enum';
import { ChangeWarehouseStatusDto } from './dto/change-warehouse-status.dto';
import { CreateWarehouseDto } from './dto/create-warehouse.dto';
import { UpdateWarehouseDto } from './dto/update-warehouse.dto';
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

  @Get()
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('isActive', new ParseBoolPipe({ optional: true }))
    isActive?: boolean,
  ): Promise<Paginated<WarehouseResponse>> {
    return this.warehousesService.findAll(page, limit, isActive);
  }

  @Get(':uuid')
  findOne(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<WarehouseResponse> {
    return this.warehousesService.findOne(uuid);
  }

  @Patch(':uuid')
  update(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() dto: UpdateWarehouseDto,
  ): Promise<WarehouseResponse> {
    return this.warehousesService.update(uuid, dto);
  }

  @Patch(':uuid/status')
  changeStatus(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() dto: ChangeWarehouseStatusDto,
  ): Promise<WarehouseResponse> {
    return this.warehousesService.changeStatus(uuid, dto.isActive);
  }
}
