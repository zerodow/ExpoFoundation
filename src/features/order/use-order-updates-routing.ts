import { useEffect } from 'react';

import { useRealtime } from '@/core/realtime';

import { useOrdersStore } from './orders-store';

/**
 * Routes realtime orderUpdate frames into the orders store for the app's
 * whole lifetime — mounted once in the root layout, NOT tied to any screen,
 * so fills arriving while the orders tab is unmounted are never dropped
 * (review finding M3).
 */
export function useOrderUpdatesRouting() {
  const { orderUpdates } = useRealtime();
  const upsert = useOrdersStore((s) => s.upsert);

  useEffect(() => orderUpdates.subscribe(upsert), [orderUpdates, upsert]);
}
