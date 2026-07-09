import { useCallback, useSyncExternalStore } from 'react';

import type { Quote } from '@/core/api/contracts/market';

import { useRealtime } from '../realtime-provider';

/**
 * Per-symbol quote subscription. Re-renders ONLY when this ticker's quote
 * changes — the architectural guarantee the whole price board relies on.
 */
export function useQuote(ticker: string): Quote | undefined {
  const { tickStore } = useRealtime();

  const subscribe = useCallback(
    (callback: () => void) => tickStore.subscribe(ticker, callback),
    [tickStore, ticker],
  );

  return useSyncExternalStore(
    subscribe,
    () => tickStore.getSnapshot(ticker),
    () => tickStore.getSnapshot(ticker),
  );
}
