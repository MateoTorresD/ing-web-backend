import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlanRoute } from './entities/plan-route.entity';
import { PlanStop } from './entities/plan-stop.entity';
import { PlanUnassignedOrder } from './entities/plan-unassigned-order.entity';
import { Plan } from './entities/plan.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Plan, PlanRoute, PlanStop, PlanUnassignedOrder]),
  ],
  exports: [TypeOrmModule],
})
export class PlansModule {}
