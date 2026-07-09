import { marketColors } from '@/core/theme/tokens';

/**
 * VN board color from the percent change. Band edges (±7% HOSE) are detected
 * from changePct until a symbol-definition endpoint provides exact
 * ceiling/floor per instrument.
 */
const BAND_EDGE_PCT = 6.8;

export function colorForChangePct(changePct: number): string {
  if (changePct >= BAND_EDGE_PCT) return marketColors.ceiling;
  if (changePct <= -BAND_EDGE_PCT) return marketColors.floor;
  if (changePct > 0) return marketColors.up;
  if (changePct < 0) return marketColors.down;
  return marketColors.reference;
}
