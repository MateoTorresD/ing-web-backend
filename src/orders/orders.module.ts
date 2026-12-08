import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from './entities/order.entity';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { OrdersImportController } from './orders-import.controller';
import { OrdersImportService } from './orders-import.service';

@Module({
  imports: [TypeOrmModule.forFeature([Order])],
  controllers: [OrdersController, OrdersImportController],
  providers: [OrdersService, OrdersImportService],
  exports: [TypeOrmModule],
})
export class OrdersModule {}
