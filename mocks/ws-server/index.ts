/**
 * Mock realtime market server — dev + client-load-test double for the
 * internal backend. Speaks exactly the ws-envelope contract.
 *
 * Usage: npm run mock:ws -- [--port 8083] [--speed 1|10|50] [--seed 42] [--chaos]
 */
import { WebSocketServer, WebSocket } from 'ws';

import { clientMessageSchema, type ServerMessage } from '../../src/core/api/contracts/ws-envelope';

import { buildUniverse } from './symbol-universe';
import { createTickGenerator } from './tick-generator';
import { createOrderSimulator } from './order-simulator';

interface ServerOptions {
  port?: number;
  speed?: number;
  seed?: number;
  chaos?: boolean;
}

const BASE_INTERVAL_MS = 500;

export function startMockWsServer({
  port = 8083,
  speed = 1,
  seed = 42,
  chaos = false,
}: ServerOptions = {}) {
  const wss = new WebSocketServer({ port });
  const symbols = buildUniverse();
  const generator = createTickGenerator({ symbols, seed, ticksPerBatch: Math.max(5, speed * 5) });

  let seq = 0;
  const subscriptions = new Map<WebSocket, Set<string>>();

  function send(ws: WebSocket, msg: ServerMessage) {
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
  }

  const orderSim = createOrderSimulator({
    seed: seed + 1,
    onUpdate: (order) => {
      const msg: ServerMessage = { type: 'orderUpdate', payload: order, seq: seq++ };
      for (const ws of subscriptions.keys()) send(ws, msg);
    },
  });

  wss.on('error', () => {});
  wss.on('connection', (ws) => {
    subscriptions.set(ws, new Set());

    ws.on('message', (raw) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(String(raw));
      } catch {
        return; // Malformed frames are dropped, mirroring a strict backend.
      }

      const msg = clientMessageSchema.safeParse(parsed);
      if (!msg.success) {
        // Invalid placeOrder with a recoverable clientOrderId still gets an
        // explicit rejection — silent drops hide bugs from the UI.
        const shape = parsed as { type?: unknown; payload?: { clientOrderId?: unknown } };
        if (shape?.type === 'placeOrder' && typeof shape.payload?.clientOrderId === 'string') {
          send(ws, {
            type: 'orderUpdate',
            payload: {
              id: 'ORD-INVALID',
              clientOrderId: shape.payload.clientOrderId,
              ticker: 'UNKNOWN',
              side: 'buy',
              type: 'LO',
              qty: 1,
              filledQty: 0,
              avgPrice: 0,
              status: 'rejected',
              reason: 'INVALID_ORDER_PAYLOAD',
              ts: Date.now(),
            },
            seq: seq++,
          });
        }
        return;
      }

      const subs = subscriptions.get(ws);
      if (!subs) return;

      switch (msg.data.type) {
        case 'subscribe':
          for (const t of msg.data.payload.tickers) {
            subs.add(t);
            const snap = generator.snapshot(t);
            if (snap) send(ws, { type: 'tick', payload: { ...snap, ts: Date.now() }, seq: seq++ });
          }
          break;
        case 'unsubscribe':
          for (const t of msg.data.payload.tickers) subs.delete(t);
          break;
        case 'ping':
          send(ws, { type: 'pong', ts: msg.data.ts });
          break;
        case 'placeOrder':
          orderSim.place(msg.data.payload);
          break;
      }
    });

    // Client-side resets (ECONNRESET during device tests) must not kill the
    // server process.
    ws.on('error', () => {});
    ws.on('close', () => subscriptions.delete(ws));
  });

  const tickTimer = setInterval(() => {
    const batch = generator.advance(Date.now());
    for (const quote of batch) {
      const msg: ServerMessage = { type: 'tick', payload: quote, seq: seq++ };
      for (const [ws, subs] of subscriptions) {
        if (subs.has(quote.ticker)) send(ws, msg);
      }
    }
  }, BASE_INTERVAL_MS / speed);

  const chaosTimer = chaos
    ? setInterval(
        () => {
          for (const ws of subscriptions.keys()) ws.terminate();
        },
        20_000 + Math.random() * 20_000,
      )
    : undefined;

  const address = wss.address();
  const actualPort = typeof address === 'object' && address ? address.port : port;

  return {
    port: actualPort,
    close() {
      clearInterval(tickTimer);
      if (chaosTimer) clearInterval(chaosTimer);
      return new Promise<void>((resolve) => wss.close(() => resolve()));
    },
  };
}

// CLI entry: `tsx mocks/ws-server/index.ts --speed 10 [--rest]`
if (require.main === module) {
  const args = process.argv.slice(2);
  const readFlag = (name: string) => {
    const i = args.indexOf(`--${name}`);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const server = startMockWsServer({
    port: Number(readFlag('port') ?? 8083),
    speed: Number(readFlag('speed') ?? 1),
    seed: Number(readFlag('seed') ?? 42),
    chaos: args.includes('--chaos'),
  });
  console.log(`mock ws server listening on ws://localhost:${server.port}`);

  if (args.includes('--rest')) {
    // Lazy import keeps the ws server usable standalone.
    void import('../rest-server').then(({ startMockRestServer }) => {
      const rest = startMockRestServer(Number(readFlag('rest-port') ?? 8082));
      console.log(`mock rest server listening on http://localhost:${rest.port}`);
    });
  }
}
