import { setThreatListeners, talsecStart } from 'freerasp-react-native';

import { securityEvents, type ThreatType } from './security-events';

/**
 * freeRASP (Talsec) bootstrap. Threat callbacks map 1:1 onto the security
 * event bus; policy decisions live in threat-policy.ts, not here.
 *
 * NOTE: requires a dev-client/production build (native module). Gracefully
 * degrades when the native side is missing so unit tests and fresh
 * checkouts keep working.
 *
 * TODO(user): verify freeRASP commercial licensing with Talsec before
 * production go-live (brainstorm report §9) and set TALSEC_WATCHER_MAIL.
 */

interface RaspConfig {
  androidPackageName: string;
  androidSigningHashes: string[];
  iosBundleId: string;
  iosTeamId: string;
  watcherMail: string;
  isProd: boolean;
}

export function buildRaspConfig(): RaspConfig {
  return {
    androidPackageName: 'com.robofoundation.app',
    // TODO(user): base64 SHA-256 of the release signing cert.
    androidSigningHashes: ['PLACEHOLDER_RELEASE_SIGNING_HASH='],
    iosBundleId: 'com.robofoundation.app',
    // TODO(user): Apple Team ID.
    iosTeamId: 'PLACEHOLDER_TEAM_ID',
    watcherMail: process.env.EXPO_PUBLIC_TALSEC_WATCHER_MAIL ?? 'security@example.com',
    isProd: !__DEV__,
  };
}

/** Maps freeRASP reaction names to bus threat types. */
export const RASP_THREAT_MAP: Record<string, ThreatType> = {
  privilegedAccess: 'privilegedAccess',
  debug: 'debug',
  simulator: 'simulator',
  appIntegrity: 'appIntegrity',
  unofficialStore: 'unofficialStore',
  hooks: 'hooks',
  deviceBinding: 'deviceBinding',
  obfuscationIssues: 'obfuscationIssues',
  devMode: 'devMode',
  passcode: 'passcode',
  screenshot: 'screenshot',
  screenRecording: 'screenRecording',
};

/**
 * freeRASP rejects the placeholder signing hash with an IllegalArgumentException
 * ("not in Base64 form"), which in a production build escaped as an unhandled
 * bootstrap rejection on every single launch. Until a real hash + team id are
 * filled in, RASP simply is not configured — say so once, then stay out of the way.
 */
export function raspConfigIsPlaceholder(config: RaspConfig): boolean {
  return (
    config.androidSigningHashes.some((hash) => hash.includes('PLACEHOLDER')) ||
    config.iosTeamId.includes('PLACEHOLDER')
  );
}

/** `config` is injectable for tests; production uses the module builder. */
export async function startRasp(config: RaspConfig = buildRaspConfig()): Promise<boolean> {
  if (raspConfigIsPlaceholder(config)) {
    securityEvents.publish(
      'appIntegrity',
      'freeRASP not configured (placeholder signing hash / team id) — monitoring disabled',
    );
    return false;
  }

  try {
    const reactions = Object.fromEntries(
      Object.entries(RASP_THREAT_MAP).map(([reaction, threat]) => [
        reaction,
        () => securityEvents.publish(threat, `freerasp:${reaction}`),
      ]),
    );

    // v5 API: register reactions first, then start the Talsec runtime.
    await setThreatListeners(reactions);
    await talsecStart({
      androidConfig: {
        packageName: config.androidPackageName,
        certificateHashes: config.androidSigningHashes,
      },
      iosConfig: {
        appBundleId: config.iosBundleId,
        appTeamId: config.iosTeamId,
      },
      watcherMail: config.watcherMail,
      isProd: config.isProd,
    });
    return true;
  } catch (error) {
    if (__DEV__) {
      console.warn(
        '[security] freeRASP unavailable (native module missing?):',
        error instanceof Error ? error.message : error,
      );
      return false;
    }
    // Production build without working RASP is a hard failure.
    throw error;
  }
}
