import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { BaseAuditEntity } from '../../common/entities/base-audit.entity';
import { decimalTransformer } from '../../common/transformers/decimal.transformer';
import { GeocodingStatus } from '../enums/geocoding-status.enum';

@Entity({ name: 'orders' })
// The same reference cannot be loaded twice for the same delivery date.
@Index('uq_orders_delivery_date_reference', ['deliveryDate', 'reference'], {
  unique: true,
})
export class Order extends BaseAuditEntity {
  @PrimaryGeneratedColumn('uuid')
  uuid: string;

  /** Day the order has to be delivered (and planned). Format YYYY-MM-DD. */
  @Index()
  @Column({ name: 'delivery_date', type: 'date' })
  deliveryDate: string;

  /** Order number or code, as it comes in the Excel. */
  @Column({ type: 'varchar', length: 100 })
  reference: string;

  @Column({ type: 'varchar', length: 255 })
  address: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  city: string | null;

  /** Weight in kg. The vehicle capacity is in the same unit. */
  @Column({
    name: 'weight_kg',
    type: 'numeric',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  weightKg: number;

  @Column({
    name: 'customer_name',
    type: 'varchar',
    length: 150,
    nullable: true,
  })
  customerName: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  phone: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'double precision', nullable: true })
  latitude: number | null;

  @Column({ type: 'double precision', nullable: true })
  longitude: number | null;

  @Column({
    name: 'geocoding_status',
    type: 'varchar',
    length: 20,
    default: GeocodingStatus.PENDING,
  })
  geocodingStatus: GeocodingStatus;

  /** false = cancelled order: it is kept but not planned. */
  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;
}
