import { diffViewport } from '../viewport-diff';

describe('diffViewport', () => {
  it('reports all tickers as entered on first viewport', () => {
    expect(diffViewport(new Set(), ['FPT', 'HPG'])).toEqual({
      entered: ['FPT', 'HPG'],
      exited: [],
    });
  });

  it('reports scrolled-away tickers as exited', () => {
    expect(diffViewport(new Set(['FPT', 'HPG']), ['HPG', 'VNM'])).toEqual({
      entered: ['VNM'],
      exited: ['FPT'],
    });
  });

  it('reports nothing when the viewport is unchanged', () => {
    expect(diffViewport(new Set(['FPT']), ['FPT'])).toEqual({ entered: [], exited: [] });
  });

  it('handles emptied viewport', () => {
    expect(diffViewport(new Set(['FPT']), [])).toEqual({ entered: [], exited: ['FPT'] });
  });
});
