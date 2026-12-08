import type { BirthPlan, ContractionSession, MovementLog } from "../types";

export const ZONE = "Asia/Karachi";
export const PREGNANCY = "pg1";

/** A plan she has written and nobody has reviewed. Shaped as the server's `plan_payload(for_her=False)`. */
export const PLAN: BirthPlan = {
  exists: true,
  id: "bp1",
  planned_place: "momcare_hospital",
  planned_place_display: "A hospital on MomCare",
  planned_facility_name: "City General Hospital",
  attendant: "midwife",
  attendant_display: "Midwife",
  attendant_name: "Rukhsana",
  transport: "own_vehicle",
  transport_display: "Own vehicle",
  transport_contact_name: "Imran",
  transport_contact_phone: "0300 1112223",
  money_set_aside: "partly",
  blood_donor_name: "Bilal",
  blood_donor_phone: "0300 5556667",
  blood_donor_note: "Blood group compatibility is not checked by MomCare.",
  companion_name: "Her mother",
  companion_phone: "0300 9998887",
  items_ready: [
    {
      code: "maternal_record",
      label: "Her pregnancy record or antenatal card",
    },
    { code: "id_document", label: "Her identity card" },
  ],
  items_missing: [
    { code: "baby_cloths", label: "Clean cloths to dry and wrap the baby" },
  ],
  danger_signs_read: true,
  // 05:00 UTC is 10:00 in Karachi.
  danger_signs_read_at: "2026-12-05T05:00:00Z",
  emergency_contacts: [
    { name: "Imran", relation: "Husband", phone: "0300 1112223" },
  ],
  ambulance_cover: true,
  other_arrangements: "A neighbour will mind the older children.",
  edited_at: "2026-12-06T07:00:00Z",
  reviewed: false,
  reviewed_at: null,
  review_note: "",
  changed_since_review: false,
  attached_to_pregnancy: true,
  sources: [
    "JHPIEGO Birth Preparedness and Complication Readiness (2001, revised 2004)",
    "WHO PCPNC 3rd ed. (2015), C14",
  ],
  pregnancy_id: PREGNANCY,
  reviewed_by: null,
};

export const REVIEWED: BirthPlan = {
  ...PLAN,
  reviewed: true,
  // 06:00 UTC is 11:00 in Karachi.
  reviewed_at: "2026-12-07T06:00:00Z",
  review_note: "Discussed the transport at her visit.",
  reviewed_by: { id: "u1", name: "Dr Sana Malik" },
};

export const CHANGED: BirthPlan = {
  ...REVIEWED,
  changed_since_review: true,
  edited_at: "2026-12-07T10:00:00Z",
};

/** Everything she may leave empty, left empty. */
export const BARE_PLAN: BirthPlan = {
  ...PLAN,
  planned_place: "not_decided",
  planned_place_display: "Not decided yet",
  planned_facility_name: "",
  attendant: "not_decided",
  attendant_display: "Not decided yet",
  attendant_name: "",
  transport: "not_decided",
  transport_display: "Not decided yet",
  transport_contact_name: "",
  transport_contact_phone: "",
  money_set_aside: null,
  blood_donor_name: "",
  blood_donor_phone: "",
  companion_name: "",
  companion_phone: "",
  items_ready: [],
  items_missing: [
    {
      code: "maternal_record",
      label: "Her pregnancy record or antenatal card",
    },
  ],
  danger_signs_read: false,
  danger_signs_read_at: null,
  emergency_contacts: [],
  ambulance_cover: null,
  other_arrangements: "",
  edited_at: null,
  sources: [],
};

export const NO_PLAN = {
  status: 404,
  body: {
    detail: "She has not written a birth plan for this pregnancy yet.",
    code: "no_birth_plan",
  },
};

export const FEATURE_OFF = {
  status: 403,
  body: { detail: "This feature is switched off.", code: "feature_disabled" },
};

export const MOVEMENT_USUAL: MovementLog = {
  id: "m1",
  // 07:00 UTC is 12:00 in Karachi.
  started_at: "2026-12-07T07:00:00Z",
  duration_minutes: 30,
  movements_counted: 10,
  pattern: "as_usual",
  pattern_display: "As usual",
  note: "",
  gestational_age: "30w 2d",
  reported_as_danger_sign: false,
  created_at: "2026-12-07T07:35:00Z",
  symptom_report_id: null,
  alert_id: null,
};

export const MOVEMENT_REDUCED: MovementLog = {
  ...MOVEMENT_USUAL,
  id: "m2",
  started_at: "2026-12-06T06:00:00Z",
  duration_minutes: 60,
  movements_counted: 1,
  pattern: "less_than_usual",
  pattern_display: "Less than usual",
  note: "Quieter since the morning.",
  reported_as_danger_sign: true,
  symptom_report_id: "sr1",
  alert_id: "al1",
};

/** Reduced, with the report filed but no alert linked (the alert was closed or not raised). */
export const MOVEMENT_REDUCED_NO_ALERT: MovementLog = {
  ...MOVEMENT_REDUCED,
  id: "m3",
  started_at: "2026-12-05T06:00:00Z",
  movements_counted: null,
  duration_minutes: null,
  alert_id: null,
  note: "",
};

export const SESSION: ContractionSession = {
  id: "c1",
  // 15:00 UTC is 20:00 in Karachi.
  started_at: "2026-12-07T15:00:00Z",
  ended_at: "2026-12-07T15:20:00Z",
  contractions: [
    { start: "2026-12-07T15:00:00Z", end: "2026-12-07T15:01:00Z" },
    { start: "2026-12-07T15:10:00Z", end: "2026-12-07T15:11:05Z" },
    { start: "2026-12-07T15:19:00Z", end: "2026-12-07T15:20:00Z" },
  ],
  numbers: {
    count: 3,
    durations_seconds: [60, 65, 60],
    intervals_seconds: [600, 540],
    average_duration_seconds: 62,
    average_interval_seconds: 570,
    session_minutes: 20,
  },
  note: "",
  gestational_age: "39w 0d",
  before_37_weeks: false,
  created_at: "2026-12-07T15:25:00Z",
  numbers_note:
    "The timer shows durations and the time from the start of one contraction to the start of the next. MomCare draws no conclusion from those numbers: when to call or come in is your maternity unit's advice.",
};

export const SESSION_PRETERM: ContractionSession = {
  ...SESSION,
  id: "c2",
  started_at: "2026-12-04T15:00:00Z",
  gestational_age: "34w 5d",
  before_37_weeks: true,
  note: "Tightening, no pain.",
};

export const SESSION_ONE: ContractionSession = {
  ...SESSION,
  id: "c3",
  started_at: "2026-12-03T15:00:00Z",
  before_37_weeks: null,
  gestational_age: null,
  numbers: {
    count: 1,
    durations_seconds: [45],
    intervals_seconds: [],
    average_duration_seconds: 45,
    average_interval_seconds: null,
    session_minutes: 0.8,
  },
};
