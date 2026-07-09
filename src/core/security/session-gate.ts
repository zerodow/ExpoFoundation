import * as LocalAuthentication from 'expo-local-authentication';

/** Background time after which an active session must re-authenticate. */
export const LOCK_AFTER_BACKGROUND_MS = 60_000;

export function shouldLockAfterBackground(
  backgroundedAt: number | null,
  now: number,
  threshold: number = LOCK_AFTER_BACKGROUND_MS,
): boolean {
  if (backgroundedAt === null) return false;
  return now - backgroundedAt >= threshold;
}

export interface BiometricResult {
  ok: boolean;
  /** 'unavailable' → no hardware/enrollment; caller may fall through. */
  reason?: 'unavailable' | 'failed';
}

/**
 * Biometric prompt with graceful degradation: devices without enrollment
 * (simulators, dev machines) report 'unavailable' instead of blocking.
 */
export async function authenticateBiometric(prompt: string): Promise<BiometricResult> {
  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  const enrolled = hasHardware && (await LocalAuthentication.isEnrolledAsync());
  if (!hasHardware || !enrolled) {
    return { ok: true, reason: 'unavailable' };
  }

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: prompt,
    cancelLabel: 'Cancel',
    disableDeviceFallback: false,
  });
  return result.success ? { ok: true } : { ok: false, reason: 'failed' };
}
