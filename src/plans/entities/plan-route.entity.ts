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
import { Vehicle } from '../../vehicles/entities/vehicle.entity';
import { Plan } from './plan.entity';

/** The route of one vehicle inside a plan. */
@Entity({ name: 'plan_routes' })
@Index('uq_plan_routes_plan_vehicle', ['planUuid', 'vehicleUuid'], {
  unique: true,
})
export class PlanRoute extends BaseAuditEntity {
  @PrimaryGeneratedColumn('uuid')
  uuid: string;

  @ManyToOne(() => Plan, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'plan_uuid' })
  plan: Plan;

  @Column({ name: 'plan_uuid', type: 'uuid' })
  planUuid: string;

  @ManyToOne(() => Vehicle, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'vehicle_uuid' })
  vehicle: Vehicle;

  @Index()
  @Column({ name: 'vehicle_uuid', type: 'uuid' })
  vehicleUuid: string;

  @Column({
    name: 'distance_km',
    type: 'numeric',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  distanceKm: number;

  @Column({
    name: 'load_kg',
    type: 'numeric',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  loadKg: number;
}
