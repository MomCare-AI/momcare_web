# Patient record: too many tabs, and the plan (9 Dec 2026)

Status: **built (9 Dec 2026), not pushed.** You said to build it as planned. Files: `patients/[id]/patientTabGroups.ts` (the one place the
grouping lives), `PatientTabs.tsx` (the two rows), styles `.mc-pagetabs` / `.mc-pagetab` in `portal.css`.

## The problem (SEEN, your screenshot, and READ in `patients/[id]/page.tsx`)

The patient page has **22 tabs in one row** (21 for non-clinicians: Mood screening is clinician-only). The row runs off the screen at
"Lab repor…" on a desktop window, and a nurse has to hunt for the one she wants. The menu on the left was the same problem and is now seven
hubs; the patient page needs the same treatment.

## The idea

Two levels, the same pattern as the hubs, so people learn it once:

- **Top row: 6 groups** (fits on one line on a desktop, scrolls sideways on a phone).
- **Second row: only the pages of the open group** (never more than 6), shown only when the group has more than one page.

Every page keeps its own `?tab=` value, so existing links, notifications and bookmarks still land on the same page; the group is worked out
from the page. Nothing moves in the database or the API.

## The grouping (all 22 tabs, each exactly once)

| Group               | Pages                                                             | Why together                                    |
| ------------------- | ----------------------------------------------------------------- | ----------------------------------------------- |
| **Overview**        | Overview                                                          | The landing page; no second row                 |
| **Monitoring**      | Readings, Risk, Devices, Symptoms                                 | What her body is doing now                      |
| **Pregnancy care**  | Pregnancy, Visits, Reminders, Care Plan, Medicines, Food log      | The antenatal plan and its daily follow-through |
| **Birth and after** | Birth & postnatal, Birth plan & logs, Mood screening (clinicians) | Delivery, postnatal contacts, screening         |
| **Records**         | Lab reports, Documents, Clinical Notes, Instructions, Printouts   | Paper and writing about her                     |
| **Coordination**    | Appointments, Consents & contacts, History                        | Who, when, and what she agreed to               |

This is my grouping, not tested with staff. The two calls most likely to be argued: Symptoms (Monitoring or Daily care) and Appointments
(Coordination or Pregnancy care).

## Behaviour

- Opening a group opens the page you last used in it during this visit, else its first page.
- A page opened by link (`?tab=labs`) opens its group with that page selected.
- Mood screening stays hidden for non-clinicians; Birth and after then shows two pages.
- Same sticky bar and collapse-on-scroll as today. Every tab is a button reached with the Tab key (no arrow-key roving: the hub tabs do not have it either).
- Counts (for example lab reports waiting for review) can sit on a group later; not in the first version.

## How it is built (about half a day)

1. A `patientTabs.ts` next to the page: the groups, the page ids, who may see what (the one place the grouping lives).
2. Replace the single `<nav>` in the page with a two-row `PatientTabs` component; the render guards (`{tab === "labs" && …}`) are untouched.
3. Tests: every `Tab` id is in exactly one group; the clinician-only page; link to a page opens its group; the old `?tab=` values still work;
   a phone-width check (scrolls, nothing cut).
4. Look at it in a real browser at desktop, tablet and phone widths before calling it done (the hub tabs were only seen on desktop).

## Not in this plan

Other long tab rows (Governance has 8, the care plan has 3) are fine for now.
