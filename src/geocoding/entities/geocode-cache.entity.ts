import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { BaseAuditEntity } from '../../common/entities/base-audit.entity';

/**
 * Temporary cache of geocoding results. Google only allows keeping
 * coordinates for up to 30 days, so every row has an expiration date.
 */
@Entity({ name: 'geocode_cache' })
@Index('uq_geocode_cache_query', ['query'], { unique: true })
export class GeocodeCache extends BaseAuditEntity {
  @PrimaryGeneratedColumn('uuid')
  uuid: string;

  /** Normalized address text that was geocoded. */
  @Column({ type: 'varchar', length: 500 })
  query: string;

  @Column({ type: 'double precision' })
  latitude: number;

  @Column({ type: 'double precision' })
  longitude: number;

  @Column({ name: 'formatted_address', type: 'varchar', length: 500 })
  formattedAddress: string;

  @Column({ name: 'partial_match', type: 'boolean', default: false })
  partialMatch: boolean;

  @Index()
  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;
}
