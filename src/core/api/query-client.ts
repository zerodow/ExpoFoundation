import { QueryClient } from '@tanstack/react-query';

/** Conservative defaults for a trading app: fresh data matters. */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        retry: 2,
        refetchOnWindowFocus: false,
      },
    },
  });
}
