/**
 * Reassure perf regression tests — statistical render-time gates for the
 * board hot path. Baseline lives in .reassure/baseline.perf (committed);
 * CI compares every PR against it.
 */
import { measureRenders } from 'reassure';
import type { PropsWithChildren } from 'react';

import '@/core/i18n';

import type { Quote } from '@/core/api/contracts/market';
import {
  createMemoryTickSource,
  RealtimeProvider,
  type MemoryTickSource,
} from '@/core/realtime';
import { ThemeProvider } from '@/core/theme/theme-provider';

import { PriceBoardScreen } from '../price-board-screen';
import { PriceRow } from '../price-row';

const quote = (ticker: string, last: number): Quote => ({
  ticker,
  last,
  change: 100,
  changePct: 0.5,
  lastVol: 100,
  totalVol: 1_000_000,
  bid: [{ price: last - 100, qty: 1000 }],
  ask: [{ price: last + 100, qty: 900 }],
  ts: 1,
});

let memory: MemoryTickSource | undefined;

function Providers({ children }: PropsWithChildren) {
  return (
    <ThemeProvider>
      <RealtimeProvider
        flushIntervalMs={50}
        createSource={(events) => {
          memory = createMemoryTickSource(events);
          return memory.source;
        }}
      >
        {children}
      </RealtimeProvider>
    </ThemeProvider>
  );
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test('PriceBoardScreen mounts the full watchlist', async () => {
  await measureRenders(
    <Providers>
      <PriceBoardScreen />
    </Providers>,
  );
});

test('PriceRow absorbs a tick burst', async () => {
  await measureRenders(
    <Providers>
      <PriceRow ticker="FPT" />
    </Providers>,
    {
      scenario: async () => {
        for (let i = 0; i < 5; i++) {
          memory?.emitQuote(quote('FPT', 91_000 + i * 100));
          await wait(60); // just past the flush interval
        }
      },
    },
  );
}, 60_000);
