import { getSecuritySnapshotAsync } from '../../../../modules/device-security-probe/src';
import { reportDeviceSecuritySnapshot } from '../device-probe';
import { securityEvents } from '../security-events';

jest.mock('../../../../modules/device-security-probe/src', () => ({
  getSecuritySnapshotAsync: jest.fn(),
}));

const probeMock = getSecuritySnapshotAsync as jest.Mock;

describe('device security probe reporting', () => {
  beforeEach(() => jest.clearAllMocks());

  it('publishes nothing for a secure physical device', async () => {
    probeMock.mockResolvedValueOnce({
      isDeviceSecure: true,
      isEmulatorHint: false,
      osVersion: 'android-15',
    });
    const events: string[] = [];
    const unsubscribe = securityEvents.subscribe((e) => events.push(e.threat));

    await expect(reportDeviceSecuritySnapshot()).resolves.toBe(true);
    expect(events).toEqual([]);
    unsubscribe();
  });

  it('publishes passcode and simulator threats when detected', async () => {
    probeMock.mockResolvedValueOnce({
      isDeviceSecure: false,
      isEmulatorHint: true,
      osVersion: 'ios-19.0',
    });
    const events: string[] = [];
    const unsubscribe = securityEvents.subscribe((e) => events.push(e.threat));

    await expect(reportDeviceSecuritySnapshot()).resolves.toBe(true);
    expect(events.sort()).toEqual(['passcode', 'simulator']);
    unsubscribe();
  });

  it('degrades gracefully when the native module is missing', async () => {
    probeMock.mockRejectedValueOnce(new Error("Cannot find native module 'DeviceSecurityProbe'"));
    const spy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(reportDeviceSecuritySnapshot()).resolves.toBe(false);
    spy.mockRestore();
  });
});
