import type { SecuritySnapshot } from './DeviceSecurityProbe.types';

/** Web fallback — the probe is a native concept; report a neutral snapshot. */
export default {
  async getSecuritySnapshotAsync(): Promise<SecuritySnapshot> {
    return { isDeviceSecure: false, isEmulatorHint: false, osVersion: 'web' };
  },
};
