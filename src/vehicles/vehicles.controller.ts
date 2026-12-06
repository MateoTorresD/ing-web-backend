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
import { ChangeVehicleStatusDto } from './dto/change-vehicle-status.dto';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { AvailableDriverResponse } from './interfaces/available-driver-response.interface';
import { VehicleResponse } from './interfaces/vehicle-response.interface';
import { VehiclesService } from './vehicles.service';

@Roles(RoleName.ADMIN)
@Controller('vehicles')
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  @Post()
  create(@Body() dto: CreateVehicleDto): Promise<VehicleResponse> {
    return this.vehiclesService.create(dto);
  }

  @Get()
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('isActive', new ParseBoolPipe({ optional: true }))
    isActive?: boolean,
  ): Promise<Paginated<VehicleResponse>> {
    return this.vehiclesService.findAll(page, limit, isActive);
  }

  // Declared before ':uuid' so "available-drivers" is not parsed as a uuid.
  @Get('available-drivers')
  findAvailableDrivers(
    @Query('includeVehicleUuid', new ParseUUIDPipe({ optional: true }))
    includeVehicleUuid?: string,
  ): Promise<AvailableDriverResponse[]> {
    return this.vehiclesService.findAvailableDrivers(includeVehicleUuid);
  }

  @Get(':uuid')
  findOne(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<VehicleResponse> {
    return this.vehiclesService.findOne(uuid);
  }

  @Patch(':uuid')
  update(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() dto: UpdateVehicleDto,
  ): Promise<VehicleResponse> {
    return this.vehiclesService.update(uuid, dto);
  }

  @Patch(':uuid/status')
  changeStatus(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() dto: ChangeVehicleStatusDto,
  ): Promise<VehicleResponse> {
    return this.vehiclesService.changeStatus(uuid, dto.isActive);
  }
}
