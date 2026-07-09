import type { z } from 'zod';

import { refreshResponseSchema } from './contracts/auth';
import { tokenManager, type TokenManager } from './token-manager';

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
  return process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8082';
}

async function refreshExecutor(refreshToken: string) {
  const response = await fetch(`${baseUrl()}/auth/refresh`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  if (!response.ok) throw new ApiError(response.status, 'refresh failed');
  return refreshResponseSchema.parse(await response.json());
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
        await manager.refresh(refreshExecutor);
        response = await doFetch(path, init, auth);
      }

      if (!response.ok) {
        throw new ApiError(response.status, `request failed: ${method} ${path}`);
      }

      const parsed = schema.safeParse(await response.json());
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
