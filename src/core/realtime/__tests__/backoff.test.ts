import { computeBackoffDelay } from '../backoff';

const noJitter = { random: () => 0.5 }; // random 0.5 → jitter term = 0.

describe('computeBackoffDelay', () => {
  it('doubles per attempt from the base', () => {
    expect(computeBackoffDelay(0, noJitter)).toBe(500);
    expect(computeBackoffDelay(1, noJitter)).toBe(1000);
    expect(computeBackoffDelay(2, noJitter)).toBe(2000);
    expect(computeBackoffDelay(3, noJitter)).toBe(4000);
  });

  it('caps at maxMs', () => {
    expect(computeBackoffDelay(20, noJitter)).toBe(30_000);
    expect(computeBackoffDelay(20, { ...noJitter, maxMs: 5000 })).toBe(5000);
  });

  it('keeps jitter within the configured ratio', () => {
    for (let i = 0; i < 200; i++) {
      const delay = computeBackoffDelay(2, { jitterRatio: 0.2 });
      expect(delay).toBeGreaterThanOrEqual(1600);
      expect(delay).toBeLessThanOrEqual(2400);
    }
  });

  it('is deterministic with an injected random', () => {
    const rand = () => 1; // max positive jitter
    expect(computeBackoffDelay(1, { jitterRatio: 0.2, random: rand })).toBe(1200);
  });

  it('never returns negative delays', () => {
    expect(computeBackoffDelay(0, { jitterRatio: 1, random: () => 0 })).toBeGreaterThanOrEqual(0);
  });
});
