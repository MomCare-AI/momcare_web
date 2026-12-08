/** Medicine reminders, whether she took them, and her exercise log: `/api/pregnancies/{id}/medication-adherence/…`. */

export type DoseState = "taken" | "skipped" | "missed" | "pending";
export type DaySummary = "taken" | "missed" | "pending" | "none";

export interface TimelineDose {
  id: string;
  medication_id: string;
  medication: string;
  /** `HH:MM`, 24 hour. */
  slot: string;
  status: DoseState;
  confirmed_at: string | null;
}

export interface TimelineDay {
  date: string;
  summary: DaySummary;
  doses: TimelineDose[];
}

export interface Schedule {
  id: string;
  medication_id: string;
  medication: string;
  pregnancy_id: string;
  times: string[];
  start_date: string;
  end_date: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Timeline {
  pregnancy_id: string;
  from: string;
  to: string;
  today: string;
  counts: Record<DoseState, number>;
  /** Null when no dose has come due: nothing owed is never "100%". */
  adherence_pct: number | null;
  missed_flag: { first_missed_day: string; raised_at: string } | null;
  days: TimelineDay[];
  schedules: Schedule[];
}

export interface ExerciseLog {
  id: string;
  item_key: string;
  label: string;
  date: string;
  done: boolean;
  care_plan_id: string;
  updated_at: string;
}

export interface ExerciseLogs {
  pregnancy_id: string;
  from: string;
  to: string;
  days_with_exercise: number;
  logs: ExerciseLog[];
}

export interface ScheduleInput {
  times: string[];
  /** Left out when it should stay as it is (a new schedule then starts today). */
  start_date?: string;
  /** `null` clears the end date; left out keeps it. */
  end_date?: string | null;
}
