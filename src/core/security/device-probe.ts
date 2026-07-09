import { getSecuritySnapshotAsync } from '../../../modules/device-security-probe/src';

import { securityEvents } from './security-events';

/**
 * Merges the local device-security-probe module's snapshot into the security
 * event bus at startup. Degrades gracefully where the native side is absent
 * (jest, fresh checkout before a dev build) — resolution happens at call
 * time inside the module wrapper.
 */
export async function reportDeviceSecuritySnapshot(): Promise<boolean> {
  try {
    const snapshot = await getSecuritySnapshotAsync();

    if (!snapshot.isDeviceSecure) {
      securityEvents.publish('passcode', `probe:${snapshot.osVersion}`);
    }
    if (snapshot.isEmulatorHint) {
      securityEvents.publish('simulator', `probe:${snapshot.osVersion}`);
    }
    return true;
  } catch (error) {
    if (__DEV__) {
      console.warn(
        '[security] device probe unavailable:',
        error instanceof Error ? error.message : error,
      );
    }
    return false;
  }
}
