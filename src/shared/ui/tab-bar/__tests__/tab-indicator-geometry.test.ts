import { indicatorTarget } from '../tab-indicator-geometry';

describe('indicatorTarget', () => {
  it('centers the indicator in the active slot', () => {
    // 5 tabs across 400px → slot 80px; index 0 centers at 40.
    expect(indicatorTarget(0, 5, 400, 2)).toEqual({ centerX: 40, isCurve: false });
    expect(indicatorTarget(4, 5, 400, 2)).toEqual({ centerX: 360, isCurve: false });
  });

  it('flags the center tab as curved', () => {
    expect(indicatorTarget(2, 5, 400, 2)).toEqual({ centerX: 200, isCurve: true });
  });

  it('is safe on zero width or zero tabs', () => {
    expect(indicatorTarget(1, 0, 400, 2)).toEqual({ centerX: 0, isCurve: false });
    expect(indicatorTarget(1, 5, 0, 2)).toEqual({ centerX: 0, isCurve: false });
  });

  it('never marks curve when there is no center tab', () => {
    expect(indicatorTarget(1, 4, 400, -1).isCurve).toBe(false);
  });
});
