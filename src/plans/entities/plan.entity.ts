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
import { PlanStatus } from '../enums/plan-status.enum';

/** One calculation of the routes for a delivery date. A date can have several. */
@Entity({ name: 'plans' })
export class Plan extends BaseAuditEntity {
  @PrimaryGeneratedColumn('uuid')
  uuid: string;

  @Index()
  @Column({ name: 'delivery_date', type: 'date' })
  deliveryDate: string;

  @Column({
    type: 'varchar',
    length: 20,
    default: PlanStatus.PENDING,
  })
  status: PlanStatus;

  /** GOOGLE or HAVERSINE: where the distances came from. */
  @Column({
    name: 'distance_source',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  distanceSource: string | null;

  @Column({
    name: 'total_distance_km',
    type: 'numeric',
    precision: 12,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  totalDistanceKm: number | null;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string | null;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'created_by_uuid' })
  createdBy: User;

  @Index()
  @Column({ name: 'created_by_uuid', type: 'uuid' })
  createdByUuid: string;
}
