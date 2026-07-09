import { z } from 'zod';

/** Static instrument definition. Prices in VND. */
export const symbolSchema = z.object({
  ticker: z.string().min(2).max(10),
  exchange: z.enum(['HOSE', 'HNX', 'UPCOM']),
  refPrice: z.number().positive(),
  ceiling: z.number().positive(),
  floor: z.number().positive(),
  /** Minimum price increment for this instrument. */
  tickSize: z.number().positive(),
});

export type Symbol = z.infer<typeof symbolSchema>;

const depthLevelSchema = z.object({
  price: z.number().positive(),
  qty: z.number().int().nonnegative(),
});

/**
 * Full quote state for one instrument. The realtime stream sends complete
 * quotes (latest-wins), which keeps client-side coalescing trivial.
 */
export const quoteSchema = z.object({
  ticker: z.string().min(2).max(10),
  last: z.number().positive(),
  change: z.number(),
  changePct: z.number(),
  /** Volume of the latest matched lot. */
  lastVol: z.number().int().nonnegative(),
  /** Accumulated session volume. */
  totalVol: z.number().int().nonnegative(),
  bid: z.array(depthLevelSchema).max(3),
  ask: z.array(depthLevelSchema).max(3),
  ts: z.number().int().positive(),
});

export type Quote = z.infer<typeof quoteSchema>;
export type DepthLevel = z.infer<typeof depthLevelSchema>;
