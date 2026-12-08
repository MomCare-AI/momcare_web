export type ConsentPurpose =
  | "family_alerts"
  | "ngo_band_programme"
  | "emergency_location"
  | "document_storage"
  | "ai_meal_recognition";

/** `not_recorded` = she was never asked, which reads as no. */
export type ConsentStatus = "granted" | "withdrawn" | "not_recorded";

export type RecordedVia = "patient_app" | "staff";

export interface Recorder {
  id: string;
  name: string;
  role_code: string;
}

/** Her current answer for one purpose. */
export interface ConsentState {
  purpose: ConsentPurpose;
  label: string;
  status: ConsentStatus;
  /** A feature that needs the consent runs only while this is true. */
  granted: boolean;
  /** The wording she agreed to. */
  text_version: string | null;
  current_text_version: string;
  changed_at: string | null;
  recorded_via: RecordedVia | null;
  recorded_by: Recorder | null;
}

export interface ConsentChange extends ConsentState {
  /** false when the same answer and wording were already on record. */
  changed: boolean;
}

export interface ConsentHistoryRow {
  id: string;
  purpose: ConsentPurpose;
  status: "granted" | "withdrawn";
  /** Empty for her first answer. */
  previous_status: string;
  text_version: string;
  recorded_via: RecordedVia;
  recorded_by: Recorder | null;
  note: string;
  created_at: string;
}

export interface ConsentInput {
  purpose: ConsentPurpose;
  status: "granted" | "withdrawn";
  note?: string;
}

export interface EmergencyContact {
  id: string;
  name: string;
  relation: string;
  phone: string;
  email: string;
  is_primary: boolean;
  order: number;
  created_at: string;
  updated_at: string;
}

export interface ContactInput {
  name: string;
  relation: string;
  phone: string;
  email?: string;
  is_primary?: boolean;
}

export type ContactChanges = Partial<ContactInput>;

export interface DeactivateInput {
  reason?: string;
}
