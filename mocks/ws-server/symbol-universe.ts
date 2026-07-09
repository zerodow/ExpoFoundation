import type { Symbol } from '../../src/core/api/contracts/market';

/**
 * Deterministic ~100-symbol HOSE-style universe. Hardcoded liquid tickers
 * first, generated fillers after — same list on every run so replay tests
 * stay reproducible.
 */

const LIQUID_TICKERS = [
  'VIC', 'VHM', 'VNM', 'FPT', 'HPG', 'VCB', 'BID', 'CTG', 'TCB', 'MBB',
  'VPB', 'ACB', 'STB', 'HDB', 'SSI', 'VND', 'VCI', 'HCM', 'MSN', 'MWG',
  'PNJ', 'GAS', 'PLX', 'POW', 'REE', 'GMD', 'VJC', 'HVN', 'DGC', 'DPM',
] as const;

/** HOSE tick-size bands (VND): <10k → 10; 10k–49.95k → 50; ≥50k → 100. */
export function tickSizeFor(price: number): number {
  if (price < 10_000) return 10;
  if (price < 50_000) return 50;
  return 100;
}

function roundToTick(price: number, tick: number): number {
  return Math.round(price / tick) * tick;
}

function buildSymbol(ticker: string, refPrice: number): Symbol {
  const tickSize = tickSizeFor(refPrice);
  return {
    ticker,
    exchange: 'HOSE',
    refPrice: roundToTick(refPrice, tickSize),
    // HOSE daily band: ±7% rounded to tick.
    ceiling: roundToTick(refPrice * 1.07, tickSize),
    floor: roundToTick(refPrice * 0.93, tickSize),
    tickSize,
  };
}

function generatedTicker(index: number): string {
  // AAA, AAB, ... deterministic three-letter fillers, skipping real ones.
  const a = 65 + Math.floor(index / 676) % 26;
  const b = 65 + Math.floor(index / 26) % 26;
  const c = 65 + (index % 26);
  return String.fromCharCode(a, b, c);
}

export function buildUniverse(size = 100): Symbol[] {
  const symbols: Symbol[] = [];
  const seen = new Set<string>();

  LIQUID_TICKERS.forEach((ticker, i) => {
    // Spread reference prices deterministically across 8k–120k VND.
    const refPrice = 8_000 + ((i * 7_919) % 112_000);
    symbols.push(buildSymbol(ticker, refPrice));
    seen.add(ticker);
  });

  let i = 0;
  while (symbols.length < size) {
    const ticker = generatedTicker(i++);
    if (seen.has(ticker)) continue;
    const refPrice = 5_000 + ((i * 3_571) % 95_000);
    symbols.push(buildSymbol(ticker, refPrice));
    seen.add(ticker);
  }

  return symbols;
}
