import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from './entities/order.entity';
import { OrdersImportController } from './orders-import.controller';
import { OrdersImportService } from './orders-import.service';

@Module({
  imports: [TypeOrmModule.forFeature([Order])],
  controllers: [OrdersImportController],
  providers: [OrdersImportService],
  exports: [TypeOrmModule],
})
export class OrdersModule {}
