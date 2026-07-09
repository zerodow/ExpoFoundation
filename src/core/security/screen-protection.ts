import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as ScreenCapture from 'expo-screen-capture';

import { securityEvents } from './security-events';

/**
 * Blocks screenshots/recording while a sensitive screen is mounted
 * (Android FLAG_SECURE — rock solid) and logs screenshot attempts where the
 * OS reports them.
 *
 * iOS capture-blocking is intentionally OFF: the secure-text-field technique
 * expo-screen-capture uses has a known UIKit glitch — rapid view-hierarchy
 * changes (tab spamming) can leave the secure layer covering the window,
 * blanking the whole app. iOS coverage lands with the app-switcher privacy
 * overlay (roadmap item M6 in docs/security-posture.md).
 */
export function usePreventScreenCapture(tag: string): void {
  useEffect(() => {
    let subscription: { remove(): void } | undefined;

    if (Platform.OS === 'android') {
      void ScreenCapture.preventScreenCaptureAsync(tag).catch(() => {
        // Native module missing (bare jest env) — protection is best-effort.
      });
    }
    try {
      const candidate = ScreenCapture.addScreenshotListener(() => {
        securityEvents.publish('screenshot', `screen:${tag}`);
      });
      subscription = typeof candidate?.remove === 'function' ? candidate : undefined;
    } catch {
      subscription = undefined;
    }

    return () => {
      if (Platform.OS === 'android') {
        void ScreenCapture.allowScreenCaptureAsync(tag).catch(() => {});
      }
      subscription?.remove();
    };
  }, [tag]);
}
