import type { ExpoConfig } from 'expo/config';

const APP_ENVS = ['development', 'staging', 'production'] as const;
type AppEnv = (typeof APP_ENVS)[number];

function resolveAppEnv(): AppEnv {
  const raw = process.env.APP_ENV ?? 'development';
  if (!(APP_ENVS as readonly string[]).includes(raw)) {
    throw new Error(`Unknown APP_ENV "${raw}" — expected one of: ${APP_ENVS.join(', ')}`);
  }
  return raw as AppEnv;
}

const appEnv = resolveAppEnv();

// Per-environment identity. Bundle id suffixes let dev/staging/prod install
// side-by-side on one device; the launcher label tells them apart.
const ENV_IDENTITY: Record<AppEnv, { label: string; bundleSuffix: string }> = {
  development: { label: 'Robo Dev', bundleSuffix: '.dev' },
  staging: { label: 'Robo Staging', bundleSuffix: '.staging' },
  production: { label: 'RoboFoundation', bundleSuffix: '' },
};

const { label, bundleSuffix } = ENV_IDENTITY[appEnv];

// Single source of native truth (CNG). Native projects are generated via
// `npx expo prebuild` and must never be committed.
const config: ExpoConfig = {
  // `name` must stay constant: prebuild derives the Xcode project/scheme name
  // from it and fastlane builds the hardcoded 'RoboFoundation' scheme. The
  // user-visible name varies via CFBundleDisplayName / strings.xml instead.
  name: 'RoboFoundation',
  slug: 'robofoundation',
  version: '0.1.0',
  scheme: 'robofoundation',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  // New Architecture is mandatory on SDK 57 — no flag needed.
  // OTA updates disabled by decision: every release ships through store review.
  updates: {
    enabled: false,
  },
  ios: {
    supportsTablet: false,
    bundleIdentifier: `com.robofoundation.app${bundleSuffix}`,
    infoPlist: {
      CFBundleDisplayName: label,
    },
  },
  android: {
    package: `com.robofoundation.app${bundleSuffix}`,
    adaptiveIcon: {
      backgroundColor: '#0B1220',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    favicon: './assets/favicon.png',
  },
  extra: {
    // Runtime-readable environment (expo-constants) — e.g. Sentry env tag.
    appEnv,
  },
  plugins: [
    'expo-router',
    [
      'expo-build-properties',
      {
        android: {
          // freeRASP requires minSdk >= 23; SDK 57 default is higher but pin explicitly.
          minSdkVersion: 24,
          // R8 shrinking/obfuscation for release builds.
          enableProguardInReleaseBuilds: true,
          // Fintech: no cleartext HTTP ever in real builds. E2E builds opt in
          // (E2E_BUILD=true) so the emulator can reach the mock servers on
          // the host (10.0.2.2) — never set for store builds.
          usesCleartextTraffic: process.env.E2E_BUILD === 'true',
        },
      },
    ],
    [
      '@sentry/react-native/expo',
      {
        // TODO(user): set real org/project; uploads only run in CI with SENTRY_AUTH_TOKEN.
        organization: 'placeholder-org',
        project: 'robofoundation',
      },
    ],
    // freeRASP native SDK integration (Talsec): adds the Talsec maven repo
    // and pins Android minSdk — actual monitoring config lives in rasp.ts.
    ['freerasp-react-native', { android: { minSdkVersion: '24' } }],
    ['./plugins/with-android-app-label', { label }],
  ],
  experiments: {
    typedRoutes: true,
  },
};

export default config;
