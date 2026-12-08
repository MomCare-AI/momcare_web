/**
 * Shapes the platform console API sends (`/api/platform-admin/…`), copied from
 * the backend's console serializers. Organisation, account and decision data
 * and bare counts only: the console never carries clinical data.
 */

export type OrgType = "hospital" | "ngo";

/** Statuses grouped for the inbox tabs, whatever the organisation type. */
export type StatusGroup = "pending" | "approved" | "rejected" | "suspended";

export const GROUP_LABEL: Record<StatusGroup, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  suspended: "Suspended",
};

export type HospitalStatus = "pending" | "approved" | "rejected" | "suspended";
export type NgoStatus =
  "pending" | "under_review" | "verified" | "rejected" | "suspended";

/** The server's names; `start_review` is posted to `start-review/`. */
export type HospitalAction = "approve" | "reject" | "suspend" | "reactivate";
export type NgoAction =
  "start_review" | "approve" | "reject" | "suspend" | "reactivate";

/** One row of the unified applications inbox, for hospitals and NGOs alike. */
export interface ApplicationRow {
  key: string;
  type: OrgType;
  id: string;
  name: string;
  location: string;
  /** Licence number (hospital) or registration number (NGO). */
  identifier: string;
  submitted_at: string;
  reviewed_at: string | null;
  status: string;
  status_label: string;
  group: StatusGroup;
}

export interface ApplicationFilters {
  type: OrgType | "all";
  group: StatusGroup | "all";
  search: string;
  page: number;
}

export interface Person {
  id: string;
  name: string;
  email: string;
}

export interface Decision {
  id: string;
  action: string;
  action_display: string;
  from_status: string;
  to_status: string;
  decided_by_id: string | null;
  decided_by_email: string;
  decided_by_name: string;
  note: string;
  email_status: string;
  created_at: string;
}

export interface HospitalDetail {
  id: string;
  name: string;
  status: HospitalStatus;
  status_display: string;
  is_active: boolean;
  submitted_at: string;
  updated_at: string;
  license_number: string;
  license: {
    uploaded: boolean;
    uploaded_at: string | null;
    mime_type: string | null;
  };
  owner: (Person & { phone: string }) | null;
  contact: { email: string; phone: string };
  address: {
    line1: string;
    line2: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
    country_code: string;
  };
  timezone: string;
  established_date: string | null;
  review: {
    reviewed_at: string | null;
    reviewed_by: Person | null;
    review_note: string;
  };
  counts: { locations: number; staff: number; patients: number };
  deactivation: {
    is_active: boolean;
    deactivated_at: string | null;
    deactivation_reason: string;
    pending_request_id: string | null;
  };
  available_actions: HospitalAction[];
  reason_required_actions: string[];
  decisions: Decision[];
}

export interface SignedLink {
  url: string;
  expires_in: number;
  mime_type: string;
  filename: string;
}

