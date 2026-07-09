import type { Order, PlaceOrderRequest } from '../../src/core/api/contracts/order';

import { createRng, type Rng } from './rng';

export interface OrderSimulatorOptions {
  seed: number;
  /** Emits every lifecycle transition. */
  onUpdate: (order: Order) => void;
  /** Injectable for tests; defaults to setTimeout. */
  schedule?: (fn: () => void, ms: number) => void;
  now?: () => number;
}

/**
 * Simulates the exchange side of an order: pending → (rejected 5% | partial
 * 20% → filled | filled). Latency 200–2000 ms, deterministic per seed.
 */
export function createOrderSimulator({
  seed,
  onUpdate,
  schedule = (fn, ms) => setTimeout(fn, ms),
  now = () => Date.now(),
}: OrderSimulatorOptions) {
  const rng: Rng = createRng(seed);
  let nextId = 1;

  function place(req: PlaceOrderRequest): Order {
    const id = `ORD-${nextId++}`;
    const price = req.price ?? 0;

    const pending: Order = {
      id,
      clientOrderId: req.clientOrderId,
      ticker: req.ticker,
      side: req.side,
      type: req.type,
      qty: req.qty,
      price: req.price,
      filledQty: 0,
      avgPrice: 0,
      status: 'pending',
      ts: now(),
    };
    onUpdate(pending);

    const latency = 200 + Math.floor(rng() * 1800);
    const roll = rng();

    schedule(() => {
      if (roll < 0.05) {
        onUpdate({ ...pending, status: 'rejected', reason: 'SIMULATED_REJECT', ts: now() });
        return;
      }
      if (roll < 0.25) {
        const half = Math.max(1, Math.floor(pending.qty / 2));
        onUpdate({ ...pending, status: 'partial', filledQty: half, avgPrice: price, ts: now() });
        schedule(() => {
          onUpdate({
            ...pending,
            status: 'filled',
            filledQty: pending.qty,
            avgPrice: price,
            ts: now(),
          });
        }, latency);
        return;
      }
      onUpdate({
        ...pending,
        status: 'filled',
        filledQty: pending.qty,
        avgPrice: price,
        ts: now(),
      });
    }, latency);

    return pending;
  }

  return { place };
}

export type OrderSimulator = ReturnType<typeof createOrderSimulator>;
