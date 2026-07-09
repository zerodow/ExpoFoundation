import type { Quote } from '@/core/api/contracts/market';

import { createFlushScheduler } from '../flush-scheduler';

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

describe('flush scheduler', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('coalesces multiple ticks per ticker — latest wins', () => {
    const onFlush = jest.fn();
    const scheduler = createFlushScheduler({ intervalMs: 100, onFlush });
    scheduler.start();

    scheduler.push(quote('FPT', 91_000));
    scheduler.push(quote('FPT', 91_100));
    scheduler.push(quote('FPT', 91_250));
    jest.advanceTimersByTime(100);

    expect(onFlush).toHaveBeenCalledTimes(1);
    const batch = onFlush.mock.calls[0]?.[0] as Quote[];
    expect(batch).toHaveLength(1);
    expect(batch[0]?.last).toBe(91_250);
    scheduler.stop();
  });

  it('keeps distinct tickers in the same batch', () => {
    const onFlush = jest.fn();
    const scheduler = createFlushScheduler({ intervalMs: 100, onFlush });
    scheduler.start();

    scheduler.push(quote('FPT', 91_000));
    scheduler.push(quote('HPG', 27_000));
    jest.advanceTimersByTime(100);

    expect((onFlush.mock.calls[0]?.[0] as Quote[]).map((q) => q.ticker).sort()).toEqual([
      'FPT',
      'HPG',
    ]);
    scheduler.stop();
  });

  it('does not flush when the buffer is empty', () => {
    const onFlush = jest.fn();
    const scheduler = createFlushScheduler({ intervalMs: 100, onFlush });
    scheduler.start();

    jest.advanceTimersByTime(500);

    expect(onFlush).not.toHaveBeenCalled();
    scheduler.stop();
  });

  it('drains the buffer on stop so no tick is lost', () => {
    const onFlush = jest.fn();
    const scheduler = createFlushScheduler({ intervalMs: 100, onFlush });
    scheduler.start();

    scheduler.push(quote('FPT', 91_500));
    scheduler.stop();

    expect(onFlush).toHaveBeenCalledTimes(1);
  });

  it('flushes repeatedly on the interval', () => {
    const onFlush = jest.fn();
    const scheduler = createFlushScheduler({ intervalMs: 100, onFlush });
    scheduler.start();

    scheduler.push(quote('FPT', 1_000));
    jest.advanceTimersByTime(100);
    scheduler.push(quote('FPT', 2_000));
    jest.advanceTimersByTime(100);

    expect(onFlush).toHaveBeenCalledTimes(2);
    scheduler.stop();
  });
});
