import { marketColors } from '@/core/theme/tokens';

import { LARGE_LIST } from './config';
import { mulberry32, pick } from './prng';

/** A synthetic instrument — richer than a board row so each item is costly to render. */
export interface Instrument {
  id: string;
  symbol: string;
  name: string;
  exchange: string;
  sector: string;
  last: number;
  changePct: number;
  volume: number;
  /** Market cap in billions VND. */
  marketCapB: number;
  dayLow: number;
  dayHigh: number;
  /** Normalised 0..1 sparkline samples. */
  spark: number[];
  avatarColor: string;
}

const EXCHANGES = ['HOSE', 'HNX', 'UPCOM'] as const;
const SECTORS = [
  'Ngân hàng',
  'Bất động sản',
  'Chứng khoán',
  'Thép',
  'Bán lẻ',
  'Dầu khí',
  'Công nghệ',
  'Điện',
  'Thực phẩm',
  'Logistics',
] as const;
const AVATAR_COLORS = [
  marketColors.up,
  marketColors.down,
  marketColors.reference,
  marketColors.ceiling,
  marketColors.floor,
] as const;

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Encode an index into a unique 3-letter code (base-26 → 17,576 unique symbols). */
function symbolForIndex(index: number): string {
  const a = Math.floor(index / (26 * 26)) % 26;
  const b = Math.floor(index / 26) % 26;
  const c = index % 26;
  return `${LETTERS[a] ?? 'A'}${LETTERS[b] ?? 'A'}${LETTERS[c] ?? 'A'}`;
}

/** A gentle random walk normalised into 0..1 — the shape a sparkline traces. */
function buildSpark(rand: () => number, points: number): number[] {
  const out: number[] = [];
  let v = 0.5;
  for (let i = 0; i < points; i += 1) {
    v = Math.min(0.95, Math.max(0.05, v + (rand() - 0.5) * 0.18));
    out.push(v);
  }
  return out;
}

/** Deterministically build the instrument for a given index. */
export function generateInstrument(index: number): Instrument {
  const rand = mulberry32(index * 2654435761 + 1);
  const symbol = symbolForIndex(index);
  const sector = pick(SECTORS, rand());
  const last = Math.round((rand() * 180 + 5) * 100) / 100;
  const changePct = Math.round((rand() * 16 - 8) * 100) / 100;
  const spread = last * (0.02 + rand() * 0.05);
  const dayLow = Math.round((last - spread * rand()) * 100) / 100;
  const dayHigh = Math.round((last + spread * rand()) * 100) / 100;

  return {
    id: `${index}-${symbol}`,
    symbol,
    name: `${symbol} ${sector}`,
    exchange: pick(EXCHANGES, rand()),
    sector,
    last,
    changePct,
    volume: Math.floor(rand() * 5_000_000) + 1_000,
    marketCapB: Math.floor(rand() * 500_000) + 500,
    dayLow,
    dayHigh: Math.max(dayHigh, dayLow + 0.01),
    spark: buildSpark(rand, LARGE_LIST.sparkPoints),
    avatarColor: pick(AVATAR_COLORS, rand()),
  };
}

/** Materialise a page of instruments, clamped to the configured universe size. */
export function generatePage(
  start: number,
  count: number,
  total: number = LARGE_LIST.total,
): Instrument[] {
  const end = Math.min(start + count, total);
  const out: Instrument[] = [];
  for (let i = start; i < end; i += 1) out.push(generateInstrument(i));
  return out;
}
