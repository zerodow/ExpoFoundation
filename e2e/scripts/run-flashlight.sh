#!/usr/bin/env bash
# Measures device performance (FPS/CPU/RAM) of the watchlist-scroll flow
# under a live tick storm. Requires: Android device/emulator via adb, the
# E2E build installed, mock servers running, maestro + flashlight CLIs.
# Usage: ./e2e/scripts/run-flashlight.sh [results-path]
set -euo pipefail

RESULTS="${1:-flashlight-report.json}"
BUNDLE_ID="com.robofoundation.app"

flashlight test \
  --bundleId "$BUNDLE_ID" \
  --testCommand "maestro test e2e/flows/watchlist-scroll.yaml" \
  --iterationCount 3 \
  --resultsFilePath "$RESULTS"

node e2e/scripts/check-budgets.cjs "$RESULTS" --gate "${PERF_GATE:-warn}"
