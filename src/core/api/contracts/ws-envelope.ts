import { z } from 'zod';

import { orderSchema } from './order';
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
