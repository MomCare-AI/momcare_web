import type { EventKind } from "./types";

export const KIND_LABEL: Record<EventKind, string> = {
  login_succeeded: "Signed in",
  login_failed: "Failed sign-in",
  login_locked_out: "Locked out",
  mfa_failed: "Wrong two-factor code",
  refresh_replay: "Old sign-in token reused",
  ip_refused: "Refused by the IP allow-list",
  session_revoked: "Session ended",
  password_reset_requested: "Password reset requested",
  password_changed: "Password changed",
  mfa_enabled: "Two-factor switched on",
  mfa_disabled: "Two-factor switched off",
};

export const ROLE_LABEL: Record<string, string> = {
  platform_admin: "Platform admins",
  hospital_admin: "Hospital admins",
  ngo_admin: "NGO admins",
  provider: "Doctors",
  nurse: "Nurses",
  care_manager: "Care managers",
  patient: "Patients",
  ngo_coordinator: "NGO coordinators",
  ngo_field_worker: "NGO field workers",
  family_member: "Family members",
};

export const PORTAL_LABEL: Record<string, string> = {
  platform: "Platform console",
  hospital: "Hospital portal",
  ngo: "NGO portal",
  patient_app: "Patient app",
  family_app: "Family app",
  ngo_field_app: "NGO field app",
  unknown: "Other",
};

export const role = (code: string) =>
  ROLE_LABEL[code] ?? code.replace(/_/g, " ");
export const portal = (code: string) =>
  PORTAL_LABEL[code] ?? code.replace(/_/g, " ");
