import { baseUrl } from '@/core/api/http-client';

/**
 * Device attestation service — INTERFACE ONLY for now.
 *
 * Deviation from plan (recorded): the npm package `expo-app-integrity`
 * turned out to be a stale third-party module pinning SDK-48-era peers, not
 * an official Expo package. Native Play Integrity / App Attest wiring is
 * deferred until the backend attestation endpoint exists; candidates are a
 * local Expo Module (modules/ infra, phase 8) wrapping Play Integrity +
 * DCAppAttest, or the official package if/when Expo ships one.
 * docs/security-posture.md tracks this as an open hardening item.
 */

export interface AttestationProvider {
  /** Returns a platform integrity token, or null when unavailable. */
  requestToken(challenge: string): Promise<string | null>;
}

/** Placeholder provider until the native module lands. */
export const noopAttestationProvider: AttestationProvider = {
  requestToken: async () => null,
};

/**
 * Posts an attestation token to the backend. Tolerates 404 (endpoint not
 * built yet) and missing tokens — callers treat attestation as advisory
 * until the backend contract is final.
 */
export async function submitAttestation(
  challenge: string,
  provider: AttestationProvider = noopAttestationProvider,
): Promise<'submitted' | 'unavailable' | 'endpoint-missing'> {
  const token = await provider.requestToken(challenge);
  if (!token) return 'unavailable';

  const response = await fetch(`${baseUrl()}/attest`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ challenge, token }),
  });
  if (response.status === 404) return 'endpoint-missing';
  return 'submitted';
}
