import type { Quote } from '@/core/api/contracts/market';
import type { Order } from '@/core/api/contracts/order';

import type { ConnectionState, TickSource, TickSourceEvents } from './tick-source';

/**
 * Scripted in-memory TickSource for tests and Storybook-style demos.
 * Emissions are manual; subscribe/unsubscribe calls are recorded.
 */
export function createMemoryTickSource(events: TickSourceEvents) {
  const subscribeCalls: string[][] = [];
  const unsubscribeCalls: string[][] = [];
  const sentPayloads: unknown[] = [];

  const source: TickSource = {
    connect: () => events.onStateChange('open'),
    disconnect: () => events.onStateChange('closed'),
    subscribe: (tickers) => subscribeCalls.push([...tickers]),
    unsubscribe: (tickers) => unsubscribeCalls.push([...tickers]),
    send: (payload) => {
      sentPayloads.push(payload);
      return true;
    },
  };

  return {
    source,
    subscribeCalls,
    unsubscribeCalls,
    sentPayloads,
    emitQuote: (quote: Quote) => events.onQuote(quote),
    emitOrderUpdate: (order: Order) => events.onOrderUpdate(order),
    emitState: (state: ConnectionState) => events.onStateChange(state),
  };
}

export type MemoryTickSource = ReturnType<typeof createMemoryTickSource>;
