import { z } from 'zod';

import type { Symbol } from '@/core/api/contracts/market';
import { orderSideSchema, orderTypeSchema } from '@/core/api/contracts/order';

/**
 * Order-ticket form schema bound to one instrument's market rules.
 * VND prices are integers, so tick-size conformity is an exact modulo.
 */
export function createOrderFormSchema(symbol: Symbol) {
  return z
    .object({
      side: orderSideSchema,
      type: orderTypeSchema,
      qty: z
        .number({ error: 'qty required' })
        .int('qty must be whole')
        .positive('qty must be positive'),
      price: z.number({ error: 'price required' }).positive().optional(),
    })
    .superRefine((form, ctx) => {
      if (form.type === 'MP') return; // Market orders carry no price.
      if (form.price === undefined) {
        ctx.addIssue({ code: 'custom', path: ['price'], message: 'price required for LO' });
        return;
      }
      if (form.price < symbol.floor || form.price > symbol.ceiling) {
        ctx.addIssue({
          code: 'custom',
          path: ['price'],
          message: `price outside band ${symbol.floor}-${symbol.ceiling}`,
        });
      }
      if (form.price % symbol.tickSize !== 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['price'],
          message: `price must be a multiple of ${symbol.tickSize}`,
        });
      }
    });
}

export type OrderFormValues = z.infer<ReturnType<typeof createOrderFormSchema>>;
