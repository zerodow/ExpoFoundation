# 0002. Treat the repository as a foundation, not a finished product

- **Status:** Accepted
- **Date:** 2026-07-15
- **Deciders:** kelvin

## Context

RoboFoundation provides a skeleton plus infrastructure (realtime, security,
auth/session, test harness, CI) for a React Native + Expo fintech trading app.
New members could mistake sample features, mocks, and default security controls
for production-ready, final code.

## Decision

Explicitly frame the repo as a foundation / starter. Existing features, mocks
(in-memory / mock WS server), security controls, and patterns are starting
points to be enhanced and adapted to real requirements — not treated as complete
or immutable. This framing is stated in `README.md` and `.claude/rules/CLAUDE.md`.

## Alternatives considered

- **Leave it implicit** — risks new members shipping demo-grade code as
  production. Rejected.
- **Delete all sample/demo code** to avoid confusion — loses useful reference
  patterns. Rejected in favour of clear framing plus roadmap pointers.

## Consequences

- **Positive:** contributors harden/extend the baseline (real backend behind the
  repository / `TickSource` seams, real auth, stricter security, wider coverage)
  instead of assuming it is production-final.
- **Follow-ups:** `docs/project-roadmap.md` and `docs/security-posture.md` hold
  the "before production" work.
