import { apiRequest, qs, type Page } from "@/core/api/request";

import type {
  Appointment,
  AppointmentFilters,
  AppointmentType,
  JoinInfo,
  Slot,
  SlotFilters,
  SlotInput,
  WeeklyScheduleInput,
  WeeklyScheduleResult,
} from "./types";

export const appointmentsApi = {
  list: (f: AppointmentFilters) =>
    apiRequest<Page<Appointment>>(
      `/api/appointments/${qs({
        from: f.from,
        to: f.to,
        status: f.status,
        type: f.type,
        assigned_to: f.mine ? "me" : "",
        patient: f.patient,
        page: f.page > 1 ? f.page : undefined,
      })}`
    ),

  /** Today in the hospital's own time zone: the server decides what "today" is. */
  today: (mine: boolean, page = 1) =>
    apiRequest<Page<Appointment>>(
      `/api/appointments/today/${qs({
        assigned_to: mine ? "me" : "",
        page: page > 1 ? page : undefined,
      })}`
    ),

  book: (b: {
    slot: string;
    patient: string;
    appointment_type: AppointmentType | "";
    reason: string;
    videoTermsAcknowledged: boolean;
  }) =>
    apiRequest<Appointment>("/api/appointments/", {
      method: "POST",
      body: {
        slot: b.slot,
        patient: b.patient,
        ...(b.appointment_type ? { appointment_type: b.appointment_type } : {}),
        ...(b.reason.trim() ? { reason: b.reason.trim() } : {}),
        ...(b.videoTermsAcknowledged ? { video_terms_acknowledged: true } : {}),
      },
    }),

  cancel: (id: string, reason: string) =>
    apiRequest<Appointment>(`/api/appointments/${id}/cancel/`, {
      method: "POST",
      body: reason.trim() ? { reason: reason.trim() } : {},
    }),

  reschedule: (
    id: string,
    slot: string,
    reason: string,
    videoTermsAcknowledged: boolean
  ) =>
    apiRequest<Appointment>(`/api/appointments/${id}/reschedule/`, {
      method: "POST",
      body: {
        slot,
        ...(reason.trim() ? { reason: reason.trim() } : {}),
        ...(videoTermsAcknowledged ? { video_terms_acknowledged: true } : {}),
      },
    }),

  noShow: (id: string) =>
    apiRequest<Appointment>(`/api/appointments/${id}/no-show/`, {
      method: "POST",
    }),

  complete: (id: string) =>
    apiRequest<Appointment>(`/api/appointments/${id}/`, {
      method: "PATCH",
      body: { status: "completed" },
    }),

  notes: (id: string, staff_notes: string) =>
    apiRequest<Appointment>(`/api/appointments/${id}/`, {
      method: "PATCH",
      body: { staff_notes },
    }),

  /** The video link: only for the appointment's own clinician, inside its window; every fetch is logged. */
  join: (id: string) => apiRequest<JoinInfo>(`/api/appointments/${id}/join/`),

  slots: (f: SlotFilters) =>
    apiRequest<Page<Slot>>(
      `/api/availability-slots/${qs({
        from: f.from,
        to: f.to,
        staff: f.staff,
        available: f.availableOnly ? "true" : "",
        page: f.page > 1 ? f.page : undefined,
      })}`
    ),

  createSlot: (s: SlotInput) =>
    apiRequest<Slot>("/api/availability-slots/", {
      method: "POST",
      body: {
        location: s.location,
        ...(s.staff ? { staff: s.staff } : {}),
        starts_at: s.starts_at,
        ends_at: s.ends_at,
        appointment_type: s.appointment_type,
        mode: s.mode,
        notes: s.notes.trim(),
      },
    }),

  /** Many slots from a weekly pattern; `preview` only counts them and saves nothing. */
  openWeeklySchedule: (s: WeeklyScheduleInput, preview: boolean) =>
    apiRequest<WeeklyScheduleResult>("/api/availability-slots/bulk/", {
      method: "POST",
      body: {
        location: s.location,
        ...(s.staff ? { staff: s.staff } : {}),
        ...(s.appointment_type ? { appointment_type: s.appointment_type } : {}),
        mode: s.mode,
        days_of_week: [...s.days_of_week].sort((a, b) => a - b),
        start_time: s.start_time,
        end_time: s.end_time,
        slot_minutes: s.slot_minutes,
        from_date: s.from_date,
        to_date: s.to_date,
        ...(preview ? { preview: true } : {}),
      },
    }),

  updateSlot: (id: string, changes: Partial<SlotInput>) =>
    apiRequest<Slot>(`/api/availability-slots/${id}/`, {
      method: "PATCH",
      body: changes,
    }),

  /** Withdrawn, never deleted. */
  withdrawSlot: (id: string) =>
    apiRequest<null>(`/api/availability-slots/${id}/`, { method: "DELETE" }),
};
