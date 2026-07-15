import {
  applyLiveTicks,
  getLiveQuote,
  resetLiveQuotes,
  subscribeLiveQuote,
} from '../live-price-store';

describe('live-price-store', () => {
  afterEach(() => resetLiveQuotes());

  it('returns undefined before any tick', () => {
    expect(getLiveQuote('missing')).toBeUndefined();
  });

  it('stores a quote and returns a stable reference until replaced', () => {
    applyLiveTicks([{ id: 'a', quote: { last: 10, changePct: 1 } }]);
    const snapshot = getLiveQuote('a');
    expect(snapshot).toEqual({ last: 10, changePct: 1 });
    expect(getLiveQuote('a')).toBe(snapshot);
  });

  it('notifies only subscribers of the ticked id', () => {
    const onA = jest.fn();
    const onB = jest.fn();
    const unsubA = subscribeLiveQuote('a', onA);
    const unsubB = subscribeLiveQuote('b', onB);

    applyLiveTicks([{ id: 'a', quote: { last: 1, changePct: 0 } }]);

    expect(onA).toHaveBeenCalledTimes(1);
    expect(onB).not.toHaveBeenCalled();
    unsubA();
    unsubB();
  });

  it('stops notifying after unsubscribe', () => {
    const onA = jest.fn();
    const unsub = subscribeLiveQuote('a', onA);
    unsub();

    applyLiveTicks([{ id: 'a', quote: { last: 1, changePct: 0 } }]);

    expect(onA).not.toHaveBeenCalled();
  });

  it('reset clears quotes and notifies subscribers', () => {
    const onA = jest.fn();
    const unsub = subscribeLiveQuote('a', onA);
    applyLiveTicks([{ id: 'a', quote: { last: 1, changePct: 0 } }]);
    onA.mockClear();

    resetLiveQuotes();

    expect(onA).toHaveBeenCalledTimes(1);
    expect(getLiveQuote('a')).toBeUndefined();
    unsub();
  });
});
