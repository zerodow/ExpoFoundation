/**
 * @jest-environment node
 *
 * Integration smoke — boots the real server on an ephemeral port and talks
 * the actual protocol over a real socket.
 */
import WebSocket from 'ws';

import { serverMessageSchema, type ServerMessage } from '../../../src/core/api/contracts/ws-envelope';
import { startMockWsServer } from '../index';

function nextMessage(ws: WebSocket, timeoutMs = 3000): Promise<ServerMessage> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timed out waiting for message')), timeoutMs);
    ws.once('message', (raw) => {
      clearTimeout(timer);
      resolve(serverMessageSchema.parse(JSON.parse(String(raw))));
    });
  });
}

describe('mock ws server smoke', () => {
  let server: ReturnType<typeof startMockWsServer>;
  let ws: WebSocket;

  beforeAll(async () => {
    server = startMockWsServer({ port: 0, speed: 10, seed: 42 });
    ws = new WebSocket(`ws://localhost:${server.port}`);
    await new Promise<void>((resolve, reject) => {
      ws.once('open', () => resolve());
      ws.once('error', reject);
    });
  });

  afterAll(async () => {
    ws.close();
    await server.close();
  });

  it('answers ping with pong echoing ts', async () => {
    const pongPromise = nextMessage(ws);
    ws.send(JSON.stringify({ type: 'ping', ts: 12345 }));
    const pong = await pongPromise;
    expect(pong).toEqual({ type: 'pong', ts: 12345 });
  });

  it('sends snapshot then live ticks for subscribed symbols', async () => {
    const snapshotPromise = nextMessage(ws);
    ws.send(JSON.stringify({ type: 'subscribe', payload: { tickers: ['FPT'] } }));

    const snapshot = await snapshotPromise;
    expect(snapshot.type).toBe('tick');
    if (snapshot.type === 'tick') expect(snapshot.payload.ticker).toBe('FPT');

    // At speed 10 a live FPT tick must arrive within the timeout window.
    let live: ServerMessage;
    do {
      live = await nextMessage(ws, 5000);
    } while (live.type !== 'tick' || live.payload.ticker !== 'FPT');
    expect(live.payload.last).toBeGreaterThan(0);
  }, 15_000);

  it('streams order lifecycle updates for placed orders', async () => {
    const statuses: string[] = [];
    ws.send(
      JSON.stringify({
        type: 'placeOrder',
        payload: {
          clientOrderId: 'client-9999',
          ticker: 'FPT',
          side: 'buy',
          type: 'LO',
          qty: 100,
          price: 91_500,
        },
      }),
    );

    const deadline = Date.now() + 8000;
    while (Date.now() < deadline) {
      const msg = await nextMessage(ws, 8000);
      if (msg.type === 'orderUpdate' && msg.payload.clientOrderId === 'client-9999') {
        statuses.push(msg.payload.status);
        if (msg.payload.status === 'filled' || msg.payload.status === 'rejected') break;
      }
    }

    expect(statuses[0]).toBe('pending');
    expect(['filled', 'rejected']).toContain(statuses.at(-1));
  }, 20_000);
});
