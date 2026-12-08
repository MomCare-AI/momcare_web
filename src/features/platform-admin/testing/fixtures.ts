/**
 * Replies written to match the backend's console serializers (checked against
 * `platform_admin/api/console_serializers.py` and `ngo/api/serializers.py`).
 * They prove the screens' handling, not that the live API behaves the same.
 */
import type {
  Account,
  AccountDetail,
  ActivityEvent,
  ApplicationRow,
  DeactivationRequest,
  DirectoryRow,
  HospitalDetail,
  NgoDetail,
  Overview,
  SystemHealth,
} from "../types";

export const HOSPITAL: HospitalDetail = {
  id: "h1",
  name: "Noor Mother & Child Hospital",
  status: "pending",
  status_display: "Pending",
  is_active: true,
  submitted_at: "2026-12-01T09:00:00Z",
  updated_at: "2026-12-01T09:00:00Z",
  license_number: "LHR-1001",
  license: {
    uploaded: true,
    uploaded_at: "2026-12-01T09:00:00Z",
    mime_type: "image/jpeg",
  },
  owner: {
    id: "u9",
    name: "Dr Amna Khan",
    email: "amna@noor.example",
    phone: "03001234567",
  },
  contact: { email: "info@noor.example", phone: "04235761234" },
  address: {
    line1: "12 Canal Road",
    line2: "",
    city: "Lahore",
    state: "Punjab",
    postal_code: "54000",
    country: "Pakistan",
    country_code: "PK",
  },
  timezone: "Asia/Karachi",
  established_date: "2010-05-01",
  review: { reviewed_at: null, reviewed_by: null, review_note: "" },
  counts: { locations: 1, staff: 4, patients: 0 },
  deactivation: {
    is_active: true,
    deactivated_at: null,
    deactivation_reason: "",
    pending_request_id: null,
  },
  available_actions: ["approve", "reject"],
  reason_required_actions: ["reject", "suspend"],
  decisions: [],
};

export const HOSPITAL_APPROVED: HospitalDetail = {
  ...HOSPITAL,
  status: "approved",
  status_display: "Approved",
  review: {
    reviewed_at: "2026-12-02T10:00:00Z",
    reviewed_by: { id: "u1", name: "Sam Admin", email: "sam@momcare.example" },
    review_note: "Checked the register",
  },
  available_actions: ["suspend"],
  decisions: [
    {
      id: "d1",
      action: "approve",
      action_display: "Approved",
      from_status: "pending",
      to_status: "approved",
      decided_by_id: "u1",
      decided_by_email: "sam@momcare.example",
      decided_by_name: "Sam Admin",
      note: "Checked the register",
      email_status: "sent",
      created_at: "2026-12-02T10:00:00Z",
    },
  ],
};

export const NGO: NgoDetail = {
  id: "n1",
  status: "pending",
  status_label: "Pending",
  group: "pending",
  badge: null,
  status_reason: "",
  submitted_at: "2026-12-03T08:00:00Z",
  reviewed_at: null,
  reviewed_by_email: null,
  verified_at: null,
  declaration_accepted_at: "2026-12-03T08:00:00Z",
  organization: {
    name: "Care Foundation",
    email: "info@care.example",
    phone: "03111234567",
    website: "https://care.example",
    country_code: "PK",
    country: "Pakistan",
    province: "Punjab",
    district: "Lahore",
    address: "5 Mall Road, Lahore",
  },
  legal: {
    authority: "Social Welfare Department",
    type: "Voluntary Social Welfare Agency",
    registration_number: "SWD-1234",
    registration_date: "2020-01-15",
    expiry_date: null,
    ntn: "",
  },
  representative: {
    name: "Sara Ali",
    national_id: "35202-1234567-1",
    designation: "Director",
    email: "sara@care.example",
    phone: "03001112222",
  },
  documents: [
    {
      id: "doc1",
      type: "registration_certificate",
      type_label: "Registration Certificate",
      required: true,
      file_name: "certificate.pdf",
      size_bytes: 120_000,
      mime_type: "application/pdf",
      status: "pending",
      rejection_reason: null,
      reviewed_at: null,
      created_at: "2026-12-03T08:00:00Z",
    },
    {
      id: "doc2",
      type: "authorization_letter",
      type_label: "Authorization Letter",
      required: true,
      file_name: "letter.pdf",
      size_bytes: 80_000,
      mime_type: "application/pdf",
      status: "pending",
      rejection_reason: null,
      reviewed_at: null,
      created_at: "2026-12-03T08:00:00Z",
    },
  ],
  info_requests: [],
  service_areas: [
    {
      id: "sa1",
      country_code: "PK",
      admin1: 1,
      admin1_name: "Punjab",
      admin2: null,
      admin2_name: null,
      label: "Punjab (whole province)",
      is_active: true,
    },
  ],
  available_actions: ["start_review"],
  reason_required_actions: ["reject", "suspend"],
  unverified_required_documents: [
    "registration_certificate",
    "authorization_letter",
  ],
  admin_user: null,
};

export const NGO_IN_REVIEW: NgoDetail = {
  ...NGO,
  status: "under_review",
  status_label: "Under review",
  available_actions: ["approve", "reject"],
};

