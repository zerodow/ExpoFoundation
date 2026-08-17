# Architecture Decision Records (ADR)

This folder holds the **"why"** behind non-obvious choices in RoboFoundation, so
any member (now or in a year) can trace the reasoning instead of guessing.

> Rationale lives in **git** here — not in Claude's local memory (which is
> per-machine and not shared). See [0001](0001-record-decisions-as-adrs.md).

## Two tiers

| Kind of decision | Where to record it |
|---|---|
| **Quick / local** (easily reversible, no real trade-off) | one row in the **Decision log** table of [`../system-architecture.md`](../system-architecture.md) |
| **Real trade-off** (chose between approaches, cut scope, reversed a choice) | a numbered **ADR file** in this folder |

Do not record trivial mechanical choices (variable names, formatting). Apply YAGNI.

## Writing an ADR

1. Next number = highest existing `NNNN-*.md` + 1, zero-padded to 4 digits.
2. Copy [`0000-template.md`](0000-template.md) → `NNNN-<kebab-slug>.md`.
3. Fill every section. Record the **why**, not just the what.
4. Status flows: `Proposed` → `Accepted` → `Superseded by NNNN` / `Deprecated`.
   Never delete an **Accepted** decision — supersede it so history stays intact.
   A `Proposed` ADR withdrawn before acceptance may simply be removed.

The `/decision-record` skill automates this (template, numbering, when to
capture). ADR IDs stay in `docs/` only — keep them out of code, comments,
commit messages, and test names.

## Index

| # | Decision | Status |
|---|---|---|
| [0001](0001-record-decisions-as-adrs.md) | Record decisions as ADRs | Accepted |
| [0002](0002-treat-repo-as-foundation-not-product.md) | Treat the repo as a foundation, not a finished product | Accepted |
| [0003](0003-remove-sample-tasks-crud-feature.md) | Remove the sample Tasks CRUD feature | Accepted |
| [0004](0004-use-expo-router-without-adding-react-navigation.md) | Use Expo Router without adding React Navigation | Accepted |
| [0005](0005-app-env-driven-multi-environment-config.md) | Drive multi-environment config from APP_ENV with a constant native project name | Accepted |
