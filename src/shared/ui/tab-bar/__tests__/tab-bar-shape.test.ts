import { tabBarShapePaths } from '../tab-bar-shape';

const CONFIG = {
  width: 400,
  height: 100,
  lineY: 40,
  centerX: 200,
  apexY: 2,
  halfWidth: 56,
};

describe('tabBarShapePaths', () => {
  it('returns empty paths for degenerate dimensions', () => {
    expect(tabBarShapePaths({ ...CONFIG, width: 0 })).toEqual({
      background: '',
      topEdge: '',
      bump: '',
    });
    expect(tabBarShapePaths({ ...CONFIG, height: 0 })).toEqual({
      background: '',
      topEdge: '',
      bump: '',
    });
  });

  it('traces the top edge from the left border to the right border on the line', () => {
    const { topEdge } = tabBarShapePaths(CONFIG);
    expect(topEdge.startsWith('M 0 40')).toBe(true);
    expect(topEdge.endsWith('L 400 40')).toBe(true);
  });

  it('opens the bump symmetrically around the center tab and reaches the apex', () => {
    const { bump } = tabBarShapePaths(CONFIG);
    // Opening: centerX ± halfWidth on the straight line.
    expect(bump.startsWith('M 144 40')).toBe(true);
    expect(bump.endsWith('256 40')).toBe(true);
    // Crest lands exactly at (centerX, apexY).
    expect(bump).toContain('200 2');
  });

  it('closes the background along the bottom of the canvas', () => {
    const { background, topEdge } = tabBarShapePaths(CONFIG);
    expect(background.startsWith(topEdge)).toBe(true);
    expect(background.endsWith('L 400 100 L 0 100 Z')).toBe(true);
  });
});
