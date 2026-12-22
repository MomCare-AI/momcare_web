# Verification log

What was actually done and checked, with the evidence for each claim. This file exists so that nobody (a person or an AI
assistant) states something as done or working that was never observed. It is the first place to look before saying
"it works", and the first place to write after doing something.

## Rules for this file

1. **Write it when it happens**, not at the end. One dated entry per piece of work.
2. **Every claim carries an evidence label**:
   - `SEEN` - observed on the live site or the live server in that session (page text, a status code, a row).
   - `TESTED` - an automated test or a build/lint/typecheck run, with its result.
   - `READ` - read in the code or a document. Says what the code does, not what the live system does.
   - `INFERRED` - a conclusion drawn from the above, not observed directly. Said as such.
   - `NOT DONE` - not attempted, or attempted and not finished.
3. **Unknown stays unknown.** If a thing was not observed, it goes under "Not verified", never under "works".
4. **Failures are written down**, with the output, and are not removed when a rerun passes. A pass after a fail is a new line.
5. **A correction is a new entry** naming the earlier wrong statement. The wrong statement stays visible.
6. **Backend is read-only for us.** Anything found there is listed under "For the backend owner" with its evidence, never fixed here.
7. Keep `frontend-progress.md` (the per-step table) in step with this file: a "Verified live" cell changes only because of an entry here.

Live targets: web `https://momcare.solutions`, API `https://api.momcare.solutions`. Times below are local (UTC+5) unless marked UTC.

---

## State at a glance (9 Dec 2026)

| Area                                                                                   | State                                                                                                                  | Evidence                |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| Platform console pages (exact count not established)                                   | Opened; real data where there is some                                                                                  | SEEN (entry 1)          |
| Platform console, actions (decide, suspend, publish, switch, edit)                     | Not exercised, except the NGO review done on 8-9 Dec                                                                   | NOT DONE (entry 1)      |
| NGO portal, all 15 pages                                                               | Opened                                                                                                                 | SEEN (entry 2)          |
| NGO portal, create/edit actions                                                        | Exercised on bands, programmes, supplies, fleet, camps, screening, checklists, surveys, support, tasks                 | SEEN (entry 2)          |
| NGO portal: applications, beneficiaries, band lending, emergencies, field app, exports | Not exercised                                                                                                          | NOT DONE (entry 2)      |
| Hospital portal                                                                        | Not walked this session                                                                                                | NOT DONE                |
| Band (IoT) end to end                                                                  | Not achieved; no reading ever arrived                                                                                  | SEEN (entry 7)          |
| Automated tests                                                                        | See entry 8: every file that ran passed; two files were dropped by worker timeouts, re-run named there                 | TESTED (entry 8)        |
| NGO and platform sidebars, NGO page area and card sizes                                | Changed to the hospital's components and theme; **not looked at in a browser**                                         | NOT DONE (entry 8)      |
| Hospital portal menu: 18 entries regrouped into 7 hubs with a tab row                  | Built and unit-tested; **not looked at in a browser**, not pushed                                                      | TESTED (entry 9)        |
| Lab report review: what the screen says when the automatic reading gives nothing       | Built and unit-tested. Server: worker up, both reports read (113 and 27 lines), **parser found 0 tests; why not seen** | SEEN + TESTED (entry 9) |

---

## Entries (newest first)

### 101. Live AI summary card white, not lime: stylesheet order differs between dev and production

- SEEN (owner's screenshot of momcare.solutions, 22 Dec 12:02): the AI summary card on a patient's Overview is white;
  on the dev server it is lime.
- READ: the card has `mc-chart` (portal.css, white background) and `overview.module.css .summary` (lime). One class
  each, so the stylesheet loaded last wins; the dev server and the production build load them in a different order.
  A scan of every className that mixes a global mc-* class with a module class setting the same property found nine:
  AISummaryPanel (.mc-chart + summary), AlertRow (.mc-btn + ack), AppointmentRows and TaskRow (.mc-btn + done),
  Conversation (.mc-iconbtn + back), NotificationsInbox (.mc-row + note), ConsentsPanel (.mc-btn-ghost + record),
  PatientReadingsPanel (.mc-actions + toolbar), SessionsPanel (.mc-check + ended). The scan reads only template-literal
  classNames; other forms were not checked.
- Fix: each of those module classes is written twice (`.summary.summary`), with a comment saying why, so it wins in
  any order. TESTED: stylesheet test and the alerts, tasks, notifications and AI summary tests, 10 files 127 passed.
  SEEN locally: with a white `.mc-chart` rule added last (the production order) the card stays #E9FBC6.
- NOT DONE: not yet on the live site (not committed when written); a production build was not run locally.

### 100. Pushed to main (8f4d2c2) with the team's care messages and weekly schedule merged in; live and local checked

- TESTED: commit 2998241 (the redesign) and merge 8f4d2c2 (origin/main bb951d0: care messages, appointments weekly
  schedule). Seven files clashed (sidebar item, dashboard layout, patient record page, appointments slots, notifications
  inbox, workflow tiles, task row); each keeps the team's addition inside the redesigned screen. The pre-commit hook ran
  the full suite on both: 281 files 2895 tests, then 285 files 2944 tests, tsc clean. The first attempt failed on 12
  test files that never started (worker start timeouts while the computer was busy); run alone they passed (74 tests).
  Pushed with GitHub's address given directly: this computer's DNS could not look up github.com at the time.
- SEEN live (22 Dec, about 10:40): momcare.solutions/login is the new blue sign-in page (part of this push, so the
  deploy is live); /, /register and /ops/login answer 200; no page errors. api.momcare.solutions/health/: database,
  redis, worker, escalation ok, AI provider configured with its last call ok. /api/care-messages/inbox/ answers 401
  (it exists). /learn is 404 because no page lives at that address (only pages under it); that is not new.
- SEEN locally (private copy): sign-in as the hospital admin, the overview, a patient record, the Appointments
  Availability view with "Open a weekly schedule" beside "Add availability", and its window opening (closed unsaved).
  The local Messages page gets 404 from /api/care-messages/inbox/ because the private backend runs branch
  fix/risk-engine-gaps, which does not have care messages; the live backend does.
- Due date chip made as tall as the tab links (owner: "too big"): 44px, ring 36px, smaller words and arrow; measured
  44px beside 51px tab links, icon centred. DueDateChip and stylesheet tests pass (12). Not committed.
- NOT DONE: Vercel's own build page was not opened (GitHub and Vercel pages would not load from this computer); the
  live portal was not signed in to (the owner signs in on live). Governance tab wrap, billing figures and the Account
  insights name were dropped at the owner's word.

### 99. Owner's afternoon review: committed designs back where asked, flat 2D faces by age, columns that stay in view, a colour rule for every page (not committed), 22 Dec

The owner reviewed the portal in their own browser against the private copy (entry 97) and asked for the following.
Done by me and helpers in separate folders; nothing committed or pushed.

**Brought back to the committed design, in the new colours ("make things a bit perfect, not totally change them")**

- Monitoring: Readings and Risk are two pages again (Readings, Risk, Devices, Symptoms), as at HEAD; `?tab=readings`
  and `?tab=risk` each open their own page. This corrects entry 97 and entry 98, which describe a joined "Readings &
  risk" page with a body figure: that page is gone. Readings has its line graph and category bar back. Each reading now
  ends with a Risk level column: the AI model's level where the model scored that reading, otherwise its most serious
  vital against her ranges marked "ranges", otherwise "Not assessed"; "Checking…" and "Ranges unavailable" while the
  ranges load or fail. The CSV gained the column. Toolbar controls 44 px, graph 320 px tall, the small per-vital graphs
  two to a row at 200 px with their line names inside the plot.
- Visits: HEAD's intro card, plan list, weight gain and visit list; status chips in brand colours with words ("Missed"
  was in risk red); check-up items named from her plan. Last night's next-contact panel, timeline and contact cards
  removed.
- Care plan: HEAD's layout and its text list of meals (HEAD never had meal pictures); the 40-week strip, picture tiles
  and moving pictures removed. Kept from last night: the line saying why the "Right now" card is shown and the
  "contact your care team" message.

**New, each asked for by the owner**

- Characters: the 3D pictures replaced by flat 2D faces drawn in code (`shared/faces/flat.tsx`, `looks.ts`): six women
  in each age group (under 20, 20s, 30s, 40 and over) and six women and six men in white coats for staff. A patient's
  face comes from her age group and stays the same everywhere; rows that only carry her id learn her birth date from
  what the app has loaded. In the two patient lists, two neighbours never share a face (the second takes the next face
  of her group in that list only). The NGO portal never shows the hospital's blue.
- Patient header: about 188 px tall instead of about 260 at 1900 px, the character filling its height, the facts in
  three columns, the timer as tall as the facts with even sides. Opening a patient (or the next one in the list)
  starts at the top with the full header; before, a scrolled list could open her folded. Her due date and weeks to go
  sit at the right end of the record's tabs, from the pregnancy's own due date ("Not recorded" without one). The top
  actions have icons, the ambulance request in ink, and the previous/next pager is one control.
- Tabs: a group's pages (Readings / Risk / Devices / Symptoms and the rest), a hub's pages and System governance's tabs
  share the full width equally; a row that cannot fit scrolls sideways.
- Columns that stay in view (`shared/ui/useStickyColumns.ts`): in a row marked `data-twocol`, the shorter column sticks
  under the bars at the top while the longer one scrolls, and both meet at the top again; stacked on a narrow screen
  nothing sticks. On the shared Split layout (Notifications and the other Care work pages), Readings, the care plan,
  lab review, settings and the console's split rows.
- Overview: Reading activity's bars wider and taller, today in lime with a key. Sidebar counts blue instead of lime.
- A colour distribution rule added to `docs/redesign-rules.md` section 8 ("Where each colour goes, on every page"),
  after the owner found System governance mixing blue, lime, green and ink fills; helpers then went page by page.

**Tests fixed on the way**

- `reviews.test.tsx` "licence scan": a helper had changed the test to its own capitalised wording; restored to the
  committed test ("link works for 5 min"), which the component says again (entry 98).
- `stylesheets.test.ts`: three classes without a style (a dead overnight file `patients/components/OverviewCharts.tsx`,
  removed; a storage key spelled like a class, renamed `momcare-menu-closed`; `mc-preg-week`, now styled) and one class
  styled only in a doubled selector (`mc-sidebar-iconcount`, now a plain rule with the lifting rule leaving it out).

**Later the same afternoon**

- Readings: the "Each vital" small graphs replaced by **By category** under the main graph, one row per vital from the
  backend's statistics endpoint (average, a coloured line of the share in each clinical band, each band named with its
  rule and the guideline): every vital with readings on All vitals, only the chosen one otherwise. An error says so, a
  load says so. Graph: an All vitals option drawing every vital in its own colour (VITAL_COLOURS), tick boxes per line.
- Due date chip: a blue pill with a lime ring for how far through forty weeks, "8 weeks to go" and the date; it opens
  her Pregnancy page. New test DueDateChip.test.tsx.
- Charts portal-wide (owner: calm colours are "dull"): vivid `--chart-*` tokens in portal.css for every graph; badges
  keep the calm `--risk-*` tokens. Bars have no grey tracks; one highlighted bar with a value tag. Patients enrolled is
  one row per month. Rule written in redesign-rules section 8. This departs from CLAUDE.md's "colour is reserved"
  hexes for graphs only, at the owner's request.
- Colour pass (one lead, soft circles, grey figures): administration pages, patient record pages, Pregnancy history
  (a yes to a risk factor in red, never lime), clinical notes, documents, NGO dashboard, platform console tiles and
  figure boxes (shared `.mc-figs` now one grey). NGO: chart label "Deployed, sending"; report charts only with two
  counts above zero; "withheld" reads "Hidden"; inbox groups 3+ identical notices into one row.
- AI check (read-only, a helper): the risk model works (200 of 200 model tests, scored two readings); 353 of 353
  offline AI tests pass. On the private copy the AI key is blanked on purpose, so summaries, care plans, advice,
  insight and meal recognition show their fallbacks. Live /health/ said configured and the last call ok
  (00:27 UTC 22 Dec). The private copy's "test copy" summary on 67682c85 was typed into the database, not written
  by the AI (INFERRED from the log and the code; the script was not found). Not removed: the owner was asked, no answer.
- 78 unused 3D character pictures and `shared/faces/cast.ts` moved out of the repository to the scratch folder (not
  deleted). Still in the tree, unused: BodyMap, VitalFocus, planPictures, visits/plan.ts, VitalTrendGrid.

- TESTED: `tsc --noEmit` exit 0 (three runs, the last after the NGO fixes). Vitest: src/app, src/core, src/shared 91
  files 623 passed (the stylesheet test included); src/app/ngo 12 files 77 passed; src/features/ngo 31 files 183
  passed; PatientReadingsPanel 6, DueDateChip 4 (new), RiskHistoryEditor 5. Helpers: administration 24 files 298;
  patient record 33 files 598; readings 6 + 19; reports and every AxisBars user 10 files 140 + 31 files 405. Sticky
  columns in the pane at 1500x860 on Notifications. The pre-commit hook then ran the whole suite (see the commit).
- SEEN by photograph from the private copy: Readings with By category, the due chip, Pregnancy, Clinical notes,
  the executive dashboard, Tasks, governance, the nine NGO pages (and the dashboard, inbox and reports after the fixes,
  in the pane), eight hospital administration pages and ten platform console pages, all at 1600 or 1900 wide.
- NOT DONE: the care-work helper stopped when the app restarted: its changes are in the tree, its report never came and
  its pages were not reviewed one by one (Tasks was seen). The console colour change was not photographed after.
  Phone widths of today's changes, a production build, the governance tabs wrap and the billing usage figures (both
  asked for) are not done.

### 98. Overview made plainer on the owner's review; one patient list style; brand colours for ordinary states (not committed), 22 Dec

The owner, after the night (entry 97): keep the new layout and the sidebar, but "it does not give a simple understanding
of what is being done", and the red/amber/green was on every chart. Changed this morning, each point asked for by them:

- Overview: the Pregnancy-by-week and Alerts-to-answer cards removed, then the whole chart row (Alerts per day, Risk
  levels, Visits today), so the patient list sits right under the filters. Population insight moved under the list.
  The pick-a-bar-to-filter-the-list feature went with the charts. `PatientsChart`, `AlertsNowCard` and the chart
  components are left in place, unused, so they can come back.
- Filters: one white strip in one row, dashed dividers, each name on one line; the filter in use is a lime pill with a
  blue ring. Below 1700 px they tighten; on a phone the strip scrolls sideways. A blue band of one line sits above it
  (`OverviewBand.tsx`): "N patients under monitoring · N waiting for a risk review" ("in your care" for a clinician),
  from the same counts as the filters, with the date on the hospital's clock; it says so while loading and if the
  counts fail. (The owner tried the filters themselves on blue first and preferred this.)
- Dropdowns in dialogs were cut off at the dialog's bottom edge (Advanced filters: the field list lost its last rows).
  `shared/ui/Select.tsx` now draws its list at the top of the page, placed under (or over) its field, and closes when
  the page scrolls or resizes. SEEN in the browser pane: the list reaches 69 px past the dialog and its last row is the
  one under the pointer; picking "Latest risk" fills the field and opens Condition and Value. Its compact form (in
  `.mc-actions-compact`) keeps its own sizes through a class.
- Patient record: the timer is a compact block (label, then clock and buttons on one line) instead of the header's full
  height. The Overview tab is back to the first design's three boxes in one row: AI summary, Vitals snapshot (last value
  of each vital with its level) and Reading activity (last 24 hours, the 14-day bars, her band), then Recent notes and
  Monitoring time as before. The vital tiles row, the chart over time, Monthly average and Risk now left the Overview;
  the chart and the averages are on Monitoring › Readings & risk.
- Patient list (Overview and Quick lookup share `patientCells.tsx`): face ringed in the latest risk colour (the Risk
  column says it in words), latest risk as the one pill with this month as quiet text under it, months plus a 40-week
  bar and "Week N", care team with initials (hidden below 1700 px), bold monitoring time, dark headers, dashed row lines,
  a thin edge round the card. Search box and its two buttons share one height and corner.
- Quick lookup: the Latest-risk and Weeks-of-pregnancy column removed at the owner's request, and with it the filter by
  risk level; the list is full width with the Overview's rows. Its pregnancy text is now "7 months" like the Overview
  (was "7 months 2 weeks 1 day"). Devices and Staff tabs unchanged.
- Sidebar open/close: moved from beside the logo to the top of the black bar, in the hospital portal, NGO portal and
  admin console. Same button name ("Expand sidebar" / "Collapse sidebar").
- Colours: risk tokens set to CLAUDE.md's calm values (#D9685F, #D99A32, #17866F). Risk colours kept where the subject is
  clinical (risk levels, emergency and symptom severity, fetal movement, danger signs, mood screening above threshold).
  Ordinary states moved to brand colours, done or on target blue, waiting lime, missed or a concern black: 22 rules in
  eight page styles (medicines, companion, mood, nutrition, postnatal, reminders, visits, pregnancy questions) and the
  series in appointments, labs, tasks, handovers, devices, billing, AI usage and bulk import. Visit calendar: "Did not
  attend" black. NGO pages not touched (their own scheme).
- Two test files broken by last night's helpers, found by this morning's runs and fixed: `AppointmentsBoard.test.tsx`
  (5 failing) now finds her row by its link and reads the time inside that row, because the redesigned page also lists
  the next visits beside the list; `SignedFileLink.tsx` says "link works for 5 min" again, the wording its tests check
  (a helper had capitalised it). 19 of 19 and 75 of 75 (billing and account) after.
- TESTED: a split run of the whole suite before noon. `src/features` q to z: 26 files, 346 tests passed. `src/app`,
  `src/shared` and `src/core`: 3 failures, all fixed in entry 99 (an old `?tab=` value, four classes the stylesheet test
  found without a style, one modifier styled only in a doubled selector). `src/features` m to p: the part ran out of
  time and printed nothing, so it is NOT DONE here and is rerun in entry 99.
- SEEN by photograph from the private copy: Overview at 1900x900 and 1600x900 (all ten filters and all columns fit),
  Quick lookup at 1600x900, Overview at 390x844, NGO dashboard and platform overview at 1502x860 (toggle in the bar).
- NOT DONE: the eight restyled pages and the changed charts were not photographed after the colour change; the full
  suite and a production build were not run.

### 97. Overnight redesign of the clinical portal, NGO portal and admin console (not committed), 22 Dec

The owner's brief of 22 Dec (closed black menu, the marketing page's colours with more lime, proper clinical charts,
one readings-and-risk page with a body figure, characters for patients and staff, motion on the care plan, NGO in its
own greens, admin side too, phones). Done overnight by me and six helpers working in separate folders. Nothing was
committed or pushed.

Tested against a private copy: database `momcare_night` (a copy; the real local database untouched) served by the
backend on 127.0.0.1:8000, the dev server on port 3000 pointed at it. Test writes went to that copy only.

- Shell: closed black menu, the selected entry a lime circle inside the bar; name top left; branch picker, bell,
  person top right.
- Overview: counters as boxes at the top, charts with axes, legends, filters and headline numbers, the patient table at
  full width with 12 columns.
- Patient record: header with her character; Overview tab (vitals, trend 7/30/90 days, monthly average, reading
  activity, AI summary); "Readings & risk" joined (`?tab=risk` still works); care plan with the 40-week strip, picture
  tiles and moving pictures; clinical notes by day; documents, printouts, instructions, consents, contacts, history and
  care team restyled. What moved is in `docs/redesign-step3-checklist.md`.
- Helpers: lookup, alerts, tasks, symptoms, labs, appointments, emergencies, transfers, referrals, notifications,
  support (chat); devices, reports, account insights, governance, bulk import, billing, closures, settings, enrol form;
  pregnancy-care and birth tabs; NGO portal; platform console; 3D characters and the care plan's moving pictures.

TESTED / SEEN / NOT DONE: filled in at the end from the real results.

Notes for the final entry (from the night):

- Incident, 04:27-04:40: a helper's edit script ran Python `t.replace("", block)` on `src/app/ngo/ngo-theme.css`
  twice, which puts the block between every character. The file reached 1,959,061,755 bytes and every page failed to
  compile ("RangeError: Invalid string length"). Rebuilt exactly by removing the two blocks layer by layer (streamed):
  54,915 bytes, 2,551 lines, braces balanced; the helper's own independent rebuild is byte-identical (md5 33d4ce77...).
  The two blocks it meant to add were re-added once afterwards. The file had been locked by another reader for a
  minute; the dev server was restarted. The helper's script now refuses an empty anchor.
- The closed menu hid the unread and referrals counts from sight (only screen readers had them). A small lime count
  now sits on the icon while the menu is closed. TESTED: SidebarNavItem.test.tsx 4 of 4 (2 new).
- Shared charts print 12,480-style numbers (axis, tooltips, share rows). DecisionModal's danger button uses the shared
  danger style instead of a hard-coded red. NGO session-error screen restyled in NGO colours.
- Care plan "Right now" card says why it is there ("After a high risk reading on <date>") and shows the advice's
  "contact your care team" message; tinted by the level. The original never showed either field.
- PopulationInsightCard wording restored word for word after my change broke its test (6 of 6 pass).
- The private copy has every hospital, branch and user on UTC, so times read 5 hours behind Karachi there. Not a code
  fault; check the time zone set on the live hospitals.

### 96. Sign-in, sign-up and password pages redesigned (not committed), 22 Dec

The owner chose this from live drafts: the logo's mother and child on a line that runs to the form ("Lifeline"), with
eyes that follow the form, on the logo's blue.

- One page, `AuthStage`, is behind `/login` (hospital and NGO), `/register`, `/register/ngo` and the four forgot and
  reset password pages. Three drawings (`lifeline.ts`): wide window, squarer window, phone. CSS shows the one that fits.
- The child kicks the "o" along the line; each station beats as it passes. On sign-up the stations are the steps and the
  line stops at the current one. Eyes (`watchForm.ts`): look at the selected box, close and turn left on a password box.
  A hop on submit, a shake of the head when an error appears. All of it stops for reduced motion, except the look itself.
- Kept: every field, link, message, the two-step code, "remember me", the signed-out notices, all requests. Moved: sign-up
  steps from a list to the line. Reworded: headings and some hints. Removed: the three facts and the paragraph beside each
  form, the small capitals above titles, the teal NGO colour, `login.module.css`. Added: "Register your NGO" on NGO sign-in.
- TESTED: 164 of 164 in the 25 files for these pages, types and lint clean. New: `lifeline.test.ts`, `watchForm.test.ts`.
- SEEN in Chrome on the dev server: login at 1900x869, 1502x917, 1280x720, 820x1180, 390x844 and 360x640; hospital
  sign-up steps 1 to 4 at 1502x917 with made-up details, not submitted; NGO sign-up step 1; forgot password. A wrong
  password against the live API shows "Invalid credentials.".
