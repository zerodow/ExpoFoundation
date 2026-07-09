import { NativeModule, requireNativeModule } from 'expo';

import type { SecuritySnapshot } from './DeviceSecurityProbe.types';

declare class DeviceSecurityProbeModule extends NativeModule {
  getSecuritySnapshotAsync(): Promise<SecuritySnapshot>;
}

export default requireNativeModule<DeviceSecurityProbeModule>('DeviceSecurityProbe');
