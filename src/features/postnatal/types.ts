/**
 * The birth, the postnatal contacts and the end of the care episode (backend phase 18).
 * Written to match `delivery/api/serializers.py`, `delivery/pnc_schedule.py` and the postnatal
 * half of `visits/api/serializers.py`. A value the server could not work out is null, never 0.
 */

export type BirthPlace =
  "this_facility" | "other_facility" | "home" | "in_transit";
export type BirthMode =
  | "spontaneous_vaginal"
  | "assisted_vaginal"
  | "caesarean_elective"
  | "caesarean_emergency";
export type Attendant =
  | "doctor"
  | "midwife"
  | "nurse"
  | "lady_health_visitor"
  | "traditional_birth_attendant"
  | "relative_or_none"
  | "unknown";
export type Complication =
  | "pph"
  | "eclampsia"
  | "obstructed_labour"
  | "perineal_tear_3_4"
  | "retained_placenta"
  | "sepsis"
  | "other";
export type Outcome =
  | "live_birth"
  | "fresh_stillbirth"
  | "macerated_stillbirth"
  | "early_neonatal_death";
export type Sex = "female" | "male" | "indeterminate" | "";
export type TriState = "yes" | "no" | "unknown";
export type DoseAnswer = "given" | "not_given" | "unknown";
export type DoseCode = "bcg" | "opv0" | "hepb_birth" | "vitamin_k";
export type WeightCategory = "extremely_low" | "very_low" | "low" | "normal";

export interface Person {
  id: string;
  name: string;
}

export interface Newborn {
  id: string;
  order: number;
  outcome: Outcome;
  outcome_display: string;
  sex: Sex;
  birth_weight_g: number | null;
  apgar_1: number | null;
  apgar_5: number | null;
  resuscitated: TriState;
  /** Only a baby born alive has an answer. */
  breastfed_within_1h: TriState | null;
  birth_doses: Partial<Record<DoseCode, DoseAnswer>>;
  notes: string;
  birth_weight_category: WeightCategory | null;
  /** Under 37 weeks; null without a due date to work from. */
  preterm: boolean | null;
}

export interface BirthRecord {
  id: string;
  pregnancy_id: string;
  patient_id: string;
  delivered_at: string;
  gestational_age_at_birth: {
    weeks: number | null;
    days: number | null;
    display?: string;
  };
  postnatal_day: number | null;
  place: BirthPlace;
  facility_name: string;
  mode: BirthMode;
  mode_display: string;
  estimated_blood_loss_ml: number | null;
  complications: Complication[];
  complications_other: string;
  attended_by: Attendant;
  notes: string;
  newborns: Newborn[];
  /** Display flags only, never alerts. */
  flags: string[];
  recorded_by: Person | null;
  updated_by: Person | null;
  created_at: string;
  updated_at: string;
  /** After this the record is read-only (72 hours). */
  editable_until: string;
  is_editable: boolean;
  sources: Record<string, string>;
  clinical_review: string;
}

export interface NewbornInput {
  order: number;
  outcome: Outcome;
  sex?: Sex;
  birth_weight_g?: number | null;
  apgar_1?: number | null;
  apgar_5?: number | null;
  resuscitated?: TriState;
  breastfed_within_1h?: TriState | "";
  birth_doses?: Partial<Record<DoseCode, DoseAnswer>>;
  notes?: string;
}

export interface BirthRecordInput {
  delivered_at: string;
  place: BirthPlace;
  facility_name?: string;
  mode: BirthMode;
  estimated_blood_loss_ml?: number | null;
  complications?: Complication[];
  complications_other?: string;
  attended_by?: Attendant;
  notes?: string;
  newborns: NewbornInput[];
}

// ── The postnatal contacts ─────────────────────────────────────────────────────

export type PncStatus =
  "done" | "upcoming" | "due" | "overdue" | "missed" | "not_applicable";

export interface PncContact {
  number: number;
  label: string;
  window: { opens_at: string; closes_at: string; missed_from: string | null };
  status: PncStatus;
  visits: {
    id: string;
    visited_at: string;
    fp_counselling_done: boolean;
    fp_method_chosen: string | null;
  }[];
}

export interface PncSchedule {
  pregnancy_id: string;
  pregnancy_status: string;
  phase: string;
  delivered_at: string | null;
  contacts: PncContact[];
  next_contact: {
    number: number;
    label: string;
    status: PncStatus;
    opens_at: string;
    closes_at: string;
    missed_from: string | null;
  } | null;
  counts: Record<PncStatus, number>;
  rule: string;
  source: string;
  clinical_review: string;
}

