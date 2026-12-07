import { buildHaversineMatrix, haversineKm } from './haversine';

const quito = { latitude: -0.1807, longitude: -78.4678 };
const guayaquil = { latitude: -2.171, longitude: -79.9224 };

describe('haversine', () => {
  it('is 0 between a point and itself', () => {
    expect(haversineKm(quito, quito)).toBe(0);
  });

  it('gives about 267 km between Quito and Guayaquil in a straight line', () => {
    const km = haversineKm(quito, guayaquil);
    expect(km).toBeGreaterThan(260);
    expect(km).toBeLessThan(275);
  });

  it('is symmetric', () => {
    expect(haversineKm(quito, guayaquil)).toBeCloseTo(
      haversineKm(guayaquil, quito),
    );
  });

  it('builds a square matrix with a zero diagonal', () => {
    const matrix = buildHaversineMatrix([quito, guayaquil]);

    expect(matrix).toHaveLength(2);
    expect(matrix[0][0]).toBe(0);
    expect(matrix[1][1]).toBe(0);
    expect(matrix[0][1]).toBeCloseTo(matrix[1][0]);
  });
});
