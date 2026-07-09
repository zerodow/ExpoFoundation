import type { ExpoConfig } from 'expo/config';

// Single source of native truth (CNG). Native projects are generated via
// `npx expo prebuild` and must never be committed.
const config: ExpoConfig = {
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
    bundleIdentifier: 'com.robofoundation.app',
  },
  android: {
    package: 'com.robofoundation.app',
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
  ],
  experiments: {
    typedRoutes: true,
  },
};

export default config;
