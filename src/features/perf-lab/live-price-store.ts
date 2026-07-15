/**
 * A tiny external store of live quotes keyed by instrument id. Rows subscribe
 * to their own id (via useSyncExternalStore) so a tick for one instrument only
 * re-renders that row — the same viewport-scoped update pattern the real board
 * uses, kept self-contained for the synthetic perf universe.
 */

export interface LiveQuote {
  last: number;
  changePct: number;
}

const quotes = new Map<string, LiveQuote>();
const listeners = new Map<string, Set<() => void>>();

export function subscribeLiveQuote(id: string, callback: () => void): () => void {
  let set = listeners.get(id);
  if (!set) {
    set = new Set();
    listeners.set(id, set);
  }
  set.add(callback);
  return () => {
    const current = listeners.get(id);
    if (!current) return;
    current.delete(callback);
    if (current.size === 0) listeners.delete(id);
  };
}

/** Stable snapshot for useSyncExternalStore — same reference until replaced. */
export function getLiveQuote(id: string): LiveQuote | undefined {
  return quotes.get(id);
}

/** Apply a batch of quote updates and notify only the affected rows. */
export function applyLiveTicks(updates: { id: string; quote: LiveQuote }[]): void {
  for (const { id, quote } of updates) {
    quotes.set(id, quote);
    const set = listeners.get(id);
    if (set) for (const callback of set) callback();
  }
}

/** Clear all live quotes and notify every subscriber to fall back to static. */
export function resetLiveQuotes(): void {
  quotes.clear();
  for (const set of listeners.values()) {
    for (const callback of set) callback();
  }
}
