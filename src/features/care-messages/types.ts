/**
 * Care messages between a mother and her care team (backend
 * `modules/pregnancy/messaging`, design doc 2026-12-21-care-messaging-design.md).
 * Shapes follow the staff serializers there: `staff_payload` and the inbox row.
 */

export type InboxStatus = "open" | "urgent" | "overdue" | "handled";

export interface MessagePatient {
  id: string;
  name: string;
  mrn: string | null;
  location: { id: string; name: string };
}

/** The open message task's assignee (`ClinicalTask.assigned_to`), or null when nobody owns it. */
export interface MessageOwner {
  staff_id: string;
  name: string;
}

/** The thread's `patient`: the inbox one plus her contact phone and whether she has the app. */
export interface ThreadPatient extends MessagePatient {
  phone: string | null;
  has_app_account: boolean;
}

export interface DangerSignRow {
  code: string;
  label: string;
  severity: string;
}

export type UrgentReason = "danger_sign" | "self_harm";

export interface InboxRow {
  patient: MessagePatient | null;
  open_count: number;
  urgent_count: number;
  overdue_count: number;
  oldest_due_at: string | null;
  overdue: boolean;
  last_message_at: string;
  /** Her latest message (cut to 140 characters by the server). */
  last_message: {
    id: string;
    text: string;
    created_at: string;
    urgent: boolean;
    urgent_reason: UrgentReason | null;
    danger_signs: DangerSignRow[];
  } | null;
  /** An open message of hers may describe self-harm: call her now. */
  has_open_self_harm: boolean;
  /** The danger signs across her open urgent messages (catalogue labels, distinct). */
  open_danger_signs: DangerSignRow[];
  owner: MessageOwner | null;
  task_id: string | null;
}

export interface MessagePerson {
  id: string;
  name: string;
  role: string | null;
  role_label: string;
}

export interface CareMessage {
  id: string;
  direction: "from_patient" | "from_team";
  author: MessagePerson | null;
  text: string;
  created_at: string;
  pregnancy_id: string | null;
  urgent: boolean;
  urgent_reason: UrgentReason | null;
  danger_signs: DangerSignRow[];
  due_at: string | null;
  is_open: boolean;
  overdue: boolean;
  handled_at: string | null;
  handled_how: string | null;
  handled_by: MessagePerson | null;
  handled_note: string;
  read_by_patient_at: string | null;
  task_id: string | null;
}

/** `GET /api/patients/{id}/messages/`: the page (newest first) plus the conversation's state. */
export interface ThreadPage {
  count: number;
  page: number;
  page_size: number;
  total_pages: number;
  next: string | null;
  previous: string | null;
  results: CareMessage[];
  patient: ThreadPatient | null;
  open_count: number;
  owner: MessageOwner | null;
  task_id: string | null;
}

export interface InboxFilters {
  status: InboxStatus;
  location: string;
  page: number;
}