export const row = (
  over: Partial<ApplicationRow> & Pick<ApplicationRow, "type" | "id" | "name">
): ApplicationRow => ({
  key: `${over.type}:${over.id}`,
  location: "Lahore, Punjab",
  identifier: "LHR-1001",
  submitted_at: "2026-12-01T09:00:00Z",
  reviewed_at: null,
  status: "pending",
  status_label: "Pending",
  group: "pending",
  ...over,
});

export const APPLICATIONS: ApplicationRow[] = [
  row({ type: "hospital", id: "h1", name: "Noor Mother & Child Hospital" }),
  row({
    type: "ngo",
    id: "n1",
    name: "Care Foundation",
    identifier: "SWD-1234",
  }),
];

export const ACTIVITY: ActivityEvent = {
  id: "a1",
  created_at: "2026-12-02T10:00:00Z",
  actor_id: "u1",
  actor_email: "sam@momcare.example",
  actor_name: "Sam Admin",
  action: "hospital.approve",
  target_type: "organization",
  target_type_display: "Hospital",
  target_id: "h1",
  target_label: "Noor Mother & Child Hospital",
  organization_id: "h1",
  organization_name: "Noor Mother & Child Hospital",
  organization_type: "hospital",
  note: "Checked the register",
  metadata: {},
};

export const OVERVIEW: Overview = {
  generated_at: "2026-12-08T10:00:00Z",
  day_boundary: "UTC",
  hospitals: {
    pending: 2,
    approved: 7,
    rejected: 1,
    suspended: 1,
    total: 11,
    deactivated: 1,
  },
  pending_applications: 2,
  pending_deactivation_requests: 1,
  ngos: {
    pending: 1,
    under_review: 1,
    verified: 3,
    rejected: 0,
    suspended: 0,
    total: 5,
  },
  pending_ngo_applications: 2,
  growth: [
    { month: "2026-11", hospitals_registered: 2, now_approved: 1 },
    { month: "2026-12", hospitals_registered: 4, now_approved: 3 },
  ],
  activity: {
    active_patients: 120,
    readings_today: 340,
    alerts_today: 6,
    open_alerts: 2,
  },
  accounts: { total: 90, active: 85, active_by_role: { provider: 10 } },
  recent_applications: APPLICATIONS,
  recent_activity: [ACTIVITY],
};

export const DIRECTORY_ROW: DirectoryRow = {
  id: "h1",
  name: "Noor Mother & Child Hospital",
  status: "approved",
  status_display: "Approved",
  is_active: true,
  license_number: "LHR-1001",
  email: "info@noor.example",
  phone: "04235761234",
  city: "Lahore",
  state: "Punjab",
  country: "Pakistan",
  country_code: "PK",
  owner_name: "Dr Amna Khan",
  owner_email: "amna@noor.example",
  submitted_at: "2026-12-01T09:00:00Z",
  reviewed_at: "2026-12-02T10:00:00Z",
  reviewed_by_name: "Sam Admin",
  organization_type: "hospital",
  deactivated_at: null,
  location_total: 2,
  staff_total: 14,
  patient_total: 230,
};

export const DEACTIVATION: DeactivationRequest = {
  id: "dr1",
  organization: {
    id: "h1",
    name: "Noor Mother & Child Hospital",
    status: "approved",
    is_active: true,
  },
  reason: "We are closing this branch.",
  status: "pending",
  status_display: "Pending",
  requested_by: { id: "u9", name: "Dr Amna Khan", email: "amna@noor.example" },
  reviewed_by: null,
  reviewed_at: null,
  review_note: "",
  created_at: "2026-12-05T09:00:00Z",
};

export const ACCOUNT: Account = {
  id: "acc1",
  email: "nurse@noor.example",
  first_name: "Hina",
  last_name: "Shah",
  full_name: "Hina Shah",
  role_code: "nurse",
  role_name: "Nurse",
  organization_id: "h1",
  organization_name: "Noor Mother & Child Hospital",
  is_active: true,
  last_login: "2026-12-07T08:00:00Z",
  created_at: "2026-11-01T08:00:00Z",
};

export const ACCOUNT_DETAIL: AccountDetail = {
  ...ACCOUNT,
  active_sessions: 2,
  mfa_enabled: false,
  is_platform_admin: false,
};

export const HEALTH: SystemHealth = {
  status: "ok",
  checked_at: "2026-12-08T10:00:00Z",
  database: { status: "ok", latency_ms: 1.4 },
  redis: "ok",
  background_jobs: "queued",
  queues: { default: 0, ai: 2, email: 0, ocr: 0 },
  worker: {
    state: "ok",
    last_seen_at: "2026-12-08T09:59:50Z",
    age_seconds: 10,
  },
  escalation: {
    state: "stale",
    last_seen_at: "2026-12-08T09:30:00Z",
    age_seconds: 1800,
  },
  ocr_worker: {
    state: "not configured",
    last_seen_at: null,
    age_seconds: null,
  },
  ai_provider: { configured: true, last_call: "ok", last_call_at: null },
  recent_failures: { window_hours: 24, emails_failed: 3, ocr_jobs_failed: 0 },
  errors: {
    recent_count: null,
    note: "Application errors are not stored by the API.",
    sentry_configured: false,
  },
};
