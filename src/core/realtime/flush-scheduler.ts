import type { Quote } from '@/core/api/contracts/market';

export interface FlushSchedulerOptions {
  /** Coalescing window. Price board uses ~100ms; detail views may use 16ms. */
  intervalMs?: number;
  onFlush: (batch: Quote[]) => void;
}

/**
 * Coalesces the raw tick firehose into fixed-interval batches with
 * latest-tick-wins semantics per ticker. Keeps re-render frequency bounded
 * no matter how fast the feed runs.
 */
export function createFlushScheduler({ intervalMs = 100, onFlush }: FlushSchedulerOptions) {
  const buffer = new Map<string, Quote>();
  let timer: ReturnType<typeof setInterval> | undefined;

  function flush(): void {
    if (buffer.size === 0) return;
    const batch = [...buffer.values()];
    buffer.clear();
    onFlush(batch);
  }

  return {
    push(quote: Quote): void {
      buffer.set(quote.ticker, quote); // Map overwrite = latest wins.
    },

    start(): void {
      if (timer) return;
      timer = setInterval(flush, intervalMs);
    },

    stop(): void {
      if (timer) {
        clearInterval(timer);
        timer = undefined;
      }
      flush(); // Drain remaining ticks so nothing is silently dropped.
    },

    /** Test helper — force a flush without advancing timers. */
    flushNow: flush,
  };
}

export type FlushScheduler = ReturnType<typeof createFlushScheduler>;
