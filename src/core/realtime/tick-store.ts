import type { Quote } from '@/core/api/contracts/market';

/**
 * External quote store — lives OUTSIDE React on purpose. Ticks mutate this
 * Map; only components subscribed to a changed ticker re-render (via
 * useSyncExternalStore). Never route quotes through setState/context.
 */
export function createTickStore() {
  const quotes = new Map<string, Quote>();
  const listeners = new Map<string, Set<() => void>>();

  return {
    getSnapshot(ticker: string): Quote | undefined {
      return quotes.get(ticker);
    },

    /** Apply a coalesced batch; notify each changed ticker exactly once. */
    apply(batch: Quote[]): void {
      for (const quote of batch) {
        quotes.set(quote.ticker, quote);
      }
      for (const quote of batch) {
        const subs = listeners.get(quote.ticker);
        if (subs) for (const cb of subs) cb();
      }
    },

    subscribe(ticker: string, callback: () => void): () => void {
      let subs = listeners.get(ticker);
      if (!subs) {
        subs = new Set();
        listeners.set(ticker, subs);
      }
      subs.add(callback);
      return () => {
        subs.delete(callback);
        if (subs.size === 0) listeners.delete(ticker);
      };
    },

    /** Test/inspection helper. */
    size(): number {
      return quotes.size;
    },
  };
}

export type TickStore = ReturnType<typeof createTickStore>;
