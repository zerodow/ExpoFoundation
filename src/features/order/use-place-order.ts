import * as Crypto from 'expo-crypto';
import { useCallback } from 'react';
import { useStore } from 'zustand';

import type { PlaceOrderRequest } from '@/core/api/contracts/order';
import { useRealtime } from '@/core/realtime';
import { authenticateBiometric } from '@/core/security/session-gate';

import type { OrderFormValues } from './order-form';

export type PlaceOrderResult = 'sent' | 'biometric-cancelled' | 'not-connected';

/**
 * Order placement: connection check → biometric confirm → direct send over
 * the realtime channel. NEVER reports 'sent' unless the frame was actually
 * written to an open link (review finding H3). Lifecycle updates are routed
 * app-wide by useOrderUpdatesRouting.
 */
export function usePlaceOrder(ticker: string) {
  const { source, connectionStore } = useRealtime();
  const connectionState = useStore(connectionStore, (s) => s.state);

  return useCallback(
    async (form: OrderFormValues, confirmPrompt: string): Promise<PlaceOrderResult> => {
      if (connectionState !== 'open') return 'not-connected';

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
      const written = source.send({ type: 'placeOrder', payload: request });
      return written ? 'sent' : 'not-connected';
    },
    [source, ticker, connectionState],
  );
}
