import type {
  AlertResponseReport,
  AlertResponseRow,
  AncReport,
  ExecutiveReport,
  PopulationInsight,
  ReportExportRow,
} from "../types";

/** Written to match what backend `reports/executive.py` builds. */
export const EXECUTIVE: ExecutiveReport = {
  period: {
    from: "2026-06-01",
    to: "2026-12-08",
    days: 191,
    timezone: "Asia/Karachi",
  },
  scope: { location_ids: null },
  generated_at: "2026-12-08T10:00:00Z",
  risk: {
    current: {
      low: 30,
      medium: 8,
      high: 4,
      not_assessed: 3,
      total: 45,
      needing_attention: 12,
    },
    period: {
      assessments: 410,
      by_final_level: { low: 350, medium: 40, high: 20 },
      level_changes: 17,
      flagged_low_confidence: 6,
      raised_by_safety_net: 9,
      pregnancies_by_peak_level: { low: 25, medium: 10, high: 5 },
    },
  },
  enrolment: {
    trend: [
      {
        month: "2026-11",
        new_pregnancies: 7,
        new_patients: 6,
        transferred_in: 1,
        transferred_out: 0,
      },
      {
        month: "2026-12",
        new_pregnancies: 2,
        new_patients: 2,
        transferred_in: 0,
        transferred_out: 1,
      },
    ],
    totals: {
      new_pregnancies: 9,
      new_patients: 8,
      transferred_in: 1,
      transferred_out: 1,
    },
    active_pregnancies_now: 42,
    pregnancies_by_status: { active: 42, delivered: 12, miscarriage: 0 },
  },
  alerts: {
    raised: 25,
    by_level: { medium: 15, high: 10 },
    by_source: { vitals: 20, symptom: 5 },
    acknowledged: 22,
    resolved: 18,
    still_open: 7,
    by_resolution: { recovered: 8, handled: 10 },
    time_to_acknowledge: { alerts: 22, median_minutes: 14.5, p90_minutes: 95 },
    escalations_by_tier: { "2": 4, "3": 1 },
    alerts_that_reached_tier: { "2": 5, "3": 1 },
    live_now: {},
  },
  staff_workload: {
    members: [
      {
        staff_id: "st1",
        user_id: "u1",
        name: "Dr Sana Malik",
        role: "provider",
        active_patients: 20,
        alerts_acknowledged: 11,
      },
    ],
    active_pregnancies_without: { provider: 2, nurse: 5, care_manager: 9 },
    care_team_assignments: { provider: 40, nurse: 37, care_manager: 33 },
    alerts_acknowledged_by_others: 3,
  },
  device_coverage: {
    patient_days: 0,
    band_reading_days: 0,
    any_reading_days: 0,
    band_coverage_percent: null,
    any_reading_coverage_percent: null,
    active_pregnancies_with_band_now: 0,
  },
  lab_reviews: {
    submitted: 12,
    verified: 9,
    rejected: 1,
    pending_now: 2,
    submit_to_verify: { reviews: 9, median_hours: 4.5, p90_hours: null },
  },
  appointments: {
    by_status: { completed: 30, no_show: 0, booked: 4 },
    kept: 30,
    no_show: 0,
    kept_percent: 100,
    past_still_unmarked: 4,
  },
  births: {
    births: 0,
    by_mode: { spontaneous_vaginal: 0, caesarean_elective: 0 },
    caesarean_percent: null,
    babies: 0,
    by_outcome: { live_birth: 0 },
    low_birth_weight: { babies: 0, of_weighed: 0, percent: null, line_g: 2500 },
    pnc_within_24h: { births: 0, of: 0, percent: null },
    pnc_48_72h: { births: 0, of: 0, percent: null },
    definition: "Births recorded here in the period.",
  },
  mental_health_screening: {
    screenings: 14,
    positive: "<5",
    self_harm_answers: "<5",
    positive_followed_up: 0,
    note: "Counts of 1 to 4 are shown as <5. Screening results are for clinicians; not a diagnosis.",
  },
  notes: [
    "Risk levels are the platform's final level (model plus safety net), which an obstetrician has not reviewed.",
  ],
};

