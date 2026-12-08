import type { Appointment, Slot } from "../types";

/** The branch's own clock: Pakistan is five hours ahead of UTC all year. */
export const ZONE = "Asia/Karachi";

export const LOCATION = {
  id: "loc1",
  name: "Main Branch",
  timezone: ZONE,
  is_active: true,
};

export const STAFF = [
  {
    id: "st1",
    user_id: "u1",
    full_name: "Dr Sana Malik",
    role_code: "provider",
    is_active: true,
  },
  {
    id: "st2",
    user_id: "u2",
    full_name: "Nurse Huma",
    role_code: "nurse",
    is_active: true,
  },
  {
    id: "st3",
    user_id: "u3",
    full_name: "Admin Adnan",
    role_code: "hospital_admin",
    is_active: true,
  },
];

export const APPT: Appointment = {
  id: "a1",
  appointment_type: "anc_visit",
  appointment_type_display: "Antenatal visit",
  status: "booked",
  status_display: "Booked",
  // 04:30 UTC = 09:30 on the branch clock.
  starts_at: "2099-01-05T04:30:00Z",
  ends_at: "2099-01-05T05:00:00Z",
  location_id: "loc1",
  location_name: "Main Branch",
  staff_id: "st1",
  staff_name: "Dr Sana Malik",
  reason: "Swelling in my feet",
  slot_id: "s1",
  rescheduled_from_id: null,
  cancelled_at: null,
  cancel_reason: "",
  created_at: "2026-12-01T08:00:00Z",
  mode: "in_person",
  join_window: null,
  patient_id: "p1",
  pregnancy_id: "pg1",
  patient_name: "Ayesha Bibi",
  mrn: "MRN-100",
  staff_notes: "",
  no_show_marked_at: null,
  completed_at: null,
  reminder_sent_at: null,
  video_provider: "",
  video_terms_version: "",
  video_terms_acknowledged_at: null,
  patient_joined_at: null,
  staff_joined_at: null,
};

/** A visit that has begun, so it can be marked done or missed. */
export const STARTED: Appointment = {
  ...APPT,
  id: "a2",
  starts_at: "2020-01-05T04:30:00Z",
  ends_at: "2020-01-05T05:00:00Z",
};

export const SLOT: Slot = {
  id: "s1",
  location_id: "loc1",
  location_name: "Main Branch",
  staff_id: "st1",
  staff_name: "Dr Sana Malik",
  starts_at: "2099-01-06T04:30:00Z",
  ends_at: "2099-01-06T05:00:00Z",
  appointment_type: "",
  appointment_type_display: "",
  capacity: 1,
  notes: "",
  mode: "in_person",
  is_active: true,
  is_booked: false,
  created_at: "2026-12-01T08:00:00Z",
};

/** A video visit whose call link is open right now. */
export const videoOpenNow = (): Appointment => ({
  ...APPT,
  id: "a3",
  mode: "video",
  join_window: {
    opens_at: new Date(Date.now() - 5 * 60_000).toISOString(),
    closes_at: new Date(Date.now() + 60 * 60_000).toISOString(),
  },
});

export const JOIN = {
  appointment_id: "a3",
  provider: "jitsi",
  join_url: "https://meet.example.org/abc123",
  instructions: "Open the link and allow the camera.",
  limits: "Two people at most.",
  demo_service: true,
  opens_at: "2099-01-05T04:15:00Z",
  closes_at: "2099-01-05T05:30:00Z",
  recording: false as const,
};
