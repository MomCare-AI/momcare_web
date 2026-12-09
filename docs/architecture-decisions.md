# Architecture Decisions

A log of _why_, not _what_ — the code shows what exists, this records the
reasoning behind decisions that aren't obvious from reading it. New entries
go at the bottom, oldest first.

## 2026-08-09 — Feature-based folder structure

Chosen over grouping by file type (all pages together, all components
together, etc.). Each real-world domain (`auth`, later `patients`,
`appointments`, ...) owns its own `components/`, `hooks/`, `services/`,
`types.ts`. Scales better across three portals and multiple contributors
because logic for one thing lives in one place instead of scattered across
parallel type-based folders. See `docs/conventions.md` for the exact shape.

## 2026-08-09 — `app/` cannot be renamed or reordered

Next.js hardcodes the `app/` folder name to locate routes — confirmed by
testing (`01-app` broke the build with "Couldn't find any pages or app
directory"). This ruled out forcing a custom on-disk folder order via
numeric prefixes across `src/`, since digits sort before letters and would
always push `app` out of first position. Standard alphabetical folder names
were kept instead of a prefix scheme, because the cosmetic ordering benefit
didn't outweigh making every `@/` import path permanently uglier
(`@/b-features/...`) for the life of the project.

## 2026-08-09 — `middleware.ts` → `proxy.ts`

Next.js 16 deprecates the `middleware` file/export name in favor of `proxy`
(confirmed in `node_modules/next/dist/docs/01-app/02-guides/upgrading/version-16.md`).
`AGENTS.md` requires heeding deprecation notices in this repo, so the file
is `src/proxy.ts` exporting `proxy()`, not `middleware()`.

## 2026-08-09 — Auth token in `localStorage` + `Authorization` header, not a cookie

The backend is a separate Django REST API that re-validates the token on
every request — Django is the real authorization boundary, not anything in
Next.js. That means client-held token + header (as `services/api-client.ts`
already does) is the standard, correct pattern for a decoupled backend, not
a gap to fix. Route-gating in `proxy.ts` (e.g. redirecting an NGO user away
from `/doctor`) is UX polish on top of that, not the security layer.
**Future option, not yet needed:** if instant server-side redirects become
worth it, drop just the user's _role_ (not the token) into a plain
readable cookie at login so `proxy.ts` can act on it without exposing the
real token there.

## 2026-08-09 — Only build what's real; empty folders over fake code

Feature domains with no real implementation (`nutrition`, `exercise`,
`ngo-management`, `admin-control`, and later `patients`, `alerts`,
`appointments`, `lab-reports`, `risk-engine`) were removed entirely rather
than kept as empty scaffolding, keeping only `auth` since it's the one
feature with real, working code. Same rule applied project-wide: fake
placeholder components (`return null`) and empty `actions/`/`store/`/
`types/` files were deleted, while their parent folders were kept (via
`.gitkeep`) as signposts for where future code goes. Rule: an empty folder
is an honest placeholder; a file with no real implementation is not.

## 2026-08-09 — `services/` is the default; `actions/` is opt-in

Next.js Server Actions do work with a Django backend (they can call it like
any server-side fetch), but they add a network hop (browser → Next server →
Django) that's only worth it for hiding a secret, avoiding CORS, or a
no-JS-fallback form. Since the API base URL is already public
(`NEXT_PUBLIC_API_URL`) and auth is a client-held token, most calls go
through `services/` (client → Django directly), matching what
`features/auth/services/auth.ts` already does. `actions/` stays available
for the specific cases above, not as the default path.

## 2026-08-09 — Pre-commit hooks: Husky + lint-staged + typecheck, no test step (initially)

Set up via the `setup-pre-commit` skill: Prettier on staged files, then
`npm run typecheck`. A `test` step was deliberately left out at first
because no test framework existed yet — adding a `test` command that would
just fail with "no test command found" would have blocked every commit.

`typecheck` runs `next typegen && tsc --noEmit`, not plain `tsc`, because
Next.js only generates route types (e.g. `LayoutProps`) via `next dev`,
`next build`, or `next typegen` — plain `tsc` fails on a clean checkout
where `.next/` doesn't exist yet (as it wouldn't after a fresh clone).

## 2026-08-09 — Vitest + React Testing Library for testing

Chosen by following Next.js's own current documentation
(`node_modules/next/dist/docs/01-app/02-guides/testing/vitest.md`) rather
than defaulting to Jest. First test written was a real one, against the
only real code that existed (`useAuth`) — not a placeholder test for
unbuilt features. `npx vitest run` (one-shot) was added to the pre-commit
hook once this existed; `npm run test` stays in watch mode for local dev.

