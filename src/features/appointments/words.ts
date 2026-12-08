import type { AppointmentStatus, AppointmentType } from "./types";

export const TYPES: { value: AppointmentType; label: string }[] = [
  { value: "anc_visit", label: "Antenatal visit" },
  { value: "lab", label: "Lab tests" },
  { value: "ultrasound", label: "Ultrasound" },
  { value: "review", label: "Review" },
];

export const STATUS_BADGE: Record<AppointmentStatus, string> = {
  booked: "mc-badge-info",
  rescheduled: "mc-badge-neutral",
  cancelled: "mc-badge-neutral",
  completed: "mc-badge-stable",
  no_show: "mc-badge-high",
};

/** The server's own words, as the feature switches refuse: appointments (and video) can be off for a hospital. */
export const isFeatureOff = (e: unknown) =>
  typeof e === "object" &&
  e !== null &&
  (e as { code?: string }).code === "feature_disabled";

export const FEATURE_OFF_TEXT =
  "Appointments are switched off for this hospital. Ask your platform administrator if this is not expected.";

/** A booking can still be changed only while it is booked. */
export const isOpen = (s: AppointmentStatus) => s === "booked";

/** Whether the appointment has begun: completing it, or marking no-show, needs that. */
export const hasStarted = (startsAt: string, now: number = Date.now()) =>
  new Date(startsAt).getTime() <= now;

/** The zone a branch keeps its clock in; the hospital's own when the branch is not in the list yet. */
export const zoneFor = (
  locations: { id: string; timezone: string }[] | undefined,
  locationId: string,
  hospitalZone: string | null | undefined
) =>
  locations?.find((l) => l.id === locationId)?.timezone || hospitalZone || null;

export const MODES = [
  { value: "in_person", label: "In person" },
  { value: "video", label: "Video call" },
] as const;

/** The clinicians who can host a slot. */
export const HOSTING_ROLES = ["provider", "nurse", "care_manager"];

export const JOIN_REFUSALS: Record<string, string> = {
  not_your_call:
    "Only the clinician this visit is booked with can start the call.",
  outside_join_window:
    "The call can only be opened from 15 minutes before the start to 30 minutes after the end.",
  not_video: "This visit is in person.",
  not_joinable: "This visit is not taking place, so there is no call to open.",
};
