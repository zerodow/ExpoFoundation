import type { z } from 'zod';

import { refreshResponseSchema } from './contracts/auth';
import { sessionInvalidation } from './session-invalidation';
import { tokenManager, type TokenManager } from './token-manager';

const REFRESH_TIMEOUT_MS = 10_000;

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export class ContractViolationError extends Error {
  constructor(path: string, detail: string) {
    super(`response contract violation at ${path}: ${detail}`);
    this.name = 'ContractViolationError';
  }
}

export interface ApiFetchOptions<T> {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  /** Response schema — EVERY response is validated at the boundary. */
  schema: z.ZodType<T>;
  /** Attach Bearer token + auto-refresh on 401. Default true. */
  auth?: boolean;
}

export function baseUrl(): string {
  const url = process.env.EXPO_PUBLIC_API_URL;
  if (!url) {
    // A release build silently pointing at localhost is a misbuild — fail
    // loudly instead of leaking traffic to a dev default (review M7).
    if (!__DEV__) throw new Error('EXPO_PUBLIC_API_URL is required in production builds');
    return 'http://localhost:8082';
  }
  return url;
}

async function refreshExecutor(refreshToken: string) {
  // Timeout: a hung refresh would otherwise deadlock every authed caller
  // behind the single-flight promise (review H5).
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REFRESH_TIMEOUT_MS);
  try {
    const response = await fetch(`${baseUrl()}/auth/refresh`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      signal: controller.signal,
    });
    if (!response.ok) throw new ApiError(response.status, 'refresh failed');
    return refreshResponseSchema.parse(await response.json());
  } finally {
    clearTimeout(timer);
  }
}

/** Injectable manager for tests; production uses the singleton. */
export function createApiClient(manager: TokenManager = tokenManager) {
  async function doFetch(path: string, init: RequestInit, auth: boolean): Promise<Response> {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (auth) {
      const token = manager.getAccessToken();
      if (token) headers.authorization = `Bearer ${token}`;
    }
    return fetch(`${baseUrl()}${path}`, { ...init, headers });
  }

  return {
    async request<T>(path: string, options: ApiFetchOptions<T>): Promise<T> {
      const { method = 'GET', body, schema, auth = true } = options;
      const init: RequestInit = { method, body: body ? JSON.stringify(body) : undefined };

      let response = await doFetch(path, init, auth);

      if (response.status === 401 && auth) {
        // One refresh, one retry. Concurrent 401s share the same refresh.
        try {
          await manager.refresh(refreshExecutor);
        } catch (error) {
          // Refresh definitively failed (revoked token, biometric-invalidated
          // storage, timeout): the session is over — tear it down instead of
          // looping 401s forever (review C2).
          await manager.clear();
          sessionInvalidation.notify();
          throw error;
        }
        response = await doFetch(path, init, auth);
      }

      if (!response.ok) {
        throw new ApiError(response.status, `request failed: ${method} ${path}`);
      }

      let responseBody: unknown;
      try {
        responseBody = await response.json();
      } catch {
        throw new ContractViolationError(path, 'response body is not valid JSON');
      }
      const parsed = schema.safeParse(responseBody);
      if (!parsed.success) {
        throw new ContractViolationError(path, parsed.error.message);
      }
      return parsed.data;
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

/** App-wide client bound to the token-manager singleton. */
export const apiClient = createApiClient();
