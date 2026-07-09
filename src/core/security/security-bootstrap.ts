import { initializeCertificatePinning } from './pinning';
import { initializeSentry } from './sentry';
import { reportDeviceSecuritySnapshot } from './device-probe';
import { startRasp } from './rasp';

/**
 * One-shot security bootstrap, called from the root layout. Order matters:
 * pinning before any authenticated traffic; the rest starts concurrently.
 */
export async function bootstrapSecurity(): Promise<void> {
  await initializeCertificatePinning();
  await Promise.all([startRasp(), initializeSentry(), reportDeviceSecuritySnapshot()]);
}
