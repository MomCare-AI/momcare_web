/**
 * Replies written to match the platform console's AI usage, security and compliance views
 * (backend `platform_admin/dashboards.py`, `api/admin_views.py`, `compliance.py`,
 * `common/retention.py`). They prove the portal's own handling only, never that the live
 * API behaves this way.
 */
import type { AiUsage } from "@/features/platform-admin/aiusage/types";
import type {
  ConsentCounts,
  Retention,
} from "@/features/platform-admin/compliance/types";
import type {
  AuthEventsPage,
  IpRules,
  IpStatus,
  SecurityOverview,
} from "@/features/platform-admin/securitycentre/types";

const FIGURES = {
  calls: 120,
  failures: 4,
  prompt_tokens: 90000,
  completion_tokens: 30000,
  total_tokens: 120000,
  cost_usd: "1.2300",
  calls_with_cost: 108,
  calls_without_cost: 12,
  latency_ms_p50: 820,
  latency_ms_p90: 2100,
};

export const AI_BY_DAY: AiUsage = {
  period: { from: "2026-11-09", to: "2026-12-08", day_boundary: "UTC" },
  filters: { organization: null, feature: null, model: null },
  group_by: "day",
  totals: FIGURES,
  groups: [
    {
      key: "2026-12-07",
      label: "2026-12-07",
      ...FIGURES,
      calls: 70,
      failures: 0,
    },
    {
      key: "2026-12-08",
      label: "2026-12-08",
      ...FIGURES,
      calls: 50,
      failures: 4,
    },
  ],
  cost_currency: "USD",
  notes: ["No prompt and no answer is ever stored; these are counts only."],
};

export const AI_BY_HOSPITAL: AiUsage = {
  ...AI_BY_DAY,
  group_by: "organization",
  groups: [
    { key: "h1", label: "Noor Mother & Child Hospital", ...FIGURES },
    {
      key: null,
      label: "Platform-side (no hospital)",
      ...FIGURES,
      calls: 9,
      failures: 0,
      cost_usd: null,
      calls_with_cost: 0,
      calls_without_cost: 9,
    },
  ],
};

export const IP_OPEN: IpStatus = {
  enforced: false,
  active_rules: 0,
  break_glass: false,
  your_address: "203.0.113.7",
  you_are_allowed: true,
};

export const IP_ENFORCED: IpStatus = {
  enforced: true,
  active_rules: 1,
  break_glass: false,
  your_address: "203.0.113.7",
  you_are_allowed: true,
};

const day = (d: string, n: number) => ({
  day: d,
  login_failed: n,
  login_locked_out: 0,
  mfa_failed: 0,
  refresh_replay: 0,
  ip_refused: 0,
});

export const OVERVIEW: SecurityOverview = {
  generated_at: "2026-12-08T09:00:00Z",
  period: { from: "2026-11-09", to: "2026-12-08", day_boundary: "UTC" },
  failed_sign_ins_per_day: [
    day("2026-12-06", 0),
    day("2026-12-07", 3),
    day("2026-12-08", 5),
  ],
  totals: {
    login_succeeded: 480,
    login_failed: 42,
    login_locked_out: 3,
    mfa_failed: 6,
    refresh_replay: 1,
    ip_refused: 0,
  },
  most_targeted_accounts: [
    {
      user_id: "u1",
      name: "Amna Khan",
      role: "hospital_admin",
      organization_name: "Noor Mother & Child Hospital",
      ngo_name: null,
      is_active: true,
      failed_sign_ins: 12,
      last_failed_at: "2026-12-08T08:00:00Z",
    },
    {
      user_id: "u2",
      name: "Bilal Ahmed",
      role: "nurse",
      organization_name: null,
      ngo_name: null,
      is_active: false,
      failed_sign_ins: 4,
      last_failed_at: null,
    },
  ],
  unknown_address_attempts: { events: 17, distinct_addresses: 9 },
  active_sessions: {
    hospital: { web: 20, mobile: 0, total: 20 },
    patient_app: { web: 0, mobile: 130, total: 130 },
  },
  mfa: {
    platform_admin_mfa_required: false,
    by_role: [
      {
        role: "platform_admin",
        active_accounts: 2,
        enrolled: 1,
        enrolment_open: true,
      },
      {
        role: "hospital_admin",
        active_accounts: 14,
        enrolled: 3,
        enrolment_open: true,
      },
      {
        role: "ngo_admin",
        active_accounts: 5,
        enrolled: 0,
        enrolment_open: true,
      },
    ],
  },
  ip_allowlist: IP_OPEN,
  notes: [
    "Networks are stored as a prefix (IPv4 /24, IPv6 /48), never a full address.",
  ],
};

