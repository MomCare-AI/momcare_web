/**
 * Shapes of the server-built reports (backend Phase 12, 17, 18, 23).
 *
 * A rate the server could not compute (nothing to divide by) arrives as
 * `null`, never 0: every reader of these types must show it as "—".
 * Counts of 1–4 in the mental-health block arrive as the text "<5".
 */

export interface ReportPeriod {
  from: string;
  to: string;
  days?: number;
  timezone: string;
}

export interface ReportScopeInfo {
  /** null = every branch of the hospital. */
  location_ids: string[] | null;
}

export interface ReportFilters {
  from: string;
  to: string;
  /** "" = every branch the caller may read. */
  location: string;
}

/** A count that may be hidden as "<5" to protect small groups. */
export type MaybeSmall = number | string;

export interface RiskCurrent {
  low: number;
  medium: number;
  high: number;
  not_assessed: number;
  total: number;
  needing_attention: number;
}

export interface TrendPoint {
  month: string;
  new_pregnancies: number;
  new_patients: number;
  transferred_in: number;
  transferred_out: number;
}

export interface TimeSpread {
  median_minutes: number | null;
  p90_minutes: number | null;
}

export interface StaffWorkloadRow {
  staff_id: string;
  user_id: string;
  name: string;
  role: string;
  active_patients: number;
  alerts_acknowledged: number;
}

export interface ExecutiveReport {
  period: ReportPeriod;
  scope: ReportScopeInfo;
  generated_at: string;
  risk: {
    current: RiskCurrent;
    period: {
      assessments: number;
      by_final_level: { low: number; medium: number; high: number };
      level_changes: number;
      flagged_low_confidence: number;
      raised_by_safety_net: number;
      pregnancies_by_peak_level: { low: number; medium: number; high: number };
    };
  };
  enrolment: {
    trend: TrendPoint[];
    totals: {
      new_pregnancies: number;
      new_patients: number;
      transferred_in: number;
      transferred_out: number;
    };
    active_pregnancies_now: number;
    pregnancies_by_status: Record<string, number>;
  };
  alerts: {
    raised: number;
    by_level: Record<string, number>;
    by_source: Record<string, number>;
    acknowledged: number;
    resolved: number;
    still_open: number;
    by_resolution: Record<string, number>;
    time_to_acknowledge: TimeSpread & { alerts: number };
    escalations_by_tier: Record<string, number>;
    alerts_that_reached_tier: Record<string, number>;
    live_now: unknown;
  };
  staff_workload: {
    members: StaffWorkloadRow[];
    active_pregnancies_without: Record<string, number>;
    care_team_assignments: Record<string, number>;
    alerts_acknowledged_by_others: number;
  };
  device_coverage: {
    patient_days: number;
    band_reading_days: number;
    any_reading_days: number;
    band_coverage_percent: number | null;
    any_reading_coverage_percent: number | null;
    active_pregnancies_with_band_now: number;
  };
  lab_reviews: {
    submitted: number;
    verified: number;
    rejected: number;
    pending_now: number;
    submit_to_verify: {
      reviews: number;
      median_hours: number | null;
      p90_hours: number | null;
    };
  };
  appointments: {
    by_status: Record<string, number>;
    kept: number;
    no_show: number;
    kept_percent: number | null;
    past_still_unmarked: number;
  };
  births: {
    births: number;
    by_mode: Record<string, number>;
    caesarean_percent: number | null;
    babies: number;
    by_outcome: Record<string, number>;
    low_birth_weight: {
      babies: number;
      of_weighed: number;
      percent: number | null;
      line_g: number;
    };
    pnc_within_24h: { births: number; of: number; percent: number | null };
    pnc_48_72h: { births: number; of: number; percent: number | null };
    definition: string;
  };
  mental_health_screening: {
    screenings: MaybeSmall;
    positive: MaybeSmall;
    self_harm_answers: MaybeSmall;
    positive_followed_up: MaybeSmall;
    note: string;
  };
  notes: string[];
}

export interface AncIndicator {
  code: string;
  name: string;
  computable: true;
  definition: string;
  numerator: number;
  denominator: number;
  percent: number | null;
  excluded: Record<string, number>;
  sources: string[];
  notes: string;
  contacts?: number;
  contacts_with_bp?: number;
}

export interface AncNotComputable {
  code: string;
  name: string;
  computable: false;
  sources: string[];
  reason: string;
}

export interface AncReport {
  period: { from: string; to: string; timezone: string };
  scope: ReportScopeInfo;
  generated_at: string;
  cohort: { definition: string; pregnancies: number; without_edd: number };
  indicators: AncIndicator[];
  not_computable: AncNotComputable[];
  /** Citation text by source code (WHO-ANC16 → the full reference). */
  sources: Record<string, string>;
  notes: string[];
}

export type GroupBy = "clinician" | "location" | "level" | "source";

export interface AlertResponseRow {
  alerts: number;
  acknowledged: number;
  time_to_acknowledge: TimeSpread;
  resolved_by_clinician: number;
  time_to_resolve: TimeSpread;
  resolved_by_recovery: number;
  resolved_without_acknowledgement: number;
  still_open: number;
  highest_tier: number | null;
  reached_tier_3: number;
}

export interface AlertResponseGroup extends AlertResponseRow {
  key: string | null;
  label: string;
}

export interface AlertResponseReport {
  period: ReportPeriod;
  scope: ReportScopeInfo;
  group_by: GroupBy;
  generated_at: string;
  totals: AlertResponseRow;
  groups: AlertResponseGroup[];
  definitions: Record<string, string>;
  notes: string[];
}

export type ExportReportKind =
  | "executive"
  | "anc_indicators"
  | "patient_list"
  | "alert_response"
  | "audit_log"
  | "consent_report";

export type ExportFormat = "csv" | "pdf";

export type ExportStatus =
  "queued" | "running" | "ready" | "failed" | "expired";

export interface ExportFiltersSent {
  from?: string;
  to?: string;
  location?: string | null;
  group_by?: GroupBy;
}

export interface ReportExportRow {
  id: string;
  report: ExportReportKind;
  format: ExportFormat;
  filters: ExportFiltersSent;
  status: ExportStatus;
  error: string;
  row_count: number | null;
  created_at: string;
  finished_at: string | null;
  expires_at: string | null;
  size_bytes: number | null;
  filename: string;
  download: {
    url: string;
    expires_in: number;
    mime_type: string;
    filename: string;
  } | null;
}

export interface ExportRequest {
  report: ExportReportKind;
  format: ExportFormat;
  filters: ExportFiltersSent;
}

export interface PopulationInsight {
  id: string;
  day: string;
  status: "pending" | "ready";
  source: "ai" | "statistics" | "";
  content: string;
  stats: Record<string, unknown> | null;
  model_used: string;
  generated_at: string | null;
}
