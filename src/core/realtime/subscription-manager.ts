import type { TickSource } from './tick-source';

/**
 * Refcounted symbol subscriptions. Multiple UI consumers of one ticker cost
 * exactly one upstream subscription; the last unsubscribe releases it.
 * Survives reconnects via resubscribeAll().
 */
export function createSubscriptionManager(source: Pick<TickSource, 'subscribe' | 'unsubscribe'>) {
  const refcounts = new Map<string, number>();

  return {
    subscribe(tickers: string[]): void {
      const fresh: string[] = [];
      for (const ticker of tickers) {
        const count = refcounts.get(ticker) ?? 0;
        refcounts.set(ticker, count + 1);
        if (count === 0) fresh.push(ticker);
      }
      if (fresh.length > 0) source.subscribe(fresh);
    },

    unsubscribe(tickers: string[]): void {
      const released: string[] = [];
      for (const ticker of tickers) {
        const count = refcounts.get(ticker) ?? 0;
        if (count <= 1) {
          refcounts.delete(ticker);
          if (count === 1) released.push(ticker);
        } else {
          refcounts.set(ticker, count - 1);
        }
      }
      if (released.length > 0) source.unsubscribe(released);
    },

    /** Called when the connection (re)opens — replays the full active set. */
    resubscribeAll(): void {
      const active = [...refcounts.keys()];
      if (active.length > 0) source.subscribe(active);
    },

    activeTickers(): string[] {
      return [...refcounts.keys()];
    },
  };
}

export type SubscriptionManager = ReturnType<typeof createSubscriptionManager>;
