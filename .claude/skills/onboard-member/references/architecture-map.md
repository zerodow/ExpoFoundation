# Architecture Map — RoboFoundation

The foundation tour for Track A. Read the real files first; cite `path:line`.
Teach in the order below (smallest unit → whole system).

## Read these first (Step 0)

1. `README.md` — 10-line architecture + scripts.
2. `docs/system-architecture.md` — module boundaries, realtime pipeline, decision log.
3. `docs/code-standards.md` — conventions.
Then skim these core files (the ones the tour references):
`src/core/api/contracts/market.ts`, `src/core/api/http-client.ts`,
`src/core/realtime/{flush-scheduler,tick-store,tick-source,realtime-provider}.ts(x)`,
`src/core/realtime/hooks/use-quote.ts`, `src/features/watchlist/price-row.tsx`,
`app/_layout.tsx`, `app/(tabs)/_layout.tsx`, `src/features/order/use-symbols.ts`.

## 0. What kind of app

React Native + Expo (SDK 57, New Architecture, CNG) foundation for a stock
trading app. "Foundation" = skeleton + circulatory system, built so a team adds
features without re-solving the hard parts (realtime prices, fintech security,
auth/session, test harness, CI).

## 1. The one non-negotiable — ticks never touch React state

The hardest problem: prices tick hundreds of times/sec, but the screen must not
jank. The whole architecture protects one guarantee: **only the price cell that
changed re-renders.** Pipeline (`docs/system-architecture.md` "Realtime"):

```
WS frame → zod parse → FlushScheduler (coalesce, latest-wins, ~100ms)
  → TickStore (Map OUTSIDE React) → useQuote(ticker) [useSyncExternalStore]
  → only that PriceRow (memo) re-renders → flash on the UI thread (Reanimated)
```

Files: `flush-scheduler.ts` (coalescing), `tick-store.ts` (external store +
per-ticker listeners), `hooks/use-quote.ts` (`useSyncExternalStore` bridge),
`features/watchlist/price-row.tsx` (`memo`, subscribes to one ticker),
`realtime-provider.tsx` (`buildPipeline` wires it). Teach this first — it
explains ~80% of the codebase's decisions.

## 2. The dependency rule (the "law")

`app → features → core → (nothing)` (`docs/system-architecture.md`). Also:
`shared` imports no feature/core-api; features do not import each other.

| Layer | Role | Example |
|---|---|---|
| `app/` | thin routes (expo-router) — mount features only | `app/(tabs)/index.tsx` |
| `src/features/` | business logic, self-contained per feature | `watchlist`, `order`, `auth` |
| `src/core/` | infra, NO business logic | `realtime`, `api`, `security` |
| `src/shared/` | pure UI kit + utils | `format.ts`, `themed-text.tsx` |

Self-check: writing `useState`/API calls/data logic in an `app/` file → wrong
place. `core` must stay domain-free so every feature can depend on it.

## 3. Contract-first (zod)

No external data enters the app unvalidated. Every data flow starts at a zod
schema in `src/core/api/contracts/`. Teach:
- **One schema, two roles:** `z.infer` gives the TS type; the schema validates
  at runtime. Written once, never drift.
- **Read vs write shapes:** e.g. `Order` (read) vs `PlaceOrderRequest` (write);
  the client must not send server-owned fields (id, timestamps).
- **Boundary validation:** `http-client.ts` `safeParse`s every response and
  throws `ContractViolationError`. TS protects you from yourself (compile);
  zod protects you from the world (runtime). Fintech needs both — wrong data =
  wrong money.

## 4. Feature-first + layered core (the fintech-right structure)

Top level is organized **by feature**, not by type; the foundation is a
**layered core** for cross-cutting/security/money-critical concerns.
- `core/` (layered): `api/` (http, contracts, token), `realtime/`, `security/`
  (pinning, RASP, secure-storage, session-gate), `theme/`, `i18n/`.
- `features/`: `auth`, `watchlist`, `order`, `portfolio`.
- `shared/`: UI kit + utils.
Decision rule: "must be identical app-wide / security- or money-sensitive?" →
core. "specific to one capability?" → feature. Data hooks live in the feature
(e.g. `features/order/use-symbols.ts` uses the core `apiClient`) — core lends
the pipe; each feature pumps its own domain through it.

## 5. Routing (`app/`) + typed routes

`app/` is the navigation map: file location = route (expo-router). Route files
stay thin (mount a feature, read params). `_layout.tsx` = wrapper/navigator;
`(group)` = route group hidden from the URL; `[id].tsx` = dynamic segment.
`app.config.ts` sets `experiments.typedRoutes: true` → `router.push('/x')` is
type-checked against `.expo/types/router.d.ts` (a union of real routes). New
route not in the union → typecheck error. Types regenerate automatically on
`npm start` (Metro). Lesson: you cannot ship a link to a route that doesn't
exist.

## 6. react-query = the "ViewModel" layer

For REST-like data, custom hooks + `@tanstack/react-query` play the ViewModel
role. `useQuery` ≈ observing a StateFlow (`data`/`isLoading`/`isError` for
free); `useMutation` ≈ `viewModelScope.launch { repo.x() }`;
`invalidateQueries(key)` ≈ `StateFlow.emit` (notify observers → refetch →
re-render). The query cache surviving unmount ≈ a ViewModel surviving rotation.
`query-client.ts` configures it; `use-symbols.ts` is a live example.

## 7. Auth, session, security (fintech layer — know it exists)

Access token in memory, refresh token in Keychain/Keystore
(`core/api/token-manager.ts`); single-flight refresh on 401; biometric gate on
cold start / background > 60s (`core/security/session-gate.ts`); security
bootstrap = pinning + freeRASP + screen-capture protection
(`app/_layout.tsx` → `security-bootstrap.ts`; see `docs/security-posture.md`).
These are existence conditions, not add-ons.

## Suggested teaching order (Track A)

app is (0) → the realtime guarantee (1) → dependency rule (2) → contracts (3) →
structure (4) → routing + typed routes (5) → data layer (6) → security (7) →
finish at `docs/project-roadmap.md`.
