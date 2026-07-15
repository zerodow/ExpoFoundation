# Feature Recipe — build a feature bottom-up (Track B)

Teach by building. Work one step at a time, verify after each, pause for the
learner. Build the "brain" (data) fully before the "face" (UI) — the UI is
light once the data layer exists. A simple CRUD makes a good worked example to
build with a learner (e.g. a Tasks list: list/create/detail/edit/delete).

## The 8 steps

| # | Step | Location | Key question |
|---|---|---|---|
| 1 | Contract (zod) | `core/api/contracts/x.ts` | Data shape? Read vs write shapes? |
| 2 | Repository (seam) + test | `features/x/x-repository.ts` | Where does data come from? |
| 3 | Data hooks (react-query) | `features/x/use-x.ts` | Read (`useQuery`), write (`useMutation`), invalidate what? |
| 4 | Shared form (if needed) | `features/x/x-form.tsx` | Can create & edit share it? |
| 5 | Screens | `features/x/*-screen.tsx` | Each screen wires which hook + form? |
| 6 | Routes | `app/x/*` | Which URLs? Dynamic `[id]`? (regen types) |
| 7 | Entry point | edit an existing screen | Where does the user get in? |
| 8 | Verify | — | `npm run verify` green |

## Step details

**1. Contract.** `z.object({...})` + `export type X = z.infer<typeof xSchema>`.
Split read (`xSchema`, includes id/timestamps) from write (`xInputSchema`,
only client-sent fields). Put it in `core/api/contracts` (shared wire truth).
Add form-friendly messages/`.trim()` to the input schema.

**2. Repository = the seam.** Encapsulate data access behind functions
(`list/get/create/update/delete`). Start in-memory (module-level array, seeded,
with a simulated `LATENCY_MS` so loading states are real); later swap each body
for `apiClient.request(...)` — hooks/screens/tests do NOT change. Validate with
the schema even in the mock (a data source must honor the contract). Use
immutable updates (new array each write). Add a `__resetTasks`-style test helper.
Test it now (repository behavior is testable with zero UI).

**3. Hooks (react-query).** Centralize query keys (`['x']`, `['x', id]`).
`useX`/`useX(id)` = `useQuery`; `useCreateX`/`useUpdateX`/`useDeleteX` =
`useMutation` with `onSuccess: invalidateQueries({ queryKey })`. That
invalidate is the reactive magic — never hand-mutate the list. Hooks live in
the feature (not core); they are thin wrappers, not coverage-gated.

**4. Form.** One `<XForm>` for create AND edit; the only difference is
`initialValues` + `submitLabel`. Validate via `zodResolver(xInputSchema)` (same
schema the repository accepts). Use RHF `Controller` to bridge RN `TextInput`.
Keep it "dumb": it never calls the repository or navigates — the parent screen
wires the mutation through `onSubmit`. Mirror `src/features/auth/login-screen.tsx`.

**5. Screens.** Thin containers: read react-query flags for loading/empty/error
states, wire mutation + navigation. Screens receive ids as **props**
(router-agnostic → testable); reading URL params stays in the route file. Use
`useTheme()` + `src/shared/ui` primitives; screens inside a header-ed stack use
a plain themed `View`, not `<Screen>` (which adds a top inset).

**6. Routes.** File location = URL. `app/x/_layout.tsx` (nested stack, headers +
header buttons), `index.tsx`, `new.tsx`, `[id].tsx`, `edit/[id].tsx`. Route
files read params (`useLocalSearchParams`) and pass to the screen. Because
`typedRoutes` is on, `router.push('/x/...')` errors until the route exists AND
types regenerate — run `npm start` (Metro regenerates `.expo/types`), or note
it regenerates in normal dev. For dynamic navigation use the object form:
`router.push({ pathname: '/x/[id]', params: { id } })`. Extra params beyond the
path segment become query string; everything reads back as `string` → parse/
validate.

**7. Entry.** Add the way in (a button/link) on an existing screen with
`router.push('/x')`.

**8. Verify.** `npm run verify` = lint + typecheck + test + coverage (mirrors
CI). Coverage gate applies to `src/core` + `src/shared/utils` only, so the new
contract file needs a test that touches it (the repository test does).

## CRUD → files map

| CRUD | Screen | Route | Hook | HTTP (later) |
|---|---|---|---|---|
| List | `x-list-screen` | `index.tsx` → `/x` | `useX` | GET |
| Create | `x-create-screen` | `new.tsx` → `/x/new` | `useCreateX` | POST |
| Update | `x-edit-screen` | `edit/[id].tsx` | `useUpdateX` | PUT |
| Detail | `x-detail-screen` | `[id].tsx` → `/x/:id` | `useX(id)` | GET |
| Delete | *(button + confirm)* | *(no route)* | `useDeleteX` | DELETE |

Note: Delete is an action, not a screen. Not everything is REST — the `order`
feature places orders over the realtime channel (`use-place-order.ts`), not via
`apiClient`. Choose the right pattern for the data.

## Evolving to a real backend

Swap the repository bodies from in-memory to
`apiClient.request('/x', { schema })`. Nothing above the seam changes. Add the
matching mock endpoint under `mocks/` so it runs end-to-end.

## When to group a large feature folder

Small feature (~≤10 files) → keep flat + `*-screen.tsx` naming. Large feature →
group. Let the dependency graph decide: map imports first; if a sub-feature
split dumps everything into `shared/`, the graph is telling you it's one
cohesive feature — group by role or capability instead.
