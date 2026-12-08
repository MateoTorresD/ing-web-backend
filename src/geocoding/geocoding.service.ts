import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, MoreThan, Repository } from 'typeorm';
import { GeocodeCache } from './entities/geocode-cache.entity';
import { GEOCODING_PROVIDER } from './geocoding.types';
import type { GeocodeResult, GeocodingProvider } from './geocoding.types';
import { cacheExpiresAt, normalizeQuery } from './utils/cache-rules';

@Injectable()
export class GeocodingService {
  constructor(
    @InjectRepository(GeocodeCache)
    private readonly cacheRepository: Repository<GeocodeCache>,
    @Inject(GEOCODING_PROVIDER)
    private readonly provider: GeocodingProvider,
  ) {}

  /**
   * Geocodes an address using the cache first. Returns null when the address
   * is not found. Provider errors are propagated to the caller.
   */
  async geocode(query: string): Promise<GeocodeResult | null> {
    const key = normalizeQuery(query);
    const now = new Date();

    const cached = await this.cacheRepository.findOne({
      where: { query: key, expiresAt: MoreThan(now) },
    });
    if (cached) {
      return {
        latitude: cached.latitude,
        longitude: cached.longitude,
        formattedAddress: cached.formattedAddress,
        partialMatch: cached.partialMatch,
      };
    }

    const result = await this.provider.geocode(query);
    if (result) {
      await this.cacheRepository.upsert(
        {
          query: key,
          latitude: result.latitude,
          longitude: result.longitude,
          formattedAddress: result.formattedAddress.slice(0, 500),
          partialMatch: result.partialMatch,
          expiresAt: cacheExpiresAt(now),
        },
        ['query'],
      );
    }
    return result;
  }

  /** Deletes expired rows, as required by the Google Maps terms. */
  async purgeExpired(): Promise<void> {
    await this.cacheRepository.delete({ expiresAt: LessThan(new Date()) });
  }
}
