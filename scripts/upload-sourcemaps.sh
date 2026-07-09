#!/usr/bin/env bash
# Uploads Hermes sourcemaps to Sentry for non-EAS builds. No-op without
# SENTRY_AUTH_TOKEN so CI stays green before Sentry is provisioned.
# Requires: SENTRY_AUTH_TOKEN, SENTRY_ORG, SENTRY_PROJECT.
set -euo pipefail

if [ -z "${SENTRY_AUTH_TOKEN:-}" ]; then
  echo "upload-sourcemaps: SENTRY_AUTH_TOKEN absent — skipping (expected before Sentry setup)"
  exit 0
fi

: "${SENTRY_ORG:?SENTRY_ORG required when SENTRY_AUTH_TOKEN is set}"
: "${SENTRY_PROJECT:?SENTRY_PROJECT required when SENTRY_AUTH_TOKEN is set}"

DIST_DIR="${1:-dist}"

# Export the bundle + sourcemaps, then hand them to sentry-cli.
npx expo export --platform android --platform ios --output-dir "$DIST_DIR" --source-maps

npx sentry-cli sourcemaps upload \
  --org "$SENTRY_ORG" \
  --project "$SENTRY_PROJECT" \
  "$DIST_DIR"

echo "upload-sourcemaps: done"
