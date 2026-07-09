import { renderHook, act } from '@testing-library/react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import type { PropsWithChildren } from 'react';

import type { Order } from '@/core/api/contracts/order';
import {
  createMemoryTickSource,
  RealtimeProvider,
  type MemoryTickSource,
} from '@/core/realtime';

import { useOrdersStore } from '../orders-store';
import { useOrderUpdatesRouting } from '../use-order-updates-routing';
import { usePlaceOrder } from '../use-place-order';

const mockedAuth = LocalAuthentication as jest.Mocked<typeof LocalAuthentication>;

let memory: MemoryTickSource | undefined;

function Providers({ children }: PropsWithChildren) {
  return (
    <RealtimeProvider
      createSource={(events) => {
        memory = createMemoryTickSource(events);
        return memory.source;
      }}
    >
      {children}
    </RealtimeProvider>
  );
}

describe('usePlaceOrder', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    memory = undefined;
    useOrdersStore.getState().clear();
  });

  it('sends the order over the realtime channel after biometric confirm', async () => {
    const { result } = await renderHook(() => usePlaceOrder('FPT'), { wrapper: Providers });

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current(
        { side: 'buy', type: 'LO', qty: 100, price: 91_500 },
        'confirm',
      );
    });

    expect(outcome).toBe('sent');
    expect(memory?.sentPayloads).toHaveLength(1);
    expect(memory?.sentPayloads[0]).toMatchObject({
      type: 'placeOrder',
      payload: {
        ticker: 'FPT',
        side: 'buy',
        type: 'LO',
        qty: 100,
        price: 91_500,
      },
    });
  });

  it('refuses to place orders while disconnected', async () => {
    const { result } = await renderHook(() => usePlaceOrder('FPT'), { wrapper: Providers });

    await act(async () => {
      memory?.emitState('closed');
    });

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current(
        { side: 'buy', type: 'LO', qty: 100, price: 91_500 },
        'confirm',
      );
    });

    expect(outcome).toBe('not-connected');
    expect(memory?.sentPayloads).toHaveLength(0);
  });

  it('cancels when biometric authentication fails', async () => {
    mockedAuth.authenticateAsync.mockResolvedValueOnce({
      success: false,
      error: 'user_cancel',
    } as never);
    const { result } = await renderHook(() => usePlaceOrder('FPT'), { wrapper: Providers });

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current(
        { side: 'buy', type: 'LO', qty: 100, price: 91_500 },
        'confirm',
      );
    });

    expect(outcome).toBe('biometric-cancelled');
    expect(memory?.sentPayloads).toHaveLength(0);
  });

  it('strips the price for MP orders', async () => {
    const { result } = await renderHook(() => usePlaceOrder('FPT'), { wrapper: Providers });

    await act(async () => {
      await result.current({ side: 'sell', type: 'MP', qty: 200, price: 91_500 }, 'confirm');
    });

    expect(memory?.sentPayloads[0]).toMatchObject({ payload: { type: 'MP' } });
    expect(
      (memory?.sentPayloads[0] as { payload: { price?: number } }).payload.price,
    ).toBeUndefined();
  });

  it('app-level routing pipes lifecycle updates into the orders store', async () => {
    await renderHook(() => useOrderUpdatesRouting(), { wrapper: Providers });

    const update: Order = {
      id: 'ORD-9',
      clientOrderId: 'client-9999',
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
    await act(async () => {
      memory?.emitOrderUpdate(update);
    });

    expect(useOrdersStore.getState().orders['client-9999']?.status).toBe('filled');
  });
});
