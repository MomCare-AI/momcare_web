import type { AncSchedule, Contact, Visit, WeightGain } from "../types";

/** The branch's own clock: Pakistan is five hours ahead of UTC all year. */
export const ZONE = "Asia/Karachi";

export const LOCATION = {
  id: "loc1",
  name: "Main Branch",
  timezone: ZONE,
  is_active: true,
};

const EDITABLE_UNTIL_FUTURE = "2099-01-01T00:00:00Z";

export const VISIT: Visit = {
  id: "v1",
  kind: "anc",
  patient_id: "p1",
  pregnancy_id: "pg1",
  // 05:30 UTC = 10:30 in Karachi.
  visited_at: "2026-12-01T05:30:00Z",
  gestational_age: { weeks: 28, days: 3, display: "28w 3d" },
  contact_number: 5,
  location: { id: "loc1", name: "Main Branch" },
  appointment_id: null,
  reading_id: "r1",
  reading: {
    id: "r1",
    systolic_bp: 150,
    diastolic_bp: 95,
    heart_rate: 88,
    body_temp_f: null,
    spo2: null,
    respiratory_rate: null,
    hemoglobin: null,
    blood_glucose: null,
    glucose_context: "",
    recorded_at: "2026-12-01T05:30:00Z",
  },
  weight_kg: "68.5",
  fundal_height_cm: "28.0",
  fetal_heart_rate_bpm: 170,
  fetal_heart_not_heard: false,
  fetal_movements: "felt",
  presentation: "",
  oedema: "feet_ankles",
  urine_protein: "2+",
  urine_glucose: "not_tested",
  checklist: { ifa_supplementation: "done" },
  notes: "Feeling well.",
  flags: [
    {
      code: "fetal_heart_rate_outside_110_160",
      detail:
        "Fetal heart rate 170 bpm is outside 110-160 bpm. Listen again and consider review.",
      source: "FIGO consensus guidelines, 2015.",
    },
    {
      code: "proteinuria_with_raised_bp",
      detail:
        "Urine protein 2+ with blood pressure 150/95 mmHg: assess for pre-eclampsia.",
      source: "WHO 2011; NICE NG133.",
    },
  ],
  recorded_by: { id: "u1", name: "Dr Sana Malik" },
  updated_by: null,
  created_at: "2026-12-01T05:35:00Z",
  updated_at: "2026-12-01T05:35:00Z",
  editable_until: EDITABLE_UNTIL_FUTURE,
  is_editable: true,
};

/** Past its 24 hours: read-only. */
export const LOCKED_VISIT: Visit = {
  ...VISIT,
  id: "v2",
  visited_at: "2026-10-01T05:30:00Z",
  contact_number: 3,
  flags: [],
  editable_until: "2026-10-02T05:35:00Z",
  is_editable: false,
  recorded_by: { id: "u2", name: "Nurse Huma" },
  updated_by: { id: "u1", name: "Dr Sana Malik" },
  weight_kg: "64.0",
  reading: null,
  reading_id: null,
};

const contact = (
  n: number,
  status: Contact["status"],
  over: Partial<Contact> = {}
): Contact => ({
  number: n,
  target_week: [12, 20, 26, 30, 34, 36, 38, 40][n - 1],
  target_date: "2026-12-20",
  window: {
    due_from: "2026-12-14",
    due_until: "2026-12-27",
    overdue_until: "2027-01-10",
    missed_from: "2027-01-10",
  },
  status,
  before_booking: false,
  visits: [],
  measurements: null,
  checklist: [
    {
      code: "ifa_supplementation",
      label: "Daily iron and folic acid: supply and use checked",
      recommendation: "WHO ANC 2016 A.2.1",
      recorded: null,
    },
    {
      code: "tobacco_enquiry",
      label: "Asked about tobacco use and second-hand smoke",
      recommendation: "WHO ANC 2016 B.1.5",
      recorded: null,
    },
  ],
  ...over,
});

