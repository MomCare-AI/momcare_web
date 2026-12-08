import type {
  FieldsInput,
  LabReviewDetail,
  ResultInput,
  ReviewResult,
  ReviewStatus,
} from "./types";

/** The server's analyte dictionary (`core/media/ocr/parsers.py`): code, label, the platform's unit. */
export const ANALYTES: { code: string; label: string; unit: string }[] = [
  { code: "hemoglobin", label: "Hemoglobin", unit: "g/dL" },
  { code: "fasting_glucose", label: "Fasting glucose", unit: "mg/dL" },
  { code: "random_glucose", label: "Random glucose", unit: "mg/dL" },
  { code: "glucose", label: "Glucose (timing not stated)", unit: "mg/dL" },
  { code: "hba1c", label: "HbA1c", unit: "%" },
  { code: "ferritin", label: "Ferritin", unit: "ng/mL" },
  { code: "platelets", label: "Platelets", unit: "x10^3/µL" },
  { code: "wbc", label: "White cell count", unit: "x10^3/µL" },
  { code: "tsh", label: "TSH", unit: "mIU/L" },
  { code: "creatinine", label: "Creatinine", unit: "mg/dL" },
];

export const analyteLabel = (code: string) =>
  ANALYTES.find((a) => a.code === code)?.label ?? code.replace(/_/g, " ");

export const STATUS_LABEL: Record<ReviewStatus, string> = {
  pending: "Waiting for review",
  verified: "Verified",
  rejected: "Rejected",
};

export const STATUS_BADGE: Record<ReviewStatus, string> = {
  pending: "mc-badge-medium",
  verified: "mc-badge-stable",
  rejected: "mc-badge-high",
};

export const SOURCE_LABEL = {
  patient_app: "Sent by her from the app",
  staff: "Uploaded by staff",
} as const;

/** The OCR worker's state, in words. A report that cannot be read is typed in by hand. */
export const READING_STATE: Record<string, string> = {
  queued: "Waiting to be read",
  running: "Being read",
  ready: "Read",
  failed: "Could not be read: type the values from the photo",
};

export const readingState = (s: string | null) =>
  s === null
    ? "No automatic reading: type the values from the photo"
    : (READING_STATE[s] ?? s);

/** A report is still being read while the OCR worker has it. */
export const isReading = (s: string | null) =>
  s === "queued" || s === "running";

export const collectedOn = (f: LabReviewDetail["fields"]): string => {
  const c = f?.collected_on;
  if (!c) return "";
  return typeof c === "string" ? c : (c.value ?? "");
};

/** The form's starting rows, from the server's current fields. */
export const startingRows = (f: LabReviewDetail["fields"]): ReviewResult[] =>
  (f?.results ?? []).map((r) => ({ ...r, value: r.value ?? "" }));

const text = (v: string | null | undefined) =>
  v === undefined || v === null || v === "" ? null : v;

/** What is sent: the platform unit unless the person changed it, ranges only when typed. */
export const toInput = (
  collected: string,
  rows: ReviewResult[]
): FieldsInput => ({
  collected_on: collected.trim() || null,
  results: rows.map((r): ResultInput => ({
    analyte: r.analyte,
    value: String(r.value ?? "").trim(),
    unit: (r.unit ?? "").trim(),
    reference_low: text(r.reference_low?.toString().trim()),
    reference_high: text(r.reference_high?.toString().trim()),
    reference_text: r.reference_text ?? "",
    original_value: text(r.original_value),
    original_unit: text(r.original_unit),
  })),
});

/** `results[2].value` -> row 2's message about its value. */
export function rowErrors(
  fields: Record<string, string[]>
): Record<number, Record<string, string>> {
  const out: Record<number, Record<string, string>> = {};
  for (const [path, msgs] of Object.entries(fields)) {
    const m = /^results(?:\[|\.)(\d+)\]?\.?(\w+)?$/.exec(path);
    if (!m) continue;
    const row = Number(m[1]);
    (out[row] ??= {})[m[2] ?? "row"] = msgs[0];
  }
  return out;
}
