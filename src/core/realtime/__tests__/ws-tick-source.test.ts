import type { Quote } from '@/core/api/contracts/market';

import type { ConnectionState } from '../tick-source';
import { createWsTickSource, type WebSocketLike } from '../ws-tick-source';

/** Hand-rolled controllable fake — no dependency, fully deterministic. */
class FakeWebSocket implements WebSocketLike {
  static instances: FakeWebSocket[] = [];
  readyState = 0; // CONNECTING
  sent: string[] = [];
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;

  constructor(public url: string) {
    FakeWebSocket.instances.push(this);
  }

  send(data: string): void {
    this.sent.push(data);
  }

  close(): void {
    this.readyState = 3; // CLOSED
    this.onclose?.();
  }

  // --- test controls ---
  serverOpen(): void {
    this.readyState = 1; // OPEN
    this.onopen?.();
  }

  serverMessage(msg: unknown): void {
    this.onmessage?.({ data: JSON.stringify(msg) });
  }

  serverRawMessage(data: string): void {
    this.onmessage?.({ data });
  }

  serverDrop(): void {
    this.readyState = 3;
    this.onclose?.();
  }
}

const tickMsg = (ticker: string, last: number) => ({
  type: 'tick',
  payload: {
    ticker,
    last,
    change: 0,
    changePct: 0,
    lastVol: 100,
    totalVol: 100,
    bid: [],
    ask: [],
    ts: 1,
  },
  seq: 1,
});

function setup(overrides: { maxMissedPongs?: number } = {}) {
  FakeWebSocket.instances = [];
  const quotes: Quote[] = [];
  const states: ConnectionState[] = [];
  const source = createWsTickSource({
    url: 'ws://test',
    events: {
      onQuote: (q) => quotes.push(q),
      onOrderUpdate: jest.fn(),
      onStateChange: (s) => states.push(s),
    },
    pingIntervalMs: 15_000,
    maxMissedPongs: overrides.maxMissedPongs ?? 2,
    backoff: { random: () => 0.5 }, // deterministic delays
    createWebSocket: (url) => new FakeWebSocket(url),
  });
  return { source, quotes, states, sockets: () => FakeWebSocket.instances };
}

