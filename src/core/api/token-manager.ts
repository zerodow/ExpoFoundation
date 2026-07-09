import type { TokenPair } from './contracts/auth';

import {
  clearSecureSession,
  getSecureItem,
  setSecureItem,
} from '@/core/security/secure-storage';

export type RefreshExecutor = (refreshToken: string) => Promise<TokenPair>;

/**
 * Access token lives in memory only; refresh token in secure storage.
 * refresh() is single-flight: N concurrent 401s trigger exactly one
 * upstream refresh call — all callers await the same promise.
 */
export function createTokenManager() {
  let accessToken: string | null = null;
  let refreshPromise: Promise<string> | null = null;
  // Bumped by clear(): refreshes started before a logout must not
  // resurrect tokens afterwards (review finding H5).
  let generation = 0;

  return {
    getAccessToken(): string | null {
      return accessToken;
    },

    async setTokens(tokens: TokenPair): Promise<void> {
      accessToken = tokens.accessToken;
      await setSecureItem('refreshToken', tokens.refreshToken);
    },

    async clear(): Promise<void> {
      generation += 1;
      accessToken = null;
      refreshPromise = null;
      await clearSecureSession();
    },

    async refresh(executor: RefreshExecutor): Promise<string> {
      if (refreshPromise) return refreshPromise;

      const startedGeneration = generation;
      refreshPromise = (async () => {
        try {
          const storedRefresh = await getSecureItem('refreshToken');
          if (!storedRefresh) throw new Error('no refresh token');
          const tokens = await executor(storedRefresh);
          if (generation !== startedGeneration) {
            // Session was cleared mid-refresh — logout is authoritative.
            throw new Error('session cleared during refresh');
          }
          accessToken = tokens.accessToken;
          await setSecureItem('refreshToken', tokens.refreshToken);
          return tokens.accessToken;
        } finally {
          refreshPromise = null;
        }
      })();

      return refreshPromise;
    },
  };
}

export type TokenManager = ReturnType<typeof createTokenManager>;

/** App-wide singleton — http-client and session feature share it. */
export const tokenManager = createTokenManager();
