/**
 * Antenatal visits, the WHO contact schedule and weight gain (backend phases
 * 16 and 17). Written to match `visits/api/serializers.py` and
 * `visits/schedule.py`; a number the server could not work out is null, never 0.
 */

export type VisitKind = "anc" | "pnc";

export type Movements = "felt" | "reduced" | "absent" | "not_asked";
export type Presentation =
  "cephalic" | "breech" | "transverse" | "unknown" | "";
export type Oedema =
  "none" | "feet_ankles" | "legs" | "face_or_generalised" | "";
export type Dipstick =
  "negative" | "trace" | "1+" | "2+" | "3+" | "4+" | "not_tested";
export type ChecklistAnswer =
  "done" | "not_done" | "declined" | "not_applicable";

export interface VisitFlag {
  code: string;
  detail: string;
  /** The citation behind the prompt; null for a plain statement. */
  source: string | null;
}

export interface VisitPerson {
  id: string;
  name: string;
}

/** The reading a visit's vitals became, plus what it did to her risk (only on the response that created it). */
export interface VisitReading {
  id: string;
  systolic_bp: number | string | null;
  diastolic_bp: number | string | null;
  heart_rate: number | string | null;
  body_temp_f: number | string | null;
  spo2: number | string | null;
  respiratory_rate: number | string | null;
  hemoglobin: number | string | null;
  blood_glucose: number | string | null;
  glucose_context: string;
  recorded_at: string;
  risk_changed?: boolean;
  risk_level?: string | null;
  level_changed?: boolean;
  final_source?: string | null;
  safety_net_level?: string | null;
}

export interface Visit {
  id: string;
  kind: VisitKind;
  patient_id: string;
  pregnancy_id: string;
  visited_at: string;
  gestational_age: {
    weeks: number | null;
    days: number | null;
    display?: string;
  } | null;
  contact_number: number | null;
  location: { id: string; name: string } | null;
  appointment_id: string | null;
  reading_id: string | null;
  reading: VisitReading | null;
  weight_kg: string | null;
  fundal_height_cm: string | null;
  fetal_heart_rate_bpm: number | null;
  fetal_heart_not_heard: boolean;
  fetal_movements: Movements;
  presentation: Presentation;
  oedema: Oedema;
  urine_protein: Dipstick;
  urine_glucose: Dipstick;
  checklist: Record<string, ChecklistAnswer>;
  notes: string;
  flags: VisitFlag[];
  recorded_by: VisitPerson | null;
  updated_by: VisitPerson | null;
  created_at: string;
  updated_at: string;
  /** After this the visit is read-only (24 hours). */
  editable_until: string;
  is_editable: boolean;
}

/** What the form sends when a visit is recorded. Only what was filled in. */
export interface VisitInput {
  visited_at?: string;
  contact_number?: number | null;
  appointment?: string | null;
  vitals?: Partial<{
    systolic_bp: number;
    diastolic_bp: number;
    heart_rate: number;
    body_temp_f: number;
    spo2: number;
    respiratory_rate: number;
    hemoglobin: number;
    blood_glucose: number;
    glucose_context: string;
  }>;
  weight_kg?: number | null;
  fundal_height_cm?: number | null;
  fetal_heart_rate_bpm?: number | null;
  fetal_heart_not_heard?: boolean;
  fetal_movements?: Movements;
  presentation?: Presentation;
  oedema?: Oedema;
  urine_protein?: Dipstick;
  urine_glucose?: Dipstick;
  checklist?: Record<string, ChecklistAnswer>;
  notes?: string;
}

/** A correction: the same fields, but never the date, the vitals or the appointment. */
export type VisitCorrection = Omit<
  VisitInput,
  "visited_at" | "vitals" | "appointment"
>;

export type ContactStatus =
  | "done"
  | "upcoming"
  | "due"
  | "overdue"
  | "missed"
  | "not_applicable"
  | "unknown";

export interface ChecklistRow {
  code: string;
  label: string;
  /** "WHO ANC 2016 A.2.1" */
  recommendation: string;
  recorded: ChecklistAnswer | null;
}

export interface Contact {
  number: number;
  target_week: number;
  target_date: string | null;
  window: {
    due_from: string | null;
    due_until: string | null;
    overdue_until: string | null;
    missed_from: string | null;
  };
  status: ContactStatus;
  before_booking: boolean;
  visits: { id: string; visited_on: string }[];
  measurements: { blood_pressure: boolean; weight: boolean } | null;
  checklist: ChecklistRow[];
}

export interface AncSchedule {
  pregnancy_id: string;
  pregnancy_status: string;
  edd: string | null;
  as_of: string;
  gestational_age: {
    weeks: number | null;
    days: number | null;
    display?: string;
  };
  booked_on: string | null;
  contacts: Contact[];
  booking_contact: number | null;
  checklist_summary: {
    code: string;
    label: string;
    recommendation: string;
    done_at_contacts: number[];
  }[];
  next_contact: {
    number: number;
    target_week: number;
    target_date: string | null;
    status: ContactStatus;
  } | null;
  counts: Record<string, number>;
  rule: string;
  sources: Record<string, string>;
  clinical_review: string;
}

export type WeightStatus = "below" | "within" | "above" | "unknown";

export interface WeightPoint {
  visit_id: string;
  visited_at: string;
  gestational_age_weeks: number | null;
  gestational_age_days: number | null;
  weight_kg: string | null;
  gain_kg: string | null;
  expected_min_kg: string | null;
  expected_max_kg: string | null;
  status: WeightStatus;
}

export interface WeightGain {
  pregnancy_id: string;
  height_cm: string | null;
  pre_pregnancy_weight_kg: string | null;
  pre_pregnancy_weight_source: string | null;
  bmi: number | string | null;
  bmi_category: string | null;
  multiple_pregnancy: boolean;
  basis: "singleton" | "twins";
  recommendation: {
    total_gain_kg: { min: string | null; max: string | null };
    weekly_rate_kg: {
      mean: string | null;
      min: string | null;
      max: string | null;
    } | null;
  } | null;
  first_trimester_gain_kg: { min: string | null; max: string | null };
  /** What is missing for a chart: height_cm, pre_pregnancy_weight_kg, edd. */
  missing: string[];
  points: WeightPoint[];
  latest_status: WeightStatus | null;
  affects_risk_score: false;
  sources: string[];
  builder_calls: string[];
  clinical_review: string;
}
