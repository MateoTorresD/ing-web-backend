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
import { PlanRoute } from './plan-route.entity';

/** One delivery inside a route. position 1 is the first stop. */
@Entity({ name: 'plan_stops' })
@Index('uq_plan_stops_route_position', ['routeUuid', 'position'], {
  unique: true,
})
@Index('uq_plan_stops_route_order', ['routeUuid', 'orderUuid'], {
  unique: true,
})
export class PlanStop extends BaseAuditEntity {
  @PrimaryGeneratedColumn('uuid')
  uuid: string;

  @ManyToOne(() => PlanRoute, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'route_uuid' })
  route: PlanRoute;

  @Column({ name: 'route_uuid', type: 'uuid' })
  routeUuid: string;

  @ManyToOne(() => Order, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'order_uuid' })
  order: Order;

  @Index()
  @Column({ name: 'order_uuid', type: 'uuid' })
  orderUuid: string;

  @Column({ type: 'int' })
  position: number;
}
