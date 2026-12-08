import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { BaseAuditEntity } from '../../common/entities/base-audit.entity';
import { Order } from '../../orders/entities/order.entity';
import { Plan } from './plan.entity';

/** An order that did not fit in any vehicle of the plan. */
@Entity({ name: 'plan_unassigned_orders' })
@Index('uq_plan_unassigned_plan_order', ['planUuid', 'orderUuid'], {
  unique: true,
})
export class PlanUnassignedOrder extends BaseAuditEntity {
  @PrimaryGeneratedColumn('uuid')
  uuid: string;

  @ManyToOne(() => Plan, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'plan_uuid' })
  plan: Plan;

  @Column({ name: 'plan_uuid', type: 'uuid' })
  planUuid: string;

  @ManyToOne(() => Order, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'order_uuid' })
  order: Order;

  @Index()
  @Column({ name: 'order_uuid', type: 'uuid' })
  orderUuid: string;
}
