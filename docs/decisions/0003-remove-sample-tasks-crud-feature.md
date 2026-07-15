# 0003. Remove the sample Tasks CRUD feature

- **Status:** Accepted
- **Date:** 2026-07-15
- **Deciders:** kelvin

## Context

A Tasks CRUD feature (zod contract, in-memory repository, react-query hooks,
shared form, four screens, routes, and a home entry button) was built as a
teaching/onboarding example of the "add a feature" recipe. Keeping demo CRUD in
a foundation repo risks it being mistaken for a real product feature (see
[0002](0002-treat-repo-as-foundation-not-product.md)).

## Decision

Remove the Tasks feature from the codebase — all of `src/features/tasks/`,
`app/tasks/`, and `src/core/api/contracts/task.ts`; revert the watchlist entry
button and the root-layout route registration. Preserve the *pattern* as the
`onboard-member` skill's feature recipe instead of as live code.

## Alternatives considered

- **Keep Tasks as a living example** — clutters the foundation and implies it is
  a product feature. Rejected.
- **Move it under an `examples/` area** — still ships demo code; the recipe in
  the skill already covers the need. Rejected (YAGNI).

## Consequences

- **Positive:** repo stays a clean foundation; `npm run verify` green
  (42 suites / 198 tests after removal).
- **Follow-ups:** the build recipe lives in
  `.claude/skills/onboard-member/references/feature-recipe.md`.
