# Input validation audit, all three portals (10-11 Dec 2026)

Hospital portal, NGO portal, platform console, and the sign-in/sign-up pages. Two passes:

- **Server** (what is stored): every writable field of every API serializer, by script
  (DRF introspection): numbers without both bounds, text without a length cap, dates with no
  rule in the serializer, each date then looked for in the service code.
- **Browser** (what the user is told, and when): every `<input>`/`<textarea>` in `src/` (423
  fields, 170 files), by script: numbers without min/max, dates without min/max, text without
  maxLength; then each flagged field read by hand.

Evidence words as in `verification-log.md`.

## Fixed

| Where                                                                                                                                                                                                                  | Problem                                                  | Fix                                                                                                                                                                                       | Evidence                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Server: patient consent date                                                                                                                                                                                           | any date accepted, 2099 included                         | not in the future (1 day slack for a hospital ahead of UTC)                                                                                                                               | TESTED (fails without)                                                    |
| Server: staff "practising since" (2 serializers)                                                                                                                                                                       | future accepted                                          | not in the future                                                                                                                                                                         | TESTED                                                                    |
| Server: hospital established date                                                                                                                                                                                      | future accepted                                          | not in the future                                                                                                                                                                         | TESTED (API call too)                                                     |
| Server: band due-back date (lend, allocate)                                                                                                                                                                            | a past date accepted                                     | not in the past                                                                                                                                                                           | TESTED                                                                    |
| Server: notes, reasons, templates (pregnancy notes, monitoring notes, note templates, deactivation reason, device notes, AI templates/summary)                                                                         | no length cap                                            | 5,000 notes/templates, 2,000 reasons/device notes, 20,000 AI text                                                                                                                         | TESTED                                                                    |
| NGO camp screening (6 vital boxes)                                                                                                                                                                                     | no limits; a typo went to the server                     | the platform's vital limits (`VITAL_LIMITS`) as min/max and checked on Record; diastolic must be below systolic                                                                           | TESTED                                                                    |
| NGO password reset                                                                                                                                                                                                     | rule (8+, capital, number) only after sending            | checked before sending, as the hospital reset does                                                                                                                                        | TESTED                                                                    |
| Date boxes for things that already happened: ANC visit, birth, postnatal visit, EPDS/PHQ-9, lab collection, cuff check, monitoring session, camp screening, practising since, DOB and LMP at enrolment, NGO member DOB | picker offered future dates (server refused after Save)  | `max` = now/today on the viewer's clock                                                                                                                                                   | TESTED (type check, suites)                                               |
| NGO band due-back date                                                                                                                                                                                                 | picker offered past dates                                | `min` = today                                                                                                                                                                             | TESTED (type check)                                                       |
| Note boxes whose server cap was added                                                                                                                                                                                  | no browser cap                                           | same `maxLength` as the server                                                                                                                                                            | TESTED (type check)                                                       |
| The last uncapped text boxes: band status reason, NGO application address, exit note, console decision note, device validation reference and note                                                                      | no browser cap                                           | 500 / 200 / 5,000 / 2,000 / 500 / 2,000, as the server (the address as the browser's own 200 rule)                                                                                        | TESTED (type check); every one of the 63 text boxes now has a cap but one |
| Single-line text boxes (188: hospital, NGO, console)                                                                                                                                                                   | no browser cap                                           | each the server field's own limit (names 60/120/150, phones 20, addresses 200/255, reasons 500 ...); search and filter boxes 100; number boxes typed as text 2-12; 5 read-only boxes left | TESTED (type check, full suite)                                           |
| "Today" in validation (`todayIso`)                                                                                                                                                                                     | UTC date: before 5 AM in Pakistan it was still yesterday | the viewer's own date (`shared/lib/inputDates.ts`)                                                                                                                                        | TESTED                                                                    |

## Checked and fine (server already enforces it)

Vital readings, lab verify, birth record, visits, screenings: dates and plausibility; session
length (max 24 h); slots, shifts, camps, programmes, handovers, schedules: end after start;
training records: completed not in the future, expiry after completion; food and exercise logs:
today or yesterday only; discharge outcome date; every name, phone, email, place, address and
password field (`ValidatedFieldsMixin` + `validators.py`); province/district ids (must exist).

## Not done (open)

- The console's content editor text box (tips, weekly pages, danger-sign wording, consent texts, helplines) has no
  browser cap: its limit depends on the kind (400 to several thousand), so a fixed number would be wrong for some.
  The server checks each field when the draft is saved and names the limit.
- The earlier count of "37 uncapped note boxes" was a search error (it read only the value's line); the real number
  was 7, fixed above.
- About 20 date filters (from/to on lists and exports) do not stop "from" after "to"; the lists
  simply come back empty. Low risk.
- Platform billing dates (invoice due, paid at, trial end) have no rule; platform admin only.
- Supply expiry date accepts a past date on purpose (recording expired stock).
- Live checks (11 Dec): NGO portal and console SEEN, see verification-log entry 20. Not checked live: NGO member DOB
  (no member exists), NGO reset page (needs a real emailed link).
