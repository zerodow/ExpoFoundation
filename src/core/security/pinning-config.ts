/**
 * SSL public-key pinning configuration.
 *
 * TODO(user): replace placeholder hashes with the real SPKI SHA-256 pins of
 * the internal backend BEFORE any production build:
 *   openssl s_client -connect api.example.vn:443 | openssl x509 -pubkey -noout \
 *     | openssl pkey -pubin -outform der | openssl dgst -sha256 -binary | base64
 * Always ship TWO pins (active + backup) so certificate rotation never
 * requires an emergency app release. Rotation runbook: docs/security-posture.md.
 */

export interface PinnedDomain {
  includeSubdomains: boolean;
  publicKeyHashes: string[];
}

/** Read at call time so builds/tests can toggle via env. */
export function isPinningEnabled(): boolean {
  return process.env.EXPO_PUBLIC_PINNING_ENABLED === 'true';
}

export const pinnedDomains: Record<string, PinnedDomain> = {
  'api.internal-backend.example': {
    includeSubdomains: true,
    publicKeyHashes: [
      'PLACEHOLDER_PRIMARY_PIN_sha256_base64==',
      'PLACEHOLDER_BACKUP_PIN_sha256_base64==',
    ],
  },
};
