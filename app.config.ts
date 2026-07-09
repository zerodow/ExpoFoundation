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
  plugins: ['expo-router'],
  experiments: {
    typedRoutes: true,
  },
};

export default config;
