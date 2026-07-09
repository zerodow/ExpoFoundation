import { loginRequestSchema, loginResponseSchema } from '../contracts/auth';
import { quoteSchema, symbolSchema } from '../contracts/market';
import { placeOrderRequestSchema, orderSchema } from '../contracts/order';
import { portfolioSchema } from '../contracts/portfolio';
import { clientMessageSchema, serverMessageSchema } from '../contracts/ws-envelope';

const validQuote = {
  ticker: 'FPT',
  last: 91_500,
  change: 300,
  changePct: 0.33,
  lastVol: 500,
  totalVol: 1_250_000,
  bid: [{ price: 91_400, qty: 1000 }],
  ask: [{ price: 91_600, qty: 800 }],
  ts: 1_700_000_000_000,
};

describe('market contracts', () => {
  it('accepts a valid symbol', () => {
    expect(
      symbolSchema.safeParse({
        ticker: 'FPT',
        exchange: 'HOSE',
        refPrice: 91_200,
        ceiling: 97_500,
        floor: 84_900,
        tickSize: 100,
      }).success,
    ).toBe(true);
  });

  it('accepts a valid quote and rejects depth deeper than 3 levels', () => {
    expect(quoteSchema.safeParse(validQuote).success).toBe(true);
    const deep = { ...validQuote, bid: Array(4).fill({ price: 91_000, qty: 100 }) };
    expect(quoteSchema.safeParse(deep).success).toBe(false);
  });
});

describe('order contracts', () => {
  const base = {
    clientOrderId: 'client-1234',
    ticker: 'FPT',
    side: 'buy',
    type: 'LO',
    qty: 100,
    price: 91_500,
  };

  it('accepts a valid LO order', () => {
    expect(placeOrderRequestSchema.safeParse(base).success).toBe(true);
  });

  it('rejects LO without price but accepts MP without price', () => {
    expect(placeOrderRequestSchema.safeParse({ ...base, price: undefined }).success).toBe(false);
    expect(
      placeOrderRequestSchema.safeParse({ ...base, type: 'MP', price: undefined }).success,
    ).toBe(true);
  });

  it('rejects unknown status on order state', () => {
    const order = {
      id: 'ORD-1',
      ...base,
      filledQty: 0,
      avgPrice: 0,
      status: 'teleported',
      ts: Date.now(),
    };
    expect(orderSchema.safeParse(order).success).toBe(false);
  });
});

describe('auth + portfolio contracts', () => {
  it('round-trips a login flow', () => {
    expect(loginRequestSchema.safeParse({ username: 'demo', password: 'secret1' }).success).toBe(
      true,
    );
    expect(
      loginResponseSchema.safeParse({
        user: { id: 'u-1', name: 'demo' },
        tokens: {
          accessToken: 'mock-access-token-x',
          refreshToken: 'mock-refresh-token-x',
          expiresInSec: 900,
        },
      }).success,
    ).toBe(true);
  });

  it('rejects negative cash', () => {
    expect(portfolioSchema.safeParse({ cash: -1, positions: [] }).success).toBe(false);
  });
});

describe('ws envelope', () => {
  it('parses client subscribe and server tick', () => {
    expect(
      clientMessageSchema.safeParse({ type: 'subscribe', payload: { tickers: ['FPT'] } }).success,
    ).toBe(true);
    expect(
      serverMessageSchema.safeParse({ type: 'tick', payload: validQuote, seq: 1 }).success,
    ).toBe(true);
  });

  it('rejects unknown message types', () => {
    expect(clientMessageSchema.safeParse({ type: 'hack', payload: {} }).success).toBe(false);
  });

  it('parses placeOrder envelope and rejects invalid payloads inside it', () => {
    const order = {
      clientOrderId: 'client-1234',
      ticker: 'FPT',
      side: 'buy',
      type: 'LO',
      qty: 100,
      price: 91_500,
    };
    expect(clientMessageSchema.safeParse({ type: 'placeOrder', payload: order }).success).toBe(
      true,
    );
    expect(
      clientMessageSchema.safeParse({ type: 'placeOrder', payload: { ...order, qty: -1 } })
        .success,
    ).toBe(false);
  });
});
