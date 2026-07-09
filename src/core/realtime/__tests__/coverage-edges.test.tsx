/** Edge paths not covered by the behavior suites. */
import { renderHook } from '@testing-library/react-native';

import type { Order } from '@/core/api/contracts/order';

import * as realtimeBarrel from '../index';
import { createMemoryTickSource } from '../memory-tick-source';
import { useRealtime } from '../realtime-provider';
import { createSubscriptionManager } from '../subscription-manager';
import type { ConnectionState } from '../tick-source';
import { createWsTickSource, type WebSocketLike } from '../ws-tick-source';

const order: Order = {
  id: 'ORD-1',
  clientOrderId: 'client-0001',
  ticker: 'FPT',
  side: 'buy',
  type: 'LO',
  qty: 100,
  price: 91_000,
  filledQty: 0,
  avgPrice: 0,
  status: 'pending',
  ts: 1,
};

describe('barrel exports', () => {
  it('exposes the public surface', () => {
    expect(realtimeBarrel.createTickStore).toBeInstanceOf(Function);
    expect(realtimeBarrel.createWsTickSource).toBeInstanceOf(Function);
    expect(realtimeBarrel.RealtimeProvider).toBeDefined();
  });
});

describe('memory tick source controls', () => {
  it('records sends and forwards emissions', () => {
    const onOrderUpdate = jest.fn();
    const states: ConnectionState[] = [];
    const memory = createMemoryTickSource({
      onQuote: jest.fn(),
      onOrderUpdate,
      onStateChange: (s) => states.push(s),
    });

    memory.source.connect();
    memory.source.subscribe(['FPT']);
    memory.source.unsubscribe(['FPT']);
    memory.source.send({ hello: true });
    memory.emitOrderUpdate(order);
    memory.source.disconnect();

    expect(states).toEqual(['open', 'closed']);
    expect(memory.subscribeCalls).toEqual([['FPT']]);
    expect(memory.unsubscribeCalls).toEqual([['FPT']]);
    expect(memory.sentPayloads).toEqual([{ hello: true }]);
    expect(onOrderUpdate).toHaveBeenCalledWith(order);
  });
});

describe('ws tick source edges', () => {
  class InertSocket implements WebSocketLike {
    readyState = 0;
    sent: string[] = [];
    onopen: (() => void) | null = null;
    onclose: (() => void) | null = null;
    onerror: (() => void) | null = null;
    onmessage: ((event: { data: unknown }) => void) | null = null;
    send(data: string): void {
      this.sent.push(data);
    }
    close(): void {
      this.readyState = 3;
      this.onclose?.();
    }
  }

  it('reports closed on disconnect before any connect', () => {
    const states: ConnectionState[] = [];
    const source = createWsTickSource({
      url: 'ws://test',
      events: { onQuote: jest.fn(), onOrderUpdate: jest.fn(), onStateChange: (s) => states.push(s) },
      createWebSocket: () => new InertSocket(),
    });

    source.disconnect();

    expect(states).toEqual(['closed']);
  });

  it('drops frames sent while fully closed and ignores empty batches', () => {
    const sockets: InertSocket[] = [];
    const source = createWsTickSource({
      url: 'ws://test',
      events: { onQuote: jest.fn(), onOrderUpdate: jest.fn(), onStateChange: jest.fn() },
      createWebSocket: () => {
        const s = new InertSocket();
        sockets.push(s);
        return s;
      },
    });

    source.subscribe([]); // no-op guard
    source.unsubscribe([]); // no-op guard
    expect(sockets).toHaveLength(0);

    source.connect();
    sockets[0]!.readyState = 1;
    sockets[0]!.onopen?.();
    source.unsubscribe(['FPT']);
    expect(sockets[0]!.sent.some((f) => f.includes('unsubscribe'))).toBe(true);

    source.send({ raw: true });
    expect(sockets[0]!.sent.some((f) => f.includes('"raw"'))).toBe(true);
  });
});

describe('provider guards', () => {
  it('useRealtime throws outside the provider', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(renderHook(() => useRealtime())).rejects.toThrow(
      'useRealtime must be used inside',
    );
    spy.mockRestore();
  });
});

describe('subscription manager inspection', () => {
  it('lists active tickers', () => {
    const manager = createSubscriptionManager({ subscribe: jest.fn(), unsubscribe: jest.fn() });
    manager.subscribe(['FPT', 'HPG']);
    expect(manager.activeTickers().sort()).toEqual(['FPT', 'HPG']);
  });
});

describe('scheduler + backoff remaining branches', () => {
  it('start is idempotent and stop without start is safe', () => {
    jest.useFakeTimers();
    const onFlush = jest.fn();
    const scheduler = realtimeBarrel.createFlushScheduler({ intervalMs: 50, onFlush });
    scheduler.stop(); // no timer yet — must not throw
    scheduler.start();
    scheduler.start(); // second start must not double timers
    scheduler.push({
      ticker: 'FPT',
      last: 1_000,
      change: 0,
      changePct: 0,
      lastVol: 1,
      totalVol: 1,
      bid: [],
      ask: [],
      ts: 1,
    });
    jest.advanceTimersByTime(50);
    expect(onFlush).toHaveBeenCalledTimes(1);
    scheduler.stop();
    jest.useRealTimers();
  });

  it('clamps negative attempts to the base delay', () => {
    expect(realtimeBarrel.computeBackoffDelay(-3, { random: () => 0.5 })).toBe(500);
  });

  it('uses default flush interval when omitted', () => {
    jest.useFakeTimers();
    const onFlush = jest.fn();
    const scheduler = realtimeBarrel.createFlushScheduler({ onFlush });
    scheduler.start();
    scheduler.push({
      ticker: 'HPG',
      last: 2_000,
      change: 0,
      changePct: 0,
      lastVol: 1,
      totalVol: 1,
      bid: [],
      ask: [],
      ts: 1,
    });
    jest.advanceTimersByTime(100); // default interval
    expect(onFlush).toHaveBeenCalledTimes(1);
    scheduler.stop();
    jest.useRealTimers();
  });
});
