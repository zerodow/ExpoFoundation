# 0006. Degrade the SecureStore auth gate instead of failing login

- **Status:** Accepted
- **Date:** 2026-08-14
- **Deciders:** kelvin

## Context

`secure-storage.ts` stored the refresh token with `requireAuthentication: true`.
On Android that option applies to **writes as well as reads**, and the Keystore
key is created with `setUserAuthenticationRequired(true)` — which fails outright
when the device has no secure credential enrolled. The gated `setItemAsync`
therefore throws instead of prompting.

`useLogin` writes the refresh token immediately after a successful
`POST /auth/login`, so the throw surfaced as a failed mutation and the login
screen rendered only `auth.loginFailed` ("Đăng nhập thất bại"). The network call
had in fact succeeded — nothing was logged, because react-query captured the
rejection into mutation error state.

Two populations hit this:

- **CI emulators** — no lock screen is configured. The nightly E2E workflow
  failed on all 3 flows at the first post-login assertion for 30 consecutive
  nights (~27 min of CI per night). Every flow starts with login, so the whole
  suite was blocked by this one write.
- **Real users who never set a PIN or biometric** — they could not log in at
  all, and the only diagnostic was a generic error string.

The second case makes this a product defect, not merely a test-environment
problem. The E2E suite had been reporting it correctly since it was written; the
result was simply never read.

## Decision

We will resolve auth-gating at runtime instead of hardcoding it, and fail open:

1. `EXPO_PUBLIC_DISABLE_AUTH_GATE=true` disables the gate — E2E builds only,
   never store builds.
2. Otherwise, if `SecureStore.canUseBiometricAuthentication()` is false, drop the
   gate and publish a `passcode` security event.
3. Otherwise keep the gate.

The decision is memoized per process, because reads and writes must agree: an
item written ungated must not later be read gated.

## Alternatives considered

- **Enroll a PIN on the CI emulator** (`adb shell locksettings set-pin`) — keeps
  production code untouched and exercises the real gated path, but the gate then
  raises a system biometric dialog that Maestro must dismiss, and it leaves the
  production defect for PIN-less users in place. Rejected: fixes the symptom on
  CI only.
- **Try gated, catch, retry ungated** — handles Android devices that have a PIN
  but no fingerprint (see cost below), at the price of a double write per call
  and an exception path that could mask genuine Keystore failures. Rejected for
  now as the more complex option; reconsider if telemetry shows the `passcode`
  event firing on devices that do have a secure lock screen.
- **Surface "set up a device lock" to the user instead of degrading** — correct
  for a real fintech product, wrong for a foundation whose consumers are not all
  fintech. Left to the consuming app.

## Consequences

- **Positive:** login works on every device. The E2E suite can reach past the
  first screen, so the other 12 CI steps stop being wasted. Degradation is
  observable through the security bus rather than silent.
- **Cost / negative:** an Android device with a PIN but no enrolled biometric now
  stores the refresh token ungated even though the gate would have worked —
  `canUseBiometricAuthentication()` reports biometrics only. Accepted: failing
  open beats blocking login.
- **Follow-ups:** a fintech consumer of this foundation must decide whether
  degradation is acceptable or whether it should hard-block with a "set a device
  lock" screen. `EXPO_PUBLIC_DISABLE_AUTH_GATE` must never be set in a store
  build — worth a release-pipeline assertion.
