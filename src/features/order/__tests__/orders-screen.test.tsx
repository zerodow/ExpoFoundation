import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';

import '@/core/i18n';

import { apiClient } from '@/core/api/http-client';
import { createQueryClient } from '@/core/api/query-client';
import { createMemoryTickSource, RealtimeProvider } from '@/core/realtime';
import { ThemeProvider } from '@/core/theme/theme-provider';

import { OrdersScreen } from '../orders-screen';
import { useOrdersStore } from '../orders-store';

const fptSymbol = {
  ticker: 'FPT',
  exchange: 'HOSE' as const,
  refPrice: 91_200,
  ceiling: 97_500,
  floor: 84_900,
  tickSize: 100,
};

function Providers({ children }: PropsWithChildren) {
  return (
    <ThemeProvider>
      <QueryClientProvider client={createQueryClient()}>
        <RealtimeProvider createSource={(events) => createMemoryTickSource(events).source}>
          {children}
        </RealtimeProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

describe('OrdersScreen', () => {
  beforeEach(() => {
    useOrdersStore.getState().clear();
  });

  it('renders the ticket once symbols load, with empty order history', async () => {
    jest.spyOn(apiClient, 'request').mockResolvedValueOnce([fptSymbol]);

    await render(
      <Providers>
        <OrdersScreen />
      </Providers>,
    );

    await waitFor(() => expect(screen.getByTestId('order-ticket')).toBeOnTheScreen());
    expect(screen.getByTestId('orders-empty')).toBeOnTheScreen();
    expect(screen.getByTestId('order-side-buy')).toBeOnTheScreen();
    expect(screen.getByTestId('order-qty')).toBeOnTheScreen();
  });
});
