/** Band make/model catalogue and its evidence (`/api/platform-admin/device-models/`). */

export const VITAL_CODES = [
  "heart_rate",
  "spo2",
  "temperature",
  "respiratory_rate",
  "blood_pressure",
  "stress",
  "activity",
  "steps",
  "sleep",
] as const;
export type VitalCode = (typeof VITAL_CODES)[number];

/** The words a platform admin reads for each vital code. */
export const VITAL_LABEL: Record<VitalCode, string> = {
  heart_rate: "Heart rate",
  spo2: "Blood oxygen",
  temperature: "Temperature",
  respiratory_rate: "Breathing rate",
  blood_pressure: "Blood pressure",
  stress: "Stress",
  activity: "Activity",
  steps: "Steps",
  sleep: "Sleep",
};

export interface DeviceModel {
  id: string;
  manufacturer: string;
  model_name: string;
  vitals_supported: string[];
  /** Read-only: true while an evidence-backed validation is active. */
  clinically_validated: boolean;
  /** Firmware versions the active validations cover; empty on a validated entry = any firmware. */
  validated_firmware?: string[];
  active_validations?: number;
  /** Active and clinically validated. */
  is_approved: boolean;
  notes: string;
  is_active: boolean;
  /** Bands registered with it, all hospitals. */
  device_count: number;
  created_at: string;
  updated_at: string;
}

/** The writable fields; `clinically_validated` is never sent (the server refuses it). */
export interface DeviceModelInput {
  manufacturer: string;
  model_name: string;
  vitals_supported: string[];
  notes: string;
  is_active?: boolean;
}

export type EvidenceKind = "calibration_report" | "published_study";

export interface DeviceValidation {
  id: string;
  device_model: string;
  firmware_version: string;
  evidence_kind: EvidenceKind;
  evidence_reference: string;
  /** The calibration report frozen when it was granted; empty for a study. */
  evidence_summary: Record<string, unknown>;
  vitals_covered: string[];
  note: string;
  is_active: boolean;
  validated_by_email: string | null;
  validated_at: string;
  revoked_at: string | null;
  revoked_by_email: string | null;
  revoke_reason: string;
}

export interface ValidationInput {
  firmware_version: string;
  evidence_kind: EvidenceKind;
  /** A published study only: authors, journal, year, DOI (20+ characters). */
  evidence_reference?: string;
  vitals_covered: string[];
  /** A published study needs 20+ characters on why it applies; optional for a report. */
  note?: string;
}

export interface Criterion1 {
  max_abs_bias: number;
  max_sd: number;
  min_pairs: number;
  min_subjects: number;
  /** true / false, or null when not judged. */
  met: boolean | null;
  reason: string;
}

export interface AgreementStats {
  n: number;
  bias: number | null;
  sd: number | null;
  loa_lower: number | null;
  loa_upper: number | null;
  mean_abs_diff: number | null;
  /** Share (%) of pairs within 5, 10 and 15 mmHg (or bpm). */
  within: Record<string, number | null>;
  criterion_1?: Criterion1 | null;
  criterion?: null;
}

export type ScreeningResult = "pass" | "fail" | "insufficient_data";

/** How bands of one model agree with reference cuffs, across every hospital. Counts only. */
export interface CalibrationReport {
  scope: "platform";
  device_model: { id: string; name: string };
  firmware: string | null;
  firmware_pooled: boolean;
  firmware_seen: { firmware: string; checks: number }[];
  standard: {
    name: string;
    title: string;
    criterion: string;
    minimum_sample: string | number;
    statement: string;
  };
  difference: string;
  counts: {
    checks: number;
    matched: number;
    unmatched: number;
    voided: number;
    bp_pairs: number;
    bp_subjects: number;
    heart_rate_pairs: number;
    hospitals: number;
  };
  systolic: AgreementStats;
  diastolic: AgreementStats;
  heart_rate: AgreementStats;
  bp_gap_seconds: { median: number | null; max: number | null };
  screening_result: ScreeningResult;
}