export const EVENTS: AuthEventsPage = {
  count: 2,
  page: 1,
  page_size: 20,
  total_pages: 1,
  next: null,
  previous: null,
  period: { from: "2026-11-09", to: "2026-12-08", day_boundary: "UTC" },
  results: [
    {
      id: "e1",
      kind: "login_failed",
      kind_label: "Login failed",
      user_id: "u1",
      role: "hospital_admin",
      portal: "hospital",
      client_type: "web",
      ip_prefix: "203.0.113.0/24",
      reason: "bad_password",
      created_at: "2026-12-08T08:00:00Z",
    },
    {
      id: "e2",
      kind: "mfa_failed",
      kind_label: "Two-factor code failed",
      user_id: null,
      role: "",
      portal: "",
      client_type: "mobile",
      ip_prefix: "",
      reason: "",
      created_at: "2026-12-08T07:00:00Z",
    },
  ],
};

export const RULES: IpRules = {
  count: 2,
  status: IP_ENFORCED,
  results: [
    {
      id: "r1",
      cidr: "203.0.113.0/24",
      label: "Head office",
      is_active: true,
      created_by: "root@momcare.test",
      updated_by: null,
      created_at: "2026-12-01T09:00:00Z",
      updated_at: "2026-12-01T09:00:00Z",
    },
    {
      id: "r2",
      cidr: "198.51.100.0/24",
      label: "Branch office",
      is_active: false,
      created_by: "root@momcare.test",
      updated_by: "root@momcare.test",
      created_at: "2026-12-02T09:00:00Z",
      updated_at: "2026-12-03T09:00:00Z",
    },
  ],
};

export const CONSENTS_PLATFORM: ConsentCounts = {
  scope: "platform",
  organization_id: null,
  purposes: [
    {
      purpose: "family_alerts",
      label: "Alerts to family",
      granted: 310,
      withdrawn: 22,
      recorded_before_enrolment: 40,
    },
    {
      purpose: "document_storage",
      label: "Keeping uploaded documents",
      granted: 120,
      withdrawn: 5,
      recorded_before_enrolment: 0,
    },
  ],
  notes: ["Counts only."],
};

export const CONSENTS_HOSPITAL: ConsentCounts = {
  scope: "hospital",
  organization_id: "h1",
  purposes: [
    {
      purpose: "family_alerts",
      label: "Alerts to family",
      granted: 31,
      withdrawn: 2,
      recorded_before_enrolment: null,
    },
  ],
  notes: ["Counts only."],
};

export const RETENTION: Retention = {
  notes: [
    "Fixed rules come from a clinical, legal or privacy decision and are not changed here.",
  ],
  results: [
    {
      key: "clinical_records",
      label: "Clinical records",
      rule: "Kept; never deleted.",
      unit: null,
      value: null,
      source: null,
      default: null,
      editable: false,
      minimum: null,
      maximum: null,
      enforced_by: "",
    },
    {
      key: "auth_events",
      label: "Sign-in events",
      rule: "Sign-in events older than this are removed.",
      unit: "days",
      value: 60,
      source: "console",
      default: 90,
      editable: true,
      minimum: 30,
      maximum: 730,
      enforced_by: "prune_auth_events",
    },
    {
      key: "printouts",
      label: "Printouts",
      rule: "A printout file expires after this many hours.",
      unit: "hours",
      value: 24,
      source: "environment",
      default: 24,
      editable: true,
      minimum: 1,
      maximum: 168,
      enforced_by: "cleanup_media",
    },
  ],
};
