import { useEffect } from 'react';
import * as ScreenCapture from 'expo-screen-capture';

import { securityEvents } from './security-events';

/**
 * Blocks screenshots/recording while a sensitive screen is mounted
 * (Android FLAG_SECURE; iOS secure-field technique) and logs screenshot
 * attempts where the OS reports them.
 */
export function usePreventScreenCapture(tag: string): void {
  useEffect(() => {
    let subscription: { remove(): void } | undefined;

    void ScreenCapture.preventScreenCaptureAsync(tag).catch(() => {
      // Native module missing (bare jest env) — protection is best-effort.
    });
    try {
      const candidate = ScreenCapture.addScreenshotListener(() => {
        securityEvents.publish('screenshot', `screen:${tag}`);
      });
      subscription = typeof candidate?.remove === 'function' ? candidate : undefined;
    } catch {
      subscription = undefined;
    }

    return () => {
      void ScreenCapture.allowScreenCaptureAsync(tag).catch(() => {});
      subscription?.remove();
    };
  }, [tag]);
}
