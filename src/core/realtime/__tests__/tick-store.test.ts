import type { Quote } from '@/core/api/contracts/market';

import { createTickStore } from '../tick-store';

const quote = (ticker: string, last: number): Quote => ({
  ticker,
  last,
  change: 0,
  changePct: 0,
  lastVol: 100,
  totalVol: 100,
  bid: [],
  ask: [],
  ts: 1,
});

describe('tick store', () => {
  it('stores and returns snapshots per ticker', () => {
    const store = createTickStore();
    store.apply([quote('FPT', 91_000), quote('HPG', 27_000)]);
    expect(store.getSnapshot('FPT')?.last).toBe(91_000);
    expect(store.getSnapshot('HPG')?.last).toBe(27_000);
    expect(store.getSnapshot('VNM')).toBeUndefined();
  });

  it('notifies only subscribers of changed tickers', () => {
    const store = createTickStore();
    const fptListener = jest.fn();
    const hpgListener = jest.fn();
    store.subscribe('FPT', fptListener);
    store.subscribe('HPG', hpgListener);

    store.apply([quote('FPT', 91_100)]);

    expect(fptListener).toHaveBeenCalledTimes(1);
    expect(hpgListener).not.toHaveBeenCalled();
  });

  it('notifies each changed ticker exactly once per batch', () => {
    const store = createTickStore();
    const listener = jest.fn();
    store.subscribe('FPT', listener);

    store.apply([quote('FPT', 91_100), quote('HPG', 27_100)]);

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('stops notifying after unsubscribe', () => {
    const store = createTickStore();
    const listener = jest.fn();
    const unsubscribe = store.subscribe('FPT', listener);

    unsubscribe();
    store.apply([quote('FPT', 91_200)]);

    expect(listener).not.toHaveBeenCalled();
  });

  it('supports multiple subscribers per ticker', () => {
    const store = createTickStore();
    const a = jest.fn();
    const b = jest.fn();
    store.subscribe('FPT', a);
    store.subscribe('FPT', b);

    store.apply([quote('FPT', 91_300)]);

    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
  });
});
