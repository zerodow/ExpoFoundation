import { marketColors } from '@/core/theme/tokens';

import { colorForChangePct } from '../market-colors';

describe('colorForChangePct', () => {
  it('maps gains to up-green and losses to down-red', () => {
    expect(colorForChangePct(1.5)).toBe(marketColors.up);
    expect(colorForChangePct(-2.1)).toBe(marketColors.down);
  });

  it('maps zero change to reference yellow', () => {
    expect(colorForChangePct(0)).toBe(marketColors.reference);
  });

  it('maps band edges to ceiling purple and floor cyan', () => {
    expect(colorForChangePct(6.9)).toBe(marketColors.ceiling);
    expect(colorForChangePct(-6.95)).toBe(marketColors.floor);
  });
});
