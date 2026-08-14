import * as SecureStore from 'expo-secure-store';

import { securityEvents } from '../security-events';
import {
  __resetAuthGateDecision,
  clearSecureSession,
  getSecureItem,
  SecureStorageInvalidatedError,
  SecureStorageUnavailableError,
  setSecureItem,
} from '../secure-storage';

const mocked = SecureStore as jest.Mocked<typeof SecureStore> & { __reset: () => void };

describe('secure storage wrapper', () => {
  beforeEach(() => {
    mocked.__reset();
    jest.clearAllMocks();
    __resetAuthGateDecision();
    mocked.canUseBiometricAuthentication.mockReturnValue(true);
    delete process.env.EXPO_PUBLIC_DISABLE_AUTH_GATE;
  });

  it('round-trips values', async () => {
    await setSecureItem('accessToken', 'abc');
    expect(await getSecureItem('accessToken')).toBe('abc');
  });

  it('requires authentication only for gated keys', async () => {
    await setSecureItem('refreshToken', 'r');
    await setSecureItem('userName', 'u');

    expect(mocked.setItemAsync).toHaveBeenCalledWith(
      'refreshToken',
      'r',
      expect.objectContaining({ requireAuthentication: true }),
    );
    expect(mocked.setItemAsync).toHaveBeenCalledWith(
      'userName',
      'u',
      expect.objectContaining({ requireAuthentication: false }),
    );
  });

  it('drops the auth gate when the device has no enrolled credential', async () => {
    // Regression: a gated Keystore write throws on Android when no credential is
    // enrolled (CI emulators, users without a PIN), surfacing only as "login failed".
    mocked.canUseBiometricAuthentication.mockReturnValue(false);
    const events: string[] = [];
    const unsubscribe = securityEvents.subscribe((event) => events.push(event.threat));

    await setSecureItem('refreshToken', 'r');
    unsubscribe();

    expect(mocked.setItemAsync).toHaveBeenCalledWith(
      'refreshToken',
      'r',
      expect.objectContaining({ requireAuthentication: false }),
    );
    expect(events).toContain('passcode');
  });

  it('drops the auth gate when the build opts out (E2E)', async () => {
    process.env.EXPO_PUBLIC_DISABLE_AUTH_GATE = 'true';

    await setSecureItem('refreshToken', 'r');

    expect(mocked.setItemAsync).toHaveBeenCalledWith(
      'refreshToken',
      'r',
      expect.objectContaining({ requireAuthentication: false }),
    );
    // The opt-out must not consult the device at all.
    expect(mocked.canUseBiometricAuthentication).not.toHaveBeenCalled();
  });

  it('resolves the auth gate once so reads and writes agree', async () => {
    await setSecureItem('refreshToken', 'r');
    mocked.canUseBiometricAuthentication.mockReturnValue(false);
    await getSecureItem('refreshToken');

    expect(mocked.getItemAsync).toHaveBeenCalledWith(
      'refreshToken',
      expect.objectContaining({ requireAuthentication: true }),
    );
  });

  it('maps biometric invalidation to SecureStorageInvalidatedError', async () => {
    mocked.getItemAsync.mockRejectedValueOnce(new Error('Could not decrypt the item'));
    await expect(getSecureItem('refreshToken')).rejects.toBeInstanceOf(
      SecureStorageInvalidatedError,
    );
  });

  it('maps other native failures to SecureStorageUnavailableError', async () => {
    mocked.getItemAsync.mockRejectedValueOnce(new Error('keystore service down'));
    await expect(getSecureItem('accessToken')).rejects.toBeInstanceOf(
      SecureStorageUnavailableError,
    );
  });

  it('clearSecureSession wipes all session keys and tolerates delete errors', async () => {
    await setSecureItem('accessToken', 'a');
    mocked.deleteItemAsync.mockRejectedValueOnce(new Error('missing'));
    await expect(clearSecureSession()).resolves.toBeUndefined();
    expect(mocked.deleteItemAsync).toHaveBeenCalledTimes(3);
  });
});
