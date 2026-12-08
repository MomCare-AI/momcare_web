/**
 * The security centre (`/api/platform-admin/security/…`): sign-in events, the accounts most
 * targeted, active sessions, the two-factor rollout and the admin IP allow-list. Accounts
 * appear by id, name, role and tenant; never an email address or its hash, and a network
 * only as a prefix (IPv4 /24, IPv6 /48).
 */
export const WATCHED = [
  "login_failed",
  "login_locked_out",
  "mfa_failed",
  "refresh_replay",
  "ip_refused",
] as const;
export type WatchedKind = (typeof WATCHED)[number];

export type EventKind =
  | WatchedKind
  | "login_succeeded"
  | "session_revoked"
  | "password_reset_requested"
  | "password_changed"
  | "mfa_enabled"
  | "mfa_disabled";

export type DayCounts = { day: string } & Record<WatchedKind, number>;
export type Totals = Record<WatchedKind | "login_succeeded", number>;

export interface TargetedAccount {
  user_id: string;
  name: string;
  role: string;
  organization_name: string | null;
  ngo_name: string | null;
  is_active: boolean;
  failed_sign_ins: number;
  last_failed_at: string | null;
}

export interface SessionCounts {
  web: number;
  mobile: number;
  total: number;
}

export interface MfaRole {
  role: string;
  active_accounts: number;
  enrolled: number;
  enrolment_open: boolean;
}

export interface IpStatus {
  /** An active rule exists and break-glass is off. */
  enforced: boolean;
  active_rules: number;
  break_glass: boolean;
  your_address: string | null;
  you_are_allowed: boolean;
}

export interface SecurityOverview {
  generated_at: string;
  period: { from: string; to: string; day_boundary: string };
  failed_sign_ins_per_day: DayCounts[];
  totals: Totals;
  most_targeted_accounts: TargetedAccount[];
  unknown_address_attempts: { events: number; distinct_addresses: number };
  active_sessions: Record<string, SessionCounts>;
  mfa: { platform_admin_mfa_required: boolean; by_role: MfaRole[] };
  ip_allowlist: IpStatus;
  notes: string[];
}

export interface AuthEvent {
  id: string;
  kind: EventKind;
  kind_label: string;
  user_id: string | null;
  role: string;
  portal: string;
  client_type: string;
  /** IPv4 /24 or IPv6 /48. */
  ip_prefix: string;
  /** A short code. */
  reason: string;
  created_at: string;
}

export interface AuthEventsPage {
  count: number;
  page: number;
  page_size: number;
  total_pages: number;
  next: string | null;
  previous: string | null;
  results: AuthEvent[];
  period: { from: string; to: string; day_boundary: string };
}

export interface AuthEventFilters {
  /** Comma-separated kinds, or blank for all. */
  kind: string;
  from: string;
  to: string;
  page: number;
}

export interface IpRule {
  id: string;
  cidr: string;
  label: string;
  is_active: boolean;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface IpRules {
  count: number;
  results: IpRule[];
  status: IpStatus;
}

export interface IpRuleInput {
  cidr: string;
  label: string;
  is_active: boolean;
  confirm_lockout?: boolean;
}