- Entrance, after the owner said it did not come up properly from the homepage. It is CSS, so it runs on a click and on a
  reload: heading word by word, mother and child rise, line draws, stations pop, card and rows arrive; the "o" waits
  1.7 s for it. Two faults, both MEASURED on the dev server. (1) The scene started 8 times with 104 cancelled animations:
  the drawing was shown by an `@container` rule. Forcing it visible gave 1 start and 0 cancelled, so it is now picked by
  a media query; after that, 1 and 0 on `/login` and `/register`. (2) The body's cream showed for about 0.3 s while the
  page loaded; the group's layout now paints blue. SEEN frame by frame: home to login and home to sign-up at 1502x917,
  home to login at 390x844 with the processor slowed 4 times, reload of login at 1900x869 and of NGO sign-up. With reduced
  motion nothing moves and nothing stays hidden.
- The pair stands further left, as the owner asked: level with the logo and heading, clear of the third station. The
  stations and heartbeats did not move; the line reaches back to the child's heel (`reachBack`). In squarer windows the
  pair is 12% smaller to make the gap. MEASURED gap to the third station: 167 px at 1912x835, 73 at 1366x640, 42 at
  1920x950, 30 at 1502x917 (they overlapped before). SEEN: login and sign-up at 1912x835, login at 1502x917, 1920x950 and
  390x844.
- NOT DONE: a successful sign-in (the owner has the password), the two-step code screen, NGO steps 2 to 4, the "application
  submitted" and reset password screens by eye, real phones, Safari, speed compared with the old page, the full suite.

### 95. Live site: menu stuck on Platform, slowness, the opening screen on phones, 21 Dec

Entries 93 and 94 went to `main` as commit 616cdb4 at the owner's word; SEEN on momcare.solutions the same afternoon.
The owner then reported three things from the live site.

- **Menu stayed on Platform after scrolling back to the top.** The menu heard about a part only when it crossed the
  window; a fast scroll skips that, so parts already passed were never taken off the list. Now everything above the line
  counts as in view, so a skipped part is reported too. TESTED: `SiteNav.test.tsx` (fails on the old code, passes on the
  new). SEEN in Chrome: bottom, then top, marks Contact, then Home; the live version said About both times.
- **"A bit slower".** Measured: the server answers in about 0.3 s and the API in about 0.5 s once connected; that
  afternoon this computer's own connection was slow (Google took 10 s once). In the page itself, main-thread time per
  second with nobody touching it: first screen 305 ms, now 30 (a bell icon in the statement was an animated SVG, redrawn
  every frame); ladder 500 to 740, now 34 to 124 (its clock rewrote its text 60 times a second, now 10, and the rail
  moves on the graphics chip). Two of the four fonts are no longer preloaded on every page.
  Scrolling on a desktop is about the same as before (55 and 56 fps): the first scroll of a visit has some slow
  graphics jobs while effects are prepared, a second one has none.
- **Phones** (Chrome, 390x844, real touch drags, processor slowed 4x): entrances now move by `transform`, so the
  browser plays them off the main thread. Frames over 50 ms in the same scroll: 83, now 55; 22 to 23 fps, now 26. Still
  not smooth on a slow phone. Four headings had no space above their text when stacked: fixed, all are equal now.
- **The opening screen** froze on phones: every letter was a moving part of one SVG, redrawn on the thread that was busy
  loading the page. Each letter is now its own box. Longest freeze on the slowed phone: 883 ms, now 150; frames shown
  192, now 329. It now plays on every visit and reload of the homepage (the owner's choice), not once per tab. Still
  skipped for people who ask for less motion and for links to a section. On a very slow phone and connection (6x,
  150 KB/s) the 8-second limit ends it without the flight.
- Found on the way, in the live version too: the mother vanished for about 0.15 s when the light finished passing over
  her. She dropped behind her own outline. Fixed (`position: relative`), checked frame by frame on phone and desktop.
- A first attempt at that (decoding the picture early) changed nothing and was taken out. An early phone measurement in
  this session was invalid because the page never scrolled; it is not used here.
- TESTED: full suite, 2653 of 2653 in 236 files; `next build`, types and lint clean.
- NOT DONE: real phones, Safari, Firefox; the live site after these changes.

### 94. Learn pages: empty space removed, text motion that plays in view (branch `redesign/marketing-page`, not committed), 21 Dec

- Owner's review: "extra spaces" (the empty left half of "Keep reading" marked on a screenshot) and "not proper
  animations". Measured first, section by section at 1900x869 (scratchpad `fps/audit.mjs`): 208 px between every two
  sections, photos fixed at 600 px beside about 430 px of text, one-column holes in "Who sees what", "Keep reading"
  and "Sources".
- Spacing now: section padding 76 px instead of 104 (48 on phones); a picture is as tall as the text beside it, never
  under its own floor; a section's points sit under its text, beside its picture, not in a row below; "Keep reading"
  is a full row (the next page on a photo, a card per term or related page with the first sentence that page opens
  with, links to all questions and all terms); "Sources" is one slim row; the hero is 797 px instead of 901, so the
  key numbers show on the first screen. The escalation page went from 8023 to about 7100 px with the same text.
- Hero pictures: the cards now fill their panel. Two bugs fixed: the ladder's icons touched the card's edge and its
  last line was cut, and the two scoring rows had lost their padding.
- Text motion: the scroll-tied entrances finished at the bottom edge of the screen, where nobody saw them. They now
  play on time once well on screen (`_components/TextIn.tsx` marks them): labels pop in, headings rise word by word,
  paragraphs flow in word by word, lime markers sweep, points and cards arrive in turn, pictures open out, key
  numbers roll up. SEEN frame by frame at 0.15, 0.5, 0.9 and 1.7 s. Reduced motion, or no script: nothing is hidden.
  Only the "In short" statement and the photo drift stay tied to the scroll.
- Corrections to entry 93: "motion is CSS only" no longer holds (a small script marks what is on screen), and "a page
  never shows one [photo] twice" was wrong: photo-smile and photo-mother-round are one photo in two crops, and long
  pages ran out and repeated. Now TESTED on all seven topic pages: no photo twice (a page that runs out gets a plain
  ink card); the inline pills may still echo a photo in a small crop.
- SEEN whole at 1900x869: all seven topic pages, one FAQ answer, one term, both hubs; at 390x844: the
  escalation page whole, the depression screening page's top. No page errors, no sideways scroll.
- The dev server crashed once during this work in Turbopack itself (panic in turbo-tasks-backend, exit 3221226505),
  not in our code; a restart fixed it.
- TESTED: learn, stylesheet and site component tests 44 of 44, typecheck and lint clean. Scrolling end to end in a real
  window on the dev server: 46 fps (escalation), 52 fps (monitoring), a few slow frames (8 and 5 over 50 ms).
- TESTED: the full suite, 2649 of 2649 in 235 files (before main commit 471e4ee came in; the commit hook runs it again
  with it); `next build` succeeds. Scrolling on that production build, same real window: homepage 45 fps (27 frames over
  50 ms, worst 117), escalation 51 fps, monitoring 54 fps. So the build is no smoother than the dev server, and the
  homepage still drops frames: the slow scrolling is reduced, not gone.
- NOT DONE: Safari, Firefox and real phones; tablet widths by eye; the owner's review.

### 93. Smooth scrolling, the orbit engine, text motion, reload to top, learn pages redesigned (branch `redesign/marketing-page`, not committed), 21 Dec

- Scrolling (owner: "the scroll gets stuck, then jumps"). TESTED in a real (non-headless) Chrome window with the GPU,
  scrolling by Chrome's own wheel gesture (scratchpad `fps/scroll3.mjs`; a blank page scrolls at 60 fps with 0 slow
  frames). Before: 42 fps, 63 slow frames (over 20 ms), worst 133 ms. Cause found by profiling: the menu read
  `scrollY` and measured 11 sections on every scroll event, forcing a full page layout mid-frame (1.2 s of the run);
  off-screen looping animations kept that layout dirty. Fixes: the menu's you-are-here and at-top state now use
  IntersectionObserver (no measuring while scrolling); looping animations pause while their section is off screen
  (`data-idle`, landing.css); the statement's box-shadow pulse became a transform pulse. After: 47 fps, 34 slow frames.
  Tried and rejected: `content-visibility: auto` (31 fps, 250 ms stalls). NOT DONE: a run against the production build;
  the dev server (React development mode) was measured.
- Engine section: the owner picked "orbit core" from four options shown in chat, then asked for it bolder. Readings fly
  from the source cards into the logo, rings turn, level and alert fly out to the result cards, which light up; three
  labelled example readings (Low, Medium, High) follow the ACOG lines and the escalation waits. Runs only while on
  screen; reduced motion shows one finished example. SEEN at 1900x869 and 390x844.
- Text motion: eyebrows, lead paragraphs and text links animate in as they reach the screen (hidden only once script
  has flagged the page); headings rise word by word with a slight turn, starting when well on screen.
- Reload always starts at the top of the homepage (`scrollRestoration = "manual"` and a scroll to top on reload; the
  menu no longer writes `#section` into the address). TESTED: scrolled to 5882, reloaded, scrollY 0; a fresh visit to
  `/#about` still lands on About.
- Menus: opening one dropdown closes the other at once. The footer is now one component (`site/SiteFooter.tsx`) used
  by the homepage and every learn page.
- Learn pages (Platform and Resources menus) kept, and redesigned to flow like the homepage at the owner's request
  (a sidebar table of contents was built, then removed at the owner's word: no sidebars). Order: the homepage's
  menu and footer; a hero whose H1 rises word by word, with a picture of the product per page; a dark band of key
  numbers; "In short", the summary as one large statement like the homepage's (words turn from grey to ink in
  reading order as it scrolls, two small photos inside the sentence wake into colour, a lime highlighter sweeps
  under one phrase, linked terms in blue, two photos float beside it on wide screens); then one full-width
  section per part, grey and white in turn, text beside a picture with the sides swapping (a photo; the page's
  quoted line on its own photo; or, where a section states a figure, an ink card with that figure in lime);
  "Limits" sections stand alone, heading left and text right; figures in running text ("5 minutes",
  "140/90 mmHg", "13 or more") get a lime marker; bullets are cards; questions open and close; read next;
  sources; a call to action. Copy, H1 text, JSON-LD and links unchanged (the words of the H1 and the summary are
  only wrapped for motion). The highlighted phrase, key numbers and quoted line of each topic come from that
  page's own copy (`_components/topicExtras.ts`); `topicExtras.test.ts` fails if a quoted line or a highlighted
  phrase stops matching its page word for word. Photos are the homepage's Unsplash set; a page never shows one
  twice. Motion is CSS only (scroll-driven where the browser supports it, off the main thread); without that
  support nothing is hidden. SEEN at 1900x869: escalation, band, blood pressure and WHO topic pages top to bottom,
  a FAQ answer, the FAQ and glossary hubs; at 390x844: the escalation page. No console errors, no sideways
  scroll. TESTED: learn, stylesheet and site component tests, 44 of 44; typecheck and lint clean.
- NOT DONE: Safari and Firefox (no scroll-driven animation in Firefox: the learn pages show without it), real phones,
  a review of the new learn-page layout by the owner.

### 92. Marketing page, second round from the owner's review (branch `redesign/marketing-page`, not committed), 21 Dec

- Owner's notes acted on: the mother film removed (`hero-pregnancy.mp4` and its poster deleted); its sentence kept as a
  section that lights up word by word, with photo pills and floating example cards beside it; About's drawings replaced by
  photos with example reading cards; the band film blends into a background matched to its own edges; the alert ladder no
  longer holds the page still (its clock runs by itself, with a replay button); the three team heads sit on one line;
  the contact card has a photo and a three-step checklist; the comparison has a photo; section gaps evened out (same-colour
  neighbours share one gap; two-column headers centred); risk levels shown as a dot and a word, not tinted pills.
- Photos: Unsplash, free licence (no attribution needed; photos of people are not used to imply they endorse anything).
  IDs: wearable 1725137801173-1698d4cca0cd, tablet 1758691463203-cce9d415b2b5, phone 1758691462848-31a39258dbd8,
  garden 1688387910037-ea84752f2810, consult 1632053652571-a6a45052bbbd, nurse 1741707039536-113e200f9e0d,
  smile 1710897537209-392c74a1c299, doctor's phone 1576091160399-112ba8d25d1d. Files: `public/images/site/`.
- SAMPLE TESTIMONIALS, at the owner's request for the staging site: eight made-up quotes and names in
  `site/voicesData.ts` (`SAMPLE = true`), shown with initials, not faces, and a line under them saying they are samples.
  They must be replaced with real, permitted quotes before the page is used to sell. Unslop's rules forbid invented
  proof; the owner's instruction was followed and this is the record of it.
- Menu: opening one dropdown now shuts the other at once (they could overlap).
- Unslop (polish mode, owner asked for it): tinted glow shadows made neutral, levels as status dots, the shaking alarm
  tile replaced by a quiet outline icon. Kept against unslop at the owner's wish: floating cards, parallax, pop-in motion.
- SEEN (headless Chrome): 1900x869 and 390x844 for every changed section; no sideways scroll, no console errors.
- TESTED: typecheck clean; ESLint clean on `src/app/components`; nav, learn-links and stylesheet tests (18) passed.
- NOT DONE: the full suite and a build after this round; the engine section waits for the owner's pick of four designs;
  the learn pages are next (owner: redesign them to match, or remove them).

### 91. The rest of the marketing page (branch `redesign/marketing-page`, not committed), 21 Dec

- New sections in `src/app/components/site/`, in page order: About (sticky text, three illustrated cards), the band film,
  the risk model (inputs, engine, outputs; the model and the safety net; a blood pressure scale), the escalation ladder (pinned
  while a clock runs to 15 minutes), what changes, the platform (hospital, NGO and mother's app panels that stack, each with a
  drawn screen marked "Example screen"), testimonials, sources, questions, team, contact and footer.
- Moved, not lost: every line of the old sections is in a new one (old ThreePillars, AboutFlip, ValuePillars, IntegrationHub,
  HowItsBuilt, MobileAppSection, StandardsStrip, OurTeam, FaqCarousel, LandingFooter). Those files, the unused skeletons,
  RegisterMenu, NavDropdown and EngineShowcase are deleted. `STANDARDS` moved to `site/standards.ts`.
- Owner's film: `Pulsara H1 Film.mp4` (112 s, 982x552, no sound, 23 MB, already set to stream) is copied unchanged to
  `public/videos/pulsara-h1-film.mp4`; it replaces `iot-device.mp4`, deleted at the owner's word. Chapter times were read off
  the film's own titles. It is not re-encoded: the encoder download was blocked here, so it is still 23 MB (it loads only
  when scrolled to). The section says the film is a concept and that glucose and haemoglobin are not measured by the band.
- Testimonials: no quotes exist, so the section says the places are kept for real people and asks pilots to write in.
- Not only Pakistan (owner): the first screen's note reads "For hospitals and NGOs, in any country."; the footer's
  emergency line now starts with the local emergency number and gives Pakistan's as an example.
- Menu: the dark pill follows every part of the page (Home, About, Platform, Resources, Team, Contact). An item under the
  pill stays white when hovered. New `nav/navSpy.test.ts` fails if a followed section is missing or out of order.
- Stylesheets: `landing.css` rewritten to the shared colours (it kept old rules that overrode the new headings);
  176 rules of the old marketing page removed from `globals.css` (only rules whose classes appear in no source file).
- SEEN (headless Chrome, whole page): 1900x869, 1366x768, 820x1180, 390x844; no sideways scroll, no console errors.
  Found and fixed that way: heading words ran together; the film was taller than the window; a stacked panel's button was
  below a 768px screen; the engine circle squeezed on tablets; the footer email broke mid-word; one team photo too large.
- TESTED (real clicks, preview pane): phone menu to Team; desktop highlight for every section; Platform dropdown opens,
  Escape closes; film plays when shown, a chapter jumps to its time, pause holds after scrolling away; FAQ opens one at a
  time. Sign-in, register and two learn pages photographed after the stylesheet cleanup: unchanged in look.
- TESTED: typecheck; ESLint on `src/app/components`; learn links, stylesheets, page-enter, opening and the new menu test
  (31 tests). Full suite: 234 files, 2634 tests passed. Production build (`next build`): succeeded.
- NOT DONE: Safari, Firefox, real phones; the film re-encoded smaller; the system-wide loader from the brief.

### 90. Menu and first screen of the website (branch `redesign/marketing-page`, not committed), 21 Dec

- Menu (`src/app/components/nav/`): separate white pills, a dark pill for where the visitor is, Log in and a blue Register
  menu (hospital, NGO) on the right; under 1024px one Menu button opens a full-screen list with every link.
- First screen (`src/app/components/hero/`): "Every heartbeat, watched over.", one short line, two buttons, a one-line
  source note and three linked step cards on the left; on the right a mother on a blue card, one half dressed, the other
  half anatomy with her child head-down, an "Example reading" blood pressure card and six tags. The section is exactly one
  screen tall; every size inside it is held by the window's height as well as its width.
- Moved, not removed (owner asked for less text there): "Remote maternal health monitoring", the long description and the
  full sources sentence are now above the film, which itself moved to its own section just under the first screen.
- The picture: made in Canva by its image generator from the owner's reference (`Design References/Mother photo/`). The
  owner chose one version; the anatomy half and her head are that version pixel for pixel. Her clothes are my own retouching
  of a later version's left half (collar drawn, navy shirt and jeans coloured from the cloth's own shading), because Canva's
  free credits ran out. AI-made: a clinician should check the anatomy before launch.
