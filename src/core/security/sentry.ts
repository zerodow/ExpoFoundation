import * as Sentry from '@sentry/react-native';

import { securityEvents } from './security-events';

/**
 * Sentry crash + performance monitoring. Strict no-op when the DSN is
 * absent — local dev and CI produce zero outbound traffic.
 *
 * Sourcemap upload for non-EAS builds happens in CI via sentry-cli
 * (scripts/upload-sourcemaps.sh, phase 10) guarded by SENTRY_AUTH_TOKEN.
 */
export async function initializeSentry(): Promise<boolean> {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  if (!dsn) {
    if (__DEV__) console.warn('[observability] Sentry disabled (no DSN)');
    return false;
  }

  Sentry.init({
    dsn,
    tracesSampleRate: 0.2,
    // Financial app: never attach request/response bodies or PII.
    sendDefaultPii: false,
  });

  // Security events become breadcrumbs for incident forensics.
  securityEvents.subscribe((event) => {
    Sentry.addBreadcrumb({
      category: 'security',
      level: 'warning',
      message: event.threat,
      data: { detail: event.detail },
    });
  });

  return true;
}
