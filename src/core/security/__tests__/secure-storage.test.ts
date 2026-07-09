import * as SecureStore from 'expo-secure-store';

import {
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
