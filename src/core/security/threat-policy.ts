import type { ThreatType } from './security-events';

export type ThreatAction = 'allow' | 'warn' | 'block';

/**
 * Threat → action matrix. Production is strict; dev builds stay usable on
 * simulators and with debuggers attached. Documented in
 * docs/security-posture.md — keep both in sync.
 */
const PROD_POLICY: Record<ThreatType, ThreatAction> = {
  privilegedAccess: 'block',
  appIntegrity: 'block',
  hooks: 'block',
  unofficialStore: 'warn',
  debug: 'warn',
  simulator: 'warn',
  deviceBinding: 'warn',
  obfuscationIssues: 'warn',
  devMode: 'warn',
  passcode: 'warn',
  screenshot: 'allow',
  screenRecording: 'warn',
};

const DEV_POLICY: Record<ThreatType, ThreatAction> = {
  ...PROD_POLICY,
  privilegedAccess: 'warn',
  appIntegrity: 'warn',
  hooks: 'warn',
  debug: 'allow',
  simulator: 'allow',
  devMode: 'allow',
};

export function actionForThreat(threat: ThreatType, isDev: boolean): ThreatAction {
  return (isDev ? DEV_POLICY : PROD_POLICY)[threat];
}
