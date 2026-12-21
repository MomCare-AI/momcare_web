/** Tasks and shift handovers, as the server sends them (`/api/tasks/`, `/api/handovers/`). */

export type TaskPriority = "routine" | "soon" | "urgent";
export type TaskStatus = "open" | "done" | "cancelled";
export type TaskSource =
  "manual" | "reminder" | "handover" | "referral" | "alert" | "message";

export interface PersonRef {
  id: string;
  name: string;
}

/** A staff member as a task or handover names them: `staff_id` is what a task is assigned with. */
export interface StaffRef {
  staff_id: string;
  user_id: string;
  name: string;
}

/**
 * The patient on a task. After she moves to another hospital her record is no longer this one's: the copied
 * name stands in and `on_this_record` is false (no page to open, no MRN).
 */
export interface PatientRef {
  id: string;
  name: string;
  mrn: string | null;
  on_this_record: boolean;
}

export interface Task {
  id: string;
  title: string;
  detail: string;
  priority: TaskPriority;
  status: TaskStatus;
  due_at: string | null;
  is_overdue: boolean;
  location: { id: string; name: string } | null;
  patient: PatientRef | null;
  pregnancy_id: string | null;
  assigned_to: StaffRef | null;
  created_by: PersonRef | null;
  source: TaskSource;
  source_id: string | null;
  source_code: string | null;
  completed_at: string | null;
  completed_by: PersonRef | null;
  completion_note: string;
  cancelled_at: string | null;
  cancelled_by: PersonRef | null;
  cancel_reason: string;
  created_at: string;
  updated_at: string;
}

export interface TaskFilters {
  /** "me" = assigned to the signed-in person. */
  assigned: "all" | "me";
  status: "" | TaskStatus;
  priority: "" | TaskPriority;
  due: "" | "overdue" | "today" | "upcoming" | "none";
  page: number;
}

/** A new task. `patient`, `pregnancy` and `location` are optional: the server fills the branch from her record. */
export interface TaskInput {
  title: string;
  detail?: string;
  priority?: TaskPriority;
  due_at?: string | null;
  assigned_to?: string | null;
  patient?: string;
  location?: string;
}

/** What a task edit may change; nothing else (not the patient, not the branch). */
export interface TaskChanges {
  title?: string;
  detail?: string;
  priority?: TaskPriority;
  due_at?: string | null;
  assigned_to?: string | null;
}

// ── Handovers ──────────────────────────────────────────────────────────────────

export type HandoverStatus = "draft" | "submitted" | "acknowledged";

export interface HandoverSummary {
  id: string;
  status: HandoverStatus;
  location: { id: string; name: string } | null;
  from_staff: StaffRef | null;
  to_staff: StaffRef | null;
  shift_start: string;
  shift_end: string;
  note: string;
  submitted_at: string | null;
  acknowledged_by: PersonRef | null;
  acknowledged_at: string | null;
  created_at: string;
  updated_at: string;
  item_count: number | null;
}

export interface TaskBrief {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  due_at: string | null;
}

export interface HandoverItem {
  id: string;
  patient: PatientRef | null;
  situation: string;
  background: string;
  assessment: string;
  recommendation: string;
  /** Only the tasks the reader may see; `task_ids` keeps every id. */
  tasks: TaskBrief[];
  task_ids: string[];
}

export interface Handover extends HandoverSummary {
  items: HandoverItem[];
}

export interface HandoverFilters {
  mine: "" | "given" | "received";
  status: "" | HandoverStatus;
  page: number;
}

export type PrefillReason =
  "live_alert" | "high_risk" | "open_task" | "overdue_contact";

export interface PrefillItem {
  patient: { id: string; name: string; mrn: string | null };
  pregnancy_id: string;
  why: PrefillReason[];
  situation: string;
  background: string;
  assessment: string;
  recommendation: string;
  task_ids: string[];
  live_alerts: {
    id: string;
    level: string;
    source: string;
    tier: number;
    status: string;
  }[];
  current_risk_level: string | null;
}

export interface HandoverPrefill {
  location: { id: string; name: string };
  generated_at: string;
  items: PrefillItem[];
  /** More patients qualified than a handover can hold. */
  truncated: boolean;
  rule: string;
}

export interface HandoverItemInput {
  patient: string;
  situation: string;
  background: string;
  assessment: string;
  recommendation: string;
  task_ids: string[];
}

export interface HandoverInput {
  location: string;
  shift_start: string;
  shift_end: string;
  to_staff?: string | null;
  note?: string;
  items?: HandoverItemInput[];
}

export type HandoverChanges = Partial<Omit<HandoverInput, "location">>;
