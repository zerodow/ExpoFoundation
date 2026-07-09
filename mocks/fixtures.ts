import type { TokenPair } from '../src/core/api/contracts/auth';
import type { Portfolio } from '../src/core/api/contracts/portfolio';

/** Shared fixtures — MSW (jest) and the dev REST sidecar serve identical data. */

export function tokenFixture(suffix: string): TokenPair {
  return {
    accessToken: `mock-access-token-${suffix}`,
    refreshToken: `mock-refresh-token-${suffix}`,
    expiresInSec: 900,
  };
}

export const portfolioFixture: Portfolio = {
  cash: 125_000_000,
  positions: [
    { ticker: 'FPT', qty: 500, avgCost: 91_200 },
    { ticker: 'HPG', qty: 2_000, avgCost: 27_450 },
  ],
};
