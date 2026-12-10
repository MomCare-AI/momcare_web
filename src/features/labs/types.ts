/** Lab reports a clinician verifies: `/api/lab-reviews/…` and `/api/lab-results/…`, as the server sends them. */

export type ReviewStatus = "pending" | "verified" | "rejected";

export interface PersonRef {
  id: string;
  name: string;
}

export interface ReviewPatient {
  id: string;
  full_name: string;
  date_of_birth: string | null;
  mrn: string | null;
}

export interface LabReviewRow {
  id: string;
  patient: ReviewPatient;
  pregnancy_id: string | null;
  document_id: string;
  extraction_id: string | null;
  /** queued | running | ready | failed (the OCR worker's state), or null with no extraction. */
  extraction_status: string | null;
  source: "patient_app" | "staff";
  status: ReviewStatus;
  status_display: string;
  uploaded_by: PersonRef | null;
  reviewed_by: PersonRef | null;
  reviewed_at: string | null;
  reject_reason: string;
  /** Set when the automatic checks after reading sent the report back (no clinician involved). */
  auto_check: "" | "unreadable" | "no_results" | "name_mismatch";
  /** Null until the checks after reading have run; the review page keeps refreshing until then. */
  checked_at: string | null;
  created_at: string;
}

/** One analyte as the form shows it. Values are text so what was printed is never rounded. */
export interface ReviewResult {
  analyte: string;
  label?: string;
  value: string | null;
  unit: string;
  original_value?: string | null;
  original_unit?: string | null;
  reference_low?: string | null;
  reference_high?: string | null;
  reference_text?: string | null;
  glucose_context?: string;
  /** Only on what OCR read; gone once a clinician has saved their copy. */
  confidence?: number;
  needs_attention?: boolean;
  note?: string;
  page?: number | null;
}

export interface ReviewFields {
  /** OCR gives `{value, ...}`; a clinician's saved copy gives a plain date or null. */
  collected_on?:
    string | null | { value: string; needs_attention?: boolean; note?: string };
  results: ReviewResult[];
  patient_name?: { value: string } | null;
}

export interface ExtractionInfo {
  id: string;
  status: string;
  engine: string;
  error_code: string;
  error: string;
  finished_at: string | null;
}

export interface LabResult {
  id: string;
  patient_id: string;
  pregnancy_id: string | null;
  lab_review_id: string | null;
  source_document_id: string | null;
  analyte: string;
  analyte_label: string;
  value: string;
  unit: string;
  original_value: string | null;
  original_unit: string | null;
  reference_low: string | null;
  reference_high: string | null;
  reference_text: string;
  /** Against the report's own printed range; null when none was printed. */
  out_of_reference: boolean | null;
  collected_on: string;
  glucose_context: string;
  verified_by: PersonRef | null;
  verified_at: string;
  vital_reading_id: string | null;
}

export interface FileLink {
  url: string;
  expires_in: number;
  mime_type: string;
  filename: string;
}

export interface VerifiedReading {
  id: string;
  recorded_at: string;
  hemoglobin: string | null;
  blood_glucose: string | null;
  glucose_context: string;
  /** The vital signs the report printed, when it printed them. */
  systolic_bp?: string | null;
  diastolic_bp?: string | null;
  heart_rate?: string | null;
  respiratory_rate?: string | null;
  body_temp_f?: string | null;
  spo2?: string | null;
  risk_assessment_id: string | null;
  final_risk_level: string | null;
}

export interface LabReviewDetail extends LabReviewRow {
  fields: ReviewFields;
  name_on_report: string | null;
  /** The server's comparison of the report's name with hers. */
  name_check: "match" | "mismatch" | "unclear" | "not_found";
  extraction: ExtractionInfo | null;
  edited_by: PersonRef | null;
  edited_at: string | null;
  results: LabResult[];
  /** A fresh 5-minute link to the photo or PDF, or null when there is no file. */
  file_link: FileLink | null;
  /** Only in the answer to Verify. */
  reading?: VerifiedReading | null;
  reading_note?: string;
}

export interface TrendPoint {
  collected_on: string;
  value: string;
  unit: string;
  out_of_reference: boolean | null;
  lab_result_id: string;
}

export interface Trend {
  analyte: string;
  label: string;
  unit: string;
  count: number;
  points: TrendPoint[];
}

/** What goes to the server when a clinician saves or verifies. */
export interface ResultInput {
  analyte: string;
  value: string;
  unit: string;
  reference_low: string | null;
  reference_high: string | null;
  reference_text: string;
  original_value: string | null;
  original_unit: string | null;
}

export interface FieldsInput {
  collected_on: string | null;
  results: ResultInput[];
}

export interface ReviewFilters {
  status: ReviewStatus | "";
  mine: boolean;
  patient: string;
  page: number;
}