- SEEN (photographs, headless Chrome, after the opening screen): 1900x869 (the owner's window), 1440x900, 1366x768,
  1280x600, 390x844 phone. The first screen fits without scrolling at the four desktop sizes, no sideways scroll, no
  console errors. TESTED: typecheck and ESLint on the changed folders, clean.
- Owner asked about the gap between the title's two lines: line height 1.02 to 0.92. The lines' negative margins had been
  merging (block margins collapse), which made the gap larger, not smaller; the title is now a column, so they add up.
  MEASURED in the preview: lines 76px apart at an 82.5px font (0.92). SEEN at 1900x869 and 390x844: no letter clipped.
- NOT DONE: unit tests, the full suite, a production build, the menus with real clicks and the keyboard since the pill
  rebuild, Safari and Firefox, real phones. Unused files still to remove after checking: `RegisterMenu.tsx`,
  `NavDropdown.tsx`, and the old menu and first-screen rules in `globals.css` and `landing.css`.

### 89. New logo everywhere, and the opening screen (branch `redesign/marketing-page`, not committed), 21 Dec

- Logo: one drawn component, `src/core/brand/Logo.tsx` (word and app icon), replaces the old pink logo image in nine files;
  `icon.png`, `apple-icon.png`, `favicon.ico`, `og-image.png` and `avatars/logo.png` are redrawn from the same shapes.
  The share image lost its tagline text; the link's own title and description still carry it.
- Opening screen: `src/app/components/opening/`, on `/` only. Plays once per tab; skipped for reduced motion, for links to a
  section and for people arriving from another page; any tap, key or scroll skips it; closes by itself after 8 s if the page's
  code never loads; hidden with scripts off. `?opening=1` replays it.
- Owner's change, same day: the website no longer opens from the left, where the o stands in the name. After the water has
  passed, the mother leans in, the child hops and bumps the o, the o arcs to the middle of the screen, the other letters sink
  away, and the page opens from the centre. The water in the letters stays; the owner asked for that too.
- SEEN (photographs of it playing, headless Chrome, 1280x720 and 390x844): the whole sequence, the water crossing every letter.
- Found that way and fixed: the o's sideways movement was not drawn until the end, although its measured path was right.
  `translate` and `transform` animations on one SVG shape; each movement now has its own layer.
- MEASURED (local preview): the o rests within 1 px of the screen's centre. A click skips it; the page is there 1.4 s later.
  From `/login` to `/` by link it was never displayed; a second visit did not play it (both before the owner's change).
- SEEN (new logo): home menu, app section, footer, `/login`, `/faq`, the 404 page.
- TESTED: typecheck, eslint 0 errors, `OpeningScreen.test.tsx` (11 tests). Full suite (233 files, 2632 tests) passed before
  the owner's change; not run again since.
- MEASURED (headless Chrome, this computer, development server): about 4.3 s from first paint to the page. The o's journey and
  the opening run at 60 frames a second at 1440x900, 390x844 and 812x375, 55 to 60 at 2560x1440. With the processor slowed four
  times: 33 to 41. The built-in preview reads 30 or less when it is not in view, so its numbers are not used.
- NOT DONE: a real phone; Safari and Firefox; the new logo inside the portal sidebar, the family presence page and the error
  page by eye; a production build of this branch. The page under the opening screen is still the old design.

### 88. Entry 87 is live (f8274e2 on main), 20 Dec

- SEEN: f8274e2 pushed to `main` as a fast-forward; Vercel reported the production deployment of it as completed.
- SEEN (live, responses): the live scripts contain Next.js 16.5.3 and call `https://api.momcare.solutions`; `/`, `/login`,
  `/register`, `/dashboard`, `/ngo/dashboard`, `/forgot-password` and `/who-8-contact-anc-schedule` answer 200, an unknown
  address 404; the logo is served as AVIF and as WebP; the API allows requests from the live site (CORS preflight 200).
- SEEN (live, Chrome, desktop width): home, hospital sign-in and hospital sign-up step 1 render. No console errors were
  listed, but recording began after those pages had loaded. On sign-in the spheres cover part of the small panel text.
- SEEN: the first home page screenshot, 3 s after opening, was blank; the next one was complete. From this machine the
  page took 4.1 and 4.7 s to download with the first byte under 1 s. INFERRED: the connection here, not the upgrade; the
  previous version was not timed for comparison.
- NOT DONE: no sign-in, so nothing behind it was checked on the live site; no phone width.

### 87. Next.js 16.3.0 -> 16.5.3 and `npm audit` cleared (branch `chore/next-16.5.3-security`, not pushed), 20 Dec

- Why: `npm audit` listed 20 vulnerable packages (3 critical, 7 high, 10 moderate). `next` 16.3.0 alone had 5 critical
  advisories, one of them about AVIF images, which `next.config.ts` turns on. READ from the audit output only; whether the
  live site could be attacked through any of them was not tested.
- Changed: `next` and `eslint-config-next` to 16.5.3 in `package.json`; every other fix is in `package-lock.json` only,
  inside the ranges already allowed (zod, vite, vitest, undici, cross-spawn, typescript-eslint and others). npm also dropped
  `three`, `ajv` and what they pulled in: optional peers of `animejs` and `@hookform/resolvers` that `src` never imports.
- Tooling: `npm audit fix` and `npm update vite` crash in npm 11.0.0 ("Cannot read properties of null (reading
  'edgesOut')"). The vite/vitest step was run once with npm 11.21.3 through `npx`.
- Fixed a test that failed only today: `RotaTab.test.tsx` used the fixed date 2026-12-20 as "another day". It failed on
  16.3.0 as well (2620 of 2621 passed), so the upgrade did not cause it. It now uses yesterday. With `isToday` forced to
  true in `RotaTab.tsx` the test fails; restored, it passes.
- TESTED: `npm audit` 0 vulnerabilities; `next build` passes with its type check, 107 pages, same route list as 16.3.0;
  eslint 0 errors (the same 5 warnings); full suite 232 files / 2621 tests passed; `npm ci --dry-run` accepts the lockfile.
- SEEN (local production build, HTTP responses only): `/`, `/login`, `/register`, `/ngo/dashboard` and
  `/who-8-contact-anc-schedule` answer 200, an unknown address 404, and the logo is served as AVIF and as WebP.
- NOT DONE: no page looked at in a browser; no sign-in or anything else that needs the API; not pushed or
  deployed, so the live site is unchanged.

### 84. UI polish pass (branch ui-polish), 18 Dec

- What: one design-system pass (button states, field focus/error halos, card and table polish, tab and sidebar states,
  dialog backdrop, thin scrollbars, a site-wide reduced-motion rule, skeletons that match the shell, new PageHeader), then
  nine area passes on separate files (overview/alerts, patients, the record in two parts, operations, admin reports,
  platform console, NGO portal, sign-in and public pages). Visual only: wording, labels, roles and behaviour unchanged by
  rule. Then shared fixes the area passes asked for: role="tab" tabs and segments now show their selected state, alert
  rows get a colour for medium/low, a two-column grid no longer pushes phones sideways, primary table cells are ink.
- TESTED: typecheck clean; eslint 0 errors (5 old warnings in untouched files); full suite 228 files / 2602 tests passed.
- SEEN (local, as the doctor): sign-in, overview, patient record and alerts at 1366px; 10 portal pages at 375px have no
  sideways overflow; the record reads well on a phone.
- NOT DONE: no screenshot pass yet of the NGO portal, platform console or public pages; nothing pushed.

### 83. Local click-through, part 3 (care manager, admin reports and billing, NGO), 17 Dec

- SEEN as the care manager: every portal page opens; the admin-only ones (account closures, billing, bulk import,
  governance, reports) send her back to the overview; her "Register device" and "Record a check" buttons match what the
  server allows her (she counts as a clinician there).
- SEEN as the hospital admin: reports (overview, care team, alerts and escalation, executive report, WHO ANC indicators,
  alert response, files) agree with tonight's alerts and times; billing shows no plan, usage only, nothing limited.
- SEEN for the NGO: registration -> console (start review, each document opened through its 5-minute link -- the same
  link without its token answers 401 -- verified, NGO verified) -> invitation email -> NGO admin chose a password -> signed
  in; every NGO portal page opens; settings carry the registered contact details; no refused request in the backend log.
- Fixed (TESTED, 3 tests fail without it): the NGO admin's invitation page read "NGO account recovery / Set a new
  password / signs this account out on every other device" for a brand-new account, and its expired state promised
  "Reset links last one hour" while the invitation lasts 72 hours. Same wording as the staff page now.
- NOT CHANGED (for the owner): the hospital's registering owner has no Staff row, so billing's "active staff accounts"
  leaves them out while an invited admin would count; the report's Care Team card shows the developer note "the care team
  relationship has no hospital-wide endpoint yet" to customers; the console list says "Pending" for an NGO and "Pending
  review" for a hospital.

### 82. Alert email link was a dead page, 17 Dec

- SEEN: every alert email says "sign in to MomCare ... and acknowledge the alert" with a link to `FRONTEND_URL/alerts/<id>`
  (backend `alerts/notifications.py`). The website has no page there: the link answered "Page not found". Emails already
  sent carry that link, so the fix is on the website: `/alerts/<id>` forwards to `/dashboard/alerts?open=<id>` and the
  alerts page opens that alert (only a UUID-shaped id is passed on).
- TESTED: 3 new tests, 2 fail with the fix removed; typecheck and eslint clean. SEEN in the browser as the doctor: the
  emailed link opened the alerts page with that alert open.
- NOT CHANGED: signing in has no "return to where you were", so a signed-out clinician who clicks the link lands on the
  overview after signing in, not on the alert.
- Also seen: NGO registration (4 steps, two PDFs) submitted; the applicant's confirmation email arrived.

### 81. Local click-through, part 2 (doctor and nurse), 17 Dec

- SEEN as the doctor: alert acknowledged, then resolved "handled"; notice marked read; antenatal visit recorded (contact
  3, BP 150/95, urine protein 1+): pre-eclampsia prompt shown, check-up plan moved to contact 4, the visit made one
  reading, and the 48-hour watch raised a new High alert that told the doctor and the clinical team. SEEN as the nurse:
  that alert acknowledged; all 23 sub-pages of the patient record opened, no refused request, no error text.
- Fixed (each with a test that fails without the fix, TESTED):
  - the Overview page fetched the hospital's audit log on every visit although no screen reads it any more; it is
    hospital_admin only, so every other role got a refused request each time. Removed (with the dead hook).
  - a visit's line listed blood pressure, heart rate and haemoglobin only: temperature, oxygen, breathing rate and blood
    sugar taken at the visit looked as if never measured (all were stored). Now listed.
- NOT CHANGED: the clinician's daily "Today across your patients" paragraph is made once a day, so one written before
  her first patient was enrolled says "no active patients" beside the list showing her (by design, one per day).

### 80. Website vs API field audit, 17 Dec

- An agent compared what each website screen reads against what the backend endpoint it calls actually sends (about 55
  feature areas), after entry 79's `provider_name` find. I re-read both sides of each confirmed item before fixing it.
- Fixed (each with a test that fails without the fix, TESTED; the tests' made-up payloads now use the API's real shape):
  - band "Open patient" link (devices page, quick lookup) used the pregnancy id on the patient page: always "not found".
    Backend now sends `wearer_patient_id` (backend `88d2ac9`, pushed); the link uses it.
  - transferred-out patient's readings: risk badge compared "High" with the stored "high", so every reading showed the
    green badge; the summary printed "high" in lowercase.
  - completed transfer: "N bands returned" / "N live alerts handed over" never showed (the API sends lists, not counts).
  - completed account closure (hospital and console): printed the cleared field names ("first_name,last_name,...") where
    a count was meant.
  - risk panel / score form: credited "this hospital's population adjustment" whenever the final level differed from the
    model's, including when the safety net raised it (contradicting "Decided by: safety net" just below). Now only when
    `model_level` differs from `risk_level`.
- NOT CHANGED (minor or unsure, for later): data-bounds history shows a blank name instead of "Someone" (API sends ""
  not null); patient statuses and the console AI-templates card read page 1 only (past 25 rows); console users list shows
  "—" for NGO accounts' tenant.

### 79. Local end-to-end click-through, part 1 (hospital side), 17 Dec

- Setup: backend + website run locally (`e2e-backend` / `e2e-frontend` in backend `.claude/launch.json`: emails printed to
  the backend log, website pointed at `localhost:8000`, not the live API). Test accounts use the owner's address with
  `+tags`; nothing touched the live site.
- SEEN in the browser: hospital registration (4 steps) -> received email -> platform admin console sign-in at `/ops/login`
  -> approval (email) -> owner signs in -> staff invited (doctor, nurse, care manager; invitation emails) -> each sets a
  password from the link -> doctor signs in -> patient enrolled -> manual reading 165/112 -> High alert listed.
  All 24 hospital-portal pages opened as the hospital admin: no failed API request (backend log), no console error.
- Fixed (each with a test that fails without the fix, TESTED):
  - alerts list, alert bell and the reports page's alert CSV read `assigned_staff_name`; the API has sent `provider_name`
    since the alerts serializer was rebuilt, so EVERY alert said "No clinician" and the CSV column was blank. The unit
    tests passed because their made-up alerts used the old name.
  - the alert offered "Resolve — pregnancy ended", which the API refuses from a clinician: removed.
  - after enrolment the banner read "enrolled — medical record number ." (the form has no MRN field): now "enrolled."
  - the invitation link opened "Account recovery / Set a new password / signs this account out everywhere" for a brand-new
    account: wording now true for an invitation and a reset ("Choose your password").
  - registration step 1 promised "unverified until the email link is confirmed"; no such email exists (approval opens
    sign-in): wording corrected.
- NOT CHANGED (for the owner): (a) the risk model scores a booking-labs-only reading (Hb 11.2, glucose 95, six vitals
  missing and filled with training medians) High at 97.8% while the safety net says Low, so a live High alert is raised at
  enrolment; a clinical decision. (b) the enrolment form's Continue never checks a step (documented choice in its tests),
  so a skipped required field shows only after "Enrol patient". (c) manual Add Reading has no SpO2, respiratory rate or
  glucose timing, which the API accepts.

### 78. Review batch 49 (alert lifecycle, sign-in and sessions), 17 Dec

- Backend (5 fixes): a vitals alert closes "recovered" only once every metric measured on the readings that kept it going
  is measured normal again (an SpO2 alert repointed to a BP-only reading used to close on six normal BP readings with her
  oxygen never re-measured); the alert list's unanswered badge count ignores the list's status/source filters; turning
  two-step sign-in ON needs the password; a wrong current password (password change, two-step off) counts toward the
  account's sign-in lockout and is a `login_failed` event; a refresh token with no session is refused. TESTED 4 new tests
  pass and fail without the fixes (the alert test with the reviewer's own scenario); 1 existing test changed on purpose
  (the session-less token is now refused); static checks clean. TESTED full backend suite: 4258 passed, 1 skipped, 21:07
  (`backend/docs/test-runs/2026-12-17-batch-49-backend.txt`). Committed locally `a3b3cf7`. NOT pushed.
- Frontend: both two-step panels (console/hospital `MfaPanel`, NGO `MfaSection`) ask for the password at "Turn on" and
  send `{code, password}`; nothing is sent without it. TESTED typecheck, eslint. TESTED full vitest: 2584 passed, 2 failed --
  my own test edit had also added the password to the recovery-codes body; corrected, the two files then 62 passed, and 6
  fail with the change reverted. Uncommitted.
- NOT CHANGED (decisions): resolving any alert (symptom, SOS, mental health) starts the 48-hour vitals watch; forgot
  password / resend verification answer slower for a registered address while email is sent inline (timing reveals who
  has an account); no console action yet to clear a locked-out admin's authenticator.

### 77. Review batch 48 (lab report review flow, hospital-side emergencies), 17 Dec

- Backend (8 fixes): a clinician's reject of a STAFF-filed report goes to its uploader, never to her, and `wrong_patient`
  removes the file from her record; late OCR never auto-rejects a clinician's draft; Verify reads the saved fields under
  its row lock (not tested: a race); her document list prefetches (query-count test); her new SOS ends an accepted case
  whose access grant ended and is routed anew; a typed ETA clears `eta_provider`; one message to her when no NGO covers
  her area; a hospital's request checks her account's open case. TESTED 8 new tests pass and fail without the fixes;
  static checks clean. TESTED full backend suite: 4254 passed, 1 skipped, 19:36
  (`backend/docs/test-runs/2026-12-17-batch-48-backend.txt`). Committed locally `a93d229`. NOT pushed.
- Frontend: the lab reject form says a staff-filed report's reason goes to its uploader and offers "another woman's
  report: remove it from this patient's record" (`wrong_patient`). TESTED typecheck, eslint; labs 37 passed; the new
  test and the updated body test fail without the change. Uncommitted.
- NOT CHANGED (product decisions): an owning NGO's cancel is not re-offered; her "I am safe" cancels any open case of
  hers; a case may be cancelled after arrival; coordination notes do not follow a corrected destination; no sweep for
  lab reviews never checked (production has no broker, so OCR runs inline).

### 74-76. Review batches 45-47 (review agents: appointments, field sync, reports, patients, console, NGO community/supplies, her app, clinical tasks), 17 Dec

Every new test was fault-injected: the fix reverted, the test re-run and failing, then restored.

- 45 backend (appointments: reminder sweep skips inactive patients and closed branches, staff reminder says "Upcoming",
  no-show "rebooked" needs a future booking, reschedule refuses an inactive patient, slot times need a zone; staff with
  upcoming bookings cannot be deactivated; field `changes` reports removed tasks; a sync item retried once after a race;
  a replayed referral returns the stored row). TESTED full backend suite: 4231 passed, 1 failed (a clock-dependent
  report test, fixed with an explicit window), 1 skipped. Committed locally `59a8e66`.
- 46 backend (reports leave mental-health alerts out of exact figures; band coverage ends at discharge; a transferred-in
  mother is not also new; ANC report days in the report's zone; a pregnancy cannot be created ended; reactivation checks
  care-team capacity; national IDs upper-case; enrolment caps her contacts; enrolments of one woman serialise). TESTED
  full backend suite: 4238 passed, 2 failed (both caused by the batch: the coverage filter dropped open episodes, one
  test created an ended pregnancy; fixed, reports + staff re-run 83 passed), 1 skipped
  (`backend/docs/test-runs/2026-12-17-batch-46-backend.txt`). Committed locally `e50283a`.
- 47 backend (antenatal reminders refuse actions/tasks after the birth; no antenatal exercise after the birth; her
  export's gestational age frozen at the birth and in her branch's day; handover to a deactivated person refused at
  submit, acknowledgeable by another reader once submitted; prefill keeps the sickest before its cut; last episode
  NULL ordering). TESTED 6 new tests pass, all 6 fail without the fixes; static checks clean.
  TESTED full backend suite: 4246 passed, 1 skipped, 15:42 (`backend/docs/test-runs/2026-12-17-batch-47-backend.txt`).
  Committed locally `b5b5935`.
- Frontend batch 46 (uncommitted): console -- a list page that no longer exists after a decision returns to page 1;
  date-only values shown in UTC (no day shift); hospital invoices page through older ones. NGO -- the edit form closes
  when she is de-identified (reload on `member_deidentified`); moving stock to a camp requires the camp; "New version" of
  a second checklist opens its own questions; a new supply item opens even when the filter hides it; a corrected camp
  screening offers no referral. TESTED typecheck, eslint, prettier; NGO folders 59 passed; console 300 passed; each new
  test fails without its fix. TESTED full vitest: 223 files, 2583 tests passed
  (`docs/test-runs/2026-12-17-batch-47-frontend.txt`).
- NOT CHANGED (need a migration or a decision): audit-log export follows a transferred mother's current hospital; the
  sender's past-month counts drop a transferred-out mother; a replayed field member edit after a newer edit answers
  `conflict`; AI usage rows are written on commit only (a rolled-back paid call is not metered).

### 72-73. Review batches 43-44 (6 review agents, backend + frontend), 17 Dec, overnight

Every new test was fault-injected: the fix reverted, the test re-run and failing, then restored.

- 43 backend (5 fixes: never the last active hospital admin, role change needs a branch, her food/water log read-only
  after the episode ends, her documents never name the staff uploader, Django admin hospital access audited + fields
  read-only, a draft's editor is not a second approver). TESTED each new test both ways; static checks clean. TESTED full
  backend suite: 4216 passed, 1 skipped, 44:40 (`backend/docs/test-runs/2026-12-17-batch-43-backend.txt`). Committed
  locally `6d946a7`. NOT pushed.
- 44 backend (7 fixes: NGO band lent to her taken back under RLS -- unpair/unassign/DISCHARGE were 500 in production,
  proven with a NOBYPASSRLS role; fresh pairing not read as silence; re-pairing her NGO band; staff take-back locked +
  history row; follower's old notices hidden once access ends; her grant list + revoke open while family access is
  off; the High email not blocked by an earlier non-critical one). TESTED each new test both ways; static checks clean.
  TESTED full backend suite: 4221 passed, 1 skipped, 42:08 (`backend/docs/test-runs/2026-12-17-batch-44-backend.txt`).
  Committed locally `760c47e`. NOT pushed.
- NOT CHANGED (product decision): a band window that straddles the assignment time is accepted (the documented rule).
- Frontend batch 43 (uncommitted, not pushed): NGO tasks -- Start/Complete only for the admin, the assignee or an
  unassigned task; camp coordinates rounded to 6 places; a member edit conflict reloads her record and keeps the typed
  edit; staff -- a failed invitation email is said, "Resend invitation" for a never-activated account; Account Insights
  lists only reports the server allows and opens on your own; join request, referral, support and invoice
  notifications open their page (`/dashboard?tab=requests`); a rejected/refused join request and a refused transfer
  decision refresh what changed; NGO emergency drawer -- a refused accept reloads, a 404 hides the cached case and its
  Accept, decline closes, no "Change hospital" after handover, no arrival time after access ended; hospital emergency
  -- a refused cancel/close reloads, the ETA names the hospital the NGO chose, notes open on the newest page; fleet --
  editing a crew member/shift drops a deactivated ambulance, editing a busy ambulance does not reset "off duty".
  TESTED typecheck, eslint, prettier. TESTED 22 affected files: 254 tests passed after updating one existing notes-paging
  test to the new newest-page behaviour. TESTED 13 new tests fail without their fixes. NOT TESTED by an automated test
  (state the harness cannot reach): busy status, crew/rota deactivated ambulance, ETA after access ended, decline closes.
  TESTED full vitest after every batch 43 item: 222 files, 2574 tests passed
  (`docs/test-runs/2026-12-17-batch-43-frontend.txt`).

### 70-71. Review batches 41-42 (9 review agents, backend + frontend), 17 Dec, overnight

Every new test was fault-injected: the fix reverted, the test re-run and failing, then restored.

- 41 backend (20 fixes: alert recovery/recipients/skipped tiers/superseded reports/resolved order, empty band windows,
  MFA lock, Django admin sign-in limit + code, wrong-name report removed, unconfirmed meal photo hidden, OCR last save,
  name/HbA1c parser labels, inactive transfer, referral case re-check, prefill birth date). TESTED each new test both ways.
  TESTED full backend suite: 4202 passed, 1 skipped, 25:49 (`backend/docs/test-runs/2026-12-17-batch-41-backend.txt`).
  Committed locally `056e737`. NOT pushed.
- 42 backend (6 fixes: AI snapshot + care plan current risk in clinical time, AI snapshot skips empty windows, finished
  NGO task notes cleared on withdrawal, impact rating mean beside a hidden count, total-plus-parts protected together).
  TESTED each new test both ways; ruff, format, mypy, lint-imports, makemigrations clean. TESTED full backend suite:
  4208 passed, 1 skipped, 22:53 (`backend/docs/test-runs/2026-12-17-batch-42-backend.txt`). Committed locally
  `6b0d0f2`. NOT pushed.
- NOT FIXED (needs a decision): AI usage rows are written on commit only, so a paid AI call inside a block that rolls
  back is never metered (READ `core/ai/usage.py`; not reproduced).
- Frontend (uncommitted, not pushed): readings read every page of 180 days; devices, branches, staff picker, NGO case
  notes read every page; alerts page has a pager and counts the real total; today's appointments page; risk history
  says "latest N"; the hospital door turns NGO and app-only accounts away with a message; platform sign-in shows the
  lock-out and IP refusal; hospital registration names the refused field; enrolling refreshes join requests and
  referrals; no antenatal "Record a visit" after the birth; the history editor has the 4 missing answers, height,
  pre-pregnancy weight + source and last birth date; a new Dating form opens a pregnancy or corrects its dates.
  TESTED typecheck, eslint, prettier. TESTED full vitest before the last three items: 216 files, 2554 tests passed
  (`docs/test-runs/2026-12-17-batch-41-42-frontend.txt`). TESTED 7 new tests fail without their fixes.
  TESTED final full vitest after every item: 217 files, 2560 tests passed (`docs/test-runs/2026-12-17-frontend-final.txt`);
  the stylesheet test caught an unstyled `mc-field` class in the two new forms (replaced), and the onboarding test's
  fixed "7 factors" now counts `RISK_FACTORS`. NOT DONE: nothing checked in a browser.

### 63-69. Backend review batches 34-40 (the other 7 agent findings), 15 Dec

Each new test failed without its fix (fault injection: the source reverted, the test re-run) and passes with it.

- 34 TESTED `reminders/tests/test_review_batch34_screening_details.py`: a hospital admin's reminders list has no
  screening id, instrument or EPDS note; a clinician's still has them; the state is the same for both.
- 35 TESTED `community/tests/test_review_batch35_consent_changes.py`: a portal home-location grant reaches
  `/api/ngo/field/changes/` with `home_location: granted`.
- 36 TESTED `outreach/tests/test_review_batch36_survey_counts.py`: no 3-cell table (each 0-8, total 5+) leaves one
  cell solvable; the Phase 21 survey API test (which asserted the leaky `"5": 5` and mean 4.5) now expects
  `"withheld"` and no mean. INFERRED: the frontend shows the string "withheld" as is (NOT checked).
- 37 TESTED `support/tests/test_review_batch37_national_id.py`: en dash, em dash, minus, `/`, `_` refused (5 failed
  before); ordinary text passes.
- 38 TESTED `supplies/tests/test_review_batch38_low_stock_filter.py`: `?low_stock=true&category=` returns that
  category only.
- 39 TESTED `billing/tests/test_review_batch39_billed_to.py` (on a fresh test DB, migration billing 0002): after a
  rename the issued invoice and its PDF text keep the old name; a draft shows the new one.
- 40 TESTED `transfers/tests/test_review_batch40_billing_usage.py`: through a real transfer, last month's usage stays
  at the sender (1 pregnancy, 3 readings; was 0, 0), this month both count her once and each reading where taken.
- ruff, format, mypy (1232 files), lint-imports clean; `makemigrations --check`: no changes.
- TESTED full backend suite: 4178 passed, 1 skipped, 36:18 (output kept at backend `docs/test-runs/2026-12-15-batches-34-40.txt`,
  not in git). A first run exited code 4 with no output (cause unknown; collection of 4179 tests was fine).
- Pushed as `a655594` (34) `30ef80c` (35) `4056131` (36) `439216d` (37) `2365e6e` (38) `c5632e8` (39) `ca2de85` (40)
  to backend main (first push attempt failed to connect to github.com, retry succeeded). Live deploy NOT checked yet.
- Frontend (uncommitted): `SurveysTab.tsx` average line says "hidden so that small groups can't be identified" when 5+
  answered and no mean; new test in `BuildersTabs.test.tsx`. TESTED vitest 213 files / 2541 tests passed (624 s),
  typecheck clean, eslint clean on the two files.

### 60-62. Backend review batches 31-33 (found by 4 parallel read-only review agents, each finding re-read by me), 15 Dec

- 4 agents reviewed appointments/reminders/tasks, companion/family, NGO community/supplies/surveys, and
  billing/import/support/console. Companion/family: no defect. 10 findings re-read in the code and confirmed; 31-33
  fixed here, the other 7 queued (reminders screening details to hospital admin, field-app consent changes feed,
  survey "<5" read back by subtraction, support national-ID separators, billing usage after a transfer, low-stock
  ignores category, invoice name after a rename).
- 31 TESTED: `delivery/tests/test_review_batch31_appointments.py` (3): ending the episode cancels her future booking
  and no reminder email is sent; the sweep skips a booking on an ended episode; an open episode is still reminded.
  The first two failed without the fix. Delivery + appointments + transfers: 150 passed.
- 32 TESTED: `community/tests/test_review_batch32_withdrawn_notes.py` (2): after withdrawal the NGO referral detail
  (portal and field app) and the supplies ledger show an empty note; the hospital's referral keeps it. Both failed
  without the fix.
- 33 TESTED: `community/tests/test_review_batch33_task_titles.py` (1): a task titled with her name before a rename
  shows neither name after withdrawal. Failed without the fix. Community + supplies: 88 passed.
- ruff, format, mypy (1224 files), lint-imports clean.
- TESTED (15 Dec): full suite 4162 passed, 1 skipped (25:07). Pushed as `23fbc62` (31), `4a5a60d` (32), `71a6ded` (33).
  Live deploy NOT checked yet.

### 59. Backend review batch 30: NGO beneficiary list, 15 Dec

- TESTED (before the fix): `/api/ngo/beneficiaries/` SELECTs with 2 then 7 enrolled mothers: 16 -> 35 (her consent
  and the band she holds, read per row). After: the count no longer grows (test passes).
- TESTED: 2 new tests (`outreach/tests/test_review_batch30_beneficiary_list.py`): the count test failed without the fix
  (35 <= 16) and passes with it; the control (a withdrawal hides her name, area and band; every row equals its detail)
  passed. Outreach + bands: 129 passed. ruff, format, mypy (1221 files), lint-imports clean.
- TESTED (15 Dec): full suite 4156 passed, 1 skipped (19:27). Pushed as `83d6bdb`. Live deploy NOT checked yet.

### 58. Backend review batch 29: NGO band and application lists, 14 Dec

- TESTED (probe, before the fix): SELECTs with 2 then 7 allocated mothers: `/api/ngo/band-applications/` 14 -> 28,
  `/api/ngo/bands/` 15 -> 29 (2 per row, her consent check). After: 11 -> 10 and 12 -> 11.
- TESTED: 4 new tests (`bands/tests/test_review_batch29_list_consent.py`): both count tests failed without the fix; the
  withdrawal-hides-her-name control (both lists, rows = detail) and `granted_users` == `has_consent` (account, withdrawn,
  newer answer on her linked record, never asked) passed. Bands + patients: 417 passed. ruff, format, mypy (1220 files),
  lint-imports clean.
- TESTED (15 Dec): full suite 4154 passed, 1 skipped (15:59). Pushed as `49053cd`. Live deploy NOT checked yet.

### 57. Backend review batch 28: emergency case lists, 14 Dec

- TESTED (probe, before the fix): SELECTs on a list page with 2 then 8 cases: hospital `/api/emergencies/` 30 -> 95,
  NGO `/api/ngo/emergencies/` 14 -> 31 (about 11 and 3 extra per case). After: 15 -> 14 and 11 -> 10.
- TESTED: 4 new tests (`emergencies/tests/test_review_batch28_list_queries.py`): the two count tests failed without the
  fix; the two list-row = detail controls (incl. an NGO case without a grant showing no location) passed both ways.
  Emergencies: 94 passed. ruff, format, mypy (1219 files), lint-imports clean.
- TESTED: full suite 4150 passed, 1 skipped (21:19). Committed and pushed as backend `eaef723`.

### 56. Backend review batch 27: visit and birth corrections after a transfer, 14 Dec

- READ (code): `visits/services.update_visit` and `delivery/services.save_birth_record` checked only the 24 h / 72 h
  window; both rows move to the receiving hospital on transfer.
- TESTED: 2 new tests through a real transfer (`transfers/tests/test_review_batch27_corrections.py`). Fault injection:
  both failed without the fix; restored. Transfers, visits, delivery, monitoring: 432 passed. ruff, format, mypy
  (1218 files), lint-imports clean.
- TESTED: full suite 4146 passed, 1 skipped (15:28). Committed and pushed as backend `c6f1bbc`.

### 55. Backend review batch 26: monitoring entries written at the sending hospital, 14 Dec

- READ (code): `core/monitoring/api/permissions.py::IsOwnerOrHospitalAdmin` let any hospital admin of the reading hospital
  edit/delete; notes are scoped by `patient__organization`, so after a transfer the receiver's admin reached the
  sender's notes (delete is `note.delete()`, physical).
- TESTED: 2 new tests (`test_review_batch26_authorship.py`). Fault injection: the transfer case failed without the
  fix, the own-staff control passed; restored. Monitoring + transfers: 207 passed (before the new file).
  ruff, format, mypy (1217 files), lint-imports clean.
- TESTED: full suite 4144 passed, 1 skipped (15:21). Committed and pushed as backend `c92a0ea`.

### 54. Backend review batch 25: hospital-side "today" in reminders and the ANC schedule, 14 Dec

- READ (code): `reminders/api/views.py` validated `done_on` / `deferred_until` against `timezone.localdate()` (UTC);
  the staff `anc-schedule` used the same while her `my-anc-schedule` used `local_today`.
- TESTED: 2 new tests (`test_review_batch25_dates.py`, a zone whose date differs from UTC at run time). Fault injection:
  both failed without the fix; restored. Reminders + visits: 184 passed. ruff, format, mypy (1216 files), lint-imports clean.
- TESTED: full suite 4142 passed, 1 skipped (15:13). Committed and pushed as backend `4f0faba`.

### 53. Backend review batch 24: band applications, offline-band tasks, ward clocks, 14 Dec

- READ (code): a hospital could re-apply while her approved band application waited for its band; double
  submissions unlocked; offline-band tasks never closed when the band synced again; the task-assigned notice, the
  handover prefill and the printed card/discharge summary used the server's UTC clock.
- TESTED: 6 new tests in 2 files (`test_review_batch24_*.py`). Fault injection (source stashed): 5 failed, 1 control
  passed; restored. Bands (102), clinical tasks and printouts (45) passed. ruff, format, mypy (1215 files),
  lint-imports clean.
- TESTED: full suite 4140 passed, 1 skipped (15:13). Committed and pushed as backend `d5dadd6`.

### 52. Backend review batch 23: closure, delivery dates, symptoms, branches, bulk import, export, care plans, 14 Dec

- READ (code): the defects listed in backend `docs/HANDOFF.md` row "Review batch 23" -- account closure left her own
  ID scan, its OCR text and refused join-request snapshots; birth day and postnatal day taken in UTC; a danger sign
  filed while her episode ended told nobody; a move into a branch deactivated meanwhile; the branch list's two queries
  per branch; bulk-import row numbers shifted by a line break inside a cell, and a headerless file's first row echoed
  in the refusal; a lost data export blocked every later one; care-plan sweep slots taken by switched-off hospitals and
  the care-plan queues on the UTC date; the GeoNames loader duplicating seeded districts.
- TESTED: 16 new tests in 7 files (`test_review_batch23_*.py`). Fault injection (source fixes stashed, tests kept):
  11 failed, 5 controls passed; fixes restored. The touched apps (delivery, locations, privacy, care plans, geo,
  symptoms, bulk import): 668 passed. ruff, format, mypy (1213 files) and lint-imports clean.
- TESTED: full suite 4134 passed, 1 skipped (15:35). Committed and pushed as backend `4b08998`.
- NOT DONE: `/api/meta/validation-rules/` org-name length (200 published, 120 location / 150 NGO): each answers a
  clean 400, the frontend mirrors the rule -- left as a joint call in the HANDOFF row.

### 51. Backend review batch 22: calibration, medicines, meta, console settings, 14 Dec

- Four read-only reviews (band calibration and approvals, medicines and care plans, meta and reference endpoints,
  platform console settings); every finding below was READ again in the code before fixing.
- Fixed (backend): calibration gate counts one pair per band window; a window keeps its own firmware; re-match and
  void re-read under a lock; duplicate check 409; no wearer before assignment; `validated_firmware` refused as input;
  revoke locks the model row; replay command refuses ms epochs / huge numbers and reads a trailing comma. Missed-days
  flag not reopened over a cleared streak; a stopped/ended schedule put back starts today; no future dose rows.
  `/api/app/config/` 500 on a 4,301-digit version and its 100/day limit; a province change drops the old district.
  IP-rule changes serialised; a platform account's MFA setup refused outside the allow-list; audio `note` file part
  400 before storing; replaced recordings removed unless still named; unsaved-upload expiry via retention.
- TESTED: 28 new tests in five `test_review_batch22_*` files; fault injection: with the source fixes stashed, 24 failed
  and the 4 control tests passed; with them, all pass, plus the existing Phase 15 and adherence suites (62 + 32 passed).
  ruff, format, mypy (1206 files) and lint-imports clean. TESTED: full suite 4118 passed, 1 skipped (16:15).
  Committed and pushed as backend `86b690e`. SEEN LIVE (14 Dec): `GET /api/app/config/` with a 4301-digit
  `X-App-Version` answers 200 (it answered 500 right after the push, before Railway switched builds); a normal
  version string answers 200.
- Owner items recorded in backend `docs/HANDOFF.md` (row "Review batch 22").

### 50. Homepage critique and fixes: truth, structure, calmer trust section, 13 Dec

- Critique (READ the code + SEEN on the local dev server): a placeholder phone number in the footer; "Care team chat,
  a direct line to the hospital" (the backend has no chat: messaging is one-way on purpose); four places describing
  risk as "Stable / Moderate / High / Critical by rules anyone can read" (the live engine is the XGBoost model plus the
  cited safety net, Low / Medium / High); "guaranteed escalation"; "every ward"; an example reading of 142 bpm
  labelled "within range" (a maternal heart rate that high is not normal); "24/7 continuous monitoring"; two sections
  both headed "One Engine Behind Every Reading"; two "Ready to upgrade your ward?" CTAs; a "Request Demo" email box
  that sent nothing; dead social and legal links; "call 911" in a Pakistan product.
- Fixed: every claim above rewritten to what the backend does (escalation times READ from
  `alerts/escalation.py`: High 5/15 min, Medium 60/180); EngineShowcase (circuit-board video) taken off the page; the
  twin marquee replaced by `StandardsStrip.tsx` (six sources, each linking to its learn page); the mid-page CTA,
  the demo card and the old footer replaced by `LandingFooter.tsx` (one closing CTA `#cta` with hospital, NGO and
  email actions + the team; footer with Platform/Learn/Get started; 1122 and 115; the not-reviewed and not-certified
  lines); hero gets "See how it works" and a sources line; headings to sentence case; `MotionConfig
reducedMotion="user"`; some 11-12px grey captions raised to 14px and a darker grey. Social icons and the
  Privacy/Terms/Legal/Site Map links removed (no accounts or real pages exist).
- TESTED: `tsc --noEmit` clean; eslint clean on components and (learn); `learnLinks.test.ts` + `stylesheets.test.ts`
  16 passed (the standards links are now checked too).
- SEEN (local dev server): page text has no placeholder phone, "chat", old tier names, "911", "guaranteed" or
  "ward"; no `href="#"` links left; page 10,179 -> 9,442 px. Layout measured in code: at 1280px footer columns
  369/230/230/230 and a 2-column standards grid, nothing past the edge; at 375px page width 375, one column, CTA
  buttons full width. The screenshot tool cropped the right edge of wide views, so desktop was checked by
  measurement, not by eye.
- SEEN LIVE: pushed as `fecf083` (commit hook: 213 files, 2540 tests passed); momcare.solutions served the new
  page on the 3rd poll: no placeholder phone, "Care team chat", "Critical", "911" or "guaranteed"; the sources strip,
  the closing CTA and 1122 present.
- NOT DONE: `EngineShowcase.tsx` and its skeleton are unused but left in the repo.

### 49. Homepage navbar: Platform and Resources dropdowns, 13 Dec

- What: the nav is now About, Platform (dropdown, the 7 topic pages), Resources (dropdown, /faq and /glossary), Team,
  Contact. "How it works" and the old FAQ scroll link were dropped from the bar (those sections are still on the page).
  The phone menu lists About, Team, Contact, then the Platform and Resources pages under headings, and scrolls inside
  itself. New `components/NavDropdown.tsx` and `components/navMenus.ts` (the one list of items).
- Also fixed: a mouse click on Register (and the new dropdowns) used to shut the menu that hovering had just opened.
  Now a mouse click keeps it open; touch and keyboard still toggle.
- TESTED: `learnLinks.test.ts` 8 passed (2 new: every dropdown item leads to a real page; Platform lists every topic);
  `tsc --noEmit` clean; eslint clean on the changed files.
- SEEN (local dev server, built-in browser): the desktop bar shows the new items; hovering Platform opens the 7 pages;
  clicking Resources opens its 2 pages and it stays open; clicking Register stays open; at 375px the hamburger menu
  shows the groups and scrolls to Register NGO. Console: one error from an injected script of an earlier page load
  (`getComputedStyle` in `<anonymous>`), not from the site.
- SEEN LIVE: pushed as `84ef6e9` (commit hook: 213 files, 2540 tests passed); momcare.solutions served the
  Platform and Resources buttons on the 3rd poll (about 1 minute), "How it works" no longer in the bar.

### 48. SEO: learn pages (topic ladder, FAQ, glossary), 13 Dec

- SEEN LIVE (after push of `0dda62e`, ~2 min after the push): all 34 sitemap addresses on https://momcare.solutions return 200;
  `/faq/nope` returns 404; the homepage H1 and `/glossary/preeclampsia` title and canonical served as built. Commit hook: 213 files,
  2538 tests passed. The "not committed, not pushed, not live" line below was true when written and is superseded by this one.
- Built, **not committed, not pushed, not live**: 7 topic pages (`/pregnancy-alert-escalation` ... `/remote-pregnancy-monitoring`, each
  linking to the next), `/faq` + 10 question pages, `/glossary` + 12 term pages, in `src/app/(learn)/`; sitemap lists them; homepage
  H1 carries "Remote maternal health monitoring" (screen-reader text, same words as the visible pill); homepage footer's dead "Security"
  links and "Clinic Locations" replaced by links to the new pages; homepage FAQ "postpartum isn't built yet" corrected (Phase 18 built it).
- TESTED: `npx tsc --noEmit` clean (after `next typegen`); eslint on the changed files clean; `learnLinks.test.ts` 6 passed (every internal
  link resolves, ladder order, route folders, sitemap lists all, titles, description length); fault injection: a renamed link target failed it.
- SEEN (local dev server, not live): every sitemap address except the two register forms (32: homepage + 31 learn pages) returns 200 with one H1, own canonical, description, og:image and
  JSON-LD; `/faq/nope` and `/glossary/not-a-term` return 404; homepage hero looks unchanged; a learn page checked at 375 px width.
- READ: every clinical number in the copy taken from the backend (escalation.py 5/15 and 60/180 min, safety_net.py ACOG 222 lines and
  WHO 2024 Hb lines, CLAUDE.md for the rest). Copy not reviewed by a clinician; owner to fact-check before it goes live.
- NOT DONE: the full frontend suite (the commit hook runs it); Search Console submission; www redirect is 307 (Vercel setting, owner's).
  Still dead on the homepage: four social icons and Privacy Policy / Terms / Legal / Site Map (`#`); "call 911" in the disclaimer.

### 47. Email contents out of the worker logs (backend), 13 Dec

- TESTED (backend `6cfb0be`, pushed): full suite 4090 passed, 1 skipped; 6 new tests; fault injection 5 of 6 failed without the fix (the
  sixth is the masking helper's own unit test). `email.send` prints "(redacted)" for its arguments; Resend log lines show `m***@domain`.
- SEEN (Railway worker logs, before the fix): every email since 08:58 13 Dec refused by Resend, 403 "The momcare.solutions domain is not
  verified"; the "Task received" lines held sign-up codes and links. SEEN 12:55 UTC: a send with the server's key to Resend's test inbox
  `delivered@resend.dev` was refused the same way; the key is send-only (cannot list domains). Fix is the owner's: verify the domain in
  the Resend team that made the key, or make a new key in the team where it is verified.
- NOT DONE: deploy of `6cfb0be` not confirmed live; old log lines with codes still in Railway.

### 46. Django admin sign-in under the production role (backend), 13 Dec

- TESTED (backend `5ccfc37`, pushed): full suite 4084 passed, 1 skipped; fault injection 2 of 2 (login form outside the bypass; session
  lookup outside the bypass). SEEN: the owner signed in to the live admin as the platform superuser after the deploy.

### 45. Family invitation daily cap (backend), 13 Dec (night)

- TESTED (backend `ded57e7`, pushed): full suite 4080 passed, 1 skipped.

### 44. Appointments and teleconsult review (backend), 13 Dec (night)

- TESTED (backend `97e446c`, full suite 4079 passed, 1 skipped, run once over batches 19 and 20). Fault injection 4/4:
  - the no-show care activity kept a woman who attended an appointment booked before the missed one (30 days);
  - `appointment_no_show` ignored the `appointments` switch (now 403 / null count);
  - a refused "completed" PATCH kept the notes sent with it;
  - a year-9999 slot was accepted (it made booking and her list 500); now at most two years ahead.
- READ (no test; needs concurrent requests): slot PATCH locks the clinicians' Staff rows first; booking and the reminder sweep
  lock only their own row; the video-link audit stores `client_ip` instead of the proxy address.
- Left for the owner: a deactivated clinician's or closed branch's future appointments stay booked (cancel or refuse?).

### 43. Background jobs and sweeps review (backend), 13 Dec (night)

- TESTED (backend `07d3983`, same full suite). Fault injection 5/5:
  - an AI summary finishing after she was deactivated replaced the frozen deactivation summary;
  - one alert's notification error rolled back every escalation of the run (escalation stopped for every hospital); the
    offline-band and emergency hand-off sweeps got the same per-row savepoint (READ: those two have no new test);
  - a demoted admin kept downloading the whole patient list export; the worker built exports for a requester who lost the role;
  - a printout queued before a transfer printed the receiving hospital's MRN in the sender's PDF.
- Two tests computed "one hour ahead" at collection time and failed on a 3 h 48 min suite run; they read the clock when run now.

### 42. Django admin review (backend), 12 Dec (night)

- TESTED (backend `9cb5b47`). Fault injection 5/5. A patient's branch/hospital/account, a pregnancy's status and discharge fields,
  a branch's hospital and deactivation fields, a band's assignment and owner and a closure request's decision are read-only in the
  admin; users, staff, roles, bands and band models are never deleted; an account in use keeps its email; a role code is read-only.
- Honest note: this batch was pushed before its full suite was read. That run had 2 failures (4068 passed): the two
  collection-time timestamp tests in entry 43, unrelated to the admin; both pass on re-run and are fixed in `07d3983`.

### 41. NGO band programme review (backend), 12 Dec (night)

- TESTED (backend `3f5408d`, full suite 4060 passed, 1 skipped). Fault injection: 4/4 new tests fail without their fix:
  - discharge left an NGO band lent to her on the ended pregnancy (she could never pair it again); freed now, loan kept;
  - marking a band returned left its last wearer's open notices (the next wearer never got a no-data notice); resolved now;
  - a borrowing hospital could PATCH an NGO band's record (its model decides `unverified_device`); 403 `ngo_band` now;
  - an NGO band serial differing only in case from a registered one was accepted.
- NOT DONE (no test; needs two requests at once): staff band assignment locks the device row; automatic allocation uses
  `skip_locked`. READ: a retired band can no longer be lent.
- Left for the owner: duplicate band applications on a double tap; concurrent `generate_ngo_tasks` runs; a hospital-application
  band returning to the sender's shelf on transfer.

### 40. Over-posting sweep of input serializers (backend), 12 Dec (night)

- TESTED (backend `215a87e`, full suite 4056 passed, 1 skipped). Fault injection: 3/3 new tests fail without their fix:
  - a nurse managing a branch she works in could `PATCH /api/staff/{her own id}/` with `role_code: provider` (she "managed"
    herself); her own record is now her profile unless she is the hospital admin;
  - a branch manager's `locations` edit removed a nurse from a branch another manager runs; those branches are kept now;
  - `POST /api/devices/` took `status: assigned`, leaving a band nobody could pair; status is read-only now.
- Left for the owner: a hospital's name/licence number stay editable after approval with no re-review; a hospital admin can
  still change (demote) their own role, even as the only admin.

### 39. Query-parameter sweep (backend), 12 Dec (night)

A read-only sweep of all 205 query-parameter reads (ordering, paging, UUID filters and large integers checked: READ, no 500).

- TESTED (backend `ce7cf01`, full suite 4053 passed, 1 skipped). Fault injection: 3/3 new checks fail without their fix:
  - `GET /api/ngo/community-members/?admin2=²` was a 500 ("²" passes `isdigit()`, `int()` raised);
  - `GET /api/ngo/home-visits/?from=2026-02-30` was a 500 (Django 6's `parse_date` raises on an impossible date); also year
    bounds and from after to now 400;
  - a supply ledger's `?from=abc` silently returned the whole ledger; now 400, and from after to too.
- Left for the owner: an unknown `?workflow=`/`?care_activity=` on the patient list returns the whole roster.

### 38. Mental-health screening, clinical monitoring and NGO admin review (backend), 12 Dec (night)

- TESTED (backend `a69dc88`, full suite 4051 passed, 1 skipped). Fault injection: 4/4 new checks fail without their fix:
  - a hospital_admin read `GET /api/patients/?care_activity=mental_health_follow_up` (women with a positive screen, by name)
    and the exact KPI count; now 403 `clinicians_only` and `null`;
  - her app's `GET /api/meta/screening-instruments/epds/` carried each option's score and the threshold (design C4: never a
    score, threshold or label for her); hospital staff only now. READ: the portal's screening screens are staff, unaffected;
  - the sender's frozen transfer copy kept a mental-health alert; left out now, like the screenings.
- READ: the dashboard-KPI shape test expected the count for a hospital_admin; it now expects `null`.

### 37. Emergencies, alert escalation and band ingestion review (backend), 12 Dec (night)

- TESTED (backend `e4c7e56`, full suite 4048 passed, 1 skipped). Fault injection: 4/4 new tests fail without their fix:
  - SOS and the field worker's home location refused a phone's raw GPS fix (7+ decimals) with a 400; rounded to 6 now;
  - a band window shifted by seconds became a second scored reading of the same minutes; refused now;
  - a clinician could resolve an alert as `pregnancy_ended`.
- NOT DONE (no test; needs two requests at once): `resolve_alert` now locks the pregnancy before the alert (the reverse
  deadlocked against a reading being scored); ambulance deactivation locks its row; an ambulance fix clashing with an unseen
  earlier case's fix is one rejected item, not a 500 for the batch.
- Left for the owner: acknowledge/resolve act on a level the clinician never saw; a worsened alert keeps its ladder clock and
  can skip the clinical-team tier.

### 36. Tenancy audit of every API route (backend), 12 Dec (night)

A read-only audit of all 558 routes: scope before lookup, every id carried in a body, permission classes, 404 never 403
across tenants, every `bypass_rls()` re-filtered. READ: no cross-tenant PHI path that production RLS would not refuse.

- TESTED (backend `fb5fdca`, full suite 4044 passed, 1 skipped). Fault injection: 2/2 new tests fail without their fix:
  - an enrolled patient read `GET /api/organization/me/` (licence number, counts, settings) and minted a link to the licence
    scan; both are now hospital-staff only (404 like no hospital);
  - a band's `recent_events` listed another hospital's rows (her name as the pairing's actor) wherever RLS is bypassed;
    now filtered to the caller's hospital, and its coverage counts too.
- NOT DONE: the coverage filter and the licence-image route have no test of their own (the org-me test fails first).

### 35. Review of patients, pregnancies, consents, contacts and registration (backend), 12 Dec (night)

- TESTED (backend `9fdb37c`, full suite 4042 passed, 1 skipped). Fault injection: 5/5 new tests fail without their fix:
  - a corrected LMP kept the EDD derived from the old one (a scan EDD stays);
  - `food_allergies` on a patient edit took any JSON (her care plan then failed on every reading); now the onboarding list;
  - onboarding stored blood group `ZZZ`;
  - a blank legacy phone emptied her primary emergency contact;
  - a deactivated staff member could be made a branch manager.
- NOT DONE (no test, needs two requests at once): the patient and pregnancy PATCH locks (a nurse's edit reactivated a
  deactivated patient, or reopened a discharged episode); the care-team picker skipping suspended accounts.
- Left for the owner: a pregnancy created already ended; `outcome_date` unchecked on an active pregnancy; a PATCH can clear
  the DOB; `edd_source` defaults to "lmp" for an explicit EDD; contact edit vs removal and the contact cap unlocked.

### 34. Review of notifications, AI, analytics, symptoms, guidance, home and data bounds (backend), 12 Dec (night)

- TESTED (backend `7442566`, full suite 4037 passed, 1 skipped). Fault injection: 2/2 new tests fail without their fix:
  - the console accepted an AI word limit of 0 (every summary cut to nothing) or 100000; now 20-1000;
  - a provider answer that was a list of parts (or null) reached `.strip()` and 500'd the template console.
- READ only, NOT TESTED under RLS: the AI summary's latest-note author is read through `related_or_none` (after a transfer
  the sender's author is invisible under production RLS; every inline summary in the receiving hospital failed, and her
  closing summary at deactivation was never written). The test role bypasses RLS, so the suite cannot show it.
- NOT DONE (no test, needs two requests at once): a monthly monitoring total recomputed under a lock on her row.
- Left for the owner (important, in HANDOFF): with no broker the AI summary and care plan run inside the reading's
  transaction before its alert is raised -- the summary says "no open alert" for the reading that raised one, and a slow
  provider can pass gunicorn's 60 s timeout and roll back the reading and its High alert.

### 33. Review of reports, nutrition, companions, birth/postnatal care, visits and tasks (backend), 12 Dec (night)

- TESTED (backend `509fa27`, full suite 4031 passed, 1 skipped). Fault injection: 5/5 new tests fail without their fix:
  - a visit dated year 1 on a pregnancy with no LMP/EDD gave a 500 (stored as a BC timestamp, the re-read failed);
    readings, visits and birth records now refuse a year before 1900;
  - a handover with year-1 shift times gave a 500; shifts and task due times are now 1900-2100;
  - a visit saved on a stale "active" copy after a discharge committed: now re-read under a lock and refused;
  - a self-harm screening in the same race: now refused (it was stored with no alert while she read "your care team
    will contact you");
  - a meal-entry edit on a stale copy brought back the entry she had just deleted.
- NOT DONE (no test, needs two requests at once): the birth-plan save's lock (it wrote a clinician's review away).
- Left for the owner: two population-insight retries can both call the AI; a redelivered export job builds two files.

### 32. Review of transfers, family access, bulk import, field sync and supplies (backend), 12 Dec (night)

- TESTED (backend `4f9272c`, full suite 4026 passed, 1 skipped). Fault injection: 4/4 new tests fail without their fix:
  - an expected month like `99999999999-01` (or non-ASCII digits) 500'd the whole field-sync batch; now one rejected item;
  - a supply-item edit on a stale copy wrote a retired item back to active;
  - a link code shown before she withdrew linked her app to the de-identified record; now spent, never linked;
  - a shift in year 9999 gave a 500 on the clash message; now 400.
- TESTED under the restricted role: the family-invitation cap lock first failed `test_phase19_under_rls` (her own User row
  is outside every tenant before enrolment); fixed with the bypass, family tests 26 passed.
- NOT DONE (no test, needs two requests at once): every community-member writer checking her consent under a lock on her
  row (taken first by a withdrawal); the family-invitation cap lock; the supply retirement lock.
- Left for the owner: bulk-import staff invitations are emailed inside the request; a receiving care manager may place a
  transferred woman in any branch; a field-sync batch re-sent mid-flight answers 409.

### 31. Review of sign-in, sessions and documents (backend), 12 Dec (night)

- TESTED (backend `8354391`, full suite 4022 passed, 1 skipped). Fault injection: 6/6 new tests fail without their fix:
  - `X-Forwarded-For: junk` lost the audit row of a PHI read; every stored address now goes through `common/net.client_ip`;
  - the same header gave a 500 on a document download;
  - login under a 2/day anonymous allowance answered 429 (a hospital behind one address was capped at 100 sign-ins a day);
  - refresh after a Staff row was deactivated (without ending sessions) kept minting tokens; now 403;
  - a suspended, unverified patient verifying her email got tokens; now 400, no code resent;
  - a 200-inch PDF page rendered at full scale; now capped at an accepted photo's pixel count.
- NOT DONE (no test, needs requests at once): parallel wrong passwords for one address now all count (advisory lock); a
  reset link used twice at once; `cleanup_media` racing a Save at the expiry moment.
- SEEN live: `/health/` 200; resend-verification answers its usual neutral 200. NOT DONE: the fixes themselves live.

### 30. Review of the hospital/NGO admin areas, governance, closures, referrals and outreach (backend), 12 Dec (night)

- TESTED (backend `970e338`, full suite 4016 passed, 1 skipped). Fault injection: 5/5 new tests fail without their fix:
  - the console activity log read `until=<a day>` as that day's midnight (the whole day left out) -- the reviewer's
    claim of a 500 on `until=9999-12-31` was wrong, checking it found this instead;
  - a date outside 1900-2100 there is ignored;
  - the console could complete or reject a closure a hospital had just taken over (enrolled her);
  - a hospital's `did_not_attend` opened an NGO task after she withdrew consent;
  - a monitoring contact dated year 1 overflowed the analytics.
- NOT DONE (no test, needs two requests at once): the org-me, location, camp, programme and beneficiary PATCH locks; the
  status/feature caches cleared again after commit.
- Left for the owner: an NGO admin can reactivate a member the platform suspended; two NGO admins can deactivate each
  other; the hospital audit trail follows a transferred patient's account.

### 29. Review of labs, billing, support, content and the console dashboards (backend), 12 Dec (night)

A read-only reviewer for support, content, billing, bulk import, the console's IP rules, compliance and retention,
notifications, data bounds, mental health, adherence and labs. I traced each finding before fixing it.

- TESTED (backend `bedbdc2`, full suite 4012 passed, 1 skipped). Fault injection: 6/6 new tests fail without their fix:
  - lab Verify with a value like `1e30` gave a 500;
  - a lab review edit on a stale copy wrote its draft fields over a review a colleague had just verified;
  - console dashboards with `to=0001-01-10` gave a 500;
  - a voided draft invoice (never issued) was listed to the hospital and its PDF read "Invoice None";
  - a second redaction of one support message gave a 500 instead of 409 `already_redacted`;
  - a content recording refused after it was stored stayed forever (it never expires).
- NOT DONE (no test, needs two requests at once): the announcement edit's lock; clearing the admin IP allow-list cache
  again after commit.
- READ, checked fine by the reviewer: bulk import, data bounds, mental health, adherence, notifications.
- SEEN live (after the deploy): `/health/` 200; the console and invoice routes still answer 401 without a token. NOT
  DONE: the fixes themselves live (they need a signed-in account).

### 28. Review of onboarding, request bodies, band loans, alerts, MFA and the patient-side endpoints (backend), 12 Dec (night)

Two backend batches committed together. Read-only reviewers covered nutrition, privacy, reports, companion, transfers,
visits, delivery, tasks, reminders and MFA, then onboarding and sign-up, alerts, AI care plans and the NGO operations.
I traced each finding before fixing it.

- TESTED (backend `bfaa24c`; the full suite ran on the tree just before the fix below and the commit: 4002 passed, 2
  failed, 1 skipped). Each new or extended test failed without its fix (fault injection: 7/7 for the first batch, 11/11
  for the second). The 2 failures, written down as they happened:
  - the API-check seed command broke: my survey lock returned a fresh copy, and the seed kept using its stale "draft"
    one. Fixed (the lock refreshes the caller's own object); TESTED: the seed test and all 24 survey tests pass;
  - a calibration test builds "one hour from now" when the tests are collected; this run took 8 h 21 min, so by then
    the time was in the past. TESTED: passes when run on its own. A slow-run artefact, not a code fault.
    What was fixed:
  - a NUL in a form or multipart body (form login `email=a%00b`) gave a 500; now 400, like JSON bodies;
  - a deeply nested `service_areas` value on the public NGO application raised RecursionError (500);
  - sign-up with a number as the email plus a phone, an admin-area `parent` of superscript digits, an `X-App-Version` of
    superscript digits, an EDD of 0001-01-01, and a monitoring `year` of 0 gave 500s;
  - dates of 0001-01-01 on the nutrition and water day pages gave 500s;
  - an MFA code of non-ASCII digits and an MFA disable with a non-text password gave 500s; one MFA login token could be
    spent twice in parallel (two sessions);
  - a birth record could be saved on an episode a discharge had just ended;
  - the reminder-to-task route ignored the task inbox's branch reach; a visit could show an author from another hospital;
  - a join-request decline note of `null` gave a misleading 409;
  - an NGO band lent to a hospital kept showing the woman's name to the NGO after she withdrew her consent;
  - a care-plan section whose AI answer had an odd shape escaped its fallback (500);
  - an odd answer from a routing server (a JSON array, an infinite duration) gave a 500 on the ambulance track.
- READ: a reviewer said a shift dated in year 1 would give a 500. TESTED without my bound: DRF already refuses it with a
  400, so I reverted the bound and kept the test.
- NOT DONE (no test, these need two requests at once): the row locks on join requests, the email code's attempt count,
  the last emergency contact, alert raising on the pregnancy row, survey edit/open/close, the NGO task PATCH, the meal
  photo's re-analyse and her data export.
- For the backend owner (found, not changed): a clinician may close any alert as "recovered" or "pregnancy_ended" (the
  portal's alerts page has buttons for both, so restricting it would break them); registration and NGO applications say
  whether an address is taken; `organization/me` PATCH can change the licence number or blank the country after approval;
  monitoring sessions, notes and statuses are physically deleted; the allergies PATCH runs the AI replan inside the request
  (a slow model can hit the 60 s worker timeout).
- SEEN live (after the deploy): `/health/` 200; a form-encoded login with `email=a%00b%40x.test` answered 400 "Form
  parse error - the text holds a NUL character."; `/api/meta/admin-areas/?country=PK&level=2&parent=%C2%B2` answered 400.

### 27. Review of staff accounts, band data, appointments, media, care plans and the console (backend), 12 Dec (night)

Read-only reviewers for staff management, the band ingestion path, appointments, documents, care plans and the platform
console. I traced each finding before fixing it.

- TESTED (backend `f96696a`, full suite 3973 passed, 1 skipped). Fault injection: 18 of 19 fixes fail their test without
  the fix; the 19th (sign-in refusing a deactivated staff record) is guarded twice, and the test fails with both removed:
  - deactivating a staff member left their sessions open, and sign-in still let them in;
  - a branch manager could change a hospital admin; an admin could change an activated account's email (then reset it);
  - an invitation that was already accepted could be hard-deleted;
  - a band window with a huge integer or a year outside 2000-2100 gave a 500; unpairing left the band's notices open;
  - a band that went silent a second time was never reported (an `.exclude()` across two rows; a real, older bug);
  - appointment windows of year 1 or 9999 gave 500s; a slot edit skipped the 12-hour cap; a transferred patient's
    appointments dropped out of the staff list;
  - a document could be uploaded with a category meant for the system (report exports, printouts);
  - deactivating a care plan left its medicine schedule running; anyone could edit another clinician's care-plan note;
  - AI summary templates changed without an audit row; an unparseable client address was written to the audit log.
- SEEN live (after the deploy): `/health/` 200; `GET /api/auth/me/` with no token answered 401.

### 26. Review of the clinical, emergency, NGO-portal and admin endpoints (backend), 12 Dec (night)

Read-only reviewers for clinical alerts and records, emergencies, the NGO portal and the hospital admin areas. I traced
each finding before fixing it.

- TESTED (backend `eefe8fc`, full suite 3951 passed, 1 skipped). The 34 new or extended tests each failed without the
  fix:
  - every JSON body must be an object with no NUL or lone surrogate, and a NUL in a query value is a 400 (500 before);
  - re-scoring a reading a clinician already resolved raised a fresh alert (it could email her family);
  - two acknowledgements of one alert were both recorded; resolving a copy whose level changed closed it;
  - a nurse could deactivate a patient through the PATCH; `secondary_provider` could name another hospital's doctor;
  - a reading or first-visit labs dated before the pregnancy were stored;
  - review levels, lab units, reference values, deactivate reasons and newborn danger signs that were not text gave 500s;
  - a birth dated before a recorded antenatal visit was stored; an ended episode could be relabelled by PATCH;
  - the handover prefill listed tasks the caller may not open;
  - a new SOS after the handover reopened the old case; a corrected destination left the case with the first hospital;
    the unaccepted-case sweep could escalate a case already accepted;
  - a camp PATCH dropped its services, skipped the 14-day limit and ignored a district alone;
  - report, NGO report and rota dates of 9999-12-31 gave 500s; NGO accounts had a UTC time zone;
  - a branch care manager saw and could cancel other branches' outgoing transfers;
  - the support PHI screen missed a spaced CNIC and stored identifiers written with spaces or dashes;
  - an oversized bulk-import header ran quadratic; an invoice total past the column gave a 500.
- SEEN live (after the deploy): `/health/` 200; `POST /api/auth/login/` with body `[]` answered 400 "send a JSON
  object"; a NUL in the login JSON answered 400; `GET /api/patients/?search=%00` answered 400.
- NOT DONE: the emergency decline's new row lock has no test (needs two concurrent requests). Not fixed yet: secondary
  `<5` suppression in additive NGO report groups; the bands list paginating in Python, the emergency list's per-row
  queries and ETA calls; the ANC export not wrapped in the hospital's time zone on the worker.

### 25. Review of the family, sign-in and NGO field-app endpoints (backend), 11 Dec (night)

Two read-only reviewers, one for the family app and mobile sign-in, one for the NGO field app's sync. I traced each
finding before fixing it.

- TESTED (backend `3cf4791`, full suite 3909 passed, 1 skipped). The 9 new tests each failed without the fix:
  - login, verify-email and resend: a JSON array body or a number as password gave a 500; now 400;
  - an invitation's unused passwordless family account blocked that address from patient sign-up for good; sign-up now
    takes it over (grants are PROTECT, so never deleted), and she accepts the invitation signed in;
  - cancelling an invitation nobody accepted signed the address's family account out everywhere;
  - invitation and resend mail had no throttle (mail-bombing a stranger); now `auth_sensitive`;
  - an impossible date in the NGO camp list and the console activity filter gave a 500.
- TESTED (backend `a0f64f9`, full suite 3917 passed, 1 skipped). The 8 new tests each failed without the fix:
  - a malformed sync item (impossible date, lone surrogate, 400-digit number, very deep JSON) gave a 500 for the whole
    batch, so the phone resent it forever;
  - de-identification left her name in task titles (the changes feed sent it back to the phone), the cancelled
    referral's note and checklist text answers; community 0004 widens the visit guard for that one update;
  - an offline grant older than her withdrawal overrode the withdrawal;
  - member and consent replays were validated before being answered `duplicate`;
  - check-in GPS with 7 decimals was refused;
  - a distribution could name another worker's visit;
  - `server_time` could skip rows still committing (now 2 minutes back).
- SEEN live: `POST /api/auth/login/` with body `[]` answered 400 (500 before), `/health/` 200; still 200 four minutes after
  the second push.
- INFERRED: the NGO fixes and migration `community 0004` are live (the release step migrates before the deploy goes live).
  Not seen directly: they need a signed-in field worker.
- NOT FIXED, reported to the owner: refresh-token replay after a lost response revokes the session (documented RFC 9700
  behaviour); a retry of verify-email or of accepting a family invitation after a lost answer says "invalid"; her family
  list is hidden while the hospital's `family_access` switch is off; the field `changes` feed is unbounded; times without a
  zone are read as UTC in some field serializers; NGO dates use UTC because NGO accounts have no time zone.

### 24. Review of her app's endpoints (backend), 11 Dec (night)

A review of every `/api/my-*` endpoint her app calls. Four finders each had a skeptic try to disprove their findings: 27
reported, 22 confirmed, 5 refuted. The changes for her app are listed in
`backend/docs/api/mobile-app-backend-answers-2026-12-11.md` (last section).

- TESTED (backend `939b49a`, full suite 3900 passed, 1 skipped): all 22 fixed. Each new test failed with its fix taken out
  (fault injection, run in groups).
  - One meal-photo test first passed without its fix, for the wrong reason: without consent the photo is gone after the first
    confirm. It was rewritten with consent and then failed without the fix.
  - Most serious: re-registering an unverified address after a sign-in attempt answered 500 for 90 days. The old account's
    `AuthEvent` rows hit the append-only trigger.
  - Also fixed: an enrolled woman's join request is refused (`already_enrolled`); a pre-enrolment closure request moves to her
    hospital; `client_id` replay on symptom reports and food entries; photo confirm row lock; tips and ANC gestational age stop
    at the birth; `my-visits?kind=pnc`; her local day for the screening date, care-plan month and companion week rules;
    deactivated doctors' and closed branches' slots; reschedule needs her open pregnancy; 400 not 500 on impossible dates and
    NaN coordinates; an NGO link code refused as `already_linked` is now spent.
- TESTED (backend `6fe8c6c`): a second review of the change (three reviewers, then skeptics) found 2 issues; the security lens
  found nothing. Her screening list ran 2-3 queries per row (now selected once; a fixed query-count test failed without it). A
  doc line named a 24-week rule for contractions that does not exist; it is their 37-week flag.
- SEEN live (after `939b49a`): `POST https://api.momcare.solutions/api/auth/patient/verify-email/` with `{"email": 5}` answered
  400 (500 before), `/health/` 200. The release step applies migrations before the deploy goes live, so the two new
  `client_id` columns (INFERRED from that) are on production.
- NOT DONE live: the other fixes need her signed-in app account.

### 23. Mobile app asks and her water log (backend), 11 Dec

The Flutter developer's eight backend points and six missing features. Answers for her:
`backend/docs/api/mobile-app-backend-answers-2026-12-11.md`.

- TESTED (backend `3c1d5fe`, full suite 3850 passed): CORS allows `X-Client-Type`, `X-App-Version` and `Content-Encoding`. An
  unverified login's 403 carries `code: email_unverified`. Signup answers `email_status`. The app config shows a consent version
  published in the console. She can `DELETE /api/my-notifications/{id}/` (her own notice only; the alert stays). Her slots carry
  `staff_id` and filter by `?staff=`. Each new test failed without its change (fault injection). Three independent reviewers
  found no defect.
- SEEN live (after `3c1d5fe`): a preflight on `https://api.momcare.solutions/api/auth/login/` from `https://momcare.solutions`
  answered `access-control-allow-headers: ... x-client-type, x-app-version, content-encoding`.
- READ: production already sends the email code through Resend. She saw codes only in her local server log (console email
  backend). Login does not resend the code; the app calls `resend-verification`.
- TESTED (backend `2979fa8`, water log): `/api/my-nutrition/water/` (+ `{id}/`, `days/`), with her drinks beside a cited
  reference. The reference is IOM 2005 drinks: 2300 ml in pregnancy. After the birth it is 3100 ml "if breastfeeding" only
  once a postnatal visit recorded breastfeeding after a live birth, else the women's 2200 ml; it is hidden with recorded kidney
  disease. Never scored, never an alert. The staff food log shows daily water.
  - Full suite 3865 passed before the last review fixes; then 752 related tests and 133 nutrition tests passed.
  - 12 protections broke their test when removed (day rule, day guard, replay, her scoping, removed rows hidden, transfer,
    export, staff total, kidney rule, postnatal switch, live-birth check, feeding check).
  - `scripts/verify_rls.py`: the new table showed 0 rows with no hospital set, and only its own 1 row to hospital A.
- TESTED, review: the first review found the screen would have shown a "breastfeeding" line after a stillbirth; the recheck
  found the same after a baby's death once the birth record locks (72 h). Both fixed: the breastfeeding line is now opt-in
  (a clinician's feeding note), and tests cover stillbirths, early neonatal death, twins and the latest feeding answer.
- READ (sources, opened by two research agents): WHO, _Domestic water quantity, service level and health_ (2020), Table 3
  (IOM values: women 2.2/2.7, pregnancy 2.3/3.0, lactation 3.1/3.8 L/day, drinks/total). Also the National Academies' DRI
  summary table (total water). NOT DONE: an obstetrician's or dietitian's review of the reference.
- SEEN live (after `2979fa8`): `GET https://api.momcare.solutions/api/my-nutrition/water/` answered 401 (route live, sign-in
  needed), `/health/` 200. NOT DONE live: logging a real drink (needs her signed-in app account).
- NOT DONE (owner decisions): Urdu text from the server, the NGO and meal-photo consent wording, a hosted Jitsi, patient
  notification muting, what her "clinic care requests" screen is for.
- TESTED, a failure kept on record: the first commit of this entry failed its hook. 3 tests timed out (SlotsPanel "edits a
  slot", PlatformShell "no scrollbar", deactivation requests "approves with an optional note"), each over 20 s. There were 15
  "worker failed to start" errors, and only 197 of 212 files ran in 25 minutes: a starved machine, not a wrong answer. The
  rerun on an idle machine passed 212 files and 2532 tests (`d7d6bc7`).

### 22. Dates, silent buttons and failed loads, 11 Dec (night, continued)

- TESTED (`fac8668`): her consent date on the new-patient form came from the UTC calendar, so between midnight and 5 AM in
  Pakistan it was stored as yesterday. The NGO registration date limit, staff practising-since check and report file name had
  the same slip. All now use `todayInput()`. The consent test failed without the fix at 02:00 PKT.
- TESTED (backend `cb0bc9a`): a lab report collected today, read before 5 AM PKT, was flagged "in the future". Now one day of
  slack, as the server's other date rules. Worker and OCR worker redeployed.
- TESTED (backend `c6bb3e5`): every production boot warned "uploads WILL BE LOST", while every file field stores in Postgres.
  It now warns only when documents really go to disk.
- TESTED (`33c72fa`): reactivating a staff member or branch, re-scoring risk and activating an AI template showed nothing when
  refused. Each now shows the server's reason.
- TESTED (`5697c70`, 212 test files passed): failed loads read as empty records or zero counts. Fixed on: Readings card, medicines card, Alerts page
  ("Everything raised has been answered"), alerts and care-team reports, Quick Lookup tiles and searches, alert history.
- READ: console billing/usage dates stay UTC on purpose. Branch-level "today" for her doses follows the branch time zone, which
  for MomcareHospital is still UTC. NOT DONE: changing it (a live hospital setting, the owner's decision).

### 21. Text caps live, secondary provider, console sweep, 11 Dec (night)

- SEEN live (`30751bd`): band model search and model name boxes stop at 100. All 188 single-line boxes carry their server field's
  limit (5 read-only boxes left); 209 test files passed on the commit.
- TESTED: no patient could be linked to a secondary provider. `SecondaryProviderEditor` was taken off Overview in `4543b5c`
  ("clutter") and rendered nowhere since, so every provider's patient count stayed 0. Now its own component under the Care team
  card on the Pregnancy tab (shown with or without an open pregnancy); 2 new tests.
- SEEN live, console: all 22 pages' API requests answered 2xx (overview, organizations, users, closures, deactivations, support,
  activity, security, events, IP rules, compliance, retention, features, billing, plans, usage, AI usage, announcements, content,
  system, account, band models).
- SEEN live, System page: "OCR worker: Not configured" -- READ: its heartbeat is opt-in (`MOMCARE_OCR_HEARTBEAT`), off in
  production; the ocr-worker itself runs (read Mariam's report). "9 emails failed in the last 24 h": the row keeps only a generic
  reason; the worker and web logs in reach hold no error line (older than the log window). NOT DONE: reading the failed rows on
  production (a read-only query through `railway ssh` was refused by the permission check; needs the owner's OK).

### 20. Input validation audit, all three portals, 10-11 Dec

Findings and the full list: `docs/validation-audit-2026-12-11.md`.

- TESTED (backend `ad96637`, pushed, web + worker SUCCESS 00:32, `/health/` 200): dates that took any value (consent, practising
  since, established; a band due back in the past) and free text with no cap. Full suite 3837 passed; the new tests fail without
  the rules (fault injection). NOT DONE live for these server rules: each needs a save that, were the rule missing, would store data.
- TESTED (frontend `8a88148`, `f770148`, pushed; 209 test files passed on each commit hook): past-event date limits, camp vitals,
  NGO reset password rule, text caps (every multi-line box but the console content editor).
- SEEN live, NGO portal (Demo NGO admin, 11 Dec ~00:50 PKT): camp screening boxes carry the platform limits (systolic 50-300 ...
  glucose 20-800) and "Measured at" max = now; 120/130 refused "The diastolic pressure must be lower than the systolic", no request
  sent. Band "Lend to a hospital": due back min = today, note maxLength 500; cancelled. Supplies: 999 tablets out with 10 on hand
  refused "Only 10 tablet(s) ... record the receipt first", ledger unchanged. NOT DONE: member DOB (no member on live), NGO reset page
  (needs a real emailed link).
- SEEN live, console: band model notes 2000, empty Add model refused "Enter the manufacturer (2 to 200 characters, with letters)",
  no request; firmware evidence note 2000; application Reject reason 2000 with the button disabled while empty (not pressed);
  AI template content 20000. Nothing saved anywhere.
- READ: 185 single-line text boxes (109 hospital/shared, 51 NGO, 25 console) have no browser maxLength (e.g. supply batch number,
  band model name). The server caps all of them; the user hears after Save. Open.

### 19. OCR count units, a flaky test, lint clean-up, 10 Dec (night)

- TESTED (backend `dbb8bc6`, pushed, web + ocr-worker redeployed, both SUCCESS, `/health/` ok): a platelet/WBC unit whose exponent
  OCR misread ("X1OA9/L") or printed without its x ("10^9/L") is now read as printed; before, both fell back to "unit not read;
  assumed", flagged, and the "10^9/L" one was cut off as if it were the range. 208 media + labs tests, ruff, mypy, import contracts.
- TESTED (local, the real EasyOCR engine on a rendered report): EasyOCR read "X10^9/L" as "X10A9/L" again; parsed as WBC 7.4
  original unit "X10A9/L", range 4-11; "10^9/L" platelets 245, range 150-400. NOT DONE live: the portal session ended (below).
- SEEN: the portal signed out at 30 min with no real input (`/login?idle=1`); my scripted page work does not count as activity.
  READ `useIdleTimeout`: activity is shared across tabs through localStorage, so this is the intended rule, not a bug. A new tab
  then got 400 on refresh because the session had ended. Sign-in needs the owner's password: live checks stop until then.
- TESTED: `HospitalWizard.test.tsx` "advances after a valid step" failed the full-suite commit hook three times (15 s wait for
  step 1's fields) while passing alone in 161 ms. My first reading ("the wizard is fine, the jsdom fade starves under load") was
  **wrong**, and skipping animations in the test did not help (third failure). The failure's DOM showed the counter "Step 1 of 4"
  and the bar at 25% but **Step 2's form on screen and no Back button**: `AnimatePresence mode="wait"` kept the old step until an exit
  fade that never finished. Not reproduced live (Back at 11-400 ms worked), but a slow device could hit it. Fixed in the product
  (`RegistrationShell`: the new step replaces the old at once and fades in, no exit wait), test workaround removed; `d69e8fc`, full
  suite 2509 passed. SEEN live after deploy: Back at 0-400 ms always step 1 with "Sara" kept, one step's content at a time; Continue
  shows the step 2 form 3 ms later and its fade reaches opacity 1 (with the tab in front; a background tab pauses it).
- TESTED: lint 26 -> 6 warnings. `x ?? []` feeding a useMemo now memoised (13 places); unused names removed; a test helper's
  ignored `detail` argument dropped (`LabReviewScreen.test.tsx`: the report always came from the stubbed API). Kept on purpose:
  `SecondaryProviderEditor` (commit `4543b5c` took it off Overview "in case they get a more deliberate home"), two unused `onBack`
  props, React Hook Form `watch()` notices. 169 tests over every touched area pass.
- TESTED (backend `01856ea`, pushed, web + worker redeployed SUCCESS): a verified lab report always refreshes the AI summary
  (`ai.services._from_verified_report`); band, manual and visit readings keep the Phase 2 debounce. New test fails with the check
  switched off (fault injection). 986 tests over AI, Phase 2 jobs/query counts, labs, vitals, care plans pass. NOT DONE live (signed out).
- TESTED (`d69e8fc`): verified lab values show as printed (`labNumber`: 245.00 -> 245, 10.60 -> 10.6; "<5" unchanged), on the review
  page, the patient's lab panel and the trend list. NOT SEEN live (signed out).
- READ: HANDOFF "live portal changes": `live_alerts` 409 is handled by the discharge button (the portal never PATCHes a pregnancy's
  status); appointment `mode`/`join_window` are used.
- TESTED (`91389e7`): report tab-row controls on a narrow screen. Measured in a static page using portal.css: before, at 375px the
  Alert response pair was 442px wide in a 343px row (ran off the edge) and the group-by picker stretched full width; after, the controls
  drop below the tabs, right-aligned, the picker keeps its width, and the pair stacks only when one line is too narrow (no overflow at
  375/600/760/1100px). NOT SEEN on the live page (signed out).
- TESTED (`790e6ce`): Risk card says "1 needs attention now" (was "1 need"); new test.
- SEEN live (signed in, 10 Dec night): verified lab report shows 245 / 92 / 10.6 (no trailing zeros); Alert response tab at 375px:
  controls under the tabs, right-aligned, no sideways scroll.
- SEEN live: AI summary refresh after a verified report (`01856ea`). Uploaded a test report for Fatima Ahmed (Hb 11.2, random glucose
  104, platelets 260; drawn in the page, OCR read all three and matched her name), verified 9:58 PM; the worker log shows
  `ai.generate_summary` queued for her at the verify and the summary was rewritten 9:59 PM (it had been 5:55 PM, before the fix).
- FOUND live + fixed (`9decb2f`, backend): the new summary and the Vitals snapshot still called the OLDER report (glucose 92, Hb 10.6)
  her latest. Both reports collected 10 Dec are stamped 09:00, and "latest" broke the tie arbitrarily (lists on the random UUID).
  One rule now, `core/common/ordering.NEWEST_FIRST` (recorded_at, then created_at), in every latest-reading lookup; test fails without
  it. 741 tests over vitals, AI, labs, nutrition, reminders, reports, query counts pass. SEEN live after deploy: snapshot shows
  glucose 104, Hb 11.2. NOT YET SEEN: the summary text, which is only rewritten by the 4-hourly refresh sweep (no regenerate endpoint
  by design); the 9:59 PM summary was written under the old rule.
- SEEN live (sweep, signed in): 14 portal pages + every patient-record section: no failed API call except the birth record's
  designed 404 ("none yet"); no undefined/NaN/Invalid Date/[object Object] text.
- FOUND live + fixed: the hospital is in Pakistan but its time zone was UTC (the default; the field was free text nobody filled),
  so report readings showed 2 PM instead of 09:00 and every clinic-time rule ran 5 h early. Backend `3ff7d38`: a new hospital gets
  its country's zone when the country has one (IANA zone.tab via tzdata; US etc. stay UTC); test fails without it. Frontend
  `1755034` + `127fb14`: hospital and branch zones are a dropdown (419 zones) with "Time there now" under it. SEEN live: both forms
  show the dropdown (opened and cancelled, nothing saved). Existing hospitals NOT changed (this one is still UTC: its admin's call).
- FOUND + fixed: adding a branch with the time zone box left empty failed (server: "may not be blank"; portal: only "Could not add
  this location."). Backend `b941a3e`: blank = not given, the branch takes the hospital's zone; frontend `127fb14`: the form starts
  at the hospital's zone and a refusal names its field. Tests fail without each half. NOT DONE live: creating a branch (would add
  a real record).
- NOT FIXED (needs a clinical decision): the display category applies ADA _fasting_ cut-offs to every glucose, so a random 104 reads
  "Prediabetes" (`momcare_model/clinical_categories.glucose_category` ignores `glucose_context`).
- TESTED: backend full suite on `main` 10 Dec: 3795 passed, 1 skipped (37 min). ruff, lint-imports, mypy clean; tsc clean; eslint 6
  known warnings. A frontend commit run beside it failed with 13 vitest workers that never started (no test failed); re-run alone passed.
- READ (Railway logs, all four services): no errors. Workers warn that Celery runs as root; changing the container user was left
  alone (it could break file access on production unattended).

### 18. Reports tab row, Risk card, booking patient list; OCR checks re-run, 10 Dec (evening)

- TESTED (commit hook): `c412deb` passed the full portal suite, 203 files / 2506 tests. The first try failed 3 tests (two reports-page
  tests still looked for the Branch field outside the new period button; `mc-peak` had no CSS rule); fixed, then passed. Pushed to `main`.
- SEEN (live, 1600x900, momcare.solutions after Vercel served the new build): Clinical Overview has Export CSV at the right end of the tab
  row; Executive report shows the period as one button "Last 6 months · All my branches" that opens the From/To/Branch/Apply panel and
  closes on Escape; Alert response has the period button and "By who acknowledged" on the tab row. Risk card: "Right now" donut (6: High 3,
  Medium 2, Low 1, Not assessed 0) with "5 need attention now", "In this period" tiles (21 assessments, 15 level changes, 2 safety net,
  3 flagged) and the peak bar "Peaked High 5, Peaked Medium 0, Stayed Low 2".
- SEEN (live): Book an appointment lists the active patients before anything is typed ("Active patients at every branch."). **Bug found:**
  the page behind the dialog ("No appointments") showed through the scrolling list. Proven by giving the list a white background in the
  page (text gone). Fixed (`.mc-pick-list`: own background + border), `a14c973` (2506 tests), pushed. SEEN live after Vercel
  served it: the list is opaque with its border, nothing shows through; typing "Fatima" narrows it to Fatima Ahmed.
- TESTED (live OCR, Fatima Ahmed, staff upload): blurry photo refused at once ("This photo is blurry..."); dark photo refused ("too dark");
  a clear report printed for "Ayesha Siddiqui" read by the OCR worker and closed Rejected, "Sent back automatically", nothing stored;
  a clear report for "Mrs. Fatima Ahmed" read as Hemoglobin 10.6 g/dL (11.5-15.5), **Fasting glucose** 92 mg/dL (70-100, timing from
  "(Fasting)"), Platelets 245 (150-400), every row flagged "Check this one" (OCR confidence), left Waiting for review (review `50de1826`).
- TESTED (live): review `50de1826` verified by Zaka Satti 6:14 PM -> Verified (Platelets 245, Fasting glucose 92, Hemoglobin 10.6
  "Outside the printed range"). Readings tab: new row 12/10/2026 2:00 PM, glucose 92 mg/dL, Hb 10.6 g/dL, source "Verified lab report"
  (platelets are a lab result only, not a reading field). Risk tab: new assessment 6:14:17 PM, High; model High, safety net High
  (Hb 10.6 below normal = Medium; fasting glucose 92 = Medium, the WHO/IADPSG 92-125 mg/dL gestational-diabetes band cited in
  `safety_net.py`; two Mediums = High by the net's rule, line 673); "Some measurements were missing" (BP, HR, RR, temp, SpO2 filled in
  by the model). Level unchanged (High before), so it did not enter the review queue. The AI summary (5:55 PM) still quotes glucose
  118: INFERRED the Phase 2 debounce (only a level change or a summary > 24 h old reruns it), not checked.
- TESTED (live): the older test upload `70bf6800` (5:14 PM) rejected by Zaka Satti 6:20 PM, reason "Test upload by hospital staff, not a
  real report. Nothing from it was saved to your record." Page shows Rejected + the reason; nothing stored from it.
- SEEN: the review page kept "Waiting to be read" after the worker had finished, until reloaded. The pane was hidden
  (`visibilityState: hidden`), where the 3 s polling pauses; INFERRED not a portal bug, not checked with the pane visible.

### 17. Lab report checks: unclear photo refused, someone else's report sent back, 10 Dec (afternoon)

Backend `15e1caf` (branch `feat/ocr-report-checks`, fast-forwarded to `main`; design `backend/docs/design/2026-12-10-lab-report-checks.md`),
portal `abf1392`. Test patient: **Fatima Ahmed** of "MomcareHospital" (you chose her; signed in as that hospital's admin "ZS").

- `TESTED` Backend full suite 3766 passed, 1 skipped (17 min 49 s); 33 new tests in `labs/tests/test_report_checks.py`. Portal commit
  hook: 203 files, 2502 tests passed. An earlier portal commit attempt stopped mid-test (exit 4) when the session restarted; the rerun passed.
- `SEEN` Railway: web, worker, beat and ocr-worker all on `15e1caf` (worker and beat had been on `63ca412` since 4 Dec; ocr-worker on
  `6da3e69`; the three were rebuilt with `railway redeploy --from-source`). `/health/` ok for database, redis, worker, escalation.
- `SEEN` Recorded her "Store her documents" consent from Coordination > Consents & contacts (note says it is a test record). Before
  that, the upload was refused with "Record her document-storage consent first".
- `SEEN` Blurry photo (a generated report page blurred 7 px): refused at once, "This photo is blurry. Hold the phone still, tap the screen
  to focus on the report and take it again." Nothing stored.
- `SEEN` Dark photo: refused, "This photo is too dark to read. Take it again in good light."
- `SEEN` Clear photo printed "Patient Name: Sana Riaz": accepted, read by ocr-worker about a minute later (first job after its restart),
  review `63bfb9c3…` shows Rejected, "Sent back automatically", "The name on this report (Sana Riaz) does not match Fatima Ahmed. Upload a
  report that belongs to Fatima Ahmed.", "Nothing from this report was stored.", and an "Upload a new report" button.
- `SEEN` That button opened the upload dialog; a clear photo printed "Mrs. Fatima Ahmed" went to review `b34632b6…`: Waiting for review,
  "name on report: Mrs. Fatima Ahmed", no name warning, form filled with date 2026-12-08, Hb 10.6 g/dL, glucose 118 mg/dL, platelets 245.
  Hb and platelets flagged "the reading was not certain" (OCR read "gldL", "X10^9/L").
- `SEEN` Parser points on this page, not changed: "Blood Glucose (Random)" came in as "Glucose (timing not stated)", and the printed
  reference ranges ("11.5 - 15.5") were not read.
- `NOT DONE` Verify on that report (it would add readings to her record); it stays pending. Her side (upload from the patient app, her
  notification): tested only by automated tests, she has no app account. The uploader's in-app notice for the sent-back report was not
  looked at. Photo thresholds are calibrated on generated pages only, never on real phone photos.
- `NOT DONE` No PR on GitHub: `gh` is not signed in on this machine, so the branch was fast-forwarded to `main` directly.
- `SEEN` On your request, verified review `b34632b6…` (1:41 PM, as Zaka Satti): Hb 10.60 g/dL, glucose 118 mg/dL, platelets 245
  x10^3/µL, collected 2026-12-08. Her record's Vitals Snapshot then showed glucose 118 and hemoglobin 10.6.
- `READ` The patient app (`mobile/`, `main` = `origin/main` at `b5e0f49`) has no lab-report screen and calls no lab endpoint; its only
  real calls are sign-up and email verification. Its vitals screen shows built-in sample data (`vitals_repository.dart`: "returns sample
  data"). So nothing verified on the server can appear in the app yet.
- `NOT DONE` Her side through the API (`/api/my-documents/`, `my-readings`): needs her signed in; whether Fatima Ahmed has an app account
  was not established.
- `TESTED` Parser fix `7e8b911` ("Blood Glucose (Random)" filed as timing not stated; ranges missed). Cause found by running EasyOCR
  locally on a copy of the test page (the production read of the stored lines was refused by the permission check): two of three ranges
  came back as two cells with the dash lost ("70", "140"). 13 new parser tests (8 fail with the fix switched off); media + labs 194
  passed; ruff, mypy clean.
- `SEEN` After deploy (web, worker, beat, ocr-worker all on `7e8b911`, `/health/` ok), a fresh upload of the same report (review
  `70bf6800…`, collected 9 Dec) filled: Hemoglobin 10.6, range 11.5-15.5; **Random glucose** 118, range 70-140; Platelets 245, range
  150-400. Left waiting for review (not verified).
- `SEEN` Her AI summary on the record now reads "high risk with an open alert" after the 1:41 PM Verify (Hb 10.6, glucose 118). Not
  looked into; entry 16 found the same kind of High comes from missing stress/activity scores.
- `NOT DONE` Platelet unit read as "X1OA9/L" is still not recognised (value kept, unit assumed, flagged).

### 16. Live walkthrough as real users: register, approve, hospital set-up, first patient, 9-10 Dec (night)

Full record with every step, all 33 issues and the test records created: `docs/live-walkthrough-2026-12-09.md`. Backend points for Ahmed:
`docs/notes-for-ahmed-2026-12-10.md`.

- `TESTED` Registered a hospital (Gulnar Mother & Child Hospital) and an NGO (Roshni Maternal Health Trust) on the live site; approved both
  in the console (you signed in; you typed every password).
- `SEEN` All console pages and their tabs, and all 21 hospital portal pages, open with no console error other than the expected
  `ai-summary/` 404.
- `TESTED` Console: band model, plan "Standard", the hospital's trial subscription (shown the same on the hospital's billing page),
  an announcement to platform admins only (published, then withdrawn).
- `TESTED` Hospital: three staff invited, a second branch, a patient status, patient Fatima Noor enrolled, a manual reading, a support
  ticket (the patient-details screen refused a message with her national ID).
- `TESTED` Local run of `momcare_model.predict` on her values: the live High comes from the missing stress/activity scores (High 0.98
  missing, Low 0.97 with stress 3 + activity 5).
- `READ` Worker log (addresses and links hidden): every email still refused by Resend, 403 domain not verified, last at 20:48 UTC 9 Dec.
- `NOT DONE` Clinician work (answer an alert, visits, care plans, appointments) and the whole NGO portal: the staff and the NGO admin cannot
  set a password until email works. Nothing was changed in code.

### 15. Quick lookup gets its own hospital sidebar entry; the platform admin sidebar is black, 9 Dec (night)

- `DONE` Hospital: "Quick lookup" is its own sidebar entry (`dashboard/hubs.ts`, 8 entries now), no longer a tab beside Overview. With no
  tab row on the Overview, its Active/Inactive tiles sit where they stood before the 15757d8 change (HubAside's own fallback).
- `DONE` Platform admin: sidebar background `#111418` (`.mc-platform .mc-sidebar` in `portal.css`; the console frame got the `mc-platform`
  class). Nothing else in the console changes colour.
- `TESTED` Hub tests updated (8 entries; no tab row on Overview or Quick lookup). Hospital, platform and shared tests: 62 files, 475 passed.
- `SEEN` On a temporary local page (deleted after): both sidebars side by side; Quick lookup lit on its page; the admin one black.
- `SEEN` Pushed on your "push" with entries 13 and 14 (`2a419e4..3ed685f`); about 60 s later the live stylesheets carry the black
  sidebar (`#111418`) and the NGO green (`#15803d`) (curl).
- `NOT DONE` The real pages with your data not looked at.

### 14. NGO portal: green, seven menu sections, tidier rows and tables, 9 Dec (night)

From your screenshots of the NGO portal.

- `DONE` Colour: the NGO portal is green (`#15803d`, white text on it about 5:1) instead of the hospital blue. One place: `app/ngo/ngo-theme.css`
  (the hospital tokens `--c-teal*` and the Tailwind teal palette, inside `.mc-ngo` only). The hospital portal is unchanged.
- `DONE` Menu: 14 entries became 7 sections (`features/ngo/ngoHubs.ts`): Dashboard; Bands (Bands, Applications, Beneficiaries); Emergencies
  (Emergencies, Fleet); Outreach (Community, Camps, Programs); Tasks & supplies; Reports; Inbox (Notifications, Support). A section's pages show as
  tabs above the page, like the hospital's hubs; every page keeps its address; the waiting/unread counts are added up on the section.
- `DONE` Programs: cards one per row, full width (was two columns).
- `DONE` Fleet: "Add an ambulance" / "Add a crew member" sit on the right of the Ambulances | Crew | Rota | Training row (the NGO `Tabs` got a
  right-hand spot, same portal technique as the Overview row).
- `DONE` Referrals (and Supplies, Beneficiaries) filters are a fixed width (`filterField`), so both filters and "New referral" fit one row.
- `DONE` Tasks and Camps: the row buttons are one "⋮" menu per row (`shared/ui/ActionMenu`); the confirm forms (Mark done, Mark held, Cancel)
  still open in the row. Status pills no longer wrap ("In progress").
- `READ` "Mock data": the NGO code holds none. The TEST rows are real production records from the 8-9 Dec walk-through; **not deleted** (needs
  your yes; records are retired, not deleted).
- `TESTED` New `ngoHubs.test.ts` (every NGO page is in exactly one section, 7 sections, counts, tab rows). Tasks/Camps tests now open the row menu.
  NGO tests: 30 files, 207 passed. `tsc` clean. `eslint` on the NGO code: 0 problems.
- `SEEN` On a temporary local page (real sidebar, tabs, filters, pills, menu; deleted after): sidebar green `rgb(21, 128, 61)` with the 7
  sections and counts; Fleet button on the tab row; both filters and the button on one row; "In progress" on one line; the menu opens with
  Start/Complete. Not seen on the real NGO pages (no sign-in on the local server).
- `NOT DONE` Not pushed.

### 13. Small map in "Request an ambulance", 9 Dec (night)

- `DONE` A small OpenStreetMap map (`shared/ui/MapPicker.tsx`, Leaflet) above Latitude/Longitude: click or drag the pin and the numbers fill in;
  it opens on the branch's saved location if it has one. CSP `img-src` allows `https://tile.openstreetmap.org`.
- `TESTED` Commit `b9d6eaf`; the commit hook ran the full suite: 202 files, 2495 tests passed.
- `SEEN` On a temporary local page: map loads, a click moves the pin and fills the numbers.
- `NOT DONE` Not pushed; not seen in the real modal.

### 12. "Delete these 4 patients": deactivate, and the list shows active patients by default, 9 Dec (night)

- `READ` The project's rules: patients are never deleted (`CLAUDE.md`: records are never physically deleted; admin must never allow deleting
  patients). The server has `POST /api/patients/{id}/deactivate/` (hospital admin or care manager; reason optional; kept with who and when).
- `WRONG, CORRECTED` I told you the portal had no button for it. **It has one**: "Deactivate" in the patient page's header
  (`patient-record/components/ActiveControl.tsx`, since 8 Dec), and "Reactivate her" on a deactivated record. My search missed that folder.
- `DONE` What was really missing: a deactivated patient still showed in the Overview's All Patients list (marked Inactive). Now the default list asks
  `?is_active=true`; the Inactive Patients tile is a link (`/dashboard?status=inactive`) that lists the deactivated ones; "All Patients" counts the
  active patients, the list it opens. A workflow or care-activity list is unchanged (it shows exactly the patients its tile counted). Searches, Quick
  lookup and reports still find everyone. Empty lists say "No inactive patients" / "No active patients" instead of "No patients enrolled yet".
- `TESTED` 6 new tests (list call sends `is_active` only when told; tile counts, link and highlight). **Fault injection**: with the tile rules undone,
  2 of the 4 tile tests failed; restored, all pass. Dashboard + patients + lookup: 27 files, 171 tests. `tsc` clean; `eslint` 0 errors (2 old warnings).
- `SEEN` Pushed on your "push" (`2a419e4`); live about 75 s later (a live script chunk carries the new `/dashboard?status=inactive` link,
  fetched with curl).
- `NOT DONE` Not seen on screen with your data. The 4 patients are not deactivated: that is your click on each record.

---

### 11. Pushed on your "push"; Overview's tabs and patient counts on one row, 9 Dec (night)

**Backend (lab-report vitals)**

- `TESTED` Commit `6da3e69` fast-forwarded onto `main` (no PR: `gh` is not signed in on this machine; same route as the three fixes before it).
- `SEEN` Railway: `web` and `ocr-worker` both SUCCESS, both built from `6da3e69` on `main` (deployment metadata). `ocr-worker` did not start on its
  own; I redeployed it from source. `/health/` all OK afterwards (database, redis, worker, escalation, AI). `worker` and `beat` were not redeployed
  (no auto-deploy; the change does not run in them).
- `NOT DONE` A real report read on production with the new rules. Needs an upload by you (a consenting patient, then the review screen).

**Overview: "Overview | Quick lookup" and the patient counts in one row (your screenshot)**

- `DONE` The layout's hub tab row now has a spot a page may fill (`shared/ui/HubAside.tsx`, a portal); the Overview puts Active/Inactive Patients and
  the alert bell there. Other pages are unchanged (an empty spot is hidden). Where it does not fit, and under 860 px, the counts go to the line below,
  which is the old layout.
- `TESTED` 3 new tests (in place without the row; moved into the spot; nothing shown twice while the spot attaches). Patients + dashboard folders
  27 files passed; `tsc` clean; `eslint` clean on the changed files. The commit hook's full run: see the commit.
- `SEEN` On a temporary page (deleted, not committed) with the real tab component and CSS, by screenshot and measurement: at the full width the pills,
  both counts and the bell share one row, centred; with a 600 px or 420 px container the counts sit on the line below.
- `NOT DONE` The real Overview with your data after the Vercel deploy (I cannot sign in; your screenshot after a reload is the check).
- `SEEN` Vercel: `15757d8` live about 45 s after the push (the live stylesheet carries the new `mc-hubrow` and `mc-pagetabs` rules, fetched with curl).

---

### 10. Lab-report vitals, the patient record's tab groups, and a wrong claim about alerts, 9 Dec (evening)

You asked for: fewer tabs on the patient record, and for the OCR to extract the vitals from a submitted lab report and store them. You then
answered four questions (build the 6-group tabs; store only after Verify; keep the latest of Admission/Discharge; a report vital may raise an
alert only if it is her newest reading).

**Lab-report vitals (BUILT on backend branch `feat/lab-report-vitals`; not committed, not merged, not deployed)**

- `READ` Before: the parser recognised 8 tests and no vital sign; Verify stored one reading and only for haemoglobin and glucose.
- `DONE` Parser reads blood pressure (only as a `120/80` pair), heart rate, respiratory rate, temperature (°C converted to °F), SpO2; a unit
  printed in the label's brackets; a report with a moment header (Admission/Discharge, Previous/Current) keeps the latest value per row and quotes
  the other in the row's note. Verify puts the vitals into the one reading it makes (no second reading path, nothing stored before Verify).
- `TESTED` Parser tests on OCR-shaped text (including the layout of your hospital summary: heart rate 62, respiratory rate 18, blood pressure
  154/58, haemoglobin 8.5 from the Discharge column; WBC from Admission with a note because Discharge is empty) and Verify integration tests.
  **Fault injection**: removing each protection made its tests fail (older-report alert guard: 2 failed; blood-pressure pair rule: 1; latest-column
  rule: 2; look-alike label guard: 6); files restored afterwards.
- `TESTED` Gates: `ruff` clean, `mypy` 0 issues (1172 files), `lint-imports` 2 kept / 0 broken, `spectacular --validate --fail-on-warn` exit 0.
  **Full backend suite: 3733 passed, 1 skipped, 0 failed** (clean rerun, nothing else running, 13 min).
- `FAILED, THEN CLEARED` My first full run (24 min) reported **1 failed**: `test_a_transfer_refuses_to_finish_if_a_copy_did_not_move`. I had run other
  commands during it (including a `git stash`/`pop` and a second pytest) and edited two files mid-run. The test passed alone, the whole transfers folder
  passed 3 of 3, and the clean rerun passed. **The cause of that one failure was not found**; I am treating it as interference from my own concurrent
  commands, which is `INFERRED`, not shown.
- `SEEN` **A claim I made to you was wrong.** I said an old report could raise an alert only if it was her newest data. A probe test showed the
  opposite: a report from 5 days ago with BP 170/115 raised a **High** alert (clinician notified, family emailed) although she had a normal reading
  from today. It already did this for haemoglobin and glucose from reports. Fixed for report readings only (`is_superseded_report_reading`: scored and
  kept, no alert raised or sharpened, Verify says so); two tests, each failing without the guard. This also changes the old haemoglobin/glucose
  behaviour for an older report.
- `NOT DONE` **No real photo has been read with these rules.** Only OCR-shaped text. What EasyOCR actually returned for your 18:13 upload is not
  known to me (the server log shows the job received at 13:13:29 UTC and model-loading warnings; no result line, and I cannot read the database now).
  The server still runs the A1c fix (`647a9ad`), not the vitals. Whether a real Admission/Discharge photo comes out as one segment per cell is
  unmeasured; if two values come out as one cell the row is flagged and the later value kept (tested on synthetic text only).
- `NOT DONE` Postman descriptions and `CLAUDE.md` are updated; `docs/HANDOFF.md` is not yet (it should say what is merged).

**Patient record tab groups (BUILT, not pushed)**

- `SEEN` (your screenshot) 22 tabs in one row ran off the screen at "Lab repor…".
- `DONE` Six groups (Overview, Monitoring, Pregnancy care, Birth & after, Records, Coordination) with the open group's pages as a second row; each page
  keeps its `?tab=` value; opening a group lands on the page last used in it. `patients/[id]/patientTabGroups.ts` is the one place; `PatientTabs.tsx`.
- `TESTED` 14 new tests: every one of the 22 pages is in exactly one group, the pages the record renders match the groups (read from `page.tsx`), no
  group over 6 pages, old `?tab=` values still valid, mood screening for clinicians only, last-used page remembered, group of a linked page opens.
  `tsc` clean; `eslint` 0 errors (2 old warnings). **Full frontend suite: 200 of 200 files, 2484 tests**, nothing else running.
- `SEEN` On a temporary page in the preview pane (deleted afterwards, not in the diff) at desktop width: the six groups with the open one underlined and
  the pages as pills beneath. At a 360 px container, by script: both rows scroll sideways (`overflow-x: auto`, no wrapping), nothing cut mid-word.
- `NOT DONE` The real patient page with real data (the local server has no hospital sign-in), the sticky header's behaviour with the extra row while
  scrolling, and any live check. The pane's phone emulation reported a 610 px page, so I did not count it as a phone check.
- A file-name clash found on the way: `PatientTabs.tsx` and `patientTabs.ts` collide on a case-insensitive disk (Windows), so the config is
  `patientTabGroups.ts`.

**Frontend, lab review screen**: the "Add a result" list gains the six vital signs and the "nothing recognised" message names them (`TESTED`, 1 new
test, lab folder 32 passed).

---

### 9. Hospital portal regrouped into hubs; lab-report reading messages, 9 Dec

You asked for: the hospital portal's many separate screens grouped so related things sit inside one tab; and the report you submitted with the
patient's consent, from which OCR extracted nothing.

**Grouping (DONE in code, not pushed)**

- `READ` The flat menu had 18 entries (`NAV` in `dashboard/layout.tsx`). It is replaced by 7 hubs, defined only in `dashboard/hubs.ts`:
  Patients (Overview, Quick lookup), Care work (Alerts, Tasks & handovers, Symptom reports, Lab reports, Appointments), Transfers & referrals
  (Emergency transport, Patient transfers, Community referrals), Devices (Bands, Calibration checks), Inbox & help (Notifications, Support),
  Reports & insights (Executive dashboard, Account insights), Administration (Governance, Bulk onboarding, Account closures, Plan & billing).
  Settings stays in the sidebar footer. Every page keeps its address, so links, notifications and the back button work as before.
- `DONE` The sidebar lists hubs and highlights the hub for any page in it, sub-pages included (`pathIsUnder`, `matches` on a nav item). A
  row of round tabs (`HubTabs`) sits above each hub page; it is not drawn on a page one level down (a patient's record, a report's review)
  or when the person can open only one page of the hub. Counts: notifications (unread) and community referrals (waiting) show on their tab
  and add up on the hub's sidebar entry.
- `TESTED` Who sees what is unchanged from the old menu: a test lists the 18 old pages with who could open each and checks admin, clinician and
  branch manager against it. Another test walks every `page.tsx` under the dashboard and fails if a page is in no hub (Settings is the one
  named exception); a third checks no address is listed twice.
- `TESTED` `tsc --noEmit` clean; `eslint` 0 errors on the touched folders (warnings are old ones). Full run, nothing else running: **198 of 198 test
  files, 2470 tests passed**, no worker timeouts (196 files before + the 2 new ones: `hubs.test.ts`, `HubTabs.test.tsx`).
- `SEEN` (your screenshot, desktop Chrome, signed in, `/dashboard/governance`, 9 Dec evening) **the hub grouping is live and renders as designed**:
  seven hubs in the sidebar with Administration highlighted, and the round tab row above the page (System governance, Bulk onboarding, Account
  closures, Plan & billing) with the page's own underlined tabs (Locations, Staff ...) beneath it.
- `NOT DONE` Tablet and phone widths, the notification and referral count badges on real data, and a non-admin account (no Administration hub)
  were not looked at. The pill style and hub names are still my choice; say if you want them different.
- `INFERRED` Hub names ("Transfers & referrals", "Inbox & help", "Reports & insights") and the tab order are my grouping, not tested with staff.

**Lab report reading (PARTLY DONE: messages only; the cause is not found)**

- `SEEN` **Server check, 9 Dec 16:15 local, read-only, after you asked for it** (the earlier attempt had been refused; this one was allowed):
  - Railway lists `ocr-worker` as running (deployment `a462e82c`, 4 Dec 13:08), one replica, consuming only the `ocr` queue, EasyOCR/torch loaded.
    It received two `ocr.run_extraction` jobs today (13:14 and 13:19 local). **The worker being down is ruled out.** (The default worker's log
    also never prints "succeeded", so the absence of that line says nothing.)
  - The OCR and lab code last changed on 4 Dec 03:52 (git), before that deploy, so the worker is not running old OCR code.
  - Database, metadata only: two `lab_report` extractions today, both **status `ready`, engine `easyocr`, no error code**; the first read **113 text
    lines** (39 s, including the model load), the second **27 lines** (3.5 s); **both parsed 0 results.** So the photo was read; the lab parser
    found none of its recognised tests in the text.
  - `NOT DONE` I did not see what the report's lines say: a second query meant to print only lab-test-looking lines could not run, because the
    server then refused the connection ("no SSH key offered", the CLI no longer picks `momcare_temp_claude`). I did not create or register another
    key. Whether the layout, the OCR spelling or an unsupported test type caused the zero is therefore `NOT DONE`.
- `READ` What the code allows. (The worker-down and no-text cases above are now excluded for these two reports.) The lab parser accepts a row
  only if it **starts** with a known test name, and recognises only haemoglobin, glucose (fasting/random), HbA1c, ferritin, platelets, white cell count,
  TSH and creatinine; a typical antenatal panel (blood group, urine, HBsAg, HIV, ultrasound) yields zero rows without any error.
- `READ` The review screen hid all three of those outcomes: nothing for `no_text`, nothing for zero rows, and "still being read" for ever on a
  stuck queue.
- `DONE` `readingNotice()` (`labs/words.ts`) now makes the screen say which it is: still being read; waited over 4 minutes (the reading service
  may be busy or off); no text found; read but none of the recognised tests; or the server's own failure message. It says nothing once a
  clinician has edited the form.
- `TESTED` 4 new screen tests (stuck, no text, nothing recognised, quiet when values exist or a clinician edited). Fault-injected: with the
  4-minute threshold made huge, the "waited too long" test fails; restored, 19 of 19 pass.
- `SEEN` You then sent the document (an "Annual Health Summary" with vitals and one lab line, "Hemogiobin A1c 6,2%"; the picture itself spells
  it with an i). I could not match it to one of the two jobs above; its 27-ish lines fit the second but that is `INFERRED`.
- `TESTED` Reproduced locally on that document's lines (no EasyOCR here, so the lines were typed from the picture, not OCR'd): **0 results**,
  because the label is misspelled. Found a second, worse fault: with the label spelled right, "Hemoglobin A1c 6.2 %" (also "Hb A1c",
  "Hgb-A1C") was read as **haemoglobin 6.2 g/dL**, a severe-anaemia value nobody measured, which would be scored and could raise an alert once
  a clinician verified it. Both are fixed on backend branch `fix/lab-parser-hemoglobin-a1c` (now merged and deployed, see below): an A1c row is HbA1c;
  a test name of 7+ letters that matches only with look-alike letters (i/l/1, o/0) is read but always flagged with the printed label.
  11 new parser tests; each protection fault-injected (the test fails without it). Cholesterol, blood pressure, heart rate and BMI on that
  document are still not extracted: they are not tests this system picks up.
- `SEEN` **Deployed 9 Dec, 17:10-17:18 local** (you said "push it to live"): backend commit `647a9ad` is on `main`; `web` deployed it
  (deployment `0444f53c` SUCCESS, commit hash read from Railway; `/health/` all ok) and `ocr-worker` was redeployed from source (`61f62c88`
  SUCCESS at `647a9ad`; its log shows it connected to Redis and consuming only the `ocr` queue; the old deployment was removed). Full backend
  suite before the merge: 3695 passed, 1 skipped; ruff check, mypy and import-linter clean. No pull request or CI run (`gh` is not signed in).
- `NOT DONE` **No report was uploaded after the deploy**, so the fix is not seen working live. The two earlier extractions are not recomputed:
  upload the report again. `worker` and `beat` were not redeployed and are still on their 4 Dec build (the parser does not run there). The real
  photo was never run through EasyOCR, so whether EasyOCR spells that label as printed is not tested.

### 8. NGO and platform-admin chrome moved onto the hospital's sidebar and theme, 9 Dec

You asked for: no scrollbar in the NGO and admin sidebars, the NGO sidebar and page "like hospital management" (logo, text size, full width,
card size, font).

- `READ/DONE` The NGO shell and the platform shell now render the hospital's own `Sidebar`, `MobileSidebarDrawer` and `AppHeader` (one
  implementation). Options added to the shared sidebar: no scrollbar, no location switcher, optional Settings link, menu name, group
  headings, exact-path matching, count badges with their own noun ("pending"/"unread"), `aria-expanded` on the collapse button. The NGO page
  area uses the hospital's `.mc-shell/.mc-page` (full width beside the sidebar). The NGO tokens (colour, radius, shadow, font) are remapped
  onto the hospital's in `src/app/ngo/ngo-theme.css`; NGO headers, KPI tiles, buttons and fields use the hospital's sizes.
- `TESTED` `tsc --noEmit` clean; `eslint src` 0 errors (26 warnings, none new from this work that I checked); `prettier` run on the touched files.
- `TESTED` Sidebar-related tests (5 files, 22 tests) pass, including the rewritten `PlatformShell.test.tsx` (drawer mounted only when open and
  named "Main navigation", group headings, no scrollbar attribute, no Settings link) and the new `initials.test.ts`.
- `TESTED` Full run, first pass: 177 files / 2203 tests passed, but 17 files could not start a worker ("Timeout starting threads runner")
  because two test runs and the backend suite were using the machine at once; those 17 were re-run alone: 17 files / 240 tests passed.
  196 test files exist on disk, so **2 files were unaccounted for** in that pass; a verbose full run to name them was started (result below
  if it finished).
- `NOT DONE` **No browser check** of the NGO or platform pages after these changes (the QA harness was not run). Other NGO pages still use
  their own Tailwind stat cards in places (supplies, tasks, camps, beneficiaries, support, emergencies); they inherit the colour and radius
  remap but were not re-measured against the hospital's sizes. The tablet and phone tiers were not looked at.
- `INFERRED` The platform console is now the hospital blue, not navy; revert if you want it distinct.

### 7. Band (IoT) status, 8-9 Dec

- `SEEN` The firmware's clock fallback and the demo setup were built earlier in the session. The server-side watcher (it prints a line only
  when the state changes) printed one line, its starting state, and then expired after 15 minutes:
  `STATE band_status=in_stock paired=False band_sessions=0 readings=0 last_seen=None`. So nothing changed in that window: no band sign-in, no
  reading. That is the last band state observed.
- `NOT VERIFIED` Firmware and demo-setup build or test results are not recorded in this log (a first draft claimed they passed; that could
  not be confirmed and was removed).
- `SEEN` In the Claude app browser pane the simulator's console showed "wifi status=0", "DIAG RESULT: Wi-Fi NOT connected", then
  "WebSocket connection to 'wss://netwi.wokwi.com/' failed" and "WiFi Internet error". Whether it works in a normal Chrome was **not
  observed**.
- `NOT DONE` No live band test. Nothing about how the band behaves on the live API can be claimed.

### 6. Server reads (read-only, through Railway SSH)

- `SEEN` A read-only check script (`ngo_tasks_check.py`, in the scratchpad) was run through Railway SSH while the two tasks were still
  missing; the exact output is not copied here. The tasks appeared in the portal at 09:39 (local), see entry 2.
- `NOT VERIFIED` "Object storage not configured (uploads lost on deploy)" and "Resend domain unverified" are carried over from earlier
  session notes. A first draft of this log said they were seen in a server banner on 9 Dec; that could not be confirmed and is withdrawn.
- No writes were made through SSH in this part of the work (as far as the record shows).

### 5. Test, lint and typecheck runs

- `TESTED` First full run: exit code 0 but **"7 errors"** ("Timeout starting threads runner"): 188 files and 2416 tests ran, so **7 test files
  never ran**. Exit code 0 hid it. This run is not counted as a pass.
- `TESTED` Second full run (4 workers): 195 files; **2442 passed, 1 failed**, exit 1. The failure:
  `HospitalWizard.test.tsx > advances after a valid step, and Back keeps what was typed` (15.4 s, "Unable to find an element with the
  placeholder text of: John"). Whether anything else was loading the machine at that moment is **not recorded**.
- `TESTED` Re-run on its own, without the full suite: the HospitalWizard test file, the NGO rota tests and the NGO programs test: 4 files,
  27 tests, all passed.
- `READ` A search of `HospitalWizard.tsx` and the step components found no timer and no animation library; the stylesheet was **not**
  checked. The cause of the slow step is **not proven**; machine load is a suspicion, not an observation. The same test failed once before
  and was then "not reproducible" (`frontend-progress.md`). Treat it as an unexplained, intermittent test, not as fixed.
- `TESTED` `tsc --noEmit`: exit 0 (after all of today's edits). `eslint .`: 0 errors, 26 warnings (the same 26 as before).
- `NOT DONE` Production build (`next build`) was not re-run after today's edits.
- `TESTED` Fault injection: with the 429 line removed from `authFetch.ts`, the two new 429 tests fail; restored, they pass. The new
  `NgoShell` and platform-layout tests were **not** fault-injected.

### 4. Date format on Programs and Training

- `SEEN` Live pages showed raw ISO dates: "2026-12-10 onwards" (Programs), "2025-12-20" and "2026-12-30 (in 21 days)" (Training).
- Changed to the shared `formatDay` helper (`src/shared/lib/zoned.ts`, bare dates, no timezone shift): "10 Dec 2026", "30 Dec 2026 (in 21 days)".
- `TESTED` The TrainingTab test's expected text was updated to the new format and passes.
- `NOT DONE` Not seen live: the change is not deployed.

### 3. Session ended by a rate limit (frontend bug, found live)

- `SEEN` Opening `/ngo/settings` by typing the address sent me to the sign-in page. A call from the page to `POST /api/auth/refresh/` returned
  **429** with `{"detail":"Request was throttled. Expected available in 21327 seconds."}` (about 5 h 55 min). Other pages had loaded
  fine until then; each address typed into the browser is a full page load, and a full page load asks the refresh endpoint for a token.
- `READ` Frontend: `authFetch.ts` treated every 4xx from refresh as "the token was rejected", so a 429 showed as an expired session. The NGO
  shell turned any failed session check into "signed out" (redirect to sign-in), and the platform layout showed an empty skeleton forever on
  any failed check.
- `READ` Backend: `RefreshView` (`core/users/api/auth.py`) sets no `throttle_classes`, so DRF's defaults apply, which include
  `AnonRateThrottle` at 100 per day (`config/settings/base.py`, `DEFAULT_THROTTLE_CLASSES` / `DEFAULT_THROTTLE_RATES`).
- `INFERRED` The 429 came from that default daily limit being used up for this network address, mostly by my own page loads during testing. A
  hospital behind one shared address would use it faster. Which throttle bucket answered was not directly observed.
- Fix (frontend only, uncommitted): a 429 from refresh no longer ends the session and says "Too many sign-in checks came from your network just
  now. Wait a few minutes, then reload this page."; the NGO shell and platform layout show the message with "Try again" and "Back to sign in".
  Files: `src/core/api/authFetch.ts`, `src/features/ngo/hooks/useNgoSession.ts`, `src/features/ngo/components/NgoShell.tsx`,
  `src/app/(platform-admin)/platform/layout.tsx`, plus tests (see entry 5).
- `NOT DONE` Not deployed, so the live site still behaves the old way. The backend half of the cure is in "For the backend owner".
- After this I used only in-app link clicks (no full page loads) for the NGO checks; a marker kept on the page survived, so no reload happened.

### 2. NGO portal walk-through and test data (demo NGO "MomCare Demo NGO", signed in as its administrator)

All 15 routes opened: dashboard, bands, applications, notifications, tasks, emergencies, beneficiaries, programs, reports, community,
supplies, fleet, camps, support, settings.

`SEEN` Empty states first (the NGO had no data): every page showed its empty message, no error screens.

`SEEN` Actions done with obviously test-named data (you approved test data in chat):

| Page                 | What was done                                                                                                                                                                                                      | Result seen                                                                                                                                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bands                | Added 3 (batch `TEST-2026-A`)                                                                                                                                                                                      | Serials `MCB-MDN-0001` to `0003` assigned by the server, status In stock; dashboard shows 3 in stock                                                                                                       |
| Programs             | Created "TEST Programme - Lahore pilot" (targets 50 mothers, 3 bands, 1 camp, starts 2026-12-10)                                                                                                                   | Shown with progress "0 of 50", "0 of 3", "0 of 1"                                                                                                                                                          |
| Supplies             | Item "TEST Iron-folic acid 60-tablet strips" (reorder 20); received 100; tried to give 500; gave 90                                                                                                                | 500 refused: "Only 100 tablet(s) ... on hand; record the receipt first."; after 90 stock is 10, "Running low"                                                                                              |
| Fleet                | Ambulance `TEST-AMB-001`; crew "TEST Crew Driver" on it; training "TEST Basic life support" (expires 2026-12-30) marked checked; a shift covering now; a second overlapping shift                                  | Shift shows "On duty now"; overlap refused ("This person is already on a shift from 09 Dec 03:27 to 09 Dec 11:27."); training "Expiring soon", "Checked by Demo Representative"                            |
| Camps                | Scheduled "TEST Antenatal screening camp" (Lahore, 40 expected, linked to the programme); tried a screening dated outside the camp; edited the camp to run today; recorded one walk-in (BP 168/112, HR 88, Hb 6.4) | Outside-the-camp refused ("measured_at must fall during the camp (up to two hours either side of its times)."); walk-in shown "Out of range: refer today"; camp figures show "<5"                          |
| Community            | Checklist "TEST Antenatal home visit" saved as draft then published; survey "TEST Satisfaction survey" saved as draft                                                                                              | Checklist "In use" (only New version / Retire remain); survey "Draft"                                                                                                                                      |
| Support              | A request containing an ID-shaped number; then a clean request                                                                                                                                                     | ID refused ("This looks like it contains patient details (a national ID number)..."); ticket `T-F621D393` created, status Open                                                                             |
| Reports              | Opened Activity and Impact                                                                                                                                                                                         | Counts match the data above (3 bands, 1 camp, 1 programme, screenings "<5"); SDG 3.1 context with 3.1.1 and 3.1.2 "Not computable"                                                                         |
| Tasks, notifications | Waited for the 15-minute job                                                                                                                                                                                       | At 09:39: two tasks (Supply low: reorder; Training certificate expiring) and two unread notifications appeared. Took the supply task (assigned to the administrator) and started it (status "In progress") |
| Settings             | Opened Organisation, Team, Service areas, Notifications, Security tabs                                                                                                                                             | All render; Team shows the administrator with last sign-in "Never" (see backend list)                                                                                                                      |

`NOT DONE` in the NGO portal: Applications (needs a band application from a mother or a hospital), Beneficiaries (needs an approved
application), band lending, emergencies (needs an SOS or a hospital request), the field app, referrals, home visits, members (they come
from the field app), inviting a team member (would email an invented address), editing the organisation profile, PDF and CSV report
downloads (a download needs your OK), completing or releasing a task, the platform-side view of ticket `T-F621D393`.

### 1. Platform console walk-through (signed in as the platform administrator)

`SEEN` The console was walked page by page. **The exact number of pages opened is not established.** Console addresses that appear in the
session record: home, account (my security), account-closures, activity, ai-templates, ai-usage, announcements, applications (+ two
hospital detail pages and the NGO detail page), billing (+ plans, usage, one hospital's usage), compliance (+ retention), content (+
email_template), deactivation-requests, device-models, features, organizations, security (+ events, ip-rules), support, system, users.
That is about 25 list pages and 4 detail pages by address, but an address in the record can be a mention and not a visit, so treat it as
an upper bound. An earlier message of mine said "27 list pages and 5 detail pages", which this record does not reproduce either; I
first "corrected" it to 24 + 5 in this log, which was equally unsupported, and that correction is withdrawn (see Corrections).

`SEEN` (checked against page text in the session record, 9 Dec) overview: Active patients 10, Active accounts 18 (an earlier read of
the same card showed 16), system health "All clear"; AI usage: 266 calls, 0 failed, 206,750 tokens, US$0.0621 cost reported by the
provider, over 2026-11-09 to 2026-12-08. Empty states seen with their own "No ... here" messages: band models, plans, invoices,
announcements, requests, rules, deactivation requests, subscription.

`NOT DONE / UNVERIFIED` An earlier draft of this entry also said "1 approved hospital", "1 verified NGO", and "16 sign-ins and 10 failed
sign-ins in 30 days". I could not find these in the session record, so they are removed. The security-centre figures are therefore
**not verified**. Console and network errors were not logged for every page.

`INFERRED` Routes that need a record that does not exist were probably not opened (no such address appears in the record): `device-models/[id]`,
`support/[id]`, `announcements/[id]`, `content/[type]/[key]`, `billing/invoices/[id]`. Actions were not exercised: approving or rejecting a hospital, suspending or reactivating an account, publishing an
announcement or content, switching a feature, creating a plan or band model, changing a retention period or an IP rule, enrolling two-step
sign-in. (Earlier, on 8-9 Dec, the NGO review was done in this console: start review, two documents verified, NGO verified; those actions
are in the Activity page.)

---

## For the backend owner (found, not changed)

| #   | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Evidence                                                                                                                                          |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **FIXED, MERGED AND DEPLOYED 9 Dec (web runs `647a9ad`, which contains it); behaviour not re-checked live.** **Refresh endpoint limited to the default anonymous allowance (100 per day per address).** Every full page load spends one, so a hospital behind one address can lock its own staff out of reloads for hours. Give `RefreshView` its own, much higher limit.                                                                                                                                            | SEEN: 429 "Expected available in 21327 seconds". READ: no `throttle_classes` on `RefreshView`; defaults in `base.py`. INFERRED: the exact bucket. |
| 2   | **FIXED, MERGED AND DEPLOYED 9 Dec (web runs `647a9ad`, which contains it); behaviour not re-checked live.** **Last sign-in is never filled in.** Every account shows none in the console ("Last sign-in -") and the NGO team list says "Never", although these accounts signed in during this work (the NGO administrator, the platform administrator). `SIMPLE_JWT.UPDATE_LAST_LOGIN` is True, but login mints tokens through `sessions.start_session` and no call to `update_last_login` was found outside tests. | SEEN: both lists. READ: `base.py:620`, grep. INFERRED: the cause.                                                                                 |
| 3   | **FIXED, MERGED AND DEPLOYED 9 Dec (web runs `647a9ad`, which contains it); behaviour not re-checked live.** **Overlapping-shift message gives UTC times without saying UTC**, while the rota shows local times ("08:27 AM to 04:27 PM" against "03:27 to 11:27").                                                                                                                                                                                                                                                   | SEEN.                                                                                                                                             |
| 4   | **Object storage not configured**: uploads (licence scans, documents) are lost on the next deploy.                                                                                                                                                                                                                                                                                                                                                                                                                   | NOT VERIFIED: from earlier session notes (entry 6).                                                                                               |
| 5   | Error reporting (Sentry) not set up; no OCR worker configured.                                                                                                                                                                                                                                                                                                                                                                                                                                                       | NOT VERIFIED: from earlier session notes; not re-read on the System page.                                                                         |
| 6   | Email: an earlier session found the sending domain unverified, so "email sent" messages may not be true.                                                                                                                                                                                                                                                                                                                                                                                                             | Earlier session; **not re-checked on 9 Dec**.                                                                                                     |

## Test data now in production (demo NGO, safe to retire)

3 bands (`MCB-MDN-0001` to `0003`), programme "TEST Programme - Lahore pilot", supply item "TEST Iron-folic acid 60-tablet strips" with
2 ledger rows, ambulance `TEST-AMB-001`, crew "TEST Crew Driver", training record "TEST Basic life support", one shift, camp "TEST Antenatal
screening camp" with one walk-in screening, checklist "TEST Antenatal home visit" v1 (published, cannot be edited, can be retired), survey
"TEST Satisfaction survey" (draft), support ticket `T-F621D393`, and two generated tasks with two notifications.
Earlier demo records (the NGO itself, its administrator account, the demo patient account and pregnancy) are from 8-9 Dec.

## Corrections to earlier statements

- "27 pages" of the platform console (an earlier message of mine): **not reproduced** by the record. My first draft of this log replaced it
  with "24 list + 5 detail" without evidence; that was wrong too. The count is unknown; about 25 + 4 addresses appear (entry 1).
- The first full test run was reported by its exit code (0) as passing; it had skipped 7 files (entry 5).
- The first draft of this log also contained "1 approved hospital", "1 verified NGO", "16 sign-ins and 10 failed sign-ins", firmware
  build results, and a list of earlier mistakes about band pairing, the demo patient's date of birth and the Wokwi time server. None could
  be confirmed from the session record when I checked, so they were removed instead of being left as facts. This is the log's own first
  failure of its rule, kept here on purpose.

## Housekeeping

- Uncommitted, unpushed: today's changes (listed in `git status`: `authFetch`, `NgoShell`, `useNgoSession`, platform layout, Programs,
  TrainingTab, their tests, the new `NgoShell.test.tsx`, this file and `frontend-progress.md`) and four files from before today
  (`.env.example`, `CLAUDE.md`, `README.md`, `docs/architecture-decisions.md`). Nothing is pushed without a fresh OK.
- A temporary SSH key (`momcare-temp-claude`) is still registered on Railway and on this machine (`~/.ssh/momcare_temp_claude`); it is to be
  removed when the server checks are finished.

## 85. Motion layer (branch `motion-polish`, not pushed)

- READ: the existing animations were few (overview tiles fade in; some landing sections). Nothing moved between pages.
- Built: a sliding active highlight in the sidebar and hub tabs (motion `layoutId`), a page entrance on every page of the hospital portal, NGO portal and platform console (`mc-page-enter`, keyed by address), cards and number tiles rising in a short cascade, table/list rows sliding in, hover lift on clickable cards, a pop on count badges, and big figures counting up once (`CountUpNumbers`, always ends on the real value, stops if React writes a new one).
- SEEN (local browser, doctor account): sidebar highlight gliding between items (measured top moving 109 → 140 → 332 px over ~1 s), page opacity 0 → 1 on navigation, KPI value counting 0 → 1, final screen correct.
- TESTED: typecheck clean; stylesheet test and the changed areas' tests pass; new `CountUpNumbers.test.tsx` (animation skipped under jsdom, so the real figure is shown).
- NOT DONE: the full vitest run (the commit hook runs it); a check on a phone-size screen; checked with "reduce motion" turned on (the CSS guard is in place but I did not toggle the setting).

## 86. Animated sign-in, recovery and sign-up screens (branch `auth-redesign`, not pushed)

- Brief: restyle sign-in/sign-up like the user's reference image (blue curved brand panel, glass-less solid spheres half on the panel and half on the white side, one poking out of the card's corner), fully animated.
- Built: `shared/auth/AuthStage` (+ `authStage.module.css`): floating card on a breathing background, brand panel with a drifting gradient, solid spheres that float and lean toward the pointer, glass icon chips, a self-drawing heartbeat line, headline/pillars that blur in. Used by sign-in (blue/teal switches with the Healthcare/NGO toggle, sliding thumb, focus-reactive fields, sweeping button), the four account-recovery screens (`AuthSplitLayout`) and the hospital/NGO sign-up wizard (`RegistrationShell`: vertical step list with pulsing current step and ticks, shimmering progress bar, steps slide in from the direction of travel).
- Copy: only wording already on the old screens, plus two true NGO lines (bands, emergencies, referrals) and two true sign-up lines (applications are reviewed by the MomCare team).
- SEEN (local browser): login blue and NGO teal, forgot-password, hospital and NGO register at 1366 px; register at 390 px (scrollWidth 390, no sideways scroll); a real doctor sign-in through the new screen reached the dashboard.
- TESTED: typecheck, eslint (0 errors), auth + onboarding + NGO + stylesheet tests pass.
- NOT DONE: reduce-motion setting toggled by hand (CSS guard present); sign-up steps 2-4 and the success screen looked at by eye; forgot/reset NGO and reset-password screens by eye.

- Follow-up (user feedback, same branch): removed the glass icon squares from the brand panel; the sign-up step list is now a zig-zag heartbeat line the steps sit on, filling in as the application moves along it. SEEN: hospital sign-up step 2 (step 1 ticked, line filled to step 2) and NGO step 1 at 1366 px.
- Fix (user report: a scrollbar on the sign-in screen): the stage was 24 px taller than a 1366x800 window because the card kept fixed paddings and a 640 px minimum height, and the corner sphere stuck out of the bottom. Stage now clips what sticks out (`overflow: clip`), vertical padding and the form's spacing follow the window height, and a short-window rule trims the card's margins. SEEN/MEASURED in the local browser (scrollHeight vs clientHeight, no scrollbar): sign-in 1366x800, 1366x680 and 1280x720, forgot-password 1280x720, hospital and NGO sign-up 1280x720, NGO sign-up 1366x640. NOT DONE: NGO side of sign-in re-measured after the final rule, sign-up steps 2-4 at short heights, a phone-height window below 640 px.
- Speed (user report: sign-in animation slow/janky; branch `auth-perf`, not pushed): the stage's loops now move only `transform`/`opacity` on their own GPU layers. Removed: the `background-position` gradient animation (repainted a big area every frame; now an oversized layer that slides and rotates), the 70 px `blur` filter on the three background blobs (now soft radial discs, moved only), the `drop-shadow` filter on the heartbeat line, the blur filter in the Healthcare/NGO copy swap (shorter, 0.28 s, fade + lift only), and the per-pointer-move layout read (uses the window size). Cross-fade of the panel colour 0.8 s -> 0.45 s. SEEN: sign-in looks the same in the local browser. NOT DONE / NOT MEASURED: frames per second. The browser pane reported itself hidden during the session, so frame timings from it would be throttled and meaningless; the change is by construction (compositor-only properties), not by a measured 120 fps. Please check it on the real screen.
- Speed, sign-up (branch `signup-perf`): the sign-up wizard shared the stage's background fixes already; its own loops are now compositor-only too: progress bar grows with `scaleX` (was `width`, a layout per frame), the step path's glow `filter` removed, the current step's pulse is a scaled/fading ring (was an animated `box-shadow`). SEEN: hospital sign-up step 2 looks right (bar at half, path filled, ring on step 2). NOT MEASURED: frames per second (browser pane reports itself hidden, timings would be throttled).
- Fix (user screenshot, Reports > Alerts by escalation tier): the donut legend's label column was a fixed 124 px (80 px on phones), so "Hospital administrator" ran under its bar. The legend is now one shared grid (`fit-content(220px)` label column, rows `display: contents`) so the column fits the longest name and every bar starts at the same place; a name past 220 px is cut with an ellipsis and a tooltip; bars fill with `scaleX` instead of `width`. MEASURED in the local browser with the real markup in the app's own stylesheet (label column 148 px, bars aligned, 12 px gap, no overlap). The doctor account cannot open Reports (hospital admin only), so the live card itself was not opened. TESTED: `shared/charts/legendLayout.test.ts` (3 tests, fails without the CSS fix, passes with it). Affects every `StatusDonut` (risk breakdown, resolution breakdown, escalation tier).
- Dropdown motion (user request: the location picker and every dropdown smooth and animated; branch `dropdown-motion`, not pushed): one shared `shared/ui/popMotion.ts` (spring open from the trigger's edge, 0.12 s fade-out on close, rows settling one after another, only transform/opacity; instant under reduced motion and in tests) now drives the sidebar location switcher, the shared `Select` and every table `ActionMenu` (the three portal dropdowns that used to pop in and vanish); their chevrons turn with an eased 0.28 s transition. The public-site nav menus already animated and are unchanged. TESTED: typecheck, eslint, the 28 test files of every screen using these components (130 tests). MEASURED in the local browser on the location switcher: panel at 30 ms opacity 0 / scale 0.96, at 90 ms 0.68, settled by about 200 ms with rows staggered 0.69 -> 0.37, on close opacity 0.81 at 60 ms then the panel is removed. NOT DONE: Select and ActionMenu opened by eye (same helper, covered by tests only); the roughly 60 native `<select>` elements across the portal are drawn by the browser/OS when open and cannot be animated or styled without being replaced by the custom `Select` one by one.
- Animated dropdowns everywhere (user request: replace the browser-drawn dropdowns with the animated one, in every portal incl. NGO and admin; branch `animated-selects`, not pushed): new `shared/ui/SelectField.tsx` is a drop-in for `<select>`: the REAL select stays in the page, visually hidden (forms, `name`, `required`, labels, `onChange`, react-hook-form's `ref`, assistive tech), and a button + animated list (same `popMotion` as the other popups) is what people click; a pick sets the real select's value and fires its own `change` event. Opens upward near the bottom of the window, optgroups shown with headings, disabled options skipped, keyboard: Enter/Space/Alt+Arrow opens, arrows/Home/End move, Enter picks, Escape closes only the list. A value set from code (form reset/setValue) updates the button. All 211 `<select>` tags in 103 files swapped by a codemod: hospital portal, NGO portal (56), platform admin (24), registration wizards, auth. TESTED: `SelectField.test.tsx` (10 tests; fault-injected: with ref forwarding removed it fails 1 here + 3 NgoWizard tests, with the value-set sync removed it fails 1), full suite earlier run: 229/230 files, the one failure (NgoWizard, 3 tests) was the missing ref and is fixed; typecheck, eslint 0 errors. SEEN/MEASURED (local browser): hospital Register-device form (click pick changed the real select once, keyboard open/arrow/enter/escape), public sign-up gender field outside the portal (fallback colours, opens upward). NOT DONE: NGO and platform-admin screens opened by eye (same component, covered by the codemod and tests only); the button's width now follows the chosen option's text where the old select followed its longest option (fields with `width:100%`, which is almost all, are unaffected); the older `Select` (custom, 3 uses) was left as is.
- NGO Settings, Team tab (user screenshot: "In Ngo these should be in one row", branch `ngo-team-row`, not pushed): "Invite a member" sat on its own line under the tab names. The Settings page now renders the tab content inside `Tabs` and the Team tab puts its button in the tab row through `HubAside` (the way the Fleet page's "Add an ambulance" already does); the invite form still opens below. TESTED: new `page.test.tsx` case (button is inside the tab row's element) fails without the change and passes with it; 10 settings tests, typecheck, eslint 0 errors. NOT DONE: looked at in the browser by eye. A scan found no other NGO tab with a button on its own line.
- Home page palette (user request: "the color palette of home page should be the mixture of color scheme of hospital, ngo and admin portal", branch `landing-palette`, not pushed): the plum `#602868` is gone. Primary = the hospital portal's blue `#4662e8` (hover `#3b56d4`), the NGO portal's green `#15803d` as the second colour (the "Watched Over." headline runs blue into green, the closing card's gradient ends in it, the middle pillar and its "Graded" label are green), the platform admin's near-black `#111418` for text and the dark Engine node, coral `#d65f58` (also in the hospital portal) for the third pillar, and the portals' cool greys for background, borders and the slate/zinc ramp the sections use. Done through `landing.css`'s variables plus the 20 or so hard-coded plum tints in the section components; the logo image keeps its own pink/plum. TESTED: typecheck, eslint 0 errors, `src/app` tests 65 files / 433 tests. SEEN (local browser, top to bottom, desktop width): hero, About, three pillars, Engine panel, phone mock-up, closing card, footer; a computed-style sweep of every `.landing` element found no plum colour left. NOT DONE: mobile widths, the other public pages that share `globals.css` (login, sign-up keep their own look), a contrast measurement (white on the closing card's green end and blue-on-white text were judged by eye; both are the portals' own colours). The mix is my reading of the request, so the exact split between blue, green and black is open to change.
- Overview roster strip (user screenshot: "is there any need for this section?", then "yes make that change"; branch `slim-roster-strip`, not pushed): the row above the Workflow tiles held "Active Patients n", "Inactive Patients n" and the alert bell. The Active tile only repeated the All Patients tile's count (`rosterPatients` and `activePatients` were the same `active_patients` figure), so it is removed along with its prop; Inactive is now one small pill link "Inactive patients (n)" beside the bell (`.mc-roster-link`), still the only way to list deactivated patients (`/dashboard?status=inactive`, selected state = blue + `aria-current="page"`). TESTED: `WorkflowActivityBanner.test.tsx` rewritten (link + count + href, no Active tile, selected/unselected state); with the old component the 4 changed tests fail; typecheck, eslint 0 errors, 35 related test files / 206 tests. SEEN (local browser, signed in as the local test doctor): the pill at the left of the tab row, the bell at the far right (DOM boxes, no horizontal overflow), a click opens `?status=inactive` and the pill turns blue. NOT DONE: a screenshot with both pill and bell in one frame (the pane crops the right edge, so the bell was confirmed by its box and style, not by eye), mobile width (the old `.mc-kpi-roster-row` column rules still apply to the pill), the empty "no inactive patients" state in the list.
- Dialogs off-screen and a white gutter around the backdrop (user screenshots: the Add Note dialog "appear at bottom of screen should be up or at middle", then "remove this white padding"; branch `centre-add-note`, not pushed): one cause for both. `.mc-page-enter` and the cards, tiles and rows inside it used `animation: … both`; the `forwards` half keeps the last keyframe applied, and an element holding a transform (even the identity one) becomes the containing block of every `position: fixed` descendant. Every dialog rendered inside a page (the shared `Modal`, used in 83 files, so not only Add Note) was therefore centred in the whole tall page instead of the window (buttons ran below the screen) and its backdrop covered only that page box, leaving a white strip at the sidebar, top and right. Fix: those three animations use `backwards` (all three keyframes end on `transform: none`, opacity 1, so nothing visibly changes). MEASURED locally before the fix (patient page, Back with a running timer): overlay 916px tall in a 726px window, `.mc-page-enter` named as the transformed ancestor; after: overlay 726px = window, dialog centre offset 0, Cancel/Continue/Save at y=530, no transformed ancestor, backdrop box 0,0-927,726. TESTED: new `src/app/pageEnterFill.test.ts` (fails when `mcRise` is put back to `both`), stylesheets test, typecheck. NOT DONE: every other dialog by eye (same component and rule), Safari/Firefox, and the other `both` animations in `portal.css` (mcFadeUp, mcDonutIn, mcPop: they sit on leaf elements that hold no dialogs, left alone).
