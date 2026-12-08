/** EPDS and PHQ-9: the two questionnaires a clinician can record. English only in this phase. */
export type InstrumentCode = "epds" | "phq9";

export interface InstrumentSummary {
  code: InstrumentCode;
  name: string;
  short_name: string;
  languages: string[];
}

export interface InstrumentOption {
  /** What is sent: the position of the answer, never its score. */
  index: number;
  text: string;
  /** Shown only after the screening is saved; the server scores it. */
  score?: number;
}

export interface InstrumentItem {
  number: number;
  text: string;
  /** The PHQ-9's last question is asked but not scored. */
  scored: boolean;
  required: boolean;
  options: InstrumentOption[];
}

export interface Instrument extends InstrumentSummary {
  language: string;
  instructions: string;
  items: InstrumentItem[];
  max_score: number;
  threshold: number;
  threshold_note: string;
  citation: string;
  notice: string;
  licence: string;
  language_note: string;
}

export type ScreeningMode = "interview" | "self";
export type ScreeningPhase = "antenatal" | "postnatal";
export type SeverityBand =
  "minimal" | "mild" | "moderate" | "moderately_severe" | "severe";

export interface ScreeningAnswer {
  number: number;
  question: string;
  answer: string;
  option_index: number;
  /** null for the question that is asked but not scored */
  score: number | null;
}

export interface Interpretation {
  threshold: number;
  above_threshold: boolean;
  /** PHQ-9 only */
  severity_band: SeverityBand | null;
  self_harm_answered: boolean;
  threshold_source: string;
  note: string;
}

export type FollowUpOutcome =
  | "contacted"
  | "referred"
  | "already_in_care"
  | "declined"
  | "no_further_action";

export interface FollowUp {
  id: string;
  outcome: FollowUpOutcome;
  outcome_display: string;
  note: string;
  recorded_by: { id: string; name: string } | null;
  created_at: string;
}

export interface Screening {
  id: string;
  patient_id: string;
  pregnancy_id: string;
  instrument: InstrumentCode;
  instrument_name: string;
  mode: ScreeningMode;
  language: string;
  phase: ScreeningPhase;
  completed_at: string;
  answers: ScreeningAnswer[];
  total_score: number;
  max_score: number;
  self_harm_item_score: number;
  interpretation: Interpretation;
  alert_id: string | null;
  needs_follow_up: boolean;
  follow_up_pending: boolean;
  follow_ups: FollowUp[];
  submitted_by: { id: string; name: string } | null;
  citation: string;
  notice: string;
  clinical_review: string;
}

export interface ScreeningInput {
  instrument: InstrumentCode;
  /** The chosen option's index for each question, in order. */
  answers: number[];
  language: "en";
  completed_at: string;
}

export interface FollowUpInput {
  outcome: FollowUpOutcome;
  note?: string;
}