export const SCHEDULE: AncSchedule = {
  pregnancy_id: "pg1",
  pregnancy_status: "active",
  edd: "2027-02-01",
  as_of: "2026-12-08",
  gestational_age: { weeks: 28, days: 5, display: "28w 5d" },
  booked_on: "2026-08-01",
  booking_contact: 1,
  contacts: [
    contact(1, "done", {
      visits: [{ id: "v0", visited_on: "2026-08-01" }],
      measurements: { blood_pressure: true, weight: false },
      checklist: [
        {
          code: "hb_test",
          label: "Haemoglobin / full blood count for anaemia",
          recommendation: "WHO ANC 2016 B.1.1",
          recorded: "done",
        },
      ],
    }),
    contact(2, "missed", { before_booking: false }),
    contact(3, "overdue"),
    contact(4, "due"),
    contact(5, "upcoming"),
    contact(6, "upcoming"),
    contact(7, "upcoming"),
    contact(8, "upcoming"),
  ],
  checklist_summary: [
    {
      code: "ifa_supplementation",
      label: "Daily iron and folic acid: supply and use checked",
      recommendation: "WHO ANC 2016 A.2.1",
      done_at_contacts: [1],
    },
    {
      code: "hb_test",
      label: "Haemoglobin / full blood count for anaemia",
      recommendation: "WHO ANC 2016 B.1.1",
      done_at_contacts: [1],
    },
  ],
  next_contact: {
    number: 4,
    target_week: 30,
    target_date: "2026-12-20",
    status: "due",
  },
  counts: { done: 1, missed: 1, overdue: 1, due: 1, upcoming: 4 },
  rule: "Windows are MomCare's own rule, not WHO's.",
  sources: {
    contacts: "WHO ANC 2016 recommendation E.7.",
    checklist: "WHO ANC 2016 recommendations as numbered.",
  },
  clinical_review: "Not reviewed by an obstetrician.",
};

export const SCHEDULE_NO_EDD: AncSchedule = {
  ...SCHEDULE,
  edd: null,
  gestational_age: { weeks: null, days: null },
  next_contact: null,
  contacts: SCHEDULE.contacts.map((c) => ({
    ...c,
    status: "unknown",
    target_date: null,
  })),
};

export const WEIGHT: WeightGain = {
  pregnancy_id: "pg1",
  height_cm: "160.0",
  pre_pregnancy_weight_kg: "58.0",
  pre_pregnancy_weight_source: "self_reported",
  bmi: 22.7,
  bmi_category: "normal",
  multiple_pregnancy: false,
  basis: "singleton",
  recommendation: {
    total_gain_kg: { min: "11.5", max: "16.0" },
    weekly_rate_kg: { mean: "0.42", min: "0.35", max: "0.5" },
  },
  first_trimester_gain_kg: { min: "0.5", max: "2.0" },
  missing: [],
  points: [
    {
      visit_id: "v0",
      visited_at: "2026-09-01T05:00:00Z",
      gestational_age_weeks: 16,
      gestational_age_days: 0,
      weight_kg: "61.0",
      gain_kg: "3.0",
      expected_min_kg: "2.0",
      expected_max_kg: "4.5",
      status: "within",
    },
    {
      visit_id: "v1",
      visited_at: "2026-12-01T05:30:00Z",
      gestational_age_weeks: 28,
      gestational_age_days: 3,
      weight_kg: "68.5",
      gain_kg: "10.5",
      expected_min_kg: "7.0",
      expected_max_kg: "9.5",
      status: "above",
    },
  ],
  latest_status: "above",
  affects_risk_score: false,
  sources: [
    "IOM/NRC. Weight Gain During Pregnancy: Reexamining the Guidelines, 2009. Table S-1.",
  ],
  builder_calls: [
    "Builder's call: the band rises in a straight line from 0 kg at conception.",
  ],
  clinical_review: "Not reviewed by an obstetrician.",
};

export const WEIGHT_MISSING: WeightGain = {
  ...WEIGHT,
  height_cm: null,
  pre_pregnancy_weight_kg: null,
  bmi: null,
  bmi_category: null,
  recommendation: null,
  missing: ["height_cm", "pre_pregnancy_weight_kg"],
  points: [
    {
      ...WEIGHT.points[1],
      gain_kg: null,
      expected_min_kg: null,
      expected_max_kg: null,
      status: "unknown",
    },
  ],
  latest_status: "unknown",
};
