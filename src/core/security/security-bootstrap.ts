import { initializeCertificatePinning } from './pinning';
import { initializeSentry } from './sentry';
import { startRasp } from './rasp';

/**
 * One-shot security bootstrap, called from the root layout. Order matters:
 * pinning before any authenticated traffic; RASP and Sentry can start
 * concurrently after.
 */
export async function bootstrapSecurity(): Promise<void> {
  await initializeCertificatePinning();
  await Promise.all([startRasp(), initializeSentry()]);
}