export const ANC: AncReport = {
  period: { from: "2026-06-01", to: "2026-12-08", timezone: "Asia/Karachi" },
  scope: { location_ids: null },
  generated_at: "2026-12-08T10:00:00Z",
  cohort: {
    definition: "Pregnancies whose first contact fell in the period.",
    pregnancies: 20,
    without_edd: 2,
  },
  indicators: [
    {
      code: "first_contact_12w",
      name: "First contact by 12 weeks",
      computable: true,
      definition: "Booked at or before 12 weeks.",
      numerator: 9,
      denominator: 18,
      percent: 50,
      excluded: { no_edd: 2 },
      sources: ["WHO-ANC16"],
      notes: "",
    },
    {
      code: "anc_8_contacts",
      name: "At least eight ANC contacts (facility-based)",
      computable: true,
      definition: "Delivered in the period with eight or more visits.",
      numerator: 0,
      denominator: 0,
      percent: null,
      excluded: {},
      sources: ["WHO-ANC16", "LATTOF-2020"],
      notes: "Not population coverage.",
    },
  ],
  not_computable: [
    {
      code: "ultrasound_before_24_weeks",
      name: "Ultrasound scan before 24 weeks",
      computable: false,
      sources: ["LATTOF-2020"],
      reason: "No ultrasound data is collected.",
    },
  ],
  sources: {
    "WHO-ANC16": "WHO recommendations on antenatal care, 2016.",
    "LATTOF-2020": "Lattof et al., BMJ Glob Health 2020.",
  },
  notes: [
    "Facility-based proportions over the pregnancies this hospital holds, not population coverage.",
  ],
};

const row = (over: Partial<AlertResponseRow> = {}): AlertResponseRow => ({
  alerts: 10,
  acknowledged: 9,
  time_to_acknowledge: { median_minutes: 12, p90_minutes: 70 },
  resolved_by_clinician: 6,
  time_to_resolve: { median_minutes: 90, p90_minutes: null },
  resolved_by_recovery: 2,
  resolved_without_acknowledgement: 1,
  still_open: 1,
  highest_tier: 3,
  reached_tier_3: 1,
  ...over,
});

export const ALERT_RESPONSE: AlertResponseReport = {
  period: {
    from: "2026-06-01",
    to: "2026-12-08",
    days: 191,
    timezone: "Asia/Karachi",
  },
  scope: { location_ids: null },
  group_by: "clinician",
  generated_at: "2026-12-08T10:00:00Z",
  totals: row({ alerts: 12 }),
  groups: [
    { key: "u1", label: "Dr Sana Malik", ...row() },
    {
      key: null,
      label: "Not acknowledged",
      ...row({
        alerts: 2,
        acknowledged: 0,
        time_to_acknowledge: { median_minutes: null, p90_minutes: null },
        resolved_by_clinician: 0,
        time_to_resolve: { median_minutes: null, p90_minutes: null },
        reached_tier_3: 0,
      }),
    },
  ],
  definitions: {
    clock: "Durations run from when the alert's escalation ladder started.",
  },
  notes: [
    "Staff names are shown in full: governance data inside one hospital, not patient data.",
  ],
};

export const EXPORT_READY: ReportExportRow = {
  id: "e1",
  report: "executive",
  format: "pdf",
  filters: { from: "2026-06-01", to: "2026-12-08", location: null },
  status: "ready",
  error: "",
  row_count: 120,
  created_at: "2026-12-08T09:00:00Z",
  finished_at: "2026-12-08T09:00:05Z",
  expires_at: "2026-12-09T09:00:05Z",
  size_bytes: 20480,
  filename: "executive.pdf",
  download: {
    url: "https://api.example.test/media/documents/a1/?token=abc",
    expires_in: 300,
    mime_type: "application/pdf",
    filename: "executive.pdf",
  },
};

export const EXPORT_QUEUED: ReportExportRow = {
  ...EXPORT_READY,
  id: "e2",
  report: "alert_response",
  format: "csv",
  status: "queued",
  row_count: null,
  finished_at: null,
  expires_at: null,
  size_bytes: null,
  filename: "",
  download: null,
  filters: {
    from: "2026-06-01",
    to: "2026-12-08",
    location: null,
    group_by: "clinician",
  },
};

export const EXPORT_FAILED: ReportExportRow = {
  ...EXPORT_QUEUED,
  id: "e3",
  report: "anc_indicators",
  status: "failed",
  error: "The report could not be built.",
};

export const INSIGHT_READY: PopulationInsight = {
  id: "i1",
  day: "2026-12-08",
  status: "ready",
  source: "ai",
  content:
    "Most of your patients are in the third trimester and nine need a blood-pressure check.",
  stats: { patients: 14 },
  model_used: "google/gemini-2.5-flash-lite",
  generated_at: "2026-12-08T06:00:00Z",
};

export const INSIGHT_PENDING: PopulationInsight = {
  ...INSIGHT_READY,
  status: "pending",
  content: "",
  stats: null,
  generated_at: null,
  source: "",
  model_used: "",
};
