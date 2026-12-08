# Backend sync plan (6 Dec 2026)

Ahmed merged roadmap phases 0–23 into backend `main` (1–4 Dec 2026; 115 commits; head `63ca412`). Backend is pulled
locally. This plan lists what the portal should consume, in order. Sources: `backend/docs/HANDOFF.md`,
`backend/docs/design/2026-12-02-backend-completion-report.md`, `…/2026-12-03-phases-16-23-design.md`, and the two Postman
collections in `backend/docs/api/` (Platform: 628 requests; this is the contract). Frontend `main` is unchanged
(last commit `89a0563`, 22 Nov); nothing here is built yet.

## 0. Do first (small, and it unblocks Ahmed)

**Strict onboarding.** Backend flag `DJANGO_MOMCARE_STRICT_ONBOARDING` is OFF in production only because the portal does
not yet send two things. Once it does, Ahmed turns the flag on.

- `date_of_birth` on `POST /api/patients/` becomes required (the form treats it as optional today).
- `first_visit_labs` becomes required whenever a pregnancy is opened: `{ hemoglobin, blood_glucose, glucose_context,
measured_at? }` (`measured_at` defaults to now, never in the future). Not sent anywhere in `frontend/src` today.
- Ranges come from the backend ("Data Bounds" folder, 6 requests). Keep our validation library in step with them.
- Do not let this break the live demo: ship the form change before the flag flips, and tell Ahmed when it is live.

**Smoke test the live portal** after his deploys (we last signed in on 23 Nov, before the 1–4 Dec deploys): sign in,
dashboard, patient list, a patient, alerts, staff, settings. Hotfixes #37/#38 (sign-in and Invite Staff returned 500 under the
production DB role) are the staff-invite problem noted earlier; confirm an invite email now sends.

## 1. Hospital clinical workflow (phases 16–18), biggest value for the 60% story

New per-pregnancy tabs on the patient page, and two global inboxes:

| Piece                                                   | Endpoints (all under `/api/`)                                                                  |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Antenatal visits + weight gain + WHO 8-contact schedule | `pregnancies/{id}/visits/`, `visits/{id}/`, `pregnancies/{id}/weight-gain/`, `…/anc-schedule/` |
| Clinical reminders (GDM screen, Td vaccine, …)          | `pregnancies/{id}/reminders/` (+ `{key}/actions/`, `{key}/task/`)                              |
| Task inbox                                              | `tasks/` (+ `complete/`, `cancel/`)                                                            |
| SBAR shift handover                                     | `handovers/prefill/`, `handovers/` (+ `submit/`, `acknowledge/`)                               |
| Birth, postnatal, discharge                             | `pregnancies/{id}/birth-record/`, `…/pnc-schedule/`, `…/discharge/`                            |
| Depression screening (EPDS / PHQ-9)                     | `pregnancies/{id}/mental-health-screenings/`, `mental-health-screenings/{id}/follow-ups/`      |
| Printouts (antenatal card, discharge summary)           | `pregnancies/{id}/printouts/`, `printouts/{id}/`                                               |
| Appointments + availability                             | `appointments/`, `availability-slots/` (+ today, reschedule, cancel, no-show, video join)      |
| Lab reports verified by a clinician                     | `lab-reviews/` (+ `verify/`, `reject/`)                                                        |
| Notifications bell                                      | `notifications/` (+ unread-count, mark-read, preferences)                                      |

Note: the SBAR handover and task inbox are the most "clinician's day" screens; mental-health self-screening for patients is
kept OFF by Ahmed (EPDS licence), but the clinician-run screening above is not.

## 2. Hospital management

- **Patient transfer between hospitals:** `patient-transfers/` (incoming, outgoing, accept, decline, cancel) and
  `transferred-patients/` (read-only frozen history of what we sent).
- **Reports:** `reports/executive/`, `reports/anc-indicators/` (WHO), `reports/alert-response/`, `reports/population-insight/`,
  `reports/exports/` (create then download).
- **Bulk onboarding (CSV):** `bulk-imports/templates/{staff,patients}/`, `bulk-imports/` (+ `report/`, `run/`).
- **Security and account:** `auth/sessions/` (list, revoke, revoke-all), `account-closures/`.
- **Support and announcements:** `support/tickets/` (+ messages, close), `announcements/` (+ dismiss).
- **Devices:** calibration folder (`Device Calibration`, 6 requests) and band applications, if the devices page should show them.

