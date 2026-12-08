/** Clinical reminders on one pregnancy (`/api/pregnancies/{id}/reminders/`), as the server sends them. */

export type ReminderState =
  | "not_yet"
  | "due"
  | "overdue"
  | "missed"
  | "deferred"
  | "done"
  | "next_dose_scheduled"
  | "not_indicated"
  | "declined"
  | "not_applicable"
  | "unknown";

/** What a clinician records: a reminder only ever changes through one of these. */
export type ReminderActionKind =
  "done" | "not_indicated" | "declined" | "deferred";

export type ReminderPhase = "antenatal" | "both" | "postnatal";

export interface ReminderWindow {
  /** "24 weeks" */
  from: string;
  until: string | null;
  from_date: string | null;
  until_date: string | null;
  /** What an unactioned reminder becomes once the window has passed. */
  after_window: string | null;
}

export interface Person {
  id: string;
  name: string;
}

export interface ReminderAction {
  id: string;
  code: string;
  action: ReminderActionKind;
  done_on: string | null;
  deferred_until: string | null;
  dose_number: number | null;
  next_due_on: string | null;
  lab_result_id: string | null;
  note: string;
  recorded_by: Person | null;
  created_at: string;
}

export interface GlucoseReading {
  id: string;
  recorded_at: string;
  blood_glucose_mg_dl: number | null;
  glucose_context: string | null;
  source: string;
}

export interface GlucoseLab {
  id: string;
  analyte: string;
  value: string;
  unit: string;
  collected_on: string;
  glucose_context: string | null;
}

export interface Factor {
  field: string;
  label: string;
}

/** What each reminder shows beside its state. Only the keys of that reminder are present. */
export interface ReminderContext {
  // Gestational diabetes screen: possible evidence, never a verdict.
  glucose_readings?: GlucoseReading[];
  glucose_lab_results?: GlucoseLab[];
  note?: string;
  // Aspirin review.
  high_risk_factors?: Factor[];
  unanswered_factors?: Factor[];
  // Tetanus doses.
  doses?: {
    dose_number: number | null;
    done_on: string | null;
    next_due_on: string | null;
  }[];
  // Depression screen.
  screenings?: {
    id: string;
    instrument: string;
    completed_at: string;
    phase: string;
  }[];
  phase?: string;
  postnatal_due_from_day?: number;
  screened_this_phase?: boolean;
  // Postnatal contact row.
  next_contact?: { number: number; label: string; status: string } | null;
}

export interface OpenTask {
  id: string;
  status: string;
  priority: "routine" | "soon" | "urgent";
  due_at: string | null;
}

export interface Reminder {
  code: string;
  label: string;
  purpose: string;
  state: ReminderState;
  reason: string | null;
  window: ReminderWindow | null;
  care_activity: string;
  context: ReminderContext;
  current_action: ReminderAction | null;
  history: ReminderAction[];
  open_task: OpenTask | null;
  never_does: string;
  sources: string[];
  phase: ReminderPhase;
  /** False for the derived postnatal-contact row: nothing can be recorded on it. */
  actions_allowed: boolean;
}

export interface Reminders {
  pregnancy_id: string;
  as_of: string;
  gestational_age: {
    weeks: number | null;
    days: number | null;
    display: string;
  } | null;
  phase: string;
  reminders: Reminder[];
  sources: Record<string, string>;
  affects_risk_score: boolean;
  never_prescribes: boolean;
  clinical_review: string;
}

export interface ActionInput {
  action: ReminderActionKind;
  done_on?: string;
  deferred_until?: string;
  dose_number?: number;
  next_due_on?: string;
  lab_result?: string;
  note?: string;
}

export interface ReminderTaskInput {
  detail?: string;
  priority?: "routine" | "soon" | "urgent";
  due_at?: string | null;
  assigned_to?: string | null;
}
