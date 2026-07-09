/** @jest-environment node */
import { quoteSchema } from '../../../src/core/api/contracts/market';
import { buildUniverse, tickSizeFor } from '../symbol-universe';
import { createTickGenerator } from '../tick-generator';

describe('symbol universe', () => {
  it('builds a deterministic 100-symbol universe', () => {
    const a = buildUniverse();
    const b = buildUniverse();
    expect(a).toHaveLength(100);
    expect(a).toEqual(b);
  });

  it('applies HOSE tick-size bands', () => {
    expect(tickSizeFor(9_990)).toBe(10);
    expect(tickSizeFor(25_000)).toBe(50);
    expect(tickSizeFor(120_000)).toBe(100);
  });

  it('keeps ceiling above and floor below reference', () => {
    for (const s of buildUniverse()) {
      expect(s.ceiling).toBeGreaterThan(s.refPrice);
      expect(s.floor).toBeLessThan(s.refPrice);
    }
  });
});

describe('tick generator', () => {
  const symbols = buildUniverse();

  it('is deterministic for the same seed', () => {
    const g1 = createTickGenerator({ symbols, seed: 42 });
    const g2 = createTickGenerator({ symbols, seed: 42 });
    expect(g1.advance(1000)).toEqual(g2.advance(1000));
    expect(g1.advance(2000)).toEqual(g2.advance(2000));
  });

  it('diverges for different seeds', () => {
    const g1 = createTickGenerator({ symbols, seed: 1 });
    const g2 = createTickGenerator({ symbols, seed: 2 });
    expect(g1.advance(1000)).not.toEqual(g2.advance(1000));
  });

  it('scales batch size with ticksPerBatch', () => {
    const g = createTickGenerator({ symbols, seed: 42, ticksPerBatch: 50 });
    expect(g.advance(1000)).toHaveLength(50);
  });

  it('emits contract-valid quotes clamped to the daily band', () => {
    const defs = new Map(symbols.map((s) => [s.ticker, s]));
    const g = createTickGenerator({ symbols, seed: 7, ticksPerBatch: 25 });
    for (let round = 0; round < 40; round++) {
      for (const quote of g.advance(round)) {
        expect(quoteSchema.safeParse({ ...quote, ts: 1_700_000_000_000 }).success).toBe(true);
        const def = defs.get(quote.ticker);
        expect(def).toBeDefined();
        if (def) {
          expect(quote.last).toBeLessThanOrEqual(def.ceiling);
          expect(quote.last).toBeGreaterThanOrEqual(def.floor);
        }
      }
    }
  });

  it('accumulates total volume monotonically', () => {
    const g = createTickGenerator({ symbols, seed: 9, ticksPerBatch: 100 });
    const seen = new Map<string, number>();
    for (let round = 0; round < 10; round++) {
      for (const q of g.advance(round)) {
        const prev = seen.get(q.ticker) ?? 0;
        expect(q.totalVol).toBeGreaterThanOrEqual(prev);
        seen.set(q.ticker, q.totalVol);
      }
    }
  });
});
