/** Appointments and the slots they are booked into: `/api/appointments/…`, `/api/availability-slots/…`. */

export type AppointmentType = "anc_visit" | "lab" | "ultrasound" | "review";
export type AppointmentMode = "in_person" | "video";
export type AppointmentStatus =
  "booked" | "rescheduled" | "cancelled" | "completed" | "no_show";

export interface Slot {
  id: string;
  location_id: string;
  location_name: string;
  staff_id: string;
  staff_name: string;
  starts_at: string;
  ends_at: string;
  /** Blank = any type. */
  appointment_type: AppointmentType | "";
  appointment_type_display: string;
  capacity: number;
  notes: string;
  mode: AppointmentMode;
  is_active: boolean;
  is_booked: boolean;
  created_at: string;
}

export interface JoinWindow {
  opens_at: string;
  closes_at: string;
}

export interface Appointment {
  id: string;
  appointment_type: AppointmentType;
  appointment_type_display: string;
  status: AppointmentStatus;
  status_display: string;
  starts_at: string;
  ends_at: string;
  location_id: string;
  location_name: string;
  staff_id: string;
  staff_name: string;
  /** Hers: what she said the visit is for. */
  reason: string;
  slot_id: string;
  rescheduled_from_id: string | null;
  cancelled_at: string | null;
  cancel_reason: string;
  created_at: string;
  mode: AppointmentMode;
  join_window: JoinWindow | null;
  patient_id: string;
  pregnancy_id: string | null;
  patient_name: string;
  mrn: string;
  /** Never shown to her. */
  staff_notes: string;
  no_show_marked_at: string | null;
  completed_at: string | null;
  reminder_sent_at: string | null;
  video_provider: string;
  video_terms_version: string;
  video_terms_acknowledged_at: string | null;
  patient_joined_at: string | null;
  staff_joined_at: string | null;
}

export interface JoinInfo {
  appointment_id: string;
  provider: string;
  join_url: string | null;
  instructions: string;
  limits: string;
  demo_service: boolean;
  opens_at: string;
  closes_at: string;
  recording: false;
}

export interface AppointmentFilters {
  from: string;
  to: string;
  status: AppointmentStatus | "";
  type: AppointmentType | "";
  mine: boolean;
  patient: string;
  page: number;
}

export interface SlotFilters {
  from: string;
  to: string;
  staff: string;
  availableOnly: boolean;
  page: number;
}

export interface SlotInput {
  location: string;
  /** A staff id; blank for yourself. */
  staff: string;
  starts_at: string;
  ends_at: string;
  appointment_type: AppointmentType | "";
  mode: AppointmentMode;
  notes: string;
}

/** A week's pattern of slots, opened in one go: `POST /api/availability-slots/bulk/`. Times are on the branch's clock. */
export interface WeeklyScheduleInput {
  location: string;
  /** A staff id; blank for yourself. */
  staff: string;
  appointment_type: AppointmentType | "";
  mode: AppointmentMode;
  /** 0 = Monday … 6 = Sunday. */
  days_of_week: number[];
  /** "HH:MM" on the branch's clock. */
  start_time: string;
  end_time: string;
  slot_minutes: number;
  /** "YYYY-MM-DD", both included. */
  from_date: string;
  to_date: string;
}

export interface WeeklyScheduleResult {
  created: number;
  skipped_existing: number;
  skipped_past: number;
  total_requested: number;
  first: { starts_at: string; ends_at: string }[];
}