export interface NgoDocument {
  id: string;
  type: string;
  type_label: string;
  required: boolean;
  file_name: string;
  size_bytes: number;
  mime_type: string;
  status: "pending" | "verified" | "rejected";
  rejection_reason: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface NgoInfoRequest {
  id: string;
  message: string;
  at: string;
  requested_by_email: string | null;
  email_status: string;
}

export interface NgoServiceArea {
  id: string;
  country_code: string;
  admin1: number;
  admin1_name: string;
  admin2: number | null;
  admin2_name: string | null;
  label: string;
  is_active: boolean;
}

export interface NgoDetail {
  id: string;
  status: NgoStatus;
  status_label: string;
  group: StatusGroup;
  badge: string | null;
  status_reason: string;
  submitted_at: string;
  reviewed_at: string | null;
  reviewed_by_email: string | null;
  verified_at: string | null;
  declaration_accepted_at: string | null;
  organization: {
    name: string;
    email: string;
    phone: string;
    website: string;
    country_code: string;
    country: string;
    province: string | null;
    district: string | null;
    address: string;
  };
  legal: {
    authority: string;
    type: string;
    registration_number: string;
    registration_date: string | null;
    expiry_date: string | null;
    ntn: string;
  };
  representative: {
    name: string;
    national_id: string;
    designation: string;
    email: string;
    phone: string;
  };
  documents: NgoDocument[];
  info_requests: NgoInfoRequest[];
  service_areas: NgoServiceArea[];
  available_actions: NgoAction[];
  reason_required_actions: string[];
  unverified_required_documents: string[];
  admin_user: {
    id: string;
    email: string;
    requires_password_reset: boolean;
  } | null;
}

/** What a decision call returns on top of the refreshed review page. */
export interface DecisionResult {
  email_sent: boolean;
  email_status: string;
}

export interface ActivityEvent {
  id: string;
  created_at: string;
  actor_id: string | null;
  actor_email: string;
  actor_name: string;
  action: string;
  target_type: string;
  target_type_display: string;
  target_id: string;
  target_label: string;
  organization_id: string | null;
  organization_name: string;
  organization_type: "hospital" | null;
  note: string;
  metadata: Record<string, unknown>;
}

export interface ActivityFilters {
  action: string;
  target_type: string;
  search: string;
  since: string;
  until: string;
  page: number;
}

export interface Overview {
  generated_at: string;
  day_boundary: string;
  hospitals: Record<HospitalStatus | "total" | "deactivated", number>;
  pending_applications: number;
  pending_deactivation_requests: number;
  ngos: Record<NgoStatus | "total", number>;
  pending_ngo_applications: number;
  growth: {
    month: string;
    hospitals_registered: number;
    now_approved: number;
  }[];
  activity: {
    active_patients: number;
    readings_today: number;
    alerts_today: number;
    open_alerts: number;
  };
  accounts: {
    total: number;
    active: number;
    active_by_role: Record<string, number>;
  };
  recent_applications: ApplicationRow[];
  recent_activity: ActivityEvent[];
}

export interface DirectoryRow {
  id: string;
  name: string;
  status: HospitalStatus;
  status_display: string;
  is_active: boolean;
  license_number: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  country: string;
  country_code: string;
  owner_name: string;
  owner_email: string;
  submitted_at: string;
  reviewed_at: string | null;
  reviewed_by_name: string;
  organization_type: string;
  deactivated_at: string | null;
  location_total: number;
  staff_total: number;
  patient_total: number;
}

export interface DirectoryFilters {
  status: "" | "approved" | "suspended";
  is_active: "" | "true" | "false";
  search: string;
  ordering: string;
  page: number;
}

export interface DeactivationRequest {
  id: string;
  organization: {
    id: string;
    name: string;
    status: string;
    is_active: boolean;
  };
  reason: string;
  status: "pending" | "approved" | "dismissed";
  status_display: string;
  requested_by: Person | null;
  reviewed_by: Person | null;
  reviewed_at: string | null;
  review_note: string;
  created_at: string;
}

export interface Account {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role_code: string;
  role_name: string;
  organization_id: string | null;
  organization_name: string;
  is_active: boolean;
  last_login: string | null;
  created_at: string;
}

export interface AccountDetail extends Account {
  active_sessions: number;
  mfa_enabled: boolean;
  is_platform_admin: boolean;
}

export type AccountAction =
  "suspend" | "reactivate" | "force-password-reset" | "revoke-sessions";

export interface AccountFilters {
  search: string;
  role: string;
  is_active: "" | "true" | "false";
  page: number;
}

export interface Heartbeat {
  /** ok, stale, never or not configured. */
  state: string;
  last_seen_at: string | null;
  age_seconds: number | null;
}

export interface SystemHealth {
  status: "ok" | "degraded";
  checked_at: string;
  database: { status: string; latency_ms: number | null };
  redis: string;
  background_jobs: string;
  queues: Record<string, number> | string;
  worker: Heartbeat;
  escalation: Heartbeat;
  ocr_worker: Heartbeat;
  ai_provider: {
    configured: boolean;
    last_call: string;
    last_call_at: string | null;
    last_status_code?: number;
  };
  recent_failures: {
    window_hours: number;
    emails_failed: number;
    ocr_jobs_failed: number;
  };
  errors: {
    recent_count: number | null;
    note: string;
    sentry_configured: boolean;
  };
}

export interface PlatformSettings {
  platform_admin_mfa_required: boolean;
  alert_emails_enabled: boolean;
  strict_onboarding: boolean;
  default_confidence_threshold: string;
  background_jobs: string;
  media_storage: string;
}