## 2026-08-09 — No CI / branch protection yet; PR review instead

Given the small, trusted three-person team and how early-stage the project
is, GitHub Actions CI + branch protection was deliberately deferred rather
than set up preemptively. A required PR review (configured directly on
GitHub) covers the immediate risk instead. Revisit CI when the team grows,
multiple people are merging into `main` concurrently, or a broken `main`
would actually cost something (e.g. near a demo/deadline). Note the real
gap this leaves: PR review confirms a human looked at the diff, not that
tests/types were automatically re-verified — CI would add that guarantee
when it becomes worth the setup cost.

## 2026-08-09 — `core/` / `features/` / `shared/` three-tier split

Adopted after comparing against a real production RPM (Remote Patient
Monitoring) frontend a team member had worked on. That project's `core/`
vs `modules/` vs `shared/` split exposed a real gap in ours: `auth` was
sitting inside `features/` as if it were a business domain like `patients`
would be, when it's actually infrastructure every feature depends on.

Reconciled version (not a direct copy — several of their patterns exist
only because they're on Vite/React Router, not Next.js):

- **`core/`** — app-aware infrastructure: `auth/`, `api/` (the shared HTTP
  client, moved from `src/services/`), `authorization/`, `config/`
  (moved from `src/config/`), `guards/`, `notifications/`, `query/`.
  `features/auth/` moved to `core/auth/` wholesale, since authentication
  isn't a clinical domain.
- **`features/`** — business domains only. `dashboard/` added as an empty
  template (mirrors `auth`'s old shape) purely so the folder pattern is
  visible in the repo itself, not just described in `conventions.md`.
- **`shared/`** — renamed from `components/`, internally tiered by how
  composed something is: `ui/` (atoms), `components/` (molecules),
  `widgets/` (organisms), plus `charts/` and `forms/`. `hooks/` and `lib/`
  deliberately stay separate top-level folders, not folded into `shared/`
  — kept as their own thing rather than over-consolidating.
- **Flat `store/` and `actions/` folders removed.** State and Server
  Actions colocate with whatever owns them instead (`core/auth/auth.store.ts`
  once genuinely needed; `features/patients/actions/` once a feature needs
  a Server Action) rather than being dumped in a shared bucket with
  unrelated concerns.
- **`core/layouts/` and the reference project's module self-registration
  system were deliberately not adopted.** Next.js's `app/(group)/layout.tsx`
  already solves what their hand-built layout system solves (Vite has no
  file-based layouts). The registry pattern solves "toggle whole clinical
  programs on/off per tenant without redeploying" — not a problem MomCare
  has with three fixed portals.
- **`mockData/`** added at the project root — fake JSON shaped like real
  Django responses, so UI work isn't blocked waiting for the backend team
  to stage an endpoint.

## 2026-08-09 — Vitest pool set to `threads`, not the default `forks`

After moving `useAuth.test.ts` into `core/auth/hooks/`, `npx vitest run`
started failing consistently with `Timeout waiting for worker to respond`
— the default `forks` pool couldn't spawn a child process in this
environment (spawning processes vs. threads have different permission
requirements, and this environment restricts the former). Confirmed with
`--pool=threads`, which worked immediately. Set `pool: "threads"` in
`vitest.config.mts` so this doesn't randomly break for anyone whose
machine/CI environment has the same restriction.

## 2026-08-10 — TanStack Query for server data, set up now (not deferred)

Unlike the state-library question (still deferred — no second consumer of
shared client state exists yet), a data-fetching library was implemented
immediately once discussed, because the payoff is immediate: nearly every
real feature (patients, appointments, alerts) will fetch data from Django,
and each one would otherwise hand-roll its own loading/error/caching logic
with `useState`/`useEffect`, the way `useAuth.ts` currently does in miniature.

`core/query/queryClient.ts` follows TanStack Query's official Next.js App
Router pattern: a `makeQueryClient()` factory, called fresh on every
request on the server (`isServer` check) but memoized as a singleton in
the browser — this avoids both leaking one user's cached data into another
user's server-rendered request, and recreating the client on every client
render. `core/query/QueryProvider.tsx` is a client component wrapping
`app/layout.tsx`'s children, giving every route access to `useQuery`.
`staleTime: 60_000` is TanStack's own documented default recommendation
for this setup, not a MomCare-specific tuning decision — worth revisiting
once real endpoints exist and actual staleness needs are known.

Zustand (client-only state) remains explicitly not implemented, per the
"no second consumer yet" reasoning from the state-library discussion.

## 2026-08-10 — `useAuth` no longer uses a `useEffect` to set `loading: false`

`useAuth` had `loading` start `true`, then a `useEffect` immediately called
`setLoading(false)` — causing two renders to reach the final state
(`react-hooks/set-state-in-effect` lint error), plus an unused `setUser`
(nothing calls it yet). The effect existed as a placeholder for "check the
token, then stop loading" — genuinely async work that will need an effect
once there's a real backend to check against.

With no backend connected yet, that check can't happen at all, so the
honest fix isn't to keep the effect and silence the warning — it's to
recognize there's currently nothing to load: `loading` now initializes
directly to `false`, no effect, no unused setter. The return shape
(`{ user, loading }`) is unchanged, so nothing consuming this hook needs
to change when real token verification is added later — that's the point
at which the `useEffect` legitimately comes back, doing real async work
instead of immediately flipping a boolean.

## 2026-08-10 — PR #6 (login/signup) merged; mock auth moved off fake API routes

A teammate's separate PR added a real login/signup UI, a landing page, and
mock authentication (`app/api/auth/login/route.ts` and
`app/api/auth/register/route.ts` — Next.js Route Handlers returning
hardcoded fake users/tokens) so the form could be tested before Django
exists. Two problems surfaced after merging and pulling it locally:

1. **A real, verified bug:** `authService` called `/auth/login/`, but the
   mock handler lived at `/api/auth/login` — different path entirely.
   Confirmed by actually running the dev server and `curl`-ing both: the
   called path returned a 308 redirect (not a login response); the actual
   mock route returned 200 with the fake token. The form's login would
   have silently failed for anyone who pulled this without noticing.
2. **A structural problem, not just a routing typo:** a live route that
   validates credentials and issues tokens is backend logic running on
   the Next.js server — exactly what this repo's README says it doesn't
   have. It also meant the frontend invented the endpoint's contract
   (URL, field names, status codes) unilaterally, risking drift from
   whatever the real Django endpoint ends up looking like once the
   backend team builds it independently.

Fixed by removing `app/api/` entirely and switching to static data:
`src/mockData/users.json` (moved from a project-root `mockData/` — see
below) holds the fake accounts, and `authService.login`/`register` check
it directly in plain JS, no HTTP call at all right now. `useAuth.ts` was
updated to match the flattened return shape (no more axios `.data`
wrapper, since there's no axios call to unwrap). This is the same pattern
observed firsthand in a comparable production RPM frontend: mock _data_,
never a fake server standing in for the real backend, with the real
contract owned by whoever builds the backend
(`docs/postman_collection.json`), not guessed from the frontend side.

**Correction to the 2026-08-09 entry above:** `mockData/` was originally
placed at the project root, outside `src/`. Moved into `src/mockData/`
instead — the `@/` alias only resolves inside `src/`, so the root
placement would have forced ugly relative imports
(`../../../../mockData/...`), which `conventions.md` already says not to
do. Also matches where the comparable reference project actually put it
(`src/mockData/`, not project root).

**Also found while testing, not yet fixed:** `useAuth`'s `login`/
`register` both `router.push("/dashboard")` on success, but no
`/dashboard` route exists in this app — the real routes are
`/doctor`/`/ngo`/`/admin`. Flagged for whoever owns the login flow next;
not fixed here since it wasn't part of what this pass was addressing.

A second, pre-existing bug was also caught and fixed while verifying this
change: `useAuth.test.ts` (written before this PR) didn't mock
`next/navigation`, so it failed once `useAuth` started calling
`useRouter()`. Updated the test to mock the router and to test the hook's
actual current behavior (login/register success and failure) instead of
its old, now-stale "no backend yet" behavior. A new `auth.test.ts` was
also added for `authService.login`/`register`, since they're now real,
testable logic instead of a network call.

## 2026-08-22 — Mock auth path removed; `authFetch` is the one API client

Django is connected, so the mock login layer described in the 2026-08-10
entry above is now dead code that contradicted itself: `auth.ts` still
carried the comment "No Django backend yet" while real authentication ran
elsewhere. Anyone reading `core/auth/` would have found a login flow that
hadn't worked for weeks.

Removed as one connected subgraph, verified to have no external importers
before deletion: `core/auth/hooks/useAuth.ts`, `core/auth/services/auth.ts`,
`core/auth/types.ts`, `core/api/api-client.ts` (axios, imported only by the
mock service) and `src/mockData/users.json`. `axios` is left in
`package.json` rather than touching dependencies mid-project — noted as
minor remaining debt.

`core/api/authFetch.ts` is now the single authoritative client. Its
refresh-on-401 behaviour was previously untested despite being the riskiest
code in the frontend — an expired token either recovers silently or dumps a
clinician at the login screen mid-consultation. The seven tests that
covered the deleted mock code were replaced with eleven covering the real
client, including that two simultaneous 401s trigger exactly one refresh
(the portal shell loads the organization and the user in parallel, so a
race there would rotate away the token that had just been stored).

## 2026-08-22 — `proxy.ts` deleted; route protection is client-side by design

`proxy.ts` existed as a no-op returning `NextResponse.next()`, described in
the 2026-08-09 entry as route-gating "UX polish". It could never have done
that job: the access token lives in `localStorage`, `proxy.ts` runs on the
server, and server middleware can only read cookies. That entry already
anticipated this, listing a separate role cookie as a "future option, not
yet needed".

Rather than add that cookie, the file is removed. Protection already works
where it can: `(portal)/dashboard/layout.tsx` redirects to `/login` when
there is no token, and `authFetch` redirects when a refresh fails. Django
re-validates every request and remains the real authorization boundary, so
nothing security-relevant depended on the middleware.

The trade-off accepted is a brief flash of the portal shell before an
unauthenticated user is redirected. The alternative — mirroring identity
into a cookie so the edge can gate routes — introduces a second source of
truth about who someone is, for a cosmetic gain. Revisit only if
server-side redirects become genuinely worth that cost.

## 2026-08-31 — `/admin`, `/doctor`, `/ngo` deleted; `/dashboard` is the one real portal

These three routes were `<div>Admin Portal</div>`-style stubs behind
passthrough layouts — no auth guard, no real content, and confirmed
unreferenced by any link or redirect anywhere in the app. They're a
holdover from the pre-2026-08-22 "three portals" framing (see the mock-auth
entries above), which stopped being accurate once the real, role-adaptive
`(portal)/dashboard/` was built for hospital staff (`hospital_admin`,
`provider`, `nurse`, `care_manager`). `README.md` and `docs/conventions.md`
still described the old three-portal shape; both corrected to match.

## 2026-08-31 — Metadata for the root page can't use the layout's `title.template`

Confirmed by testing a bare minimal `src/app/page.tsx` in isolation, in
both dev and a production build: `layout.tsx`'s `title.template` does not
apply to `page.tsx` at the same route segment — Next.js only templates
_nested_ segments. `/register`, `/login`, etc. (nested under the root
layout via their own route groups) template correctly; `/` does not.
`src/app/page.tsx`'s title is written out in full (`"... · MomCare"`)
with a comment explaining why, rather than relying on the template — every
other page keeps using the template as normal.

## 2026-08-31 — Static `og-image.png`, not a dynamic `opengraph-image.tsx`

`next/og`'s `ImageResponse` (Next 16.3, this environment) has a
reproducible bug: the first request after a fresh build succeeds, every
request after that throws `Input buffer contains unsupported image format`
and 500s — confirmed with a minimal repro (plain text, no images) that
failed the same way, and by fully clearing `.next` and restarting between
attempts to rule out stale state. Rather than ship a share-image route that
works once and then breaks, the OG image is a static PNG generated once
with Pillow and served from `public/`. Revisit if a future Next.js/Node
version on this stack fixes the underlying bug.

## 2026-08-31 — `axios` removed; `authFetch` was always the real client

Closes the "minor remaining debt" noted in the 2026-08-22 entry above.
`axios` had zero imports anywhere in `src/` — confirmed by grep before
removal — and `README.md` was still (wrongly) documenting it as the app's
HTTP client. Removed from `package.json`; `package-lock.json` regenerated
via `npm install` (11 packages dropped, its transitive deps). `README.md`
corrected to describe the real client, `authFetch.ts`.

## 2026-10-16 — Access token held in memory, not `localStorage`

Supersedes the 2026-08-09 decision above to keep the token in `localStorage`.
Any script injected into the page could read it there. It now lives only in
memory; a reload or new tab restores it from the HttpOnly refresh cookie.
Tabs take turns refreshing (the refresh token rotates), sign-out reaches every
tab, and a token left over from the old scheme is deleted. Development keeps
it for the tab so `localhost` works across the cross-origin API. Also added
6 Oct: a Content-Security-Policy with standard security headers, and
sign-out of the hospital portal after 30 minutes of inactivity.
