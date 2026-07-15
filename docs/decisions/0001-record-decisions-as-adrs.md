# 0001. Record decisions as ADRs

- **Status:** Accepted
- **Date:** 2026-07-15
- **Deciders:** kelvin

## Context

Decisions and answered "why did we do it this way" questions lived only in chat,
PRs, and people's heads. New members repeatedly need the rationale and had no
durable, discoverable record in the repo. Claude's local memory is per-machine
and not shared or git-tracked, so it cannot serve as the team's record.

## Decision

Record substantive decisions as Architecture Decision Records (ADRs) in
`docs/decisions/`, git-tracked and reviewed in PRs. Two tiers: quick decisions
get a one-line row in the "Decision log" table of `docs/system-architecture.md`;
decisions with real trade-offs get a numbered ADR file. Capture is standardized
by the `/decision-record` skill.

## Alternatives considered

- **Claude memory only** — not shared, not in git → invisible to the team.
  Rejected for team-facing rationale (kept for Claude's own session continuity).
- **Free-form notes in PRs / a wiki** — not discoverable from the repo, drifts
  out of date. Rejected.
- **Heavyweight RFC process** — too much ceremony for this stage. Rejected (YAGNI).

## Consequences

- **Positive:** any member can trace the "why" by reading `docs/decisions/`.
- **Cost:** small overhead per decision; mitigated by the two-tier split and the
  skill template.
- **Follow-ups:** ADR IDs stay in docs only — not in code, comments, commit
  messages, or test names (repo's stable-code-artifact rule).
