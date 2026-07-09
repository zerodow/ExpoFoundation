import { z } from 'zod';

import { orderSchema, placeOrderRequestSchema } from './order';
import { quoteSchema } from './market';

/**
 * WebSocket protocol contract — shared verbatim by the app and the mock
 * server. The internal backend must satisfy exactly these shapes; transport
 * differences are absorbed by the TickSource implementation.
 */

export const clientMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('subscribe'), payload: z.object({ tickers: z.array(z.string()) }) }),
  z.object({ type: z.literal('unsubscribe'), payload: z.object({ tickers: z.array(z.string()) }) }),
  z.object({ type: z.literal('ping'), ts: z.number().int() }),
  // Order placement rides the socket in the mock protocol; the internal
  // backend may swap this for REST without touching UI code.
  z.object({ type: z.literal('placeOrder'), payload: placeOrderRequestSchema }),
]);

export const serverMessageSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('tick'),
    payload: quoteSchema,
    seq: z.number().int().nonnegative(),
  }),
  z.object({
    type: z.literal('orderUpdate'),
    payload: orderSchema,
    seq: z.number().int().nonnegative(),
  }),
  z.object({ type: z.literal('pong'), ts: z.number().int() }),
]);

export type ClientMessage = z.infer<typeof clientMessageSchema>;
export type ServerMessage = z.infer<typeof serverMessageSchema>;
