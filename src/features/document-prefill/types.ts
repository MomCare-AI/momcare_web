/**
 * Reading an ID card or a pregnancy record to fill in the enrolment form.
 * Contract: `POST /api/document-extractions/` (multipart `file` + `purpose`) answers 202 with the job and the
 * stored file; `GET /api/document-extractions/{id}/` is polled until the job is finished.
 */

export type PrefillPurpose = "id_document" | "pregnancy_record";

/** queued and running are the same to the person: still reading. */
export type ExtractionStatus = "queued" | "running" | "ready" | "failed";

/** One value the reader found, with how sure it was and the text it came from. */
export interface ExtractedField {
  value: string | number;
  /** 0 to 1. */
  confidence: number;
  page?: number;
  box?: number[];
  /** True when the server wants a person to look closely: low confidence, or a value outside its rules. */
  needs_attention: boolean;
  source_text: string;
  /** A note such as "converted from mmol/L". */
  note?: string;
  /** Lab values only. */
  unit?: string;
}

export interface Extraction {
  id: string;
  /** The stored, still unattached file: saving the enrolment attaches it (with her consent) or removes it. */
  document_id: string;
  purpose: PrefillPurpose | "lab_report";
  status: ExtractionStatus;
  fields: Record<string, ExtractedField>;
  error_code: string;
  error: string;
  /** Null once the job is finished. */
  poll_after_ms: number | null;
}

export interface StartedExtraction {
  extraction: Extraction;
}
