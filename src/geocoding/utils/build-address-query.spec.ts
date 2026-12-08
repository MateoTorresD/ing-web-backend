import { buildAddressQuery } from './build-address-query';

describe('buildAddressQuery', () => {
  it('returns the address when there is no city', () => {
    expect(buildAddressQuery('  Av. Amazonas  N21 ', null)).toBe(
      'Av. Amazonas N21',
    );
  });

  it('appends the city when the address does not mention it', () => {
    expect(buildAddressQuery('Av. Amazonas N21', 'Quito')).toBe(
      'Av. Amazonas N21, Quito',
    );
  });

  it('does not repeat the city when the address already has it', () => {
    expect(buildAddressQuery('Av. Amazonas, quito', 'Quito')).toBe(
      'Av. Amazonas, quito',
    );
  });
});
