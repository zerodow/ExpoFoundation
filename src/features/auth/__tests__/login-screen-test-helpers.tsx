/**
 * Shared helpers for the login-screen suites.
 *
 * NOTE: the three login tests live in SEPARATE files on purpose. A submit
 * that runs the zodResolver error path leaves the test renderer unable to
 * mount any further root in the same jest module registry (observed with
 * RNTL 14 + React 19.2: every subsequent render returns an empty tree).
 * One render per file sidesteps the corruption deterministically.
 */
import { QueryClientProvider } from '@tanstack/react-query';
import type { PropsWithChildren } from 'react';

import '@/core/i18n';

import { createQueryClient } from '@/core/api/query-client';
import { ThemeProvider } from '@/core/theme/theme-provider';

export const loginResponseFixture = {
  user: { id: 'u-1', name: 'demo' },
  tokens: {
    accessToken: 'mock-access-token-login',
    refreshToken: 'mock-refresh-token-login',
    expiresInSec: 900,
  },
};

export function LoginTestProviders({ children }: PropsWithChildren) {
  return (
    <ThemeProvider>
      <QueryClientProvider client={createQueryClient()}>{children}</QueryClientProvider>
    </ThemeProvider>
  );
}
