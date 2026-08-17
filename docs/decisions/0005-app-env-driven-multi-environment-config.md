# 0005. Drive multi-environment config from APP_ENV with a constant native project name

- **Status:** Accepted
- **Date:** 2026-07-16
- **Deciders:** Đức Lê Minh

## Context

The foundation needs three environments (development / staging / production)
that can be installed side-by-side on one device and point at different
backends. Two constraints shape the solution:

- **CNG + fastlane coupling:** `expo prebuild` derives the Xcode project and
  scheme name from the sanitized app `name`, and `fastlane/Fastfile` hardcodes
  workspace `ios/RoboFoundation.xcworkspace` / scheme `RoboFoundation`. A
  per-environment `name` would generate differently-named native projects and
  break every iOS lane.
- **Expo env loading:** Expo CLI only auto-loads `.env` files by `NODE_ENV`
  (development/production) — there is no native "staging" concept, and
  `EXPO_PUBLIC_*` values are inlined into the JS bundle at build time (they are
  not secrets, but they are also not switchable at runtime).

Existing hardcoded identities also matter: Maestro flows and
`e2e/scripts/run-flashlight.sh` reference `appId: com.robofoundation.app`.

## Decision

We will drive environment identity from a single `APP_ENV` variable
(`development` default / `staging` / `production`) read by a dynamic
`app.config.ts`:

- `expo.name` stays constant (`RoboFoundation`); the user-visible name varies
  via `ios.infoPlist.CFBundleDisplayName` and a small
  `plugins/with-android-app-label.ts` plugin writing `app_name` in strings.xml.
- Bundle ids get env suffixes (`.dev` / `.staging` / none) for side-by-side
  installs. Unknown `APP_ENV` values fail config evaluation loudly.
- Locally, staging values load from `.env.staging` via `dotenv-cli`
  (`npm run start:staging` etc.); development keeps the plain `.env` flow.
- In CI, values come from GitHub repo variables: `build-dev.yml` builds the
  staging channel (`STAGING_*`), `release.yml` builds production (`PROD_*`,
  with a hardening-gate check that the URLs are set).
- The nightly E2E build sets `APP_ENV=production` so the bundle id matches the
  appId hardcoded in Maestro/Flashlight; `E2E_BUILD` stays a separate,
  orthogonal cleartext flag.

## Alternatives considered

- **Vary `expo.name` per environment** — the conventional Expo pattern, but it
  renames the generated Xcode project/scheme, forcing fastlane lanes to become
  env-parameterized and making the native project name depend on prebuild's
  name-sanitization rules. Rejected as fragile against the existing pipeline.
- **`eas.json` build profiles** — the repo deliberately runs CI/CD without EAS
  (fastlane + GitHub Actions), so EAS-only env plumbing does not apply.
- **Runtime environment switching (one binary, in-app picker)** — conflicts
  with `EXPO_PUBLIC_*` build-time inlining and widens the attack surface of a
  fintech app (prod binary that can be pointed at arbitrary backends).
- **A `.env.staging` auto-load hack inside `app.config.ts`** — mutating
  `process.env` during config evaluation is undocumented behavior; `dotenv-cli`
  does the same thing explicitly in the npm script.

## Consequences

- **Positive:** dev/staging/prod install side-by-side with distinct labels;
  release builds fail at the gate (not at first app launch) when production
  URLs are missing; fastlane, Maestro, and Flashlight keep working unchanged.
- **Cost / negative:** Android launcher label needs a custom plugin instead of
  `expo.name`; staging runs depend on remembering the `:staging` script
  variants; the E2E build's "production" identity is slightly misleading (it
  is a mock-pointed, cleartext build).
- **Follow-ups:** register the `.staging` bundle id + match provisioning before
  enabling iOS builds in `build-dev.yml`; set the `STAGING_*` / `PROD_*` repo
  variables when real backends exist; consider tagging Sentry events with
  `extra.appEnv`.
