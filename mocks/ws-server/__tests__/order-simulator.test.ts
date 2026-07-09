/** @jest-environment node */
import type { Order } from '../../../src/core/api/contracts/order';
import { createOrderSimulator } from '../order-simulator';

function collectRuns(seed: number) {
  // Deterministic scheduler: run callbacks synchronously in order.
  const queue: (() => void)[] = [];
  const updates: Order[] = [];
  const sim = createOrderSimulator({
    seed,
    onUpdate: (o) => updates.push(o),
    schedule: (fn) => queue.push(fn),
    now: () => 1_700_000_000_000,
  });
  sim.place({ clientOrderId: 'client-0001', ticker: 'FPT', side: 'buy', type: 'LO', qty: 100, price: 91_500 });
  while (queue.length) queue.shift()?.();
  return updates;
}

describe('order simulator', () => {
  it('always starts with a pending update', () => {
    for (let seed = 0; seed < 20; seed++) {
      const updates = collectRuns(seed);
      expect(updates[0]?.status).toBe('pending');
    }
  });

  it('always terminates in filled or rejected', () => {
    for (let seed = 0; seed < 20; seed++) {
      const updates = collectRuns(seed);
      const final = updates[updates.length - 1];
      expect(['filled', 'rejected']).toContain(final?.status);
    }
  });

  it('fills the full quantity when filled', () => {
    for (let seed = 0; seed < 20; seed++) {
      const final = collectRuns(seed).at(-1);
      if (final?.status === 'filled') {
        expect(final.filledQty).toBe(100);
        expect(final.avgPrice).toBe(91_500);
      }
    }
  });

  it('partial fills report half quantity before completing', () => {
    let sawPartial = false;
    for (let seed = 0; seed < 50; seed++) {
      const updates = collectRuns(seed);
      const partial = updates.find((u) => u.status === 'partial');
      if (partial) {
        sawPartial = true;
        expect(partial.filledQty).toBe(50);
        expect(updates.at(-1)?.status).toBe('filled');
      }
    }
    expect(sawPartial).toBe(true);
  });

  it('is deterministic per seed', () => {
    expect(collectRuns(5)).toEqual(collectRuns(5));
  });
});
