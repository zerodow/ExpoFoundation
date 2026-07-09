import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';

import '@/core/i18n';

import { apiClient } from '@/core/api/http-client';
import { createQueryClient } from '@/core/api/query-client';
import { createMemoryTickSource, RealtimeProvider } from '@/core/realtime';
import { ThemeProvider } from '@/core/theme/theme-provider';

import { OrderTicketScreen } from '../order-ticket-screen';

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

describe('OrderTicketScreen', () => {
  it('renders the ticket once symbols load', async () => {
    jest.spyOn(apiClient, 'request').mockResolvedValueOnce([fptSymbol]);

    await render(
      <Providers>
        <OrderTicketScreen />
      </Providers>,
    );

    expect(screen.getByTestId('screen-trade')).toBeOnTheScreen();
    await waitFor(() => expect(screen.getByTestId('order-ticket')).toBeOnTheScreen());
    expect(screen.getByTestId('order-qty')).toBeOnTheScreen();
  });
});
