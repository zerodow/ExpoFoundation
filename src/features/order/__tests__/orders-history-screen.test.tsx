import { render, screen } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';

import '@/core/i18n';

import type { Order } from '@/core/api/contracts/order';
import { ThemeProvider } from '@/core/theme/theme-provider';

import { OrdersHistoryScreen } from '../orders-history-screen';
import { useOrdersStore } from '../orders-store';

const order: Order = {
  id: 'ORD-1',
  clientOrderId: 'client-0001',
  ticker: 'FPT',
  side: 'buy',
  type: 'LO',
  qty: 100,
  price: 91_500,
  filledQty: 100,
  avgPrice: 91_500,
  status: 'filled',
  ts: 5,
};

function Providers({ children }: PropsWithChildren) {
  return <ThemeProvider>{children}</ThemeProvider>;
}

describe('OrdersHistoryScreen', () => {
  beforeEach(() => useOrdersStore.getState().clear());

  it('shows the empty state without orders', async () => {
    await render(
      <Providers>
        <OrdersHistoryScreen />
      </Providers>,
    );
    expect(screen.getByTestId('orders-empty')).toBeOnTheScreen();
  });

  it('lists orders with lifecycle status', async () => {
    useOrdersStore.getState().upsert(order);

    await render(
      <Providers>
        <OrdersHistoryScreen />
      </Providers>,
    );

    expect(screen.getByTestId('order-item-client-0001')).toBeOnTheScreen();
    expect(screen.getByTestId('order-status-client-0001')).toHaveTextContent('Đã khớp');
  });
});
