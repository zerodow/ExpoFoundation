import * as SecureStore from 'expo-secure-store';

import { securityEvents } from './security-events';

/**
 * Typed wrapper over Keychain/Keystore. Tokens NEVER go to AsyncStorage.
 * Error taxonomy lets callers distinguish "re-enroll and re-login" from
 * "storage broken".
 */

export type SecureKey = 'accessToken' | 'refreshToken' | 'userName';

/** Keys gated behind biometric/passcode presence on read. */
const AUTH_GATED_KEYS: ReadonlySet<SecureKey> = new Set(['refreshToken']);

/**
 * Whether `requireAuthentication` can actually be honoured on this device.
 *
 * On Android the gate applies to **writes as well as reads**, and the Keystore
 * key is created with `setUserAuthenticationRequired(true)` — which fails
 * outright when no secure credential is enrolled. So a gated `setItemAsync`
 * *throws* rather than prompting. Two populations hit that path:
 *
 *   - CI emulators (no lock screen) — every E2E login flow fails
 *   - real users who never set a PIN/biometric — they cannot log in at all,
 *     and the only symptom is a generic "login failed"
 *
 * Resolution order:
 *   1. `EXPO_PUBLIC_DISABLE_AUTH_GATE=true` → off (E2E builds only, never store builds)
 *   2. device cannot satisfy the gate → off + `passcode` security event
 *   3. otherwise → on
 *
 * Resolved once per process on purpose: the same answer must drive reads and
 * writes, otherwise an item written ungated would later be read gated.
 *
 * Known trade-off: `canUseBiometricAuthentication()` reports biometrics only,
 * so an Android device with a PIN but no fingerprint degrades to ungated even
 * though the gate would have worked. Failing open beats blocking login.
 */
let authGateDecision: boolean | null = null;

function authGateAvailable(): boolean {
  if (authGateDecision !== null) return authGateDecision;

  if (process.env.EXPO_PUBLIC_DISABLE_AUTH_GATE === 'true') {
    authGateDecision = false;
    return false;
  }

  const capable = SecureStore.canUseBiometricAuthentication();
  if (!capable) {
    securityEvents.publish(
      'passcode',
      'no enrolled device credential — refresh token stored without auth gate',
    );
  }
  authGateDecision = capable;
  return capable;
}

/** Test seam: drop the memoized decision so a suite can re-resolve it. */
export function __resetAuthGateDecision(): void {
  authGateDecision = null;
}

function requiresAuth(key: SecureKey): boolean {
  return AUTH_GATED_KEYS.has(key) && authGateAvailable();
}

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
      requireAuthentication: requiresAuth(key),
    });
  } catch (error) {
    if (isInvalidationError(error)) throw new SecureStorageInvalidatedError(key);
    throw new SecureStorageUnavailableError(error instanceof Error ? error.message : 'unknown');
  }
}

export async function setSecureItem(key: SecureKey, value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, value, {
      requireAuthentication: requiresAuth(key),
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
