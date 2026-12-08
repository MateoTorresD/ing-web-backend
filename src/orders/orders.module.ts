import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from './entities/order.entity';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { OrdersImportController } from './orders-import.controller';
import { OrdersImportService } from './orders-import.service';
import { OrdersGeocodingController } from './orders-geocoding.controller';
import { OrdersGeocodingService } from './orders-geocoding.service';
import { GeocodingModule } from '../geocoding/geocoding.module';

@Module({
  imports: [TypeOrmModule.forFeature([Order]), GeocodingModule],
  controllers: [
    OrdersController,
    OrdersImportController,
    OrdersGeocodingController,
  ],
  providers: [OrdersService, OrdersImportService, OrdersGeocodingService],
  exports: [TypeOrmModule],
})
export class OrdersModule {}
