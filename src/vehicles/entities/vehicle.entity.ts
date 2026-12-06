import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { BaseAuditEntity } from '../../common/entities/base-audit.entity';
import { decimalTransformer } from '../../common/transformers/decimal.transformer';
import { User } from '../../users/entities/user.entity';
import { Warehouse } from '../../warehouses/entities/warehouse.entity';

@Entity({ name: 'vehicles' })
@Index('uq_vehicles_plate', ['plate'], { unique: true })
// Nullable + unique: a driver can have at most one vehicle (NULLs do not collide).
@Index('uq_vehicles_driver', ['driverUuid'], { unique: true })
export class Vehicle extends BaseAuditEntity {
  @PrimaryGeneratedColumn('uuid')
  uuid: string;

  @ManyToOne(() => Warehouse, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'departure_warehouse_uuid' })
  departureWarehouse: Warehouse;

  @Index()
  @Column({ name: 'departure_warehouse_uuid', type: 'uuid' })
  departureWarehouseUuid: string;

  @ManyToOne(() => Warehouse, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'arrival_warehouse_uuid' })
  arrivalWarehouse: Warehouse;

  @Index()
  @Column({ name: 'arrival_warehouse_uuid', type: 'uuid' })
  arrivalWarehouseUuid: string;

  @ManyToOne(() => User, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'driver_uuid' })
  driver: User | null;

  @Column({ name: 'driver_uuid', type: 'uuid', nullable: true })
  driverUuid: string | null;

  // Stored normalized: uppercase, format ABC-1234.
  @Column({ type: 'varchar', length: 10 })
  plate: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  // Hard constraint for the future optimizer; the DTO validates the range.
  @Column({
    type: 'numeric',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  capacity: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;
}
