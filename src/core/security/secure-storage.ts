import * as SecureStore from 'expo-secure-store';

/**
 * Typed wrapper over Keychain/Keystore. Tokens NEVER go to AsyncStorage.
 * Error taxonomy lets callers distinguish "re-enroll and re-login" from
 * "storage broken".
 */

export type SecureKey = 'accessToken' | 'refreshToken' | 'userName';

/** Keys gated behind biometric/passcode presence on read. */
const AUTH_GATED_KEYS: ReadonlySet<SecureKey> = new Set(['refreshToken']);

/** Thrown when biometric enrollment changed and invalidated the key. */
export class SecureStorageInvalidatedError extends Error {
  constructor(key: string) {
    super(`secure item invalidated: ${key}`);
    this.name = 'SecureStorageInvalidatedError';
  }
}

export class SecureStorageUnavailableError extends Error {
  constructor(cause: string) {
    super(`secure storage unavailable: ${cause}`);
    this.name = 'SecureStorageUnavailableError';
  }
}

function isInvalidationError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  // Android Keystore invalidation and iOS -25300 (item not found after
  // biometric change) both surface as decryption/auth failures.
  return /invalidat|decrypt|authentication failed|-25293|-25300/i.test(message);
}

export async function getSecureItem(key: SecureKey): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key, {
      requireAuthentication: AUTH_GATED_KEYS.has(key),
    });
  } catch (error) {
    if (isInvalidationError(error)) throw new SecureStorageInvalidatedError(key);
    throw new SecureStorageUnavailableError(error instanceof Error ? error.message : 'unknown');
  }
}

export async function setSecureItem(key: SecureKey, value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, value, {
      requireAuthentication: AUTH_GATED_KEYS.has(key),
    });
  } catch (error) {
    throw new SecureStorageUnavailableError(error instanceof Error ? error.message : 'unknown');
  }
}

export async function deleteSecureItem(key: SecureKey): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // Deleting a missing/invalidated item is not an error for callers.
  }
}

export async function clearSecureSession(): Promise<void> {
  await Promise.all([
    deleteSecureItem('accessToken'),
    deleteSecureItem('refreshToken'),
    deleteSecureItem('userName'),
  ]);
}
