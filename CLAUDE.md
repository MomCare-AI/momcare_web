@AGENTS.md

---

# MomCare frontend

The hospital-facing portal for a maternal-health monitoring platform. Talks to the
Django API in the sibling `backend/` repo (a **separate git repository** — a change
touching both produces two commits).

Read `../docs/PLAN.md` first: it holds the current status, the decisions not to
revisit, and the rules below in fuller form.

**Read `docs/verification-log.md` before saying anything works, is tested or is
live, and write to it as you go.** It records what was actually seen, run or only
read, each with its evidence label (SEEN, TESTED, READ, INFERRED, NOT DONE), plus
what is not verified and what is owed to the backend owner. Never state a claim it
does not support; a "Verified live" cell in `docs/frontend-progress.md` changes only
because of an entry there. A wrong earlier statement is corrected in a new entry,
never silently removed.

## Layout

```
src/
├── app/
│   ├── (auth)/        login · register · invite/[token] · password reset
│   ├── (portal)/dashboard/   layout.tsx is the shell; exports usePortal()
│   ├── (platform-admin)/ (console)/   platform admin console + hidden sign-in
│   └── ngo/           NGO band-program portal — DEMO DATA ONLY, no backend yet
├── core/              infrastructure that knows this app, not one clinical domain
│   ├── api/authFetch.ts      THE api client — do not add a second one
│   └── query/                TanStack Query client + clearQueryCache()
├── features/          one folder per clinical domain, owning its types/api/hooks
│   ├── patients/  monitoring/  monitoring-notes/  alerts/  care-plans/
│   ├── staff/  governance/  locations/  statuses/  reports/  dashboard/  portal/
│   └── ngo/  platform-admin/  … (ls src/features for the full list)
└── shared/            zero MomCare awareness — a button must not know what a patient is
```

## Rules specific to this codebase

**One API client.** Everything goes through `authFetch` / `authJson`. It handles
refresh-on-401 with a shared in-flight promise so parallel expiries trigger one
refresh, not several. Never call `fetch` directly against `/api/` from a component,
and never add axios.

**Clear the query cache on identity change.** The browser query client is a
module-level singleton that survives sign-out. `clearQueryCache()` is called on both
sign-out and sign-in — without it the portal renders the _previous_ user, which is
one person's clinical data in another person's session. Tests cover this.

**Server state belongs to TanStack Query.** Mutations invalidate; pages never
refetch each other. Search and pagination run on the server — the browser must
never receive rows it would then filter away.

**A 403 is sometimes the answer, not a failure.** The invite list resolves to `[]`
for non-admins. `SessionExpiredError` is never retried.

## Two design systems, deliberately

| Where            | File          | Prefix                            | Feel                                          |
| ---------------- | ------------- | --------------------------------- | --------------------------------------------- |
| Marketing + auth | `globals.css` | `hw-*`                            | Warm neumorphic — speaks to expectant mothers |
| Clinical portal  | `portal.css`  | `mc-*`, scoped under `.mc-portal` | Clinical teal on near-white — read for hours  |

Portal specifics: teal `#087F73`, ground `#F6F9F9`, white cards, 1px `#E2EBE9`
borders, 12–14px radii, Lucide icons (**never emoji**), tabular numerals,
a left sidebar of seven hubs (`dashboard/hubs.ts` is the one place the grouping lives; each hub's pages are a row of tabs above the page,
every page keeps its own URL; add a page by adding it to a hub, and a test fails for any page in no hub), icon rail 860–1023px, mobile drawer under 860px.
A patient's record has 22 pages in six groups (`patients/[id]/patientTabGroups.ts` is the one place; a second row under the open group shows its
pages, each page keeps its own `?tab=` value; add a page there and a test fails for any page the record renders that is in no group).

## Interface rules that are not negotiable

- **Never fabricate clinical data.** Modules that do not exist show designed empty
  states, not placeholder numbers.
- **Colour is reserved for clinical state** — stable `#17866F`, moderate `#D99A32`,
  high `#D9685F`, critical `#B83C3C`. If the accent were decorative, a real alert
  could not stand out.
- **Never colour alone.** Every state carries a text label, for accessibility and
  for printing.
- **Absent data stays visibly absent** — "No reading", never a normal-looking
  default, and never "Stable" for a patient nobody has measured.
- **An error must not render as emptiness.** "Nothing to review" and "we could not
  find out" are opposite messages to a clinician.
- **AI output is always labelled** decision support, never diagnosis.

## Working efficiently in this codebase

Most tasks here are small, well-defined changes in one or two files. Treat
that as the default shape, not full architecture work:

locate → read only the minimal relevant code → make the smallest correct
change → run the smallest relevant check → stop.

Expand investigation only when evidence in front of you requires it — not
preemptively. Don't scan the repo broadly, read unrelated files, or re-read
files already understood in the same task.

Frontend-only by default — don't inspect or run `../backend` unless the task
genuinely can't be resolved without checking an API contract.

**Subagent rule.** No subagents for: single-file changes, CSS/layout fixes,
simple UI/component changes, straightforward CRUD UI work, simple bug fixes,
simple TypeScript fixes, locating symbols/files, or other similarly small,
well-scoped tasks. Use `Grep`/`Glob` directly instead.

**Verification rule.** Verification matches the change, not the repo size:

- CSS/layout → targeted visual check.
- TypeScript change → use the narrowest relevant typecheck available; for
  project-level type safety, use the configured project typecheck.
- Behavior change → the relevant test(s) for that behavior.
- Multi-file feature → broader verification, scoped to what it touches.

`npx eslint src` and `npx vitest run` (whole-project) are not default
after-every-edit steps. Reserve full lint/test/build for substantial
multi-file changes, finishing a feature, or right before a commit — the
pre-commit hook already runs the full suite then regardless, so a manual
full run earlier is usually redundant.

**Long-session context rule.** Trust current repository state and
`../docs/PLAN.md` over old conversational context, not what was said many
turns ago (the path is relative to this file — `docs/` sits beside
`frontend/`, not inside it). Use `PLAN.md` as the single project-state
document — update it when project state genuinely changes, never create a
second summary/state document.

This doesn't relax anything above — existing conventions and the pre-commit
gate stay authoritative; this section only scopes investigation and
verification effort to match task size.

## Commands

```bash
npm run dev          # localhost:3000
npx tsc --noEmit     # typecheck
npx vitest run       # tests
npx next build       # production build
```
