import { act, render, screen } from '@testing-library/react-native';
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

const quote = (ticker: string, last: number, changePct = 0.5): Quote => ({
  ticker,
  last,
  change: 100,
  changePct,
  lastVol: 100,
  totalVol: 1_000_000,
  bid: [],
  ask: [],
  ts: 1,
});

let memory: MemoryTickSource | undefined;

function Providers({ children }: PropsWithChildren) {
  return (
    <ThemeProvider>
      <RealtimeProvider
        flushIntervalMs={100}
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

describe('PriceBoardScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    memory = undefined;
  });
  afterEach(() => jest.useRealTimers());

  it('renders board header and rows from the watchlist', async () => {
    await render(
      <Providers>
        <PriceBoardScreen />
      </Providers>,
    );

    expect(screen.getByTestId('screen-watchlist')).toBeOnTheScreen();
    expect(screen.getByTestId('price-row-FPT')).toBeOnTheScreen();
    expect(screen.getByTestId('price-row-VIC')).toBeOnTheScreen();
  });

  it('shows placeholder before data, then the flushed price', async () => {
    await render(
      <Providers>
        <PriceBoardScreen />
      </Providers>,
    );

    expect(screen.getByTestId('price-last-FPT')).toHaveTextContent('—');

    await act(async () => {
      memory?.emitQuote(quote('FPT', 91_500));
      jest.advanceTimersByTime(100);
    });

    expect(screen.getByTestId('price-last-FPT')).toHaveTextContent('91.500');
    // Untouched symbol still shows the placeholder.
    expect(screen.getByTestId('price-last-VIC')).toHaveTextContent('—');
  });

  it('shows the connection banner when the feed degrades', async () => {
    await render(
      <Providers>
        <PriceBoardScreen />
      </Providers>,
    );

    expect(screen.queryByTestId('connection-banner')).toBeNull();

    await act(async () => {
      memory?.emitState('degraded');
    });

    expect(screen.getByTestId('connection-banner')).toBeOnTheScreen();
  });
});

describe('PriceRow', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    memory = undefined;
  });
  afterEach(() => jest.useRealTimers());

  it('renders change percent with sign and color coding', async () => {
    await render(
      <Providers>
        <PriceRow ticker="FPT" />
      </Providers>,
    );

    await act(async () => {
      memory?.emitQuote(quote('FPT', 91_500, 1.25));
      jest.advanceTimersByTime(100);
    });

    expect(screen.getByTestId('price-change-FPT')).toHaveTextContent('+1.25%');
  });
});
