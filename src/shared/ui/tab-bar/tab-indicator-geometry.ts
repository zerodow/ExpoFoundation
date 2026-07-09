/**
 * Pure indicator geometry — extracted so the slide/curve targeting logic is
 * unit-testable without rendering the animated bar.
 */
export interface IndicatorTarget {
  /** Horizontal center of the active slot, in bar-local px. */
  centerX: number;
  /** Center (floating) tab uses the curved notch indicator. */
  isCurve: boolean;
}

export function indicatorTarget(
  activeIndex: number,
  tabCount: number,
  barWidth: number,
  centerIndex: number,
): IndicatorTarget {
  if (tabCount <= 0 || barWidth <= 0) return { centerX: 0, isCurve: false };
  const slotWidth = barWidth / tabCount;
  return {
    centerX: slotWidth * activeIndex + slotWidth / 2,
    isCurve: activeIndex === centerIndex,
  };
}
