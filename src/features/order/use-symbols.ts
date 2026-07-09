import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { apiClient } from '@/core/api/http-client';
import { symbolSchema, type Symbol } from '@/core/api/contracts/market';

const symbolsResponseSchema = z.array(symbolSchema);

/** Instrument definitions (tickSize, band) — market rules for validation. */
export function useSymbols() {
  return useQuery({
    queryKey: ['symbols'],
    queryFn: () =>
      apiClient.request('/symbols', { schema: symbolsResponseSchema }),
    staleTime: Infinity, // Static per trading day.
    select: (symbols): Map<string, Symbol> => new Map(symbols.map((s) => [s.ticker, s])),
  });
}
