/** Danger-sign reports from patients: `/api/symptom-reports/…`. Staff read them; only she can write one. */

export type Severity = "emergency" | "urgent" | "none";

export interface SignShown {
  code: string;
  label_en: string;
  label_ur: string;
  severity: Severity;
  source: string;
  phases: string[];
}

/** Her latest reading as it stood when she reported, or null when she had none. */
export interface VitalsSnapshot {
  reading_id: string;
  recorded_at: string;
  source: string;
  values: Record<string, string | number>;
  final_risk_level: string | null;
}

export interface SymptomReport {
  id: string;
  patient_id: string;
  pregnancy_id: string;
  patient_name: string;
  signs: SignShown[];
  note: string;
  severity: Severity;
  severity_display: string;
  vitals_snapshot: VitalsSnapshot | null;
  alert_id: string | null;
  alert_status: string | null;
  alert_level: string | null;
  reported_at: string;
}

export interface SymptomFilters {
  patient: string;
  severity: Severity | "";
  from: string;
  to: string;
  mine: boolean;
  page: number;
}
