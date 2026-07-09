import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';

import { loginRequestSchema, refreshRequestSchema } from '../src/core/api/contracts/auth';
import { placeOrderRequestSchema, type Order } from '../src/core/api/contracts/order';

import { portfolioFixture, tokenFixture } from './fixtures';
import { buildUniverse } from './ws-server/symbol-universe';

/**
 * Dev REST sidecar — plain node http, same contracts as MSW. The app's dev
 * build points EXPO_PUBLIC_API_URL here.
 */

function readBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => {
      try {
        resolve(JSON.parse(data || '{}'));
      } catch {
        resolve(undefined);
      }
    });
  });
}

function json(res: ServerResponse, status: number, payload: unknown): void {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(payload));
}

let orderCounter = 1;

export function startMockRestServer(port = 8082) {
  const universe = buildUniverse();

  const server = createServer((req, res) => {
    void (async () => {
      const route = `${req.method} ${req.url?.split('?')[0]}`;

      switch (route) {
        case 'POST /auth/login': {
          const body = loginRequestSchema.safeParse(await readBody(req));
          if (!body.success) return json(res, 400, { message: 'invalid credentials payload' });
          return json(res, 200, {
            user: { id: 'u-1', name: body.data.username },
            tokens: tokenFixture('login'),
          });
        }
        case 'POST /auth/refresh': {
          const body = refreshRequestSchema.safeParse(await readBody(req));
          if (!body.success) return json(res, 400, { message: 'invalid refresh payload' });
          return json(res, 200, tokenFixture('refreshed'));
        }
        case 'GET /portfolio':
          return json(res, 200, portfolioFixture);
        case 'GET /symbols':
          return json(res, 200, universe);
        case 'POST /orders': {
          const body = placeOrderRequestSchema.safeParse(await readBody(req));
          if (!body.success) return json(res, 400, { message: 'invalid order payload' });
          const order: Order = {
            id: `ORD-REST-${orderCounter++}`,
            clientOrderId: body.data.clientOrderId,
            ticker: body.data.ticker,
            side: body.data.side,
            type: body.data.type,
            qty: body.data.qty,
            price: body.data.price,
            filledQty: 0,
            avgPrice: 0,
            status: 'pending',
            ts: Date.now(),
          };
          return json(res, 201, order);
        }
        default:
          return json(res, 404, { message: 'not found' });
      }
    })();
  });

  server.listen(port);
  return {
    port,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}
