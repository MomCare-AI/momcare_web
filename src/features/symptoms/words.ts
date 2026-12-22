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

/** The server keeps two decimals ("97.00"); the zeros were never measured. */
const figure = (value: string | number) =>
  /^-?\d+\.\d+$/.test(String(value)) ? String(Number(value)) : String(value);

/**
 * The values she had when she reported, name and figure apart. The two halves of a blood pressure are one
 * value, as staff read it; unknown keys keep their own name.
 */
export function snapshotValues(
  s: VitalsSnapshot
): { key: string; label: string; value: string }[] {
  const { systolic_bp: high, diastolic_bp: low } = s.values;
  const pair = high !== undefined && low !== undefined;
  return Object.entries(s.values).flatMap(([key, value]) => {
    if (pair && key === "diastolic_bp") return [];
    if (pair && key === "systolic_bp")
      return [
        {
          key: "blood_pressure",
          label: "Blood pressure",
          value: `${figure(high)}/${figure(low)} mmHg`,
        },
      ];
    const w = VITAL_WORDS[key];
    return [
      {
        key,
        label: w?.label ?? key.replace(/_/g, " "),
        value: w ? `${figure(value)} ${w.unit}` : figure(value),
      },
    ];
  });
}

export const SOURCE_WORDS: Record<string, string> = {
  manual: "typed in by staff",
  device: "from her band",
  lab_report: "from a lab report",
};
