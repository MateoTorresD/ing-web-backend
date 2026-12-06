import { Body, Controller, Post } from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { RoleName } from '../roles/enums/role-name.enum';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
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
}
