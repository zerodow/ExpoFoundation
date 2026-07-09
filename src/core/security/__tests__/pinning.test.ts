import { initializeSslPinning } from 'react-native-ssl-public-key-pinning';

import { initializeCertificatePinning } from '../pinning';
import { pinnedDomains } from '../pinning-config';
import { securityEvents } from '../security-events';

jest.mock('react-native-ssl-public-key-pinning', () => ({
  initializeSslPinning: jest.fn(async () => undefined),
}));

const pinningMock = initializeSslPinning as jest.Mock;

describe('certificate pinning bootstrap', () => {
  afterEach(() => {
    jest.clearAllMocks();
    delete process.env.EXPO_PUBLIC_PINNING_ENABLED;
  });

  it('no-ops when pinning is disabled (local dev default)', async () => {
    const spy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await initializeCertificatePinning();
    expect(pinningMock).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('initializes the native pinning with configured domains when enabled', async () => {
    process.env.EXPO_PUBLIC_PINNING_ENABLED = 'true';
    await initializeCertificatePinning();
    expect(pinningMock).toHaveBeenCalledWith(pinnedDomains);
  });

  it('publishes a security event and rethrows when pinning init fails', async () => {
    process.env.EXPO_PUBLIC_PINNING_ENABLED = 'true';
    pinningMock.mockRejectedValueOnce(new Error('bad pin format'));

    const events: string[] = [];
    const unsubscribe = securityEvents.subscribe((e) => events.push(e.detail ?? ''));

    await expect(initializeCertificatePinning()).rejects.toThrow('bad pin format');
    expect(events.some((d) => d.includes('ssl pinning init failed'))).toBe(true);
    unsubscribe();
  });
});
