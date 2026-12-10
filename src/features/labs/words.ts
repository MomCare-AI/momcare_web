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
  // Vital signs a report can print. Verify puts them into the one reading it makes.
  { code: "systolic_bp", label: "Systolic BP", unit: "mmHg" },
  { code: "diastolic_bp", label: "Diastolic BP", unit: "mmHg" },
  { code: "heart_rate", label: "Heart rate", unit: "bpm" },
  { code: "respiratory_rate", label: "Respiratory rate", unit: "/min" },
  { code: "temperature", label: "Temperature", unit: "°F" },
  { code: "spo2", label: "SpO2", unit: "%" },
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

/**
 * A report waiting this long was probably never picked up. A normal reading
 * takes seconds and a ten-page PDF about two minutes; the server stops a job
 * at four.
 */
export const STUCK_AFTER_MS = 4 * 60 * 1000;

/** What the review screen tells the person about the automatic reading. */
export interface ReadingNotice {
  tone: "info" | "warn" | "error";
  text: string;
}

const RECOGNISED_TESTS =
  "haemoglobin, glucose, HbA1c, ferritin, platelets, white cell count, TSH, creatinine, blood pressure, heart rate, respiratory rate, temperature and oxygen saturation";

/**
 * Says why the form may be empty, so an empty form never looks like "the
 * reading did nothing": still waiting, waiting too long (the reading service
 * is probably off or busy), no text found in the photo, read but nothing it
 * recognises, or failed. Null when there is nothing to say (values were found,
 * or a clinician has already decided or edited).
 */
export const readingNotice = (
  review: LabReviewDetail,
  now: number
): ReadingNotice | null => {
  if (review.status !== "pending") return null;
  const state = review.extraction_status;
  if (state === null) return null;

  if (isReading(state)) {
    const waited = now - Date.parse(review.created_at);
    if (Number.isFinite(waited) && waited > STUCK_AFTER_MS) {
      const minutes = Math.round(waited / 60000);
      return {
        tone: "warn",
        text: `This report has waited ${minutes} minutes to be read, which is longer than a reading takes. The reading service may be busy or switched off. Type the values from the photo, and tell the platform administrator if reports keep stopping here.`,
      };
    }
    return {
      tone: "info",
      text: "This report is still being read. The values will appear here in a moment; you can also type them from the photo.",
    };
  }

  if (state === "failed") {
    return {
      tone: "error",
      text: `${review.extraction?.error || "The report could not be read automatically."} Type the values from the photo.`,
    };
  }

  if (review.extraction?.error_code === "no_text") {
    return {
      tone: "warn",
      text: `${review.extraction.error || "No text was found in this photo."} Type the values from the photo, or ask for a clearer one.`,
    };
  }

  if ((review.fields?.results ?? []).length === 0 && !review.edited_at) {
    return {
      tone: "warn",
      text: `The report was read, but none of the tests this system picks up by itself were found in it (${RECOGNISED_TESTS}). Add the values you need from the photo.`,
    };
  }
  return null;
};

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

/** A stored decimal as a person writes it: "245.00" -> "245", "10.60" -> "10.6".
 * The server keeps two decimal places; the zeros were never printed on her report.
 * Display only: anything that is not a plain decimal is shown as it came. */
export function labNumber(value: string | null | undefined): string {
  if (value == null) return "";
  return /^-?\d+\.\d+$/.test(value)
    ? value.replace(/0+$/, "").replace(/\.$/, "")
    : value;
}
