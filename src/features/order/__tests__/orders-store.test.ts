import type { Order } from '@/core/api/contracts/order';

import { sortOrdersNewestFirst, useOrdersStore } from '../orders-store';

const order = (clientOrderId: string, status: Order['status'], ts: number): Order => ({
  id: `ORD-${clientOrderId}`,
  clientOrderId,
  ticker: 'FPT',
  side: 'buy',
  type: 'LO',
  qty: 100,
  price: 91_500,
  filledQty: status === 'filled' ? 100 : 0,
  avgPrice: status === 'filled' ? 91_500 : 0,
  status,
  ts,
});

describe('orders store', () => {
  beforeEach(() => useOrdersStore.getState().clear());

  it('upserts lifecycle transitions in place', () => {
    const { upsert } = useOrdersStore.getState();
    upsert(order('client-0001', 'pending', 1));
    upsert(order('client-0001', 'filled', 2));

    const orders = sortOrdersNewestFirst(useOrdersStore.getState().orders);
    expect(orders).toHaveLength(1);
    expect(orders[0]?.status).toBe('filled');
  });

  it('sorts newest first', () => {
    const { upsert } = useOrdersStore.getState();
    upsert(order('client-0001', 'pending', 100));
    upsert(order('client-0002', 'pending', 300));
    upsert(order('client-0003', 'pending', 200));

    expect(
      sortOrdersNewestFirst(useOrdersStore.getState().orders).map((o) => o.clientOrderId),
    ).toEqual(['client-0002', 'client-0003', 'client-0001']);
  });
});
