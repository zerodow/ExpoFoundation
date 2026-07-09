import * as Crypto from 'expo-crypto';
import { useCallback, useEffect } from 'react';

import type { PlaceOrderRequest } from '@/core/api/contracts/order';
import { useRealtime } from '@/core/realtime';
import { authenticateBiometric } from '@/core/security/session-gate';

import type { OrderFormValues } from './order-form';
import { useOrdersStore } from './orders-store';

export type PlaceOrderResult = 'sent' | 'biometric-cancelled';

/**
 * Order placement: biometric confirm → send over the realtime channel
 * (the mock backend simulates the exchange lifecycle) → lifecycle updates
 * stream back into the orders store.
 */
export function usePlaceOrder(ticker: string) {
  const { source, orderUpdates } = useRealtime();
  const upsert = useOrdersStore((s) => s.upsert);

  // Route every lifecycle update into the store while this hook is mounted.
  useEffect(() => orderUpdates.subscribe(upsert), [orderUpdates, upsert]);

  return useCallback(
    async (form: OrderFormValues, confirmPrompt: string): Promise<PlaceOrderResult> => {
      const confirmation = await authenticateBiometric(confirmPrompt);
      if (!confirmation.ok) return 'biometric-cancelled';

      const request: PlaceOrderRequest = {
        clientOrderId: Crypto.randomUUID(),
        ticker,
        side: form.side,
        type: form.type,
        qty: form.qty,
        price: form.type === 'LO' ? form.price : undefined,
      };
      source.send(request);
      return 'sent';
    },
    [source, ticker],
  );
}
