import { requireNativeModule } from 'expo';

import type { SecuritySnapshot } from './DeviceSecurityProbe.types';

export type { SecuritySnapshot };

interface ProbeNativeModule {
  getSecuritySnapshotAsync(): Promise<SecuritySnapshot>;
}

/**
 * Typed public API. The native module resolves lazily at CALL time so
 * importing this file is safe in environments without the native side
 * (jest, fresh checkouts) — callers catch the resolution error.
 */
export function getSecuritySnapshotAsync(): Promise<SecuritySnapshot> {
  const native = requireNativeModule<ProbeNativeModule>('DeviceSecurityProbe');
  return native.getSecuritySnapshotAsync();
}
