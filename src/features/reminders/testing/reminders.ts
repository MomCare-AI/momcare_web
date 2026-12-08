import type { Reminder, Reminders } from "../types";

/** The hospital's own clock: Pakistan is five hours ahead of UTC all year. */
export const ZONE = "Asia/Karachi";

export const STAFF = [
  {
    id: "st1",
    user_id: "u1",
    full_name: "Dr Sana Malik",
    role_name: "Provider",
    is_active: true,
    is_user_active: true,
  },
  {
    id: "st2",
    user_id: "u2",
    full_name: "Nurse Huma",
    role_name: "Nurse",
    is_active: true,
    is_user_active: true,
  },
];

const base = {
  history: [],
  open_task: null,
  current_action: null,
  actions_allowed: true,
  phase: "antenatal" as const,
};

export const GDM: Reminder = {
  ...base,
  code: "gdm_screen",
  label: "Gestational diabetes screen (24-28 weeks)",
  purpose:
    "Screen for gestational diabetes between 24+0 and 28+6 weeks. Only a clinician marks it done.",
  state: "due",
  reason: null,
  window: {
    from: "24 weeks",
    until: "28 weeks 6 days",
    from_date: "2026-11-02",
    until_date: "2026-12-12",
    after_window: "overdue",
  },
  care_activity: "gdm_screen_due",
  context: {
    glucose_readings: [
      {
        id: "r1",
        recorded_at: "2026-12-05T04:00:00Z",
        blood_glucose_mg_dl: 112,
        glucose_context: "fasting",
        source: "manual",
      },
    ],
    glucose_lab_results: [
      {
        id: "lab1",
        analyte: "fasting_glucose",
        value: "5.100000",
        unit: "mmol/L",
        collected_on: "2026-12-03",
        glucose_context: "fasting",
      },
    ],
    note: "Possible evidence only: a glucose value never marks the screen done or classifies it.",
  },
  never_does:
    "Never orders a test and never marks itself done from a glucose value.",
  sources: ["ADA-25", "WHO-ANC16"],
};

export const ASPIRIN: Reminder = {
  ...base,
  code: "aspirin_review",
  label: "Low-dose aspirin eligibility review (12-19 weeks)",
  purpose: "Review pre-eclampsia risk between 12+0 and 19+6 weeks.",
  state: "missed",
  reason: null,
  window: {
    from: "12 weeks",
    until: "19 weeks 6 days",
    from_date: "2026-09-07",
    until_date: "2026-10-17",
    after_window: "missed",
  },
  care_activity: "aspirin_review_due",
  context: {
    high_risk_factors: [
      { field: "chronic_hypertension", label: "Chronic hypertension" },
    ],
    unanswered_factors: [
      { field: "diabetes", label: "Diabetes (type 1 or 2) before pregnancy" },
    ],
  },
  never_does: "Never prescribes: recording a decision creates no medicine.",
  sources: ["WHO-PE21"],
};

export const TD: Reminder = {
  ...base,
  code: "td_vaccination",
  label: "Tetanus (TT/Td) vaccination",
  purpose:
    "From booking until a dose series is recorded complete or not needed.",
  state: "next_dose_scheduled",
  reason: "Next dose entered for 05 Jan 2027.",
  window: null,
  care_activity: "td_due",
  context: {
    doses: [
      { dose_number: 1, done_on: "2026-12-01", next_due_on: "2027-01-05" },
    ],
  },
  current_action: {
    id: "a1",
    code: "td_vaccination",
    action: "done",
    done_on: "2026-12-01",
    deferred_until: null,
    dose_number: 1,
    next_due_on: "2027-01-05",
    lab_result_id: null,
    note: "Left arm.",
    recorded_by: { id: "u1", name: "Dr Sana Malik" },
    // 05:00 UTC = 10:00 on the hospital's clock.
    created_at: "2026-12-01T05:00:00Z",
  },
  history: [
    {
      id: "a1",
      code: "td_vaccination",
      action: "done",
      done_on: "2026-12-01",
      deferred_until: null,
      dose_number: 1,
      next_due_on: "2027-01-05",
      lab_result_id: null,
      note: "Left arm.",
      recorded_by: { id: "u1", name: "Dr Sana Malik" },
      created_at: "2026-12-01T05:00:00Z",
    },
    {
      id: "a0",
      code: "td_vaccination",
      action: "deferred",
      done_on: null,
      deferred_until: "2026-11-30",
      dose_number: null,
      next_due_on: null,
      lab_result_id: null,
      note: "",
      recorded_by: null,
      created_at: "2026-11-20T05:00:00Z",
    },
  ],
  never_does: "Never schedules a dose or orders a vaccine.",
  sources: ["WHO-TT17", "PK-EPI"],
};

export const IFA: Reminder = {
  ...base,
  code: "ifa_counselling",
  label: "Iron and folic acid counselling",
  purpose: "Counsel on daily iron and folic acid.",
  state: "overdue",
  reason: null,
  window: null,
  care_activity: "ifa_review_due",
  context: {},
  open_task: {
    id: "t1",
    status: "open",
    priority: "soon",
    due_at: "2099-01-05T04:30:00Z",
  },
  never_does: "Never prescribes a supplement.",
  sources: [],
};

export const PNC: Reminder = {
  ...base,
  code: "pnc_contact_due",
  label: "WHO postnatal contact",
  purpose: "At least four postnatal contacts.",
  state: "not_yet",
  reason: "Next: postnatal contact 2 (48 to 72 hours).",
  window: null,
  care_activity: "postnatal_contact_due",
  context: {
    next_contact: { number: 2, label: "48 to 72 hours", status: "upcoming" },
  },
  actions_allowed: false,
  phase: "postnatal" as const,
  never_does: "Derived from her visits; nothing to record here.",
  sources: ["WHO-PNC22"],
};

export const REMINDERS: Reminders = {
  pregnancy_id: "pg1",
  as_of: "2026-12-08",
  gestational_age: { weeks: 28, days: 5, display: "28w 5d" },
  phase: "antenatal",
  reminders: [GDM, ASPIRIN, TD, IFA, PNC],
  sources: {
    "ADA-25":
      "American Diabetes Association. Standards of Care in Diabetes, 2025.",
    "WHO-ANC16": "WHO recommendations on antenatal care, 2016.",
    "WHO-PE21": "WHO recommendation on antiplatelet agents, 2021.",
  },
  affects_risk_score: false,
  never_prescribes: true,
  clinical_review: "Not reviewed by an obstetrician.",
};
