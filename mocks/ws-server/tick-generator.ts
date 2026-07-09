import type { Quote, Symbol } from '../../src/core/api/contracts/market';

import { createRng, type Rng } from './rng';

export interface TickGeneratorOptions {
  symbols: Symbol[];
  seed: number;
  /** How many symbols move per advance() call. */
  ticksPerBatch?: number;
}

/**
 * Pure, deterministic random-walk market. `advance(now)` returns the next
 * batch of full quotes — the server owns timers, this owns math, so tests
 * never need to sleep.
 */
export function createTickGenerator({ symbols, seed, ticksPerBatch = 10 }: TickGeneratorOptions) {
  const rng: Rng = createRng(seed);
  const state = new Map<string, Quote>();

  for (const s of symbols) {
    state.set(s.ticker, {
      ticker: s.ticker,
      last: s.refPrice,
      change: 0,
      changePct: 0,
      lastVol: 0,
      totalVol: 0,
      bid: [],
      ask: [],
      ts: 0,
    });
  }

  const defs = new Map(symbols.map((s) => [s.ticker, s]));
  const tickers = symbols.map((s) => s.ticker);

  function moveOne(ticker: string, now: number): Quote {
    const def = defs.get(ticker);
    const prev = state.get(ticker);
    if (!def || !prev) throw new Error(`unknown ticker ${ticker}`);

    // Random walk: -2..+2 tick steps, clamped to the daily band.
    const steps = Math.floor(rng() * 5) - 2;
    const rawNext = prev.last + steps * def.tickSize;
    const last = Math.min(def.ceiling, Math.max(def.floor, rawNext));
    const lastVol = 100 * (1 + Math.floor(rng() * 50));

    const mkDepth = (side: 1 | -1) =>
      [1, 2, 3].map((level) => ({
        price: Math.max(def.tickSize, last - side * level * def.tickSize),
        qty: 100 * (1 + Math.floor(rng() * 100)),
      }));

    const quote: Quote = {
      ticker,
      last,
      change: last - def.refPrice,
      changePct: Number((((last - def.refPrice) / def.refPrice) * 100).toFixed(2)),
      lastVol,
      totalVol: prev.totalVol + lastVol,
      bid: mkDepth(1),
      ask: mkDepth(-1),
      ts: now,
    };
    state.set(ticker, quote);
    return quote;
  }

  return {
    /** Produce the next deterministic batch of quotes. */
    advance(now: number): Quote[] {
      const batch: Quote[] = [];
      for (let i = 0; i < ticksPerBatch; i++) {
        const ticker = tickers[Math.floor(rng() * tickers.length)];
        if (ticker) batch.push(moveOne(ticker, now));
      }
      return batch;
    },
    /** Current full snapshot (e.g. served on subscribe). */
    snapshot(ticker: string): Quote | undefined {
      return state.get(ticker);
    },
  };
}

export type TickGenerator = ReturnType<typeof createTickGenerator>;
