/** @jest-environment node */
const { extractMetrics, average } = require('../check-budgets.cjs');

const fixtureReport = {
  score: 82,
  results: [
    {
      iterations: [
        {
          measures: [
            { fps: 58, cpu: { perName: { 'UI Thread': 30, mqt_js: 25 } }, ram: 320 },
            { fps: 60, cpu: { perName: { 'UI Thread': 20, mqt_js: 15 } }, ram: 340 },
          ],
        },
      ],
    },
  ],
};

describe('flashlight budget checker', () => {
  it('averages values', () => {
    expect(average([1, 2, 3])).toBe(2);
    expect(Number.isNaN(average([]))).toBe(true);
  });

  it('extracts score, fps, cpu and ram from a report', () => {
    const metrics = extractMetrics(fixtureReport);
    expect(metrics.score).toBe(82);
    expect(metrics.averageFps).toBe(59);
    expect(metrics.averageCpuPct).toBe(45);
    expect(metrics.maxRamMb).toBe(340);
  });

  it('tolerates missing sections without crashing', () => {
    expect(extractMetrics({})).toEqual({
      score: undefined,
      averageFps: undefined,
      averageCpuPct: undefined,
      maxRamMb: undefined,
    });
  });
});
