import * as SecureStore from 'expo-secure-store';

import { createTokenManager } from '../token-manager';

const tokens = (suffix: string) => ({
  accessToken: `access-${suffix}`,
  refreshToken: `refresh-${suffix}`,
  expiresInSec: 900,
});

describe('token manager', () => {
  beforeEach(() => {
    (SecureStore as unknown as { __reset: () => void }).__reset();
    jest.clearAllMocks();
  });

  it('keeps access token in memory and refresh token in secure storage', async () => {
    const manager = createTokenManager();
    await manager.setTokens(tokens('a'));

    expect(manager.getAccessToken()).toBe('access-a');
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      'refreshToken',
      'refresh-a',
      expect.objectContaining({ requireAuthentication: true }),
    );
  });

  it('refresh is single-flight: concurrent callers share one upstream call', async () => {
    const manager = createTokenManager();
    await manager.setTokens(tokens('a'));

    let resolveExecutor: ((t: ReturnType<typeof tokens>) => void) | undefined;
    const gate = new Promise<ReturnType<typeof tokens>>((resolve) => {
      resolveExecutor = resolve;
    });
    const executor = jest.fn(() => gate);

    const calls = Promise.all([
      manager.refresh(executor),
      manager.refresh(executor),
      manager.refresh(executor),
    ]);
    // Let refresh() get past the secure-storage read and invoke the executor.
    await new Promise((resolve) => setImmediate(resolve));
    resolveExecutor?.(tokens('b'));
    const results = await calls;

    expect(executor).toHaveBeenCalledTimes(1);
    expect(results).toEqual(['access-b', 'access-b', 'access-b']);
    expect(manager.getAccessToken()).toBe('access-b');
  });

  it('allows a new refresh cycle after the previous one settles', async () => {
    const manager = createTokenManager();
    await manager.setTokens(tokens('a'));

    const executor = jest
      .fn()
      .mockResolvedValueOnce(tokens('b'))
      .mockResolvedValueOnce(tokens('c'));

    await manager.refresh(executor);
    await manager.refresh(executor);

    expect(executor).toHaveBeenCalledTimes(2);
    expect(manager.getAccessToken()).toBe('access-c');
  });

  it('rejects refresh when no refresh token is stored', async () => {
    const manager = createTokenManager();
    await expect(manager.refresh(jest.fn())).rejects.toThrow('no refresh token');
  });

  it('clear wipes memory and secure storage', async () => {
    const manager = createTokenManager();
    await manager.setTokens(tokens('a'));
    await manager.clear();

    expect(manager.getAccessToken()).toBeNull();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('refreshToken');
  });

  it('a refresh finishing after clear() cannot resurrect the session', async () => {
    const manager = createTokenManager();
    await manager.setTokens(tokens('a'));

    let resolveExecutor: ((t: ReturnType<typeof tokens>) => void) | undefined;
    const gate = new Promise<ReturnType<typeof tokens>>((resolve) => {
      resolveExecutor = resolve;
    });
    const refreshCall = manager.refresh(() => gate);
    await new Promise((resolve) => setImmediate(resolve));

    await manager.clear(); // Logout while the refresh is in flight.
    resolveExecutor?.(tokens('zombie'));

    await expect(refreshCall).rejects.toThrow('session cleared during refresh');
    expect(manager.getAccessToken()).toBeNull();
  });
});
