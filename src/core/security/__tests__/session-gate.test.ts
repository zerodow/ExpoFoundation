import * as LocalAuthentication from 'expo-local-authentication';

import { authenticateBiometric, shouldLockAfterBackground } from '../session-gate';

const mocked = LocalAuthentication as jest.Mocked<typeof LocalAuthentication>;

describe('shouldLockAfterBackground', () => {
  it('does not lock when never backgrounded', () => {
    expect(shouldLockAfterBackground(null, 1_000_000)).toBe(false);
  });

  it('does not lock under the threshold', () => {
    expect(shouldLockAfterBackground(1_000_000, 1_000_000 + 59_999)).toBe(false);
  });

  it('locks at and beyond the threshold', () => {
    expect(shouldLockAfterBackground(1_000_000, 1_000_000 + 60_000)).toBe(true);
    expect(shouldLockAfterBackground(1_000_000, 1_000_000 + 3_600_000)).toBe(true);
  });

  it('honors a custom threshold', () => {
    expect(shouldLockAfterBackground(0, 5_000, 5_000)).toBe(true);
    expect(shouldLockAfterBackground(0, 4_999, 5_000)).toBe(false);
  });
});

describe('authenticateBiometric', () => {
  beforeEach(() => jest.clearAllMocks());

  it('passes through a successful prompt', async () => {
    expect(await authenticateBiometric('verify')).toEqual({ ok: true });
    expect(mocked.authenticateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ promptMessage: 'verify' }),
    );
  });

  it('reports failure when the user cancels', async () => {
    mocked.authenticateAsync.mockResolvedValueOnce({
      success: false,
      error: 'user_cancel',
    } as never);
    expect(await authenticateBiometric('verify')).toEqual({ ok: false, reason: 'failed' });
  });

  it('degrades gracefully without hardware', async () => {
    mocked.hasHardwareAsync.mockResolvedValueOnce(false);
    expect(await authenticateBiometric('verify')).toEqual({ ok: true, reason: 'unavailable' });
    expect(mocked.authenticateAsync).not.toHaveBeenCalled();
  });

  it('degrades gracefully without enrollment', async () => {
    mocked.isEnrolledAsync.mockResolvedValueOnce(false);
    expect(await authenticateBiometric('verify')).toEqual({ ok: true, reason: 'unavailable' });
  });
});
