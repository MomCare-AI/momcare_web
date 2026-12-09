# For Ahmed: what the live walkthrough found on the backend side, 10 Dec 2026

Found while walking the live site end to end with test accounts (full record: `docs/live-walkthrough-2026-12-09.md`).
Nothing in the backend was changed. Each point says how it was checked.

## 1. The risk model calls a normal reading High (clinical trust)

Test patient Fatima Noor (age 28, 23 weeks, Gulnar Mother & Child Hospital).

| Reading on the live site                                          | What the record shows                                                                                                            |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Enrolment labs only: Hb 10.8 g/dL, glucose 96 mg/dL random        | **High, 98%**; "The model filled in: systolic bp, diastolic bp, heart rate, respiratory rate, body temp f, spo2"; safety net Low |
| Manual reading: BP 118/76, HR 84, 98.4 F (Hb and glucose carried) | **High, 99%**; safety net Low; decided by the model                                                                              |

Both raised or kept a live High alert, which then escalated (the worker log shows "unanswered High alert escalated to you" emails).

Same values through `momcare_model.predict` on this machine (`ACTIVE_MODEL_VERSION` v1):

| Input                                                                                     | Result         |
| ----------------------------------------------------------------------------------------- | -------------- |
| age 28, 118/76, 98.4 F, HR 84, Hb 10.8, glucose 96; stress and activity missing (as live) | high, 0.98     |
| same, stress 3 and activity 5                                                             | **low, 0.97**  |
| same as live but Hb 12.0                                                                  | low, 0.93      |
| same as live but Hb 11.5 (not anaemia by WHO, cut-off 11)                                 | **high, 0.98** |
| enrolment only: age 28, Hb 10.8, glucose 96                                               | high           |

So the High comes mostly from the imputer's values for `stress_score` and `phys_activity_score`, which hospitals almost never enter
(the hospital's Add Reading form has them as optional fields, the band does not send them). Worth checking what the imputer fills in
for those two, and whether a reading without them should be scored with them at all.

## 2. The "filled in" sentence names the wrong measurements

The risk card lists `respiratory rate, spo2` as filled in by the model. `FEATURE_COLS` has neither; the two it did fill in (stress
score, physical activity) are not named. The card also asks staff to "Record them", and the hospital Add Reading form has no SpO2 or
respiratory-rate field. (Read: `momcare_model/config.py`; seen on the live risk tab.)

## 3. Dates are counted in UTC

`TIME_ZONE = "UTC"` (`config/settings/base.py`) and `calculate_gestational_age` uses `date.today()`. Between midnight and 05:00 in Pakistan
her record shows one day less than the enrolment form (22w 6d vs 23w 0d). The new hospital's time zone was also saved as UTC although
registration never asks for one; the support desk prints times in UTC (a ticket opened 01:21 Thursday shows "Wed 9 Dec, 20:21").

## 4. Email: still refused, and the log prints the whole message

- Every email is still refused by Resend: 403 "The momcare.solutions domain is not verified" (worker log up to 20:48 UTC, 9 Dec): staff
  invitations, NGO admin invitation, alert escalations. The DNS fix is with you.
- The worker log prints the whole email body, including the one-time set-password link. Anyone who can read the logs can set a new user's
  password. Please log the subject and outcome only.
- The console's decision history says "Email queued" for an approval whose email failed, and System says "All clear" beside "7 emails"
  failed in 24 h.

## 5. Alert card wording

A High alert on a patient whose provider is still "Pending activation" says "No clinician" and "nobody is assigned to this patient",
while its own timeline says "Notified - assigned clinician: Sana Iqbal". If inactive staff are skipped on purpose, the card should say so.

## 6. Smaller

- "1 branches" (console Organizations).
- Hospital-admin accounts cannot be picked as a branch's manager, though the first branch's manager is the admin.
