import { HttpResponse, http } from 'msw';

import {
  loginRequestSchema,
  refreshRequestSchema,
  type LoginResponse,
} from '../../src/core/api/contracts/auth';
import { placeOrderRequestSchema, type Order } from '../../src/core/api/contracts/order';

import { portfolioFixture, tokenFixture as tokens } from '../fixtures';
import { buildUniverse } from '../ws-server/symbol-universe';

const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8082';

let orderCounter = 1;

export const handlers = [
  http.post(`${BASE}/auth/login`, async ({ request }) => {
    const body = loginRequestSchema.safeParse(await request.json());
    if (!body.success) {
      return HttpResponse.json({ message: 'invalid credentials payload' }, { status: 400 });
    }
    const response: LoginResponse = {
      user: { id: 'u-1', name: body.data.username },
      tokens: tokens('login'),
    };
    return HttpResponse.json(response);
  }),

  http.post(`${BASE}/auth/refresh`, async ({ request }) => {
    const body = refreshRequestSchema.safeParse(await request.json());
    if (!body.success) {
      return HttpResponse.json({ message: 'invalid refresh payload' }, { status: 400 });
    }
    return HttpResponse.json(tokens('refreshed'));
  }),

  http.get(`${BASE}/portfolio`, () => HttpResponse.json(portfolioFixture)),

  http.get(`${BASE}/symbols`, () => HttpResponse.json(buildUniverse())),

  http.post(`${BASE}/orders`, async ({ request }) => {
    const body = placeOrderRequestSchema.safeParse(await request.json());
    if (!body.success) {
      return HttpResponse.json({ message: 'invalid order payload' }, { status: 400 });
    }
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
    return HttpResponse.json(order, { status: 201 });
  }),
];
