import { create } from 'zustand';

import type { Order } from '@/core/api/contracts/order';

interface OrdersState {
  /** Keyed by clientOrderId — every WS update replaces the entry. */
  orders: Record<string, Order>;
  upsert: (order: Order) => void;
  clear: () => void;
}

export const useOrdersStore = create<OrdersState>((set) => ({
  orders: {},
  upsert: (order) =>
    set((state) => ({ orders: { ...state.orders, [order.clientOrderId]: order } })),
  clear: () => set({ orders: {} }),
}));

/**
 * Newest first. Takes the raw record — call inside useMemo; a zustand
 * selector returning a fresh array would loop useSyncExternalStore.
 */
export function sortOrdersNewestFirst(orders: Record<string, Order>): Order[] {
  return Object.values(orders).sort((a, b) => b.ts - a.ts);
}
