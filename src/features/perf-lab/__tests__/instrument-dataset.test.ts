import { LARGE_LIST } from '../config';
import { generateInstrument, generatePage } from '../instrument-dataset';

describe('instrument-dataset', () => {
  it('is deterministic for a given index', () => {
    expect(generateInstrument(42)).toEqual(generateInstrument(42));
  });

  it('produces unique symbols and ids across a range', () => {
    const page = generatePage(0, 500);
    expect(new Set(page.map((i) => i.symbol)).size).toBe(500);
    expect(new Set(page.map((i) => i.id)).size).toBe(500);
  });

  it('builds a normalised sparkline of the configured length', () => {
    const { spark } = generateInstrument(7);
    expect(spark).toHaveLength(LARGE_LIST.sparkPoints);
    for (const v of spark) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });

  it('clamps a page to the total universe size', () => {
    const page = generatePage(LARGE_LIST.total - 10, LARGE_LIST.pageSize);
    expect(page).toHaveLength(10);
  });

  it('keeps day high above day low', () => {
    for (let i = 0; i < 200; i += 1) {
      const instrument = generateInstrument(i);
      expect(instrument.dayHigh).toBeGreaterThan(instrument.dayLow);
    }
  });
});
