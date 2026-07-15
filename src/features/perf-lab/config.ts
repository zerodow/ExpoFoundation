/**
 * Tunable knobs for the two performance experiments. Kept in one place so the
 * stress levels are easy to dial while profiling on a device.
 */

export const LARGE_LIST = {
  /** Total synthetic instruments available to page through. */
  total: 10_000,
  /** Rows appended per "load more" — deliberately a large page. */
  pageSize: 500,
  /** Rows materialised on first paint (kept light; scrolling loads pages). */
  initialCount: 60,
  /** Sample points in each row's sparkline (SVG cost per item). */
  sparkPoints: 40,
} as const;

export const ANIMATION_LAB = {
  /** Particle-count presets the stress control cycles through. */
  presets: [40, 80, 160, 320, 500] as const,
  /** Particles animating on first mount. */
  defaultCount: 80,
} as const;
