/** Announcements the platform shows to chosen people (`/api/platform-admin/announcements/`). */

export type AnnouncementStatus = "draft" | "published" | "withdrawn";
export type Severity = "info" | "warning" | "maintenance";

export const PORTALS = [
  { value: "platform", label: "Platform admins" },
  { value: "hospital", label: "Hospital staff" },
  { value: "ngo", label: "NGO portal" },
  { value: "patient_app", label: "Patients' app" },
  { value: "family_app", label: "Family app" },
  { value: "ngo_field_app", label: "NGO field app" },
] as const;
export type Portal = (typeof PORTALS)[number]["value"];

/** The roles each portal has (the server refuses a role of a portal that was not chosen). */
export const ROLES: { value: string; label: string; portal: Portal }[] = [
  { value: "platform_admin", label: "Platform admin", portal: "platform" },
  { value: "hospital_admin", label: "Hospital admin", portal: "hospital" },
  { value: "provider", label: "Provider", portal: "hospital" },
  { value: "nurse", label: "Nurse", portal: "hospital" },
  { value: "care_manager", label: "Care manager", portal: "hospital" },
  { value: "ngo_admin", label: "NGO admin", portal: "ngo" },
  { value: "ngo_coordinator", label: "NGO coordinator", portal: "ngo" },
  { value: "patient", label: "Patient", portal: "patient_app" },
  { value: "family_member", label: "Family member", portal: "family_app" },
  {
    value: "ngo_field_worker",
    label: "NGO field worker",
    portal: "ngo_field_app",
  },
];

export const SEVERITIES: { value: Severity; label: string }[] = [
  { value: "info", label: "Information" },
  { value: "warning", label: "Warning" },
  { value: "maintenance", label: "Planned maintenance" },
];

export interface AnnouncementPerson {
  id: string;
  email: string;
  name: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  severity: Severity;
  audience_portals: string[];
  /** Empty = every role of the chosen portals. */
  audience_roles: string[];
  /** Empty = every hospital. */
  organization_ids: string[];
  /** Empty = every NGO. */
  ngo_ids: string[];
  starts_at: string | null;
  ends_at: string | null;
  status: AnnouncementStatus;
  status_display: string;
  created_by: AnnouncementPerson | null;
  created_at: string;
  updated_at: string;
  published_by: AnnouncementPerson | null;
  published_at: string | null;
  withdrawn_by: AnnouncementPerson | null;
  withdrawn_at: string | null;
  withdraw_reason: string;
  /** Only on the one-announcement call: how many people closed it. */
  dismissed_count?: number;
}

export interface AnnouncementInput {
  title: string;
  body: string;
  severity: Severity;
  audience_portals: string[];
  audience_roles: string[];
  organization_ids: string[];
  ngo_ids: string[];
  starts_at: string | null;
  ends_at: string | null;
}
