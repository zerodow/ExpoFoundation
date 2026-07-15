# 0004. Use Expo Router without adding React Navigation as a dependency

- **Status:** Accepted
- **Date:** 2026-07-15
- **Deciders:** kelvin

## Context

The app uses `expo-router` (SDK 57). Many React Native boilerplates list both
`expo-router` and `@react-navigation/*` in their dependencies, which raised the
question of whether this repo should also add React Navigation directly.

Verified facts (official docs + this repo's lockfile):

- Historically (SDK ≤ 55) Expo Router was a file-based layer built directly on
  React Navigation, so app code often imported from `@react-navigation/*` and
  both packages appeared together.
- Since **SDK 56, Expo Router forked React Navigation internally**. Application
  code can no longer import from external `@react-navigation/*` packages; the
  equivalent APIs are re-exported from `expo-router/*` entry points (e.g.
  `expo-router/react-navigation`, `expo-router/js-top-tabs`, `withLayoutContext`).
  The runtime API is unchanged — only the import specifiers moved.
- This repo's `package-lock.json` contains **zero** `@react-navigation/*`
  entries. `expo-router@57.0.4` depends on `standard-navigation` (the
  internalized navigation core) plus `react-native-screens` and
  `react-native-drawer-layout`. `package.json` lists only `expo-router`.

## Decision

We will **not** add `@react-navigation/*` packages to this project. Navigation
is provided by Expo Router's bundled navigation core. When React Navigation–style
APIs are needed (e.g. `useNavigation`, custom or top-tab navigators), import them
from the corresponding `expo-router/*` entry point instead of installing
`@react-navigation/*`.

## Alternatives considered

- **Install `@react-navigation/*` alongside Expo Router** (the old SDK ≤ 55
  pattern) — unsupported for application imports since SDK 56, duplicates the
  navigation engine, invites version drift against Expo's fork, and undoes the
  decoupling. Rejected.
- **Drop Expo Router and use bare React Navigation** — loses file-based routing,
  typed routes, automatic deep linking, and automatic route-based code
  splitting; a large migration with no benefit for this app. Rejected.

## Consequences

- **Positive:** one navigation source of truth; smaller, simpler dependency tree;
  typed routes and automatic code splitting retained; stays on Expo's supported
  path so upgrades remain predictable.
- **Cost / negative:** file-based routing hides parent/child relationships in the
  folder structure (you must read `app/` and `_layout.tsx` as the map); navigation
  is tied to Expo/Metro; any React Navigation API must be imported from an
  `expo-router/*` entry point rather than the familiar `@react-navigation/*` path.
- **Follow-ups:** do not add `@react-navigation/*` to `package.json`; when code
  needs those APIs, import from `expo-router/*`.
