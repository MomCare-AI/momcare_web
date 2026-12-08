import type { Severity, VitalsSnapshot } from "./types";

export const SEVERITY_BADGE: Record<Severity, string> = {
  emergency: "mc-badge-high",
  urgent: "mc-badge-medium",
  none: "mc-badge-neutral",
};

export const SEVERITY_LABEL: Record<Severity, string> = {
  emergency: "Emergency",
  urgent: "Urgent",
  none: "No danger sign",
};

/** What a reading's keys mean, with the unit staff expect beside the number. */
const VITAL_WORDS: Record<string, { label: string; unit: string }> = {
  systolic_bp: { label: "Systolic BP", unit: "mmHg" },
  diastolic_bp: { label: "Diastolic BP", unit: "mmHg" },
  heart_rate: { label: "Heart rate", unit: "bpm" },
  body_temp_f: { label: "Temperature", unit: "°F" },
  hemoglobin: { label: "Hemoglobin", unit: "g/dL" },
  blood_glucose: { label: "Blood glucose", unit: "mg/dL" },
  spo2: { label: "SpO₂", unit: "%" },
  respiratory_rate: { label: "Respiratory rate", unit: "/min" },
  stress_score: { label: "Stress", unit: "/10" },
  phys_activity_score: { label: "Activity", unit: "/10" },
  age: { label: "Age", unit: "years" },
};

/** The values she had when she reported, one phrase each; unknown keys keep their own name. */
export function snapshotValues(s: VitalsSnapshot): string[] {
  return Object.entries(s.values).map(([key, value]) => {
    const w = VITAL_WORDS[key];
    return w
      ? `${w.label} ${value} ${w.unit}`
      : `${key.replace(/_/g, " ")} ${value}`;
  });
}

export const SOURCE_WORDS: Record<string, string> = {
  manual: "typed in by staff",
  device: "from her band",
  lab_report: "from a lab report",
};
