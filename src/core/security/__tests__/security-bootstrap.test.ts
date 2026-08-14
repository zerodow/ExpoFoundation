import { securityEvents } from '../security-events';
import { initializeSentry } from '../sentry';
import { startRasp, RASP_THREAT_MAP, buildRaspConfig } from '../rasp';
import { submitAttestation } from '../attestation';

jest.mock('freerasp-react-native', () => ({
  setThreatListeners: jest.fn(async () => undefined),
  talsecStart: jest.fn(async () => undefined),
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports -- typed access to the mock above
const freerasp = require('freerasp-react-native') as {
  setThreatListeners: jest.Mock;
  talsecStart: jest.Mock;
};

describe('sentry init', () => {
  it('is a strict no-op without a DSN', async () => {
    delete process.env.EXPO_PUBLIC_SENTRY_DSN;
    await expect(initializeSentry()).resolves.toBe(false);
  });
});

/** A fully filled-in config — the wiring path is unreachable with placeholders. */
const configuredRasp = {
  ...buildRaspConfig(),
  androidSigningHashes: ['Zm9vYmFyYmF6cXV1eA=='],
  iosTeamId: 'ABCDE12345',
};

describe('rasp bootstrap', () => {
  beforeEach(() => jest.clearAllMocks());

  it('maps every freeRASP reaction onto the security bus', async () => {
    const seen: string[] = [];
    const unsubscribe = securityEvents.subscribe((e) => seen.push(e.threat));

    await expect(startRasp(configuredRasp)).resolves.toBe(true);
    const [reactions] = freerasp.setThreatListeners.mock.calls[0] as [
      Record<string, () => void>,
    ];
    const [config] = freerasp.talsecStart.mock.calls[0] as [Record<string, unknown>];

    expect(config).toMatchObject({ watcherMail: expect.any(String) });
    for (const reaction of Object.keys(RASP_THREAT_MAP)) {
      expect(typeof reactions[reaction]).toBe('function');
      reactions[reaction]?.();
    }
    expect(seen).toEqual(Object.values(RASP_THREAT_MAP));

    unsubscribe();
  });

  it('reports failure without crashing in dev when native side is missing', async () => {
    freerasp.setThreatListeners.mockRejectedValueOnce(new Error('native module missing'));
    const spy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(startRasp(configuredRasp)).resolves.toBe(false);
    spy.mockRestore();
  });

  it('skips Talsec entirely while the config is still a placeholder', async () => {
    // Regression: the placeholder hash made talsecStart throw
    // IllegalArgumentException on every launch of a production build.
    const seen: string[] = [];
    const unsubscribe = securityEvents.subscribe((e) => seen.push(e.threat));

    await expect(startRasp()).resolves.toBe(false);
    unsubscribe();

    expect(freerasp.talsecStart).not.toHaveBeenCalled();
    expect(seen).toEqual(['appIntegrity']);
  });

  it('builds config with placeholder markers for pre-production audit', () => {
    const config = buildRaspConfig();
    expect(config.androidPackageName).toBe('com.robofoundation.app');
    expect(config.androidSigningHashes[0]).toContain('PLACEHOLDER');
  });
});

describe('attestation stub', () => {
  it('reports unavailable with the noop provider', async () => {
    await expect(submitAttestation('challenge-1')).resolves.toBe('unavailable');
  });

  it('reports endpoint-missing on 404 and submitted on success', async () => {
    const provider = { requestToken: async () => 'integrity-token' };
    global.fetch = jest.fn(async () => new Response('{}', { status: 404 })) as unknown as
      typeof fetch;
    await expect(submitAttestation('c', provider)).resolves.toBe('endpoint-missing');

    global.fetch = jest.fn(async () => new Response('{}', { status: 200 })) as unknown as
      typeof fetch;
    await expect(submitAttestation('c', provider)).resolves.toBe('submitted');
  });
});