describe('ws tick source', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('walks idle → connecting → open', () => {
    const { source, states, sockets } = setup();
    source.connect();
    expect(states).toEqual(['connecting']);
    sockets()[0]?.serverOpen();
    expect(states).toEqual(['connecting', 'open']);
  });

  it('dispatches valid ticks and ignores malformed frames', () => {
    const { source, quotes, sockets } = setup();
    source.connect();
    const ws = sockets()[0];
    ws?.serverOpen();

    ws?.serverMessage(tickMsg('FPT', 91_000));
    ws?.serverRawMessage('{not json');
    ws?.serverMessage({ type: 'unknown', payload: {} });

    expect(quotes).toHaveLength(1);
    expect(quotes[0]?.ticker).toBe('FPT');
  });

  it('queues subscribe frames while connecting and flushes on open', () => {
    const { source, sockets } = setup();
    source.connect();
    source.subscribe(['FPT', 'HPG']);
    const ws = sockets()[0];
    expect(ws?.sent).toHaveLength(0);

    ws?.serverOpen();

    expect(ws?.sent.some((f) => f.includes('"subscribe"') && f.includes('FPT'))).toBe(true);
  });

  it('sends pings on the interval and resets on pong', () => {
    const { source, sockets } = setup();
    source.connect();
    const ws = sockets()[0];
    ws?.serverOpen();

    jest.advanceTimersByTime(15_000);
    expect(ws?.sent.filter((f) => f.includes('"ping"'))).toHaveLength(1);

    ws?.serverMessage({ type: 'pong', ts: 1 });
    jest.advanceTimersByTime(15_000);
    expect(ws?.sent.filter((f) => f.includes('"ping"'))).toHaveLength(2);
  });

  it('degrades and reconnects after missed pongs', () => {
    const { source, states, sockets } = setup({ maxMissedPongs: 2 });
    source.connect();
    sockets()[0]?.serverOpen();

    // 3 ping intervals with no pong → missed count exceeds 2 → degraded.
    jest.advanceTimersByTime(45_000);

    expect(states).toContain('degraded');
    // Reconnect scheduled: advance past backoff → a second socket exists.
    jest.advanceTimersByTime(1_000);
    expect(sockets().length).toBe(2);
  });

  it('reconnects with growing backoff after unexpected close', () => {
    const { source, sockets } = setup();
    source.connect();
    sockets()[0]?.serverOpen();

    sockets()[0]?.serverDrop();
    expect(sockets().length).toBe(1);
    jest.advanceTimersByTime(500); // base backoff attempt 0
    expect(sockets().length).toBe(2);

    sockets()[1]?.serverDrop();
    jest.advanceTimersByTime(499);
    expect(sockets().length).toBe(2); // attempt 1 → 1000ms, not yet
    jest.advanceTimersByTime(501);
    expect(sockets().length).toBe(3);
  });

  it('resets backoff attempts after a successful open', () => {
    const { source, sockets } = setup();
    source.connect();
    sockets()[0]?.serverOpen();
    sockets()[0]?.serverDrop();
    jest.advanceTimersByTime(500);
    sockets()[1]?.serverOpen(); // success resets attempt counter

    sockets()[1]?.serverDrop();
    jest.advanceTimersByTime(500); // attempt 0 delay again
    expect(sockets().length).toBe(3);
  });

  it('does not reconnect after intentional disconnect', () => {
    const { source, states, sockets } = setup();
    source.connect();
    sockets()[0]?.serverOpen();

    source.disconnect();
    jest.advanceTimersByTime(60_000);

    expect(states.at(-1)).toBe('closed');
    expect(sockets().length).toBe(1);
  });

  it('ignores connect while already open', () => {
    const { source, sockets } = setup();
    source.connect();
    sockets()[0]?.serverOpen();
    source.connect();
    expect(sockets().length).toBe(1);
  });

  it('disconnect during backoff leaves a reconnectable closed state', () => {
    const { source, states, sockets } = setup();
    source.connect();
    sockets()[0]?.serverOpen();
    sockets()[0]?.serverDrop(); // reconnect scheduled

    source.disconnect(); // during the backoff window
    expect(states.at(-1)).toBe('closed');
    jest.advanceTimersByTime(60_000);
    expect(sockets().length).toBe(1); // no zombie reconnect

    source.connect(); // must work again — not bricked
    expect(sockets().length).toBe(2);
  });

  it('a late close from a superseded socket cannot kill the new session', () => {
    const { source, states, sockets } = setup();
    source.connect();
    const first = sockets()[0];
    first?.serverOpen();

    source.disconnect();
    source.connect();
    const second = sockets()[1];
    second?.serverOpen();

    // Old socket fires a late close — must be ignored entirely.
    first?.serverDrop();

    expect(states.at(-1)).toBe('open');
    // Window long enough to catch an erroneous backoff reconnect (max ~2s at
    // attempt 0-1) but short of the heartbeat cycle (15s).
    jest.advanceTimersByTime(5_000);
    expect(sockets().length).toBe(2); // no duplicate reconnect socket
  });

  it('send() writes only on an open link and never queues', () => {
    const { source, sockets } = setup();
    expect(source.send({ type: 'placeOrder' })).toBe(false); // not connected

    source.connect();
    expect(source.send({ type: 'placeOrder' })).toBe(false); // connecting — refuse, don't queue

    sockets()[0]?.serverOpen();
    expect(source.send({ type: 'placeOrder' })).toBe(true);
    expect(sockets()[0]?.sent.some((f) => f.includes('placeOrder'))).toBe(true);
  });
});
