import { useCallback, useRef, useState } from 'react';

import { LARGE_LIST } from './config';
import { generatePage, type Instrument } from './instrument-dataset';
import { nextPrice } from './price-walk';

interface InstrumentPaging {
  data: Instrument[];
  loadMore: () => void;
  /** Append an already-built batch of rows (used by the API-burst simulation). */
  appendRows: (rows: Instrument[]) => void;
  /** Anti-pattern demo: re-price every row into a brand-new array each tick. */
  applyWholeArrayTick: () => void;
}

/**
 * Paged access to the synthetic instrument universe: starts with a light first
 * page, appends {LARGE_LIST.pageSize} rows per call. A re-entrancy latch (freed
 * next frame) stops onEndReached from appending pages in a runaway loop.
 */
export function useInstrumentPaging(): InstrumentPaging {
  const [data, setData] = useState<Instrument[]>(() => generatePage(0, LARGE_LIST.initialCount));
  const loadingRef = useRef(false);

  const loadMore = useCallback(() => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setData((prev) =>
      prev.length >= LARGE_LIST.total
        ? prev
        : [...prev, ...generatePage(prev.length, LARGE_LIST.pageSize)],
    );
    requestAnimationFrame(() => {
      loadingRef.current = false;
    });
  }, []);

  const appendRows = useCallback((rows: Instrument[]) => {
    setData((prev) => [...prev, ...rows]);
  }, []);

  const applyWholeArrayTick = useCallback(() => {
    // The anti-pattern: to update prices we rebuild the ENTIRE list into a new
    // array of new objects every tick. FlashList must reconcile all rows and
    // every mounted row re-renders — cost grows with the whole dataset, not
    // just the rows that changed. Contrast with the per-row live store.
    setData((prev) =>
      prev.length === 0
        ? prev
        : prev.map((item) => {
            const last = nextPrice(item.last, item.last);
            const changePct = Math.max(-15, Math.min(15, item.changePct + (Math.random() - 0.5) * 0.6));
            return { ...item, last, changePct: Math.round(changePct * 100) / 100 };
          }),
    );
  }, []);

  return { data, loadMore, appendRows, applyWholeArrayTick };
}
