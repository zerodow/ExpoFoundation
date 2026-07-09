import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { createStore, type StoreApi } from 'zustand/vanilla';

import type { Order } from '@/core/api/contracts/order';

import { createFlushScheduler } from './flush-scheduler';
import { createSubscriptionManager, type SubscriptionManager } from './subscription-manager';
import { createTickStore, type TickStore } from './tick-store';
import type { ConnectionState, CreateTickSource, TickSource } from './tick-source';

interface ConnectionStateSlice {
  state: ConnectionState;
}

export interface RealtimeContextValue {
  tickStore: TickStore;
  subscriptions: SubscriptionManager;
  connectionStore: StoreApi<ConnectionStateSlice>;
  /** Order lifecycle stream — consumed by the orders feature. */
  orderUpdates: {
    subscribe(callback: (order: Order) => void): () => void;
  };
  /** Dev escape hatch for the mock socket (order placement). */
  source: TickSource;
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null);

export interface RealtimeProviderProps extends PropsWithChildren {
  createSource: CreateTickSource;
  flushIntervalMs?: number;
}

interface RealtimePipeline {
  value: RealtimeContextValue;
  scheduler: { start(): void; stop(): void };
}

function buildPipeline(
  createSource: CreateTickSource,
  flushIntervalMs: number,
): RealtimePipeline {
  const tickStore = createTickStore();
  const connectionStore = createStore<ConnectionStateSlice>(() => ({ state: 'idle' }));
  const orderListeners = new Set<(order: Order) => void>();

  const scheduler = createFlushScheduler({
    intervalMs: flushIntervalMs,
    onFlush: (batch) => tickStore.apply(batch),
  });

  let subscriptions: SubscriptionManager | undefined;

  const source = createSource({
    onQuote: (quote) => scheduler.push(quote),
    onOrderUpdate: (order) => {
      for (const cb of orderListeners) cb(order);
    },
    onStateChange: (state) => {
      connectionStore.setState({ state });
      if (state === 'open') subscriptions?.resubscribeAll();
    },
  });

  subscriptions = createSubscriptionManager(source);
  // NOTE: scheduler deliberately NOT started here — construction must stay
  // side-effect-free; the provider effect owns start/stop symmetrically.

  return {
    scheduler,
    value: {
      tickStore,
      subscriptions,
      connectionStore,
      orderUpdates: {
        subscribe(callback) {
          orderListeners.add(callback);
          return () => orderListeners.delete(callback);
        },
      },
      source,
    },
  };
}

/**
 * Wires the realtime pipeline exactly once (useState lazy init):
 * source → flush scheduler (coalesce) → tick store → useQuote subscribers.
 * Connection state lives in a tiny zustand store for cheap UI banners.
 */
export function RealtimeProvider({
  createSource,
  flushIntervalMs = 100,
  children,
}: RealtimeProviderProps) {
  const [pipeline] = useState(() => buildPipeline(createSource, flushIntervalMs));

  useEffect(() => {
    // Symmetric setup/teardown — survives StrictMode double-invoke and
    // remounts (review finding H2).
    pipeline.scheduler.start();
    pipeline.value.source.connect();
    return () => {
      pipeline.scheduler.stop();
      pipeline.value.source.disconnect();
    };
  }, [pipeline]);

  return <RealtimeContext.Provider value={pipeline.value}>{children}</RealtimeContext.Provider>;
}

export function useRealtime(): RealtimeContextValue {
  const ctx = useContext(RealtimeContext);
  if (!ctx) {
    throw new Error('useRealtime must be used inside <RealtimeProvider>');
  }
  return ctx;
}
