import { z } from 'zod';

export const orderSideSchema = z.enum(['buy', 'sell']);
export const orderTypeSchema = z.enum(['LO', 'MP']);
export const orderStatusSchema = z.enum(['pending', 'partial', 'filled', 'rejected', 'cancelled']);

export const placeOrderRequestSchema = z
  .object({
    /** Client-generated idempotency key; echoed back on every update. */
    clientOrderId: z.string().min(8).max(64),
    ticker: z.string().min(2).max(10),
    side: orderSideSchema,
    type: orderTypeSchema,
    qty: z.number().int().positive(),
    /** Limit price — required for LO, absent for MP. */
    price: z.number().positive().optional(),
  })
  .refine((o) => o.type === 'MP' || o.price !== undefined, {
    message: 'price is required for LO orders',
    path: ['price'],
  });

export const orderSchema = z.object({
  id: z.string().min(1),
  clientOrderId: z.string().min(8).max(64),
  ticker: z.string().min(2).max(10),
  side: orderSideSchema,
  type: orderTypeSchema,
  qty: z.number().int().positive(),
  price: z.number().positive().optional(),
  filledQty: z.number().int().nonnegative(),
  avgPrice: z.number().nonnegative(),
  status: orderStatusSchema,
  /** Populated when status is rejected. */
  reason: z.string().optional(),
  ts: z.number().int().positive(),
});

export type OrderSide = z.infer<typeof orderSideSchema>;
export type OrderType = z.infer<typeof orderTypeSchema>;
export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type PlaceOrderRequest = z.infer<typeof placeOrderRequestSchema>;
export type Order = z.infer<typeof orderSchema>;
