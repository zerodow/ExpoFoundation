import { useCallback, useSyncExternalStore } from 'react';

import { getLiveQuote, subscribeLiveQuote, type LiveQuote } from './live-price-store';

/**
 * Subscribe a single row to its own live quote. Returns undefined when no live
 * value exists yet, so the row falls back to its static instrument data.
 */
export function useLiveQuote(id: string): LiveQuote | undefined {
  const subscribe = useCallback((callback: () => void) => subscribeLiveQuote(id, callback), [id]);
  return useSyncExternalStore(
    subscribe,
    () => getLiveQuote(id),
  );
}
