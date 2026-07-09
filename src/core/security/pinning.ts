import { initializeSslPinning } from 'react-native-ssl-public-key-pinning';

import { securityEvents } from './security-events';
import { isPinningEnabled, pinnedDomains } from './pinning-config';

/**
 * Runtime SSL public-key pinning via react-native-ssl-public-key-pinning
 * (OkHttp CertificatePinner / TrustKit under the hood). Applies to all
 * fetch/XHR traffic once initialized.
 *
 * Gated behind EXPO_PUBLIC_PINNING_ENABLED so local dev against the mock
 * servers (plain ws/http on localhost) keeps working. MUST be enabled in
 * production builds — CI check documented in docs/security-posture.md.
 */
export async function initializeCertificatePinning(): Promise<void> {
  if (!isPinningEnabled()) {
    if (__DEV__) {
      console.warn('[security] SSL pinning DISABLED (EXPO_PUBLIC_PINNING_ENABLED != true)');
    }
    return;
  }

  try {
    await initializeSslPinning(pinnedDomains);
  } catch (error) {
    // A pinning bootstrap failure in production is a security event, not a
    // silent fallback to unpinned TLS.
    securityEvents.publish(
      'appIntegrity',
      `ssl pinning init failed: ${error instanceof Error ? error.message : 'unknown'}`,
    );
    throw error;
  }
}