## 3. NGO portal: replace demo data with the real API (phases 10A, 10B, 21, 22)

Today `features/ngo/data/dummy.ts` feeds every screen. Backend now has real folders for: Dashboard, Members, Service Areas,
Bands, Band Applications, Tasks, Emergencies (18), Ambulances (live GPS + ETA), Health Camps (screening), Programmes,
Beneficiaries, Supplies, Rota, Training, Impact Report, Settings, Notifications, Support, Field Workers, Community Members,
Home Visits, Visit Checklists, Referrals, Feedback. Plus public NGO application and platform-admin review of applications.
Do it section by section, keeping the designed "Coming soon" state for any section not yet wired.

## 4. Platform console

Already partly built (AI config, device models). New on the backend: Plans & Billing (plans, subscriptions, usage, invoices),
AI Usage, Security (auth events, IP allow-list), Compliance, Content (21 requests) and Announcements, Support desk, Feature
Switches, Hospitals review, Account Closures, NGO Applications review, System Health, Safety Net Reference. Platform-admin
two-factor exists but is not enforced in production.

## 5. Not for the web portal

Patient-app features (baby-movement log, contraction timer, birth plan, family access, teleconsult, meal photos, medication
adherence, symptom reports, weekly content) belong to the mobile app. The portal only reads their results where a clinician
view exists.

## 6. Suggested order and size

| Step | What                                                                                                                    | Size                |
| ---- | ----------------------------------------------------------------------------------------------------------------------- | ------------------- |
| 1    | Strict-onboarding fields + live smoke test + invite-email check                                                         | small (about 1 day) |
| 1b   | IoT band: live-demo setup, band health on Devices, band windows and model-vs-safety-net on the patient page (section 8) | small to medium     |
| 2    | Patient page: visits, ANC schedule, reminders, weight gain                                                              | medium              |
| 3    | Task inbox, handovers, notifications bell, appointments                                                                 | medium              |
| 4    | Birth/postnatal, depression screening, printouts, lab reviews                                                           | medium              |
| 5    | Transfers, reports, bulk onboarding, sessions, support                                                                  | medium              |
| 6    | NGO portal on real data (section by section)                                                                            | large               |
| 7    | Platform console additions                                                                                              | large               |

## 7. Risks and unknowns

- I have not diffed the response shapes of endpoints the portal already uses (patients, pregnancies, staff, alerts, readings).
  Phase 1 added validators and structured addresses; Phase 13 added `/api/v1/` (check whether `/api/` still works unchanged; it
  did on 23 Nov). The first smoke test answers this.
- Worker, beat and OCR worker on Railway do not auto-deploy yet (Ahmed's note), so jobs behind some screens (OCR pre-fill,
  reminders, escalation) can lag until he deploys them.
- Clinical thresholds in the new features are still unreviewed by an obstetrician; do not describe them as validated.

## 8. IoT band: live demo and band data in the portal (added 7 Dec 2026)

**For whoever builds this (or their Claude):** "Implement section 8 of `docs/backend-sync-plan-2026-12.md`." Do 8.3 to
8.7 in order, one commit each, with tests. **No backend change is needed or allowed:** every field below is already in
the production API. Follow `CLAUDE.md` (one API client, TanStack Query, absent data stays visibly absent, colour only for
clinical state, never colour alone, AI labelled decision support).

### 8.1 What the band is and what it sends

