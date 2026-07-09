import { z } from 'zod';

import { createTokenManager } from '../token-manager';
import { sessionInvalidation } from '../session-invalidation';
import { ApiError, ContractViolationError, createApiClient } from '../http-client';

const payloadSchema = z.object({ value: z.number() });

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

const refreshBody = {
  accessToken: 'mock-access-token-refreshed',
  refreshToken: 'mock-refresh-token-refreshed',
  expiresInSec: 900,
};

describe('http client', () => {
  let fetchMock: jest.Mock;

  beforeEach(() => {
    fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  async function makeManagerWithTokens() {
    const manager = createTokenManager();
    await manager.setTokens({
      accessToken: 'access-0',
      refreshToken: 'refresh-0',
      expiresInSec: 900,
    });
    return manager;
  }

  it('attaches the bearer token and parses valid responses', async () => {
    const manager = await makeManagerWithTokens();
    const client = createApiClient(manager);
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { value: 7 }));

    const result = await client.request('/thing', { schema: payloadSchema });

    expect(result).toEqual({ value: 7 });
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer access-0');
  });

  it('refreshes once and retries on 401', async () => {
    const manager = await makeManagerWithTokens();
    const client = createApiClient(manager);
    fetchMock
      .mockResolvedValueOnce(jsonResponse(401, { message: 'expired' }))
      .mockResolvedValueOnce(jsonResponse(200, refreshBody))
      .mockResolvedValueOnce(jsonResponse(200, { value: 42 }));

    const result = await client.request('/thing', { schema: payloadSchema });

    expect(result).toEqual({ value: 42 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const retryInit = fetchMock.mock.calls[2]?.[1] as RequestInit;
    expect((retryInit.headers as Record<string, string>).authorization).toBe(
      'Bearer mock-access-token-refreshed',
    );
  });

  it('throws ApiError when the retry still fails', async () => {
    const manager = await makeManagerWithTokens();
    const client = createApiClient(manager);
    fetchMock
      .mockResolvedValueOnce(jsonResponse(401, {}))
      .mockResolvedValueOnce(jsonResponse(200, refreshBody))
      .mockResolvedValueOnce(jsonResponse(403, {}));

    await expect(client.request('/thing', { schema: payloadSchema })).rejects.toBeInstanceOf(
      ApiError,
    );
  });

  it('throws ApiError on non-401 failures without refreshing', async () => {
    const manager = await makeManagerWithTokens();
    const client = createApiClient(manager);
    fetchMock.mockResolvedValueOnce(jsonResponse(500, {}));

    await expect(client.request('/thing', { schema: payloadSchema })).rejects.toBeInstanceOf(
      ApiError,
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rejects contract-violating responses', async () => {
    const manager = await makeManagerWithTokens();
    const client = createApiClient(manager);
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { value: 'not-a-number' }));

    await expect(client.request('/thing', { schema: payloadSchema })).rejects.toBeInstanceOf(
      ContractViolationError,
    );
  });

  it('tears the session down when refresh definitively fails', async () => {
    const manager = await makeManagerWithTokens();
    const client = createApiClient(manager);
    const invalidated = jest.fn();
    const unregister = sessionInvalidation.register(invalidated);

    fetchMock
      .mockResolvedValueOnce(jsonResponse(401, {})) // original request
      .mockResolvedValueOnce(jsonResponse(401, {})); // refresh endpoint rejects

    await expect(client.request('/thing', { schema: payloadSchema })).rejects.toThrow();
    expect(invalidated).toHaveBeenCalledTimes(1);
    expect(manager.getAccessToken()).toBeNull();
    unregister();
  });

  it('rejects 200 responses whose body is not JSON', async () => {
    const manager = await makeManagerWithTokens();
    const client = createApiClient(manager);
    fetchMock.mockResolvedValueOnce(new Response('<html>oops</html>', { status: 200 }));

    await expect(client.request('/thing', { schema: payloadSchema })).rejects.toBeInstanceOf(
      ContractViolationError,
    );
  });

  it('skips auth header when auth is false', async () => {
    const client = createApiClient(createTokenManager());
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { value: 1 }));

    await client.request('/public', { schema: payloadSchema, auth: false });

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect((init.headers as Record<string, string>).authorization).toBeUndefined();
  });
});
