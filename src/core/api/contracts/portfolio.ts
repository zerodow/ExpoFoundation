import { z } from 'zod';

export const positionSchema = z.object({
  ticker: z.string().min(2).max(10),
  qty: z.number().int().nonnegative(),
  /** Volume-weighted average cost in VND. */
  avgCost: z.number().nonnegative(),
});

export const portfolioSchema = z.object({
  /** Available cash in VND. */
  cash: z.number().nonnegative(),
  positions: z.array(positionSchema),
});

export type Position = z.infer<typeof positionSchema>;
export type Portfolio = z.infer<typeof portfolioSchema>;