The band is an ESP32 in the Wokwi simulator (`ioT/momcare-band-firmware`, firmware `0.3.0-sim`; Wokwi project
https://wokwi.com/projects/482760858277385217). It signs in as the patient, pairs by serial number, and every 5 minutes
uploads one window of per-second samples to `POST /api/my-device/windows/`. The server takes the median of each vital
(at least 150 of 300 seconds usable) and scores the window.

| Reading field                                              | From the band                                        | Used by               |
| ---------------------------------------------------------- | ---------------------------------------------------- | --------------------- |
| `heart_rate`, `body_temp_f`, `systolic_bp`, `diastolic_bp` | streamed samples / one BP reading per window         | AI model + safety net |
| `stress_score` (0-10)                                      | heart-rate variability, only while she is still      | AI model              |
| `phys_activity_score` (0-10)                               | motion sensor                                        | AI model              |
| `spo2`, `respiratory_rate`                                 | streamed samples                                     | safety net only       |
| `steps`                                                    | pedometer                                            | shown only            |
| `age`, `hemoglobin`, `blood_glucose`                       | not from the band: date of birth and her latest labs | AI model              |

Heart rate, SpO2, breathing rate and heartbeat timing are generated in software; BP is set with knobs. Never present them
as measured clinical data.

Tested 7 Dec against the real backend (test database): Normal -> Low; heart rate 108 -> Medium (safety net); Critical
(HR 128, SpO2 90, RR 28) -> High from the **safety net while the model alone said Low** (the model has no SpO2 or RR
input); BP 165/110 -> High from the model; signal dropout -> window `insufficient`, vitals empty; resent windows ->
duplicates, no double readings. The portal must make that model-vs-safety-net split visible (8.6).

### 8.2 Live demo setup (team agreed; production, demo hospital)

The device API is live in production (`/api/my-device/...` answers 401 without a token, checked 7 Dec). Full firmware-side
steps: `ioT/momcare-band-firmware/README.md`, "Live demo on production".

1. Devices -> Register device -> serial `WOKWI-BAND-01`. It starts In stock; the band claims it when it pairs.
2. New patient at the demo hospital, with a date of birth and an active pregnancy. Without the pregnancy the band's
   pairing answers 403 "not enrolled". She confirms her email before the band can sign in.
3. Record a haemoglobin and a fasting glucose for her. The model takes both; without them it fills in training medians.
   Section 0's `first_visit_labs` will do this when a pregnancy is opened.
4. On the day, someone pastes her email and password into the Wokwi sketch at run time only and **never saves** (the
   Wokwi project is public). Use a demo email and a password used nowhere else. Alerts from Elevated or Critical windows
   reach the demo hospital's staff only.

### 8.3 Types: mirror what the API already returns (`src/features/monitoring/types.ts`)

- `Device`: add `is_ngo_owned`, `created_at`, `model`, `is_verified`, `is_paired`, `paired_at`, `last_seen_at`,
  `last_data_at`, `battery_pct` (`number | null`), `firmware`, `hardware_version`, `app_version`,
  `versions_reported_at`, `connection_status` (`"connected" | "disconnected" | "unknown"`), `connection_status_display`,
  `unverified_reason` (`"no_model" | "model_retired" | "model_not_validated" | "firmware_not_validated" | null`).
- `VitalReading`: add `spo2`, `respiratory_rate` (decimal strings like the other vitals), `glucose_context`,
  `window_start`, `window_end` (null on manual readings), `window_quality` (`"complete" | "partial" | "insufficient" |
"empty" | ""`), `sample_counts`, `unverified_device` (`boolean`), `steps`, `sleep_minutes`. Add every new non-numeric
  key to the `Exclude<>` in `NumericVital`, or charts will try to plot it.
- `RiskAssessment`: add `model_level`, `safety_net_level`, `final_source` (`"model" | "safety_net" | "both" | ""`),
  `safety_net_reasons`, `safety_net_metrics`, `completeness`, `missing_metrics`, `inputs_used`, `level_changed`.
- Check one real response (Postman "Devices" / "Risk" folders, or the demo patient) before typing the object-shaped
  fields (`sample_counts`, `safety_net_reasons`, `safety_net_metrics`, `completeness`, `inputs_used`). Where unsure, type
  as `unknown` and narrow where used.
- Test: a fixture with these fields type-checks (`npm run typecheck`).

### 8.4 Devices page: band health (`src/app/(portal)/dashboard/devices/page.tsx`, `DeviceRow`)

Show, per band: connection (`connection_status_display` as a text badge, neutral style: it is not a clinical state),
"Paired" or "Not paired yet", battery ("Battery 97%", or "Battery: no report" when null), firmware ("Firmware
0.3.0-sim", or nothing when blank), and last data (`last_data_at` through the existing `readingAge()`, e.g. "Last data
4 min ago"; "No data yet" when null; stale wording when `stale`). When `unverified_reason` is set, add a text line:
"Unverified band: readings not clinically validated" plus the reason in words (no model on record / model retired /
model not validated / firmware not validated).
Test (`page.test.tsx` or a `DeviceRow` test): a connected band with battery, firmware and recent data; a band with all
nulls shows the "no report / no data yet" texts, never 0 % or "Connected".

### 8.5 Band readings on the patient page (`src/features/patients/components/PatientReadingsPanel.tsx`)

For `source === "device"` readings: show the window ("09:00-09:05" from `window_start` / `window_end`), the window
quality in words (complete; partial: some vitals had too few samples; insufficient: no vital had enough; empty), SpO2
and breathing rate when present, steps when present (labelled "not used for risk"), and the unverified-band note when
`unverified_device` is true. A null vital in an insufficient window shows "No reading", never 0 or a normal-looking value.
Manual readings render exactly as today.
Test: one complete band window, one insufficient window (nulls), one manual reading.

### 8.6 Risk panel: model vs safety net (`src/features/monitoring/components/RiskPanel.tsx`)

Keep `final_risk_level` as the headline. Under it: "Decided by: model / safety net / model and safety net"
(`final_source`), the model's level and the safety net's level side by side, and the safety-net reasons in words. When
`missing_metrics` is not empty: "The model filled in: haemoglobin, blood glucose" with a pointer to record them. Label it
decision support, not diagnosis.
Test (`RiskPanel.test.tsx`): model Low + safety net High -> headline High, "Decided by: safety net", both levels shown.

### 8.7 Optional: band coverage

`GET /api/devices/{id}/coverage/?months=6` returns `{ device_id, timezone, months: [...] }` (days per month with data).
A small per-band "days with data" row on the Devices page. Only if time allows; check the `months` item shape first.

### 8.8 Done when

- Devices page shows `WOKWI-BAND-01` as connected and paired, with battery, firmware `0.3.0-sim` and "Last data N min
  ago" while the Wokwi band runs.
- The demo patient's page lists band windows with their time span and quality, SpO2 and breathing rate.
- A Critical window shows High with "Decided by: safety net" and the model's Low beside it.
- `npm run typecheck`, `npm run lint` and `npm test` pass. Nothing in `backend/` changed.

## 9. Measured coverage (audit of 7 Dec 2026, backend head `65dc61d`)

Method: every request in the Platform Postman collection (628) was matched by its path against `frontend/src`. A match means
the path is used somewhere, not that the screen is complete. The Mobile collection (171 requests) is the Flutter app's
contract and is out of scope for the web portal.

| Area                          | Endpoints | Referenced by the portal | Notes                                                                                      |
| ----------------------------- | --------- | ------------------------ | ------------------------------------------------------------------------------------------ |
| Hospital side (48 folders)    | 351       | about 158                | patients, staff, locations, alerts, care plans, monitoring, devices already wired          |
| NGO portal (26 folders)       | 148       | about 28                 | bands and beneficiaries partly real, the rest is demo data in `features/ngo/data/dummy.ts` |
| Platform console (20 folders) | 129       | about 49                 | hospitals, NGO applications, AI config, overview, activity done in part                    |

Not used at all today (hospital side): data bounds, meta (validation rules, countries, danger signs), appointments and
availability, patient transfers, reports and exports, tasks and handovers, lab reviews and lab results, notifications bell,
bulk onboarding, sessions, support, announcements, emergencies, band applications, device calibration, device models,
document extraction, symptom reports, patient instructions, account closures, subscription and invoices, MFA.

Commit `65dc61d` (7 Dec) only moves self-service endpoints (my-profile, join request, summary templates, device models) so
accounts without a hospital work under the production database role. No portal change needed.

## 10. Decision (7 Dec 2026): build the frontend in the same order as the backend phases

This replaces the order in section 6. Each step is named after its backend phase (design doc in `backend/docs/design/`), so
backend and frontend can be checked off side by side. Order is the backend's own; a step is skipped only if the phase has no
web screen.

| FE step | Backend phase                   | Web portal work                                                                                                                                                                                                              | State                                                                                                             |
| ------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| FE-1    | 1 Validation and security       | Load `meta/validation-rules`, countries and admin-area pickers; structured addresses; keep our validators in step                                                                                                            | pickers coded, not verified live; `meta/validation-rules` not loaded on purpose (validators kept in step by hand) |
| FE-3    | 3 Data bounds and safety net    | Strict onboarding (`date_of_birth`, `first_visit_labs`), data bounds screens (org, branch, patient, history), safety-net thresholds, risk panel model vs net                                                                 | coded, not verified live                                                                                          |
| FE-4    | 4 Sessions and consents         | Sessions list and revoke, MFA setup (opt-in), patient consents on the patient page                                                                                                                                           | coded, not verified live                                                                                          |
| FE-5    | 5 Device ingestion (IoT)        | Band health on Devices, band readings, coverage, device models list (section 8)                                                                                                                                              | coded, not verified live                                                                                          |
| FE-6    | 6 Documents and OCR             | Document extraction pre-fill, lab reviews (verify/reject), lab results trend                                                                                                                                                 | coded, not verified live                                                                                          |
| FE-7    | 7 Notifications                 | Notifications bell, unread count, preferences                                                                                                                                                                                | coded, not verified live                                                                                          |
| FE-8    | 8 Clinical workflows            | Symptom reports, medication adherence, appointments and availability, patient instructions                                                                                                                                   | coded, not verified live                                                                                          |
| FE-9    | 9 Super-admin console           | Console pages (users, deactivation requests, safety-net reference, device models) and everything the later phases added (features, content, support, billing, AI usage, security, compliance)                                | coded, not verified live                                                                                          |
| FE-10   | 10A, 10B NGO portal             | Real API for members, service areas, bands, applications, tasks, emergencies, ambulances, camps, programmes, reports (`dummy.ts` deleted); hospital side of emergencies (request an ambulance, follow, notes, cancel, close) | coded, not verified live                                                                                          |
| FE-11   | 11 Patient transfer             | Request, incoming, outgoing, accept/decline, transferred-patients history                                                                                                                                                    | coded, not verified live                                                                                          |
| FE-12   | 12 Reports                      | Executive report, ANC indicators, exports, population insight                                                                                                                                                                | coded, not verified live                                                                                          |
| FE-13   | 13 Scale and operations         | Account closures (hospital admin), data-rights; no other web screen                                                                                                                                                          | coded, not verified live                                                                                          |
| FE-14   | 14 Nutrition                    | Staff view of her nutrition log and score                                                                                                                                                                                    | coded, not verified live                                                                                          |
| FE-15   | 15 Band integration             | Calibration checks and report, console device-model validations (last: hardware untested)                                                                                                                                    | coded, not verified live                                                                                          |
| FE-16   | 16 Foundations, antenatal visit | Feature switches read, visit form, weight gain, obstetric history fields                                                                                                                                                     | coded, not verified live                                                                                          |
| FE-17   | 17 Clinician day                | ANC schedule, reminders, task inbox, SBAR handovers, alert response report                                                                                                                                                   | coded, not verified live                                                                                          |
| FE-18   | 18 Birth and postnatal          | Birth record, postnatal visits, discharge, EPDS/PHQ-9 (clinicians only), printouts                                                                                                                                           | coded, not verified live                                                                                          |
| FE-19   | 19 Patient-app companions       | Staff read views: movement logs, contractions, birth plan; teleconsult join                                                                                                                                                  | coded, not verified live                                                                                          |
| FE-20   | 20 Content and support          | Support desk, announcements; console content, announcements, support                                                                                                                                                         | coded, not verified live                                                                                          |
| FE-21   | 21 NGO field work               | NGO community register, home visits, checklists, referrals, surveys; hospital side Community Referrals                                                                                                                       | coded, not verified live                                                                                          |
| FE-22   | 22 NGO operations               | Camp screening, supplies, ambulance tracking, rota, training, impact report                                                                                                                                                  | coded, not verified live                                                                                          |
| FE-23   | 23 Admin                        | Subscription and invoices, bulk CSV onboarding, console billing, AI usage, security, compliance                                                                                                                              | coded, not verified live                                                                                          |

Skipped (no web screen): phase 0 (repair), phase 2 (background jobs, ops only).
Each step: build it, then a live check against the deployed API, then the next. Nothing is pushed without being told.

State on 8 Dec 2026: every step above is coded and passes its tests against a stand-in for the API. None has been checked against the deployed server yet, because that needs a person signed in. See `frontend-progress.md` for the row-by-row state and for what was left out on purpose.
