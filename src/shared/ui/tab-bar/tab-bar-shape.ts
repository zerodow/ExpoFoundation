/**
 * SVG path geometry for the tab bar background: a straight top edge that
 * bends into a smooth upward bump around the floating center tab. Pure
 * string math so the shape is unit-testable without rendering SVG.
 */
export interface TabBarShapeConfig {
  /** Full bar width in px. */
  width: number;
  /** Full SVG canvas height (bump + content + bottom inset). */
  height: number;
  /** Y of the straight top edge — the bump rises above this line. */
  lineY: number;
  /** Horizontal center of the bump (center tab slot). */
  centerX: number;
  /** Top-most y the curve reaches (small margin from the canvas top). */
  apexY: number;
  /** Half of the bump opening measured along the straight edge. */
  halfWidth: number;
}

export interface TabBarShapePaths {
  /** Closed path filling the whole bar (bump included). */
  background: string;
  /** Open path tracing only the top edge — straight, curved, straight. */
  topEdge: string;
  /** Open path tracing only the curved bump segment. */
  bump: string;
}

const px = (n: number): string => String(Math.round(n * 100) / 100);

/** Curved segment from (centerX - halfWidth, lineY) up and over to the mirror point. */
function bumpSegment({ centerX, lineY, apexY, halfWidth }: TabBarShapeConfig): string {
  const x0 = centerX - halfWidth;
  const x1 = centerX + halfWidth;
  // Shoulder controls keep the curve tangent to the straight edge; apex
  // controls flatten the crest. Offsets stay monotonic along x so each half
  // eases smoothly without an S-kink.
  const shoulder = halfWidth * 0.5;
  const crest = halfWidth * 0.45;
  return [
    `C ${px(x0 + shoulder)} ${px(lineY)}, ${px(centerX - crest)} ${px(apexY)}, ${px(centerX)} ${px(apexY)}`,
    `C ${px(centerX + crest)} ${px(apexY)}, ${px(x1 - shoulder)} ${px(lineY)}, ${px(x1)} ${px(lineY)}`,
  ].join(' ');
}

export function tabBarShapePaths(config: TabBarShapeConfig): TabBarShapePaths {
  const { width, height, lineY, centerX, halfWidth } = config;
  if (width <= 0 || height <= 0) {
    return { background: '', topEdge: '', bump: '' };
  }

  const x0 = centerX - halfWidth;
  const curve = bumpSegment(config);

  const topEdge = `M 0 ${px(lineY)} L ${px(x0)} ${px(lineY)} ${curve} L ${px(width)} ${px(lineY)}`;
  const background = `${topEdge} L ${px(width)} ${px(height)} L 0 ${px(height)} Z`;
  const bump = `M ${px(x0)} ${px(lineY)} ${curve}`;

  return { background, topEdge, bump };
}
