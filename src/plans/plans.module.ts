import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DistanceMatrixModule } from '../distance-matrix/distance-matrix.module';
import { Order } from '../orders/entities/order.entity';
import { Vehicle } from '../vehicles/entities/vehicle.entity';
import { Warehouse } from '../warehouses/entities/warehouse.entity';
import { PlanRoute } from './entities/plan-route.entity';
import { PlanStop } from './entities/plan-stop.entity';
import { PlanUnassignedOrder } from './entities/plan-unassigned-order.entity';
import { Plan } from './entities/plan.entity';
import { PlansController } from './plans.controller';
import { PlansService } from './plans.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Plan,
      PlanRoute,
      PlanStop,
      PlanUnassignedOrder,
      Order,
      Vehicle,
      Warehouse,
    ]),
    DistanceMatrixModule,
  ],
  controllers: [PlansController],
  providers: [PlansService],
})
export class PlansModule {}