// ── The postnatal visit ────────────────────────────────────────────────────────

export type Uterus = "well_contracted" | "soft_or_tender" | "";
export type Lochia = "normal" | "heavy" | "foul_smelling" | "";
export type Perineum =
  "healing" | "painful" | "infected_or_breakdown" | "not_applicable" | "";
export type Breasts =
  "normal" | "engorged" | "sore_nipples" | "red_tender" | "";
export type Feeding =
  "exclusive_breastfeeding" | "mixed" | "not_breastfeeding" | "";
export type Mood = "no_concern" | "concern" | "not_asked" | "";
export type FpMethod =
  | "lam"
  | "progestin_only_pill"
  | "implant"
  | "injectable"
  | "copper_iud"
  | "lng_iud"
  | "combined_hormonal"
  | "condoms"
  | "female_sterilisation"
  | "partner_vasectomy"
  | "fertility_awareness"
  | "undecided"
  | "declined"
  | "";

export type NewbornFeeding = "well" | "poorly" | "not_feeding" | "not_assessed";
export type NewbornCord = "clean_dry" | "red_or_discharge" | "not_checked";
export type NewbornJaundice = "none" | "present" | "not_checked";

export interface NewbornCheck {
  newborn: string;
  order?: number;
  weight_g: number | null;
  feeding: NewbornFeeding;
  cord: NewbornCord;
  jaundice: NewbornJaundice;
  danger_signs_checked: boolean;
  danger_signs_found: string[];
}

export interface VisitFlag {
  code: string;
  detail: string;
  source: string | null;
}

export interface PncVisit {
  id: string;
  kind: "pnc";
  pregnancy_id: string;
  visited_at: string;
  /** Hours and days after the birth. */
  postnatal: { hours_after_birth: number; postnatal_day: number } | null;
  contact_number: number | null;
  location: { id: string; name: string } | null;
  reading_id: string | null;
  reading: {
    id: string;
    systolic_bp: number | string | null;
    diastolic_bp: number | string | null;
    heart_rate: number | string | null;
    body_temp_f: number | string | null;
    spo2: number | string | null;
    risk_level?: string | null;
  } | null;
  weight_kg: string | null;
  oedema: string;
  urine_protein: string;
  urine_glucose: string;
  uterus: Uterus;
  lochia: Lochia;
  perineum: Perineum;
  breasts: Breasts;
  breastfeeding: Feeding;
  mood: Mood;
  newborn_checks: NewbornCheck[];
  fp_counselling_done: boolean;
  fp_method_chosen: FpMethod;
  notes: string;
  flags: VisitFlag[];
  recorded_by: Person | null;
  updated_by: Person | null;
  created_at: string;
  updated_at: string;
  /** After this the visit is read-only (24 hours). */
  editable_until: string;
  is_editable: boolean;
}

export interface PncVisitInput {
  kind: "pnc";
  visited_at?: string;
  contact_number?: number | null;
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
  uterus?: Uterus;
  lochia?: Lochia;
  perineum?: Perineum;
  breasts?: Breasts;
  breastfeeding?: Feeding;
  mood?: Mood;
  newborn_checks?: NewbornCheck[];
  fp_counselling_done?: boolean;
  fp_method_chosen?: FpMethod;
  notes?: string;
}

/** A correction: the same findings, never the date, the vitals or the kind. */
export type PncVisitCorrection = Omit<
  PncVisitInput,
  "kind" | "visited_at" | "vitals"
>;

// ── The end of the episode ─────────────────────────────────────────────────────

export type EpisodeStatus =
  "delivered" | "miscarriage" | "termination" | "stillbirth" | "ended_other";
export type DischargeReason =
  | "postnatal_care_completed"
  | "care_moved_elsewhere"
  | "lost_to_follow_up"
  | "pregnancy_loss"
  | "maternal_death"
  | "other";

export interface DischargeInput {
  status?: EpisodeStatus;
  reason: DischargeReason;
  outcome_date?: string | null;
  follow_up?: string;
}

export interface Discharged {
  pregnancy_id: string;
  status: string;
  outcome_date: string | null;
  discharged_at: string;
  discharge_reason: string;
  follow_up: string;
  returned_devices: { id: string; serial_number: string }[];
}

/** One entry of the danger-sign catalogue (`GET /api/meta/danger-signs/?phase=newborn`). */
export interface DangerSign {
  code: string;
  label_en: string;
  label_ur: string;
  severity: string;
  source: string;
  phases: string[];
}
