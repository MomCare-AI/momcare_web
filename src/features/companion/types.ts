/** One baby-movement log she kept in her app, as the care team reads it. */
export interface MovementLog {
  id: string;
  started_at: string;
  duration_minutes: number | null;
  /** Her own count, if she kept one. Never compared with anything. */
  movements_counted: number | null;
  pattern: "as_usual" | "less_than_usual" | "none";
  pattern_display: string;
  note: string;
  /** `28w 3d`, as the server writes it. */
  gestational_age: string | null;
  /** A reduced pattern filed the danger sign (a symptom alert). */
  reported_as_danger_sign: boolean;
  created_at: string;
  symptom_report_id: string | null;
  alert_id: string | null;
}

export interface ContractionNumbers {
  count: number;
  durations_seconds: number[];
  /** Start of one contraction to the start of the next. */
  intervals_seconds: number[];
  average_duration_seconds: number | null;
  average_interval_seconds: number | null;
  session_minutes: number | null;
}

/** A contraction-timer session. Arithmetic only: the server draws no conclusion from the numbers. */
export interface ContractionSession {
  id: string;
  started_at: string;
  ended_at: string;
  contractions: { start: string; end: string }[];
  numbers: ContractionNumbers;
  note: string;
  gestational_age: string | null;
  before_37_weeks: boolean | null;
  created_at: string;
  numbers_note: string;
}

export interface PlanContact {
  name: string;
  relation: string;
  phone: string;
}

export interface PlanItem {
  code: string;
  label: string;
}

/** Her birth plan, once she has written one. */
export interface BirthPlan {
  exists: true;
  id: string;
  planned_place: string;
  planned_place_display: string;
  planned_facility_name: string;
  attendant: string;
  attendant_display: string;
  attendant_name: string;
  transport: string;
  transport_display: string;
  transport_contact_name: string;
  transport_contact_phone: string;
  money_set_aside: "yes" | "partly" | "no" | null;
  blood_donor_name: string;
  blood_donor_phone: string;
  blood_donor_note: string;
  companion_name: string;
  companion_phone: string;
  items_ready: PlanItem[];
  items_missing: PlanItem[];
  danger_signs_read: boolean;
  danger_signs_read_at: string | null;
  emergency_contacts: PlanContact[];
  /** Would her SOS reach a verified NGO's ambulance? `null` = her area is not known. */
  ambulance_cover: boolean | null;
  other_arrangements: string;
  edited_at: string | null;
  reviewed: boolean;
  reviewed_at: string | null;
  review_note: string;
  changed_since_review: boolean;
  attached_to_pregnancy: boolean;
  sources: string[];
  pregnancy_id: string | null;
  reviewed_by: { id: string; name: string } | null;
}
