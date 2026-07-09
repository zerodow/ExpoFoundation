import type { Symbol } from '@/core/api/contracts/market';

import { createOrderFormSchema } from '../order-form';

const fpt: Symbol = {
  ticker: 'FPT',
  exchange: 'HOSE',
  refPrice: 91_200,
  ceiling: 97_500,
  floor: 84_900,
  tickSize: 100,
};

const schema = createOrderFormSchema(fpt);
const base = { side: 'buy', type: 'LO', qty: 100, price: 91_500 } as const;

describe('order form schema', () => {
  it('accepts a valid LO order', () => {
    expect(schema.safeParse(base).success).toBe(true);
  });

  it('accepts MP without price', () => {
    expect(schema.safeParse({ side: 'sell', type: 'MP', qty: 200 }).success).toBe(true);
  });

  it('rejects zero, negative and fractional quantities', () => {
    expect(schema.safeParse({ ...base, qty: 0 }).success).toBe(false);
    expect(schema.safeParse({ ...base, qty: -100 }).success).toBe(false);
    expect(schema.safeParse({ ...base, qty: 10.5 }).success).toBe(false);
  });

  it('rejects LO without price', () => {
    expect(schema.safeParse({ side: 'buy', type: 'LO', qty: 100 }).success).toBe(false);
  });

  it('rejects prices outside the daily band', () => {
    expect(schema.safeParse({ ...base, price: 98_000 }).success).toBe(false);
    expect(schema.safeParse({ ...base, price: 84_000 }).success).toBe(false);
  });

  it('accepts prices exactly at the band edges', () => {
    expect(schema.safeParse({ ...base, price: fpt.ceiling }).success).toBe(true);
    expect(schema.safeParse({ ...base, price: fpt.floor }).success).toBe(true);
  });

  it('rejects off-tick prices', () => {
    expect(schema.safeParse({ ...base, price: 91_550 }).success).toBe(false);
    expect(schema.safeParse({ ...base, price: 91_501 }).success).toBe(false);
  });
});
